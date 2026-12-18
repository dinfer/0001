import { Camera, Geometry, Mesh, Program, Renderer, RenderTarget } from 'ogl'
import { garden } from './garden'
import { gardenOrbit } from './orbit'
import vertex from './garden.vert?raw'
import fragment from './garden.frag?raw'

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new Renderer({ canvas, antialias: true })
  const { gl } = renderer
  const { position, tint, foliage } = garden()
  const geometry = new Geometry(gl, {
    position: { size: 3, data: position },
    foliage: { size: 4, data: foliage, normalized: true, type: gl.BYTE },
    tint: { size: 4, data: tint, normalized: true, type: gl.UNSIGNED_BYTE },
  })
  const camera = new Camera(gl, { near: 0.1, far: 65 })
  let frame = 0,
    paused = true
  const orbit = gardenOrbit(camera, canvas, () => {
    if (paused && !frame) frame = requestAnimationFrame(tick)
  })

  // Bake once. Two color channels store depth without a depth texture extension.
  const light = new Camera(gl, { left: -10, right: 10, top: 10, bottom: -10, near: 0.1, far: 40 })
  light.position.set(-8, 12, 6)
  light.lookAt([0, 0, 0])
  const target = new RenderTarget(gl, {
    width: 1024,
    height: 1024,
    minFilter: gl.NEAREST,
    magFilter: gl.NEAREST,
  })
  const depth = new Program(gl, {
    cullFace: false,
    vertex: `#version 300 es
      in vec3 position;
      uniform mat4 projectionMatrix, modelViewMatrix;
      void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragment: `#version 300 es
      precision highp float;
      out vec4 pixel;
      void main(){
        float d = gl_FragCoord.z * 255.0;
        pixel = vec4(floor(d)/255.0,fract(d),0.0,1.0);
      }`,
  })
  gl.clearColor(1, 1, 1, 1)
  const scene = new Mesh(gl, { geometry, program: depth, frustumCulled: false })
  renderer.render({ scene, camera: light, target })

  const time = { value: 0 },
    sunset = { value: 0 }
  const program = new Program(gl, {
    vertex,
    fragment,
    cullFace: false,
    uniforms: {
      time,
      sunset,
      lightMatrix: { value: light.projectionViewMatrix },
      shadowMap: { value: target.texture },
    },
  })
  scene.program = program
  gl.clearColor(1, 0.946, 0.79, 1)
  const trace = new URLSearchParams(location.search).has('stats')
  let draws = 0
  if (trace)
    scene.onBeforeRender(() => {
      draws++
    })
  let frames = 0,
    start = performance.now()
  function draw() {
    if (camera.type !== 'orthographic') return
    orbit.update()
    draws = 0
    renderer.render({ scene, camera })
    if (trace && ++frames === 120) {
      console.table({
        fps: 120000 / (performance.now() - start),
        triangles: position.length / 9,
        drawsPerFrame: draws,
        dpr: renderer.dpr,
        error: gl.getError(),
      })
      frames = 0
      start = performance.now()
    }
  }
  const observer = new ResizeObserver(
    ([
      {
        contentRect: { width, height },
      },
    ]) => {
      if (!width || !height) return
      renderer.dpr = Math.min(devicePixelRatio, 1.5)
      renderer.setSize(width, height)
      const halfHeight = Math.max(7.7, (4.15 * height) / width)
      const halfWidth = (halfHeight * width) / height
      camera.orthographic({ left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight })
      draw()
    },
  )
  observer.observe(canvas.parentElement!)
  let previous = performance.now()
  function tick(now: number) {
    if (!paused) time.value += Math.min(0.1, (now - previous) / 1000)
    previous = now
    draw()
    frame = paused ? 0 : requestAnimationFrame(tick)
  }
  return {
    setPaused(value: boolean) {
      paused = value
      cancelAnimationFrame(frame)
      frame = 0
      if (!paused) {
        previous = start = performance.now()
        frames = 0
        frame = requestAnimationFrame(tick)
      }
    },
    setSunset(enabled: boolean) {
      sunset.value = Number(enabled)
      draw()
    },
    dispose() {
      cancelAnimationFrame(frame)
      orbit.remove()
      observer.disconnect()
      geometry.remove()
      depth.remove()
      program.remove()
      gl.deleteTexture(target.texture.texture)
      gl.deleteRenderbuffer(target.depthBuffer)
      gl.deleteFramebuffer(target.buffer)
    },
  }
}
