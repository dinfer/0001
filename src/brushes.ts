import { Texture, type OGLRenderingContext } from 'ogl'

// Four blade silhouettes and four leaf clusters. The red channel stores
// relative brightness and alpha stores coverage, including the mip chain.
export function brushes(gl: OGLRenderingContext) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  let seed = 1127
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 8; i++) {
    ctx.save()
    ctx.translate(256 * (i % 4), i < 4 ? 256 : 0)
    for (let j = 0; j < (i < 4 ? 68 : 48); j++) {
      const tone = Math.floor(135 + 120 * random())
      ctx.fillStyle = `rgb(${tone},0,0)`
      ctx.beginPath()
      if (i < 4) {
        const x = 40 + random() * 176
        const h = (0.37 + random() * 0.61) * (1 - Math.abs(x - 128) * 0.004) * 247
        const bend = (i - 1.5) * 12 + random() * 45 - 22 + (x - 128) * 0.18
        ctx.moveTo(x - 2.8, 255)
        ctx.quadraticCurveTo(x, 255 - h * 0.72, x + bend, 255 - h)
        ctx.quadraticCurveTo(x + 6, 255 - h * 0.68, x + 3, 255)
      } else {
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
      }
      ctx.fill()
    }
    ctx.restore()
  }
  return new Texture(gl, { image: canvas, generateMipmaps: true, minFilter: gl.LINEAR_MIPMAP_LINEAR })
}
