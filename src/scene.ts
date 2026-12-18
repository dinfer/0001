import { Mesh, Program, Renderer, Triangle, Vec2 } from 'ogl'
import fragment from './planet.frag?raw'

export function createScene(canvas: HTMLCanvasElement) {
  const renderer = new Renderer({ canvas, depth: false })
  const { gl } = renderer
  const uniforms = {
    resolution: { value: new Vec2() },
    time: { value: 0 },
  }
  const program = new Program(gl, {
    vertex: 'attribute vec2 position; void main(){ gl_Position = vec4(position, 0., 1.); }',
    fragment,
    uniforms,
  })
  const geometry = new Triangle(gl)
  const scene = new Mesh(gl, { geometry, program })
  const observer = new ResizeObserver(([{ contentRect }]) => {
    renderer.dpr = Math.min(devicePixelRatio, 2)
    renderer.setSize(contentRect.width, contentRect.height)
    uniforms.resolution.value.set(canvas.width, canvas.height)
    renderer.render({ scene })
  })
  observer.observe(canvas.parentElement!)

  let frame = 0
  let previous = performance.now()
  function tick(now: number) {
    uniforms.time.value += Math.min(0.1, (now - previous) / 1000)
    previous = now
    renderer.render({ scene })
    frame = requestAnimationFrame(tick)
  }
  return {
    setPaused(paused: boolean) {
      cancelAnimationFrame(frame)
      if (!paused) {
        previous = performance.now()
        frame = requestAnimationFrame(tick)
      }
    },
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      geometry.remove()
      program.remove()
    },
  }
}
