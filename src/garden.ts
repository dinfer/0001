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

// Solid geometry and an instanced layer of cutout foliage share a fixed layout.
export function garden(seed = 37) {
  const cards: number[] = [],
    blades: number[] = []
  let details = 57
  const variation = () => (details = (Math.imul(details, 1664525) + 1013904223) >>> 0) / 4294967296
  // Each card has a center, width, normal, height, tint and atlas cell.
  function card(x: number, y: number, z: number, w: number, h: number, n: Point, color: number) {
    cards.push(
      x,
      y,
      z,
      w,
      ...n,
      h,
      (color >> 16) / 255,
      ((color >> 8) & 255) / 255,
      (color & 255) / 255,
      Math.floor(variation() * 4),
    )
  }
  const positions: number[] = [],
    tints: number[] = [],
    foliage: number[] = []
  // Signed bytes: smooth canopy normal or face coordinates, plus a material tag.
  let canopy: Point | undefined
  let surface = 0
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
    } else foliage.push(0, 0, 0, surface)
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
    // Chamfer the exposed upper edge of masonry, keeping wood trim square.
    const bevel = color >> 16 > 175 ? Math.min(0.024, h * 0.18, d * 0.16, w * 0.16) : 0
    const ring = (v: number, inset: number) => {
      const u = 1 - (2 * inset) / w,
        t = 1 - (2 * inset) / d
      return [p(-u, v, -t), p(u, v, -t), p(u, v, t), p(-u, v, t)]
    }
    const base = ring(-1, 0),
      rim = ring(1 - (2 * bevel) / h, 0),
      cap = ring(1, bevel)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const from = foliage.length
      quad(base[i], base[j], rim[j], rim[i], color)
      if (bevel) {
        // Interpolate face coordinates for a fine mortar line.
        for (let k = 0; k < 6; k++) {
          foliage[from + 4 * k] = [0, 1, 1, 0, 1, 0][k] * 127
          foliage[from + 4 * k + 1] = [0, 0, 1, 0, 1, 1][k] * 127
          foliage[from + 4 * k + 3] = 32
        }
        quad(rim[i], rim[j], cap[j], cap[i], color)
      }
    }
    quad(cap[0], cap[1], cap[2], cap[3], color)
    quad(base[0], base[1], base[2], base[3], color)
  }
  function crown(x: number, y: number, z: number, r: number, h: number, color: number, n = 7) {
    if (r < 0.15) {
      // Tiny flower heads and pebbles only need one equatorial ring.
      const top: Point = [x, y + h, z],
        bottom: Point = [x, y - h, z]
      for (let i = 0; i < 4; i++) {
        const a = polar(x, y, z, r, (i * PI) / 2),
          b = polar(x, y, z, r, ((i + 1) * PI) / 2)
        tri(a, b, top, color)
        tri(b, a, bottom, color)
      }
      return
    }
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
    if (canopy && Math.abs(x) < 8 && Math.abs(z) < 12) {
      // Seed leaf clusters around the crown, with normals shared by the whole mass.
      for (let i = 0; i < Math.ceil((Math.abs(z) < 5 ? 156 : 28) * r * r); i++) {
        const a = i * 2.39996,
          v = variation() * 2 - 1,
          span = Math.sqrt(1 - v * v)
        const n: Point = [sin(a) * span, v, cos(a) * span]
        const size = 0.32 + variation() * 0.17
        card(x + r * n[0] * 1.04, y + h * v, z + r * n[2] * 1.04, size, size, n, color)
      }
    }
    canopy = undefined
  }

  surface = -32
  const meadow = [0x93ae56, 0x91ad54, 0x94ae55, 0x92ad54]
  const earth = [0xe4be87, 0xeac993, 0xe6bf89]
  // Bend the grid with the trail so its edges follow the curve continuously.
  function land(u: number, z: number): Point {
    const shoulder = Math.max(0, Math.min(1, (6 - abs(u)) / 5))
    const x = u + shoulder * trail(max(0, z)) + 0.05 * sin(z * 8 + u * 5)
    return [x, ground(x, z), z]
  }
  // The peripheral strips share boundary vertices and grow coarser beyond the courtyard.
  function strip(a: number, b: number, central: boolean) {
    for (let z = -26; z < 26;) {
      const outer = z < -22 || z >= 22
      const next = z + (outer ? 2 : z < -6 || z >= 10 ? 1 : 0.5)
      const palette = z > 0 && abs((a + b) / 2) < 0.6 ? earth : meadow
      const color = central && !outer ? pick(palette) : palette[0]
      quad(land(a, z), land(b, z), land(b, next), land(a, next), color)
      z = next
    }
  }
  for (let i = -24; i < 24; i++) strip(i / 4, (i + 1) / 4, true)
  for (const side of [-1, 1]) for (let i = 6; i < 26; i += 2) strip(i * side, (i + 2) * side, false)

  surface = 0
  const stone = [0xefd9b5, 0xe7d1b1, 0xf0ddbb, 0xedd7b3, 0xe7cda6]
  const roof = [0xb75938, 0xae5034, 0xc56a49, 0xbc5f43, 0xb35338]
  const timber = 0x744434
  const tx = towerX,
    tz = towerZ
  // A continuous shell with two spans per brick. Shared positions close
  // the joints, the fragment shader rounds only the edges of each course.
  function masonry(
    cx: number,
    cz: number,
    r: number,
    top: number,
    base: number,
    height: number,
    start: number,
    end: number,
    count: number,
    tag: 48 | 64,
  ) {
    for (let i = 0; i < count; i++) {
      const point = (j: number, upper: boolean): Point => {
        const a = start + ((end - start) * j) / count
        const p = polar(cx, base + (upper ? height : 0), cz, upper ? top : r, a)
        if (tag !== 48) p[1] += ground(p[0], p[2])
        return p
      }
      const first = foliage.length
      quad(point(i, false), point(i + 1, false), point(i + 1, true), point(i, true), 0xedd7b3)
      for (let k = 0; k < 6; k++) {
        foliage[first + k * 4] = ((i % 2) + [0, 1, 1, 0, 1, 0][k]) * 63
        foliage[first + k * 4 + 1] = [0, 0, 1, 0, 1, 1][k] * 126
        foliage[first + k * 4 + 3] = tag
      }
    }
  }
  masonry(tx, tz, 1.55, 1.46, -0.1, 4.26, 0, tau, 48, 48)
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
      for (const side of [-1, 1]) {
        piece(side * (w * 0.5 + 0.26), spring * 0.48, -0.04, 0.2, spring, 0.075, 0x4c8179)
        for (const y of [0.1, spring - 0.1])
          piece(side * (w * 0.5 + 0.26), y, 0.01, 0.22, 0.052, 0.05, 0x38655e)
      }
      piece(0, h / 2, 0.08, 0.035, h, 0.03, 0xc99864)
      piece(0, h * 0.54, 0.08, w, 0.04, 0.03, 0xc99864)
    }
    piece(0, 0, 0.06, w + 0.4, 0.115, 0.42, 0xf9e1ba)
  }
  arch(0.35, 0.03, 1, 1.94, true)
  arch(-0.8, 0.91, 0.38, 0.88)
  for (const a of [-1.18, -0.21, 0.76, 1.73]) arch(a, 2.76, 0.42, 0.91)
  taper(tx, 4.12, tz, 1.87, 1.87, 0.16, timber, 48)
  // Timber corbels cast little scalloped shadows under the eave.
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    block(...polar(tx, 4.02, tz, 1.6, a), 0.105, 0.22, 0.42, a, timber)
  }
  // Shingle courses overlap, with a slightly flared eave.
  for (let i = 0; i < 13; i++) {
    const r = 1.97 * Math.pow(1 - i / 13, 1.27)
    const next = 1.97 * Math.pow(1 - (i + 1) / 13, 1.27)
    const n = Math.ceil(9 + r * 21)
    taper(tx, 4.19 + i * 0.19, tz, r * 0.98, next * 0.98, 0.2, 0x7d3b32, n)
    for (let j = 0; j < n; j++) {
      const a = (tau * (j + i * 0.5)) / n,
        b = a + tau / n,
        y = 4.24 + i * 0.19
      const lower = y + variation() * 0.027
      const p = polar(tx, lower, tz, r + 0.045, a + 0.002),
        q = polar(tx, lower, tz, r + 0.045, b - 0.002)
      const u = polar(tx, y + 0.21, tz, next + 0.005, b),
        v = polar(tx, y + 0.21, tz, next + 0.005, a)
      const l = polar(tx, lower - 0.042, tz, r + 0.04, a),
        m = polar(tx, lower - 0.042, tz, r + 0.04, b)
      quad(p, q, u, v, pick(roof))
      quad(p, q, m, l, 0x823c2a)
      tri(q, m, u, 0x873d2d)
      tri(p, l, v, 0x873d2d)
    }
  }
  // Bronze finial and sandstone doorstep.
  taper(tx, 6.55, tz, 0.19, 0.09, 0.28, 0xb88949)
  for (let i = 0; i < 3; i++)
    block(
      -0.02 + i * 0.1,
      0.036 - i * 0.024,
      1.05 + i * 0.32,
      1.42 + i * 0.12,
      0.105,
      0.37,
      0.31,
      0xdec9a4,
    )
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

  // The cap, inner and outer wall use the same arc subdivisions.
  const start = 0.58,
    end = tau - 0.05,
    spans = 80
  for (const r of [3.44, 3.86]) masonry(0, -0.52, r, r, -0.14, 0.76, start, end, spans, 64)
  function wallPoint(i: number, r: number, h: number): Point {
    const p = polar(0, 0, -0.52, r, start + ((end - start) * i) / spans)
    p[1] = ground(p[0], p[2]) + h
    return p
  }
  for (let i = 0; i < spans; i++) {
    const capColor = stone[Math.floor(i / 2) % stone.length]
    for (const r of [3.38, 3.92]) {
      quad(
        wallPoint(i, r, 0.56),
        wallPoint(i + 1, r, 0.56),
        wallPoint(i + 1, r, 0.73),
        wallPoint(i, r, 0.73),
        capColor,
      )
      const inner = r < 3.65 ? 3.44 : 3.86
      quad(
        wallPoint(i, r, 0.56),
        wallPoint(i + 1, r, 0.56),
        wallPoint(i + 1, inner, 0.56),
        wallPoint(i, inner, 0.56),
        capColor,
      )
    }
    quad(
      wallPoint(i, 3.38, 0.73),
      wallPoint(i + 1, 3.38, 0.73),
      wallPoint(i + 1, 3.92, 0.73),
      wallPoint(i, 3.92, 0.73),
      capColor,
    )
  }
  for (const i of [0, spans]) {
    quad(
      wallPoint(i, 3.44, -0.14),
      wallPoint(i, 3.86, -0.14),
      wallPoint(i, 3.86, 0.62),
      wallPoint(i, 3.44, 0.62),
      stone[0],
    )
    quad(
      wallPoint(i, 3.38, 0.56),
      wallPoint(i, 3.92, 0.56),
      wallPoint(i, 3.92, 0.73),
      wallPoint(i, 3.38, 0.73),
      stone[0],
    )
  }

  function tree(x: number, z: number, size: number, palette: number[]) {
    const y = ground(x, z)
    taper(x, y - 0.15, z, size * 0.19, size * 0.07, size * 2.4, 0x80503b, 8)
    const clusters = z < -7 ? 10 : 22
    for (let i = 0; i < clusters; i++) {
      const a = i * 2.4,
        t = i / clusters
      const r = size * (0.34 + random() * 0.34)
      const [px, py, pz] = polar(x, y + size * (1.86 + t * 1.46), z, size * (1 - t * 0.74), a)
      crown(px, py, pz, r, r * 1.14, pick(palette))
    }
  }
  const oak = [0x84ac53, 0x8fad56, 0xa6be65, 0x91b65c, 0x84a653]
  const blossom = [0xf29e97, 0xffbca9, 0xf8baa7, 0xf5a596]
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
  // One rooted triangle per blade. Orientation, lean and wind are independent of the camera.
  for (let i = 0; i < 15000; i++) {
    const x = random() * 11 - 5.5,
      z = random() * 23 - 6,
      y = ground(x, z)
    if (z > 0 && abs(x - trail(z)) < 0.42 + variation() * 0.13) {
      if (random() < 0.055) crown(x, y + 0.008, z, 0.05 + random() * 0.09, 0.03, 0xf3d49d, 5)
      continue
    }
    const h = 0.18 + random() * 0.22
    const color = pick([0xa2c254, 0xc3d96c, 0xc1d364, 0x9fbc55])
    const distance = hypot(x, z)
    const wallDistance = abs(hypot(x, z + 0.52) - 3.65)
    const grassScale = Math.min(1, (5.55 - abs(x)) * 0.85, (6.1 + z) * 0.8, (10.8 - distance) * 0.34)
    if (grassScale > 0.15 && wallDistance > 0.21 && hypot(x - tx, z - tz) > 1.6) {
      const nearby = distance < 7
      for (let j = 0; j < (nearby ? 5 : 2); j++) {
        const a = ((j + variation()) * tau) / 5
        const bx = x + 0.11 * sin(a),
          bz = z + 0.11 * cos(a)
        if (bz > 0 && abs(bx - trail(bz)) < 0.43) continue
        const width = (0.025 + variation() * 0.025) * (nearby ? 1 : 1.45)
        const twist = a + variation() * 2
        blades.push(
          bx,
          ground(bx, bz) - 0.024,
          bz,
          h * grassScale * (0.58 + variation() * 0.43),
          width * sin(twist),
          width * cos(twist),
          0.105 * sin(a),
          0.105 * cos(a),
          (color >> 16) / 255,
          ((color >> 8) & 255) / 255,
          (color & 255) / 255,
          variation(),
        )
      }
    }
    if (random() < 0.018)
      crown(x, y + h * 0.6, z, 0.052, 0.032, pick([0xfff8d5, 0xffc443, 0xfff6df, 0xf38b65]), 4)
  }
  // Flowering spires in small groups at the wall and along the path.
  for (const [cx, cz] of [
    [-1.8, 3.1],
    [2.6, 2.6],
    [-1.4, 1.3],
    [0.9, 1.4],
    [-0.2, 5.5],
    [2.2, 6.3],
    [-2.7, 7.7],
  ]) {
    for (let i = 0; i < 12; i++) {
      const x = cx + variation() * 0.9 - 0.45,
        z = cz + variation() * 0.48 - 0.24,
        y = ground(x, z)
      const h = 0.29 + variation() * 0.58
      taper(x, y, z, 0.014, 0.007, h, 0x618146, 4)
      for (let k = 0; k < 5; k++) {
        const r = 0.065 - k * 0.009
        crown(
          x + 0.028 * sin(k * 2),
          y + h * (0.54 + 0.11 * k),
          z + 0.028 * cos(k * 2),
          r,
          0.066,
          k > 2 ? 0xe8bbf2 : 0x995cbc,
          4,
        )
      }
    }
  }
  // Paired lanterns at the garden entrance.
  for (const a of [-0.073, 0.583]) {
    const [x, , z] = polar(0, 0, -0.52, 3.65, a)
    const y = ground(x, z)
    block(x, y + 0.45, z, 0.5, 1.04, 0.53, a, 0xdec29a)
    block(x, y + 1.0, z, 0.61, 0.13, 0.62, a, 0xffe1ac)
    taper(x, y + 1.07, z, 0.19, 0.14, 0.09, 0x624231, 6)
    taper(x, y + 1.16, z, 0.107, 0.14, 0.23, 0xffcb62, 6)
    taper(x, y + 1.39, z, 0.21, 0.04, 0.17, 0x784638, 6)
    crown(x, y + 1.59, z, 0.045, 0.068, 0xdeac50, 5)
  }
  // Ivy follows the curved stonework rather than the screen.
  for (let i = 0; i < 340; i++) {
    const h = variation() * 3.9
    const a = -0.51 + 0.19 * sin(2 * h) + 0.55 * (variation() - 0.5) * (1.1 - h / 4.2)
    const [x, y, z] = polar(tx, h, tz, 1.62 - h * 0.02, a)
    card(x, y, z, 0.23, 0.24, [sin(a), 0.25, cos(a)], pick(oak))
  }
  // White flowers amongst the trailing ivy.
  for (let i = 0; i < 45; i++) {
    const h = 0.55 + variation() * 2.8
    const a = -0.51 + 0.19 * sin(2 * h) + 0.4 * (variation() - 0.5) * (1.1 - h / 4.2)
    crown(...polar(tx, h, tz, 1.72 - h * 0.02, a), 0.035, 0.034, 0xfff3d6, 4)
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
    cards: new Float32Array(cards),
    blades: new Float32Array(blades),
    foliage: new Int8Array(foliage),
    position: new Float32Array(positions),
    tint: new Uint8Array(tints),
  }
}
