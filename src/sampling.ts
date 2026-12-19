import { RenderTarget, type Renderer } from 'ogl'

// The lens needs single-sample color and depth textures. Render multisampled
// geometry into renderbuffers, then resolve both before the lens passes.
export function sceneTarget(renderer: Renderer) {
  const gl = renderer.gl as WebGL2RenderingContext & typeof renderer.gl
  const resolved = new RenderTarget(gl, {
    width: 1,
    height: 1,
    depthTexture: true,
    internalFormat: gl.RGBA8,
  })
  resolved.depthTexture.internalFormat = gl.DEPTH_COMPONENT24
  const supported = (format: number): Int32Array =>
    gl.getInternalformatParameter(gl.RENDERBUFFER, format, gl.SAMPLES)
  const colors = supported(gl.RGBA8),
    depths = supported(gl.DEPTH_COMPONENT24)
  const samples = [4, 2].find((n) => colors.includes(n) && depths.includes(n)) ?? 0
  const ms = new RenderTarget(gl, { width: 1, height: 1, color: 0, depth: false })
  ms.depth = true
  const colorBuffer = gl.createRenderbuffer()
  const depthBuffer = gl.createRenderbuffer()
  let active = false
  return {
    resolved,
    get output() {
      return active ? ms : resolved
    },
    get samples() {
      return active ? samples : 1
    },
    resize(w: number, h: number) {
      resolved.setSize(w, h)
      if (!samples) return
      ms.width = w
      ms.height = h
      renderer.bindFramebuffer(ms)
      function attach(buffer: WebGLRenderbuffer, format: number, slot: number) {
        gl.bindRenderbuffer(gl.RENDERBUFFER, buffer)
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h)
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, slot, gl.RENDERBUFFER, buffer)
      }
      attach(colorBuffer, gl.RGBA8, gl.COLOR_ATTACHMENT0)
      attach(depthBuffer, gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT)
      active = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
      renderer.bindFramebuffer()
    },
    resolve() {
      if (!active) return
      const { width: w, height: h } = ms
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms.buffer)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, resolved.buffer)
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST)
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT])
      renderer.bindFramebuffer()
    },
    dispose() {
      gl.deleteRenderbuffer(colorBuffer)
      gl.deleteRenderbuffer(depthBuffer)
      gl.deleteFramebuffer(ms.buffer)
      gl.deleteTexture(resolved.depthTexture.texture)
      gl.deleteTexture(resolved.texture.texture)
      gl.deleteFramebuffer(resolved.buffer)
    },
  }
}
