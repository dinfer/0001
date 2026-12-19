import { Texture, type OGLRenderingContext } from 'ogl'

// Four leaf clusters. The red channel stores
// relative brightness and alpha stores coverage, including the mip chain.
export function brushes(gl: OGLRenderingContext) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  let seed = 1127
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 4; i++) {
    ctx.save()
    ctx.translate(256 * i, 0)
    for (let j = 0; j < 48; j++) {
      const tone = Math.floor(135 + 120 * random())
      ctx.fillStyle = `rgb(${tone},0,0)`
      ctx.beginPath()
      const a = random() * 6.283,
        r = Math.sqrt(random()) * 94
      ctx.ellipse(
        128 + Math.cos(a) * r,
        128 + Math.sin(a) * r,
        9 + random() * 6,
        15 + random() * 16,
        a + random() * 2,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
    ctx.restore()
  }
  return new Texture(gl, { image: canvas, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR })
}
