import { Camera, Geometry, Mesh, Program, Renderer, RenderTarget, Triangle } from 'ogl'
import { garden } from './garden'
import { sceneTarget } from './sampling'
import grassVertex from './grass.vert?raw'
import { brushes } from './brushes'
import leafVertex from './leaves.vert?raw'
import lens from './lens.frag?raw'
import sky from './sky.frag?raw'
import { gardenOrbit, focusDistance } from './orbit'
import vertex from './garden.vert?raw'
import fragment from './garden.frag?raw'

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new Renderer({ canvas, antialias: false })
  const { gl } = renderer
  const { position, tint, foliage, cards, blades } = garden()
  const geometry = new Geometry(gl, {
    position: { size: 3, data: position },
    foliage: { size: 4, data: foliage, normalized: true, type: gl.BYTE },
    tint: { size: 4, data: tint, normalized: true, type: gl.UNSIGNED_BYTE },
  })
  const camera = new Camera(gl, { near: 0.4, far: 65 })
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
    sunset = { value: 0 },
    focus = { value: focusDistance }
  const common = {
    time,
    sunset,
    focus,
    lightMatrix: { value: light.projectionViewMatrix },
    shadowMap: { value: target.texture },
  }
  const program = new Program(gl, { vertex, fragment, cullFace: false, uniforms: { ...common } })
  scene.program = program

  const atlas = brushes(gl)
  const define = (source: string, name: string) =>
    source.replace('#version 300 es', '#version 300 es\n#define ' + name)
  const sampling = sceneTarget(renderer)
  const coverageAA = { value: false }
  const leafProgram = new Program(gl, {
    vertex: leafVertex,
    fragment: define(fragment, 'CUTOUT'),
    cullFace: false,
    uniforms: { ...common, coverageAA, brushes: { value: atlas } },
  })
  // Share one interleaved buffer per vegetation layer. Each record is three vec4s.
  function instances(data: Float32Array, names: [string, string, string], quad: boolean) {
    const mesh = new Geometry(gl, {
      position: {
        size: 2,
        data: quad ? new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]) : new Float32Array([-1, 0, 1, 0, 0, 1]),
      },
      [names[0]]: { size: 4, data, stride: 48, instanced: 1 },
    })
    if (quad) mesh.addAttribute('index', { data: new Uint16Array([0, 1, 2, 0, 2, 3]) })
    for (let i = 1; i < names.length; i++) {
      mesh.addAttribute(names[i], {
        size: 4,
        data,
        stride: 48,
        offset: i * 16,
        instanced: 1,
        buffer: mesh.attributes[names[0]].buffer,
      })
    }
    return mesh
  }
  const cardGeometry = instances(cards, ['centerWidth', 'normalHeight', 'pigment'], true)
  const leaves = new Mesh(gl, {
    geometry: cardGeometry,
    program: leafProgram,
    frustumCulled: false,
    renderOrder: 1,
  })
  leaves.setParent(scene)
  leaves.onBeforeRender(() => {
    if (coverageAA.value) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
  })
  leaves.onAfterRender(() => gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE))

  const grassProgram = new Program(gl, {
    vertex: grassVertex,
    fragment: define(fragment, 'GRASS'),
    cullFace: false,
    uniforms: { ...common },
  })
  const grassGeometry = instances(blades, ['rootHeight', 'widthLean', 'pigment'], false)
  const grass = new Mesh(gl, {
    geometry: grassGeometry,
    program: grassProgram,
    frustumCulled: false,
    renderOrder: 2,
  })
  grass.setParent(scene)

  const screenGeometry = new Triangle(gl)
  const screenVertex = `#version 300 es
    in vec2 position;
    out vec2 screen;
    void main(){screen=position*.5+.5;gl_Position=vec4(position,1.,1.);}`
  const color = sampling.resolved
  const soft = new RenderTarget(gl, { width: 1, height: 1, depth: false })
  function fullscreen(fragment: string, uniforms: Record<string, { value: unknown }>) {
    const program = new Program(gl, {
      vertex: screenVertex,
      fragment,
      uniforms,
      depthTest: false,
      depthWrite: false,
    })
    return new Mesh(gl, { geometry: screenGeometry, program, frustumCulled: false })
  }
  const backdrop = fullscreen(sky, { sunset })
  backdrop.renderOrder = -1
  backdrop.setParent(scene)
  const lensInputs = {
    source: { value: color.texture },
    depthMap: { value: color.depthTexture },
    focus,
    planes: { value: [camera.near, camera.far] },
  }
  const blur = fullscreen(lens, { ...lensInputs })
  const composite = fullscreen(define(lens, 'COMPOSITE'), {
    ...lensInputs,
    soft: { value: soft.texture },
  })
  const trace = new URLSearchParams(location.search).has('stats')
  let draws = 0,
    ready = false
  if (trace)
    for (const mesh of [scene, leaves, grass, backdrop, blur, composite])
      mesh.onBeforeRender(() => {
        draws++
      })
  let frames = 0,
    start = performance.now()
  function draw() {
    if (!ready) return
    focus.value = orbit.update()
    draws = 0
    renderer.render({ scene, camera, target: sampling.output })
    sampling.resolve()
    renderer.render({ scene: blur, target: soft })
    renderer.render({ scene: composite })
    if (trace && ++frames === 120) {
      console.table({
        fps: 120000 / (performance.now() - start),
        triangles: position.length / 9 + cards.length / 6 + blades.length / 12 + 3,
        samples: sampling.samples,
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
      sampling.resize(canvas.width, canvas.height)
      coverageAA.value = sampling.samples > 1
      soft.setSize(Math.ceil(canvas.width / 2), Math.ceil(canvas.height / 2))
      const halfHeight = Math.max(7.2, (3.75 * height) / width)
      camera.perspective({
        aspect: width / height,
        fov: (360 * Math.atan(halfHeight / focusDistance)) / Math.PI,
      })
      ready = true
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
      sampling.dispose()
      grassProgram.remove()
      grassGeometry.remove()
      cardGeometry.remove()
      screenGeometry.remove()
      leafProgram.remove()
      for (const mesh of [backdrop, blur, composite]) mesh.program.remove()
      gl.deleteTexture(atlas.texture)
      for (const pass of [target, soft]) {
        gl.deleteTexture(pass.texture.texture)
        if (pass.depthBuffer) gl.deleteRenderbuffer(pass.depthBuffer)
        gl.deleteFramebuffer(pass.buffer)
      }
    },
  }
}
