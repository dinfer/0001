type Point = [number, number, number]
const { sin, cos, PI, hypot, max, abs } = Math
const tau = PI * 2
const towerX = -0.62,
  towerZ = -0.8

function ground(x: number, z: number) {
  const slope = Math.min(1, max(0, (hypot(x, z) - 1.7) / 3))
  const hills = max(0, -z - 5) * 0.14
  return (
    slope * (0.22 * sin(x * 1.2 + z * 0.6) + 0.15 * cos(z * 1.3)) +
    hills * (0.85 + 0.42 * sin(x * 0.54 + z * 0.6))
  )
}

function trail(z: number) {
  return z < 3 ? -0.42 + z * 0.47 : 0.99 + 1.25 * sin((z - 3) * 0.81)
}

// One static batch. The fourth tint component controls vertex displacement in the wind.
export function garden(seed = 37) {
  const positions: number[] = [],
    tints: number[] = [],
    foliage: number[] = []
  // Signed bytes: smooth canopy normal or grass coordinates, plus a material tag.
  let canopy: Point | undefined
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (palette: number[]) => palette[Math.floor(random() * palette.length)]
  function vertex([x, y, z]: Point, color: number, motion = 0) {
    positions.push(x, y, z)
    if (canopy) {
      const dx = x - canopy[0],
        dy = y - canopy[1],
        dz = z - canopy[2]
      const scale = 127 / Math.max(0.001, hypot(dx, dy, dz))
      foliage.push(dx * scale, dy * scale, dz * scale, 127)
    } else foliage.push(0, 0, 0, 0)
    tints.push(color >> 16, (color >> 8) & 255, color & 255, motion)
  }
  function tri(a: Point, b: Point, c: Point, color: number, motion = 0) {
    vertex(a, color)
    vertex(b, color)
    vertex(c, color, motion)
  }
  function quad(a: Point, b: Point, c: Point, d: Point, color: number) {
    tri(a, b, c, color)
    tri(a, c, d, color)
  }
  function polar(x: number, y: number, z: number, r: number, a: number): Point {
    return [x + r * sin(a), y, z + r * cos(a)]
  }
  function taper(
    x: number,
    y: number,
    z: number,
    r: number,
    top: number,
    h: number,
    color: number,
    n = 12,
  ) {
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        b = ((i + 1) * tau) / n
      const p = polar(x, y + h, z, top, a),
        q = polar(x, y + h, z, top, b)
      quad(polar(x, y, z, r, a), polar(x, y, z, r, b), q, p, color)
      tri(p, q, [x, y + h, z], color)
    }
  }
  // Local X follows the tangent of a wall, local Z points out of it.
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a: number,
    color: number,
  ) {
    const p = (u: number, v: number, t: number): Point => [
      x + (u * w * cos(a) + t * d * sin(a)) / 2,
      y + (v * h) / 2,
      z + (t * d * cos(a) - u * w * sin(a)) / 2,
    ]
    const base = [p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)]
    const cap = [p(-1, 1, -1), p(1, 1, -1), p(1, 1, 1), p(-1, 1, 1)]
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      quad(base[i], base[j], cap[j], cap[i], color)
    }
    quad(cap[0], cap[1], cap[2], cap[3], color)
    quad(base[0], base[1], base[2], base[3], color)
  }
  function crown(x: number, y: number, z: number, r: number, h: number, color: number, n = 7) {
    if (r > 0.2) canopy = [x, y, z]
    const ring = (i: number, t: number) =>
      polar(x, y + h * t, z, r * (0.92 + random() * 0.16), (tau * i) / n)
    const lower = Array.from({ length: n }, (_, i) => ring(i, -0.32))
    const upper = Array.from({ length: n }, (_, i) => ring(i, 0.36))
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      quad(lower[i], lower[j], upper[j], upper[i], color)
      tri(upper[i], upper[j], [x, y + h, z], color)
      tri(lower[i], lower[j], [x, y - h, z], color)
    }
    canopy = undefined
  }

  const meadow = [0xb0c96a, 0xb8cc70, 0xb6cb69, 0xb3c969]
  const earth = [0xe4be87, 0xeac993, 0xe6bf89]
  // Bend the grid with the trail so its edges follow the curve continuously.
  function land(u: number, z: number): Point {
    const shoulder = Math.max(0, Math.min(1, (6 - abs(u)) / 5))
    const x = u + shoulder * trail(max(0, z)) + 0.05 * sin(z * 8 + u * 5)
    return [x, ground(x, z), z]
  }
  // Keep the original seed sequence in the courtyard. The peripheral strips
  // share boundary vertices and grow coarser beyond the original field.
  function strip(a: number, b: number, central: boolean) {
    for (let z = -26; z < 26;) {
      const outer = z < -22 || z >= 22
      const next = z + (outer ? 2 : 0.25)
      const palette = z > 0 && abs((a + b) / 2) < 0.6 ? earth : meadow
      const color = central && !outer ? pick(palette) : palette[0]
      quad(land(a, z), land(b, z), land(b, next), land(a, next), color)
      z = next
    }
  }
  for (let i = -24; i < 24; i++) strip(i / 4, (i + 1) / 4, true)
  for (const side of [-1, 1]) for (let i = 6; i < 26; i += 2) strip(i * side, (i + 2) * side, false)

  const stone = [0xefd5ad, 0xe8c99d, 0xf3dcb7, 0xeacfa8, 0xe4c397]
  const roof = [0xc45a3c, 0xb74c36, 0xd56b48, 0xd36a42, 0xbd5034]
  const timber = 0x744434
  const tx = towerX,
    tz = towerZ
  taper(tx, -0.18, tz, 1.52, 1.43, 4.36, 0xc39f7d, 48)
  for (let row = 0; row < 16; row++) {
    const n = 24
    for (let i = 0; i < n; i++) {
      const a = (tau * (i + 0.5 * (row % 2))) / n
      const r = 1.435 - row * 0.006 + random() * 0.017
      block(
        ...polar(tx, 0.13 + row * 0.26, tz, r, a),
        (r * tau) / n + 0.017,
        0.253,
        0.21,
        a,
        pick(stone),
      )
    }
  }
  for (const y of [0.14, 2.46, 4.02])
    taper(tx, y, tz, 1.61 - y * 0.024, 1.59 - y * 0.024, 0.12, 0xf7ddb4, 48)

  function arch(a: number, y: number, w: number, h: number, door = false) {
    const r = door ? 1.6 : 1.51
    function piece(
      u: number,
      v: number,
      out: number,
      width: number,
      height: number,
      depth: number,
      color: number,
    ) {
      const [x, _, z] = polar(tx, y, tz, r + out, a)
      block(x + u * cos(a), y + v, z - u * sin(a), width, height, depth, a, color)
    }
    const spring = h - w / 2
    for (let i = 0; i < 11; i++) {
      const t = (i - 5) / 5.5
      const high = spring + w * 0.5 * Math.sqrt(1 - t * t)
      piece(
        (t * w) / 2,
        high / 2,
        0,
        w / 11 + 0.002,
        high,
        0.14,
        door ? pick([0x865337, 0x935c3b, 0x79452f]) : 0x324145,
      )
    }
    for (const sign of [-1, 1])
      piece(sign * (w / 2 + 0.065), spring / 2, 0, 0.13, spring, 0.24, 0xffe5bd)
    for (let i = 0; i <= 10; i++) {
      const b = (i * PI) / 10
      piece(cos(b) * (w / 2 + 0.06), spring + sin(b) * (w / 2 + 0.06), 0, 0.16, 0.17, 0.24, pick(stone))
    }
    if (door) {
      for (const v of [0.38, 1.15]) piece(-0.24, v, 0.085, 0.46, 0.06, 0.04, 0x493832)
      piece(0.31, 0.77, 0.1, 0.09, 0.09, 0.08, 0xffc24b)
    } else {
      piece(0, h / 2, 0.08, 0.035, h, 0.03, 0xc99864)
      piece(0, h * 0.54, 0.08, w, 0.04, 0.03, 0xc99864)
    }
    piece(0, 0, 0.06, w + 0.4, 0.115, 0.42, 0xf9e1ba)
  }
  arch(0.35, 0.03, 1, 1.94, true)
  arch(-0.8, 0.91, 0.38, 0.88)
  for (const a of [-1.18, -0.21, 0.76, 1.73]) arch(a, 2.76, 0.42, 0.91)
  taper(tx, 4.12, tz, 1.87, 1.87, 0.16, timber, 48)
  // Shingle courses overlap, with a slightly flared eave.
  for (let i = 0; i < 13; i++) {
    const r = 1.97 * Math.pow(1 - i / 13, 1.27)
    const next = 1.97 * Math.pow(1 - (i + 1) / 13, 1.27)
    const n = Math.ceil(8 + r * 15)
    for (let j = 0; j < n; j++) {
      const a = (tau * (j + i * 0.5)) / n,
        b = a + tau / n,
        y = 4.24 + i * 0.19
      const p = polar(tx, y, tz, r, a),
        q = polar(tx, y, tz, r, b)
      quad(p, q, polar(tx, y + 0.23, tz, next, b), polar(tx, y + 0.23, tz, next, a), pick(roof))
      quad(p, q, polar(tx, y - 0.065, tz, r, b), polar(tx, y - 0.065, tz, r, a), 0x963d2f)
    }
  }
  taper(tx, 6.58, tz, 0.12, 0.035, 0.96, timber)
  crown(tx, 7.56, tz, 0.09, 0.12, 0xffbf49)
  for (let i = 0; i < 16; i++) {
    for (const [u, v] of [
      [0, 0],
      [0, 1],
      [1, 1],
      [0, 0],
      [1, 1],
      [1, 0],
    ]) {
      const t = (i + u) / 16
      vertex(
        [tx + t * 1.24, 7.47 - 0.15 * t - 0.4 * v * (1 - t * 0.9), tz + 0.11 * sin(t * 7)],
        0x408f91,
        Math.round(t * 255),
      )
    }
  }

  // Curved garden wall with limestone coping and a break for the path.
  for (let row = 0; row < 4; row++)
    for (let i = -24; i <= 24; i++) {
      const a = (i + 0.5 * (row % 2)) * 0.145
      if (abs(a - 0.27) < 0.26 || abs(a) > PI) continue
      const [x, _, z] = polar(0, 0, -0.52, 3.65, a)
      block(
        x,
        ground(x, z) + row * 0.22 + 0.035,
        z,
        0.54,
        row === 3 ? 0.15 : 0.23,
        row === 3 ? 0.55 : 0.41,
        a,
        row === 3 ? 0xffe1ac : pick(stone),
      )
    }

  function tree(x: number, z: number, size: number, palette: number[]) {
    const y = ground(x, z)
    taper(x, y - 0.15, z, size * 0.19, size * 0.07, size * 2.4, 0x80503b, 8)
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        t = i / 22
      const r = size * (0.34 + random() * 0.34)
      const [px, py, pz] = polar(x, y + size * (1.86 + t * 1.46), z, size * (1 - t * 0.74), a)
      crown(px, py, pz, r, r * 1.14, pick(palette))
    }
  }
  const oak = [0x7ca64c, 0x97bc50, 0xb4c94f, 0x91b74b, 0x679547]
  const blossom = [0xf9a697, 0xffbba7, 0xffceb8, 0xf6a392]
  tree(-3.17, 0.35, 0.87, oak)
  tree(3.03, -1.8, 1.24, blossom)
  tree(-3.55, -6.4, 1.08, oak)
  for (let i = 0; i < 24; i++) tree(random() * 12 - 6, -8 - random() * 11, 0.54 + random() * 0.68, oak)
  for (let i = 0; i < 140; i++) {
    const x = random() * 11 - 5.5,
      z = random() * 17 - 7
    if ((abs(x) < 2.9 && z > -4) || abs(x - trail(z)) < 1) continue
    const r = random() * 0.47 + 0.23
    crown(x, ground(x, z) + 0.18, z, r, r * 0.84, pick(oak))
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 46; i++) {
      const z = 9 + random() * 8
      const x = side * (2.65 + random() * 2.4)
      const r = 0.32 + random() * 0.58
      crown(x, ground(x, z) + r * 0.42, z, r, r, pick(oak))
    }
  for (let i = 0; i < 15000; i++) {
    const x = random() * 11 - 5.5,
      z = random() * 23 - 6,
      y = ground(x, z)
    if (z > 0 && abs(x - trail(z)) < 0.47) {
      if (random() < 0.055) crown(x, y + 0.008, z, 0.05 + random() * 0.09, 0.03, 0xf3d49d, 5)
      continue
    }
    const h = 0.1 + random() * 0.17
    const color = pick([0x94b951, 0xc9da66, 0xbad556, 0x8daa42])
    for (const side of [-1, 1, 0]) {
      vertex([x, side ? y - 0.03 : y + h, z], color, side ? 0 : 85)
      foliage[foliage.length - 4] = side * 127
      foliage[foliage.length - 3] = side ? 0 : 127
      foliage[foliage.length - 1] = -127
    }
    if (random() < 0.042)
      crown(x, y + h, z, 0.062, 0.057, pick([0xfff8d5, 0xffc443, 0xfff6df, 0xf38b65]), 5)
  }
  // Coarse distant tree belt fills the backdrop when circling the tower.
  for (let i = 0; i < 46; i++) {
    const angle = i * 2.4,
      r = 10 + random() * 9
    const x = sin(angle) * r,
      z = cos(angle) * r
    if (abs(x) < 5.5 || abs(z) > 19) continue
    const y = ground(x, z)
    taper(x, y - 0.4, z, 0.18, 0.09, 2.35, 0x80503b, 6)
    for (let j = 0; j < 4; j++)
      crown(x + sin(j * 2) * 0.63, y + 1.9 + j * 0.36, z + cos(j * 2) * 0.6, 1, 1.35, pick(oak))
  }
  return {
    foliage: new Int8Array(foliage),
    position: new Float32Array(positions),
    tint: new Uint8Array(tints),
  }
}
