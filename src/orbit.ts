import { Orbit, Vec3, type Camera } from 'ogl'

export function gardenOrbit(camera: Camera, canvas: HTMLCanvasElement, invalidate: () => void) {
  const target = new Vec3(0, 1.45, 0)
  camera.position.set(0, 16.45, 26)
  const radius = camera.position.distance(target)
  const controls = new Orbit(camera, {
    element: canvas,
    target,
    enablePan: false,
    ease: 1,
    inertia: 0,
    rotateSpeed: 0.68,
    minPolarAngle: Math.PI / 7,
    maxPolarAngle: Math.atan2(26, 15),
    minDistance: radius / 2,
    maxDistance: radius,
  })

  // Orbit's dolly changes distance, which alone has no effect on orthographic scale.
  function update() {
    controls.update()
    camera.zoom = radius / controls.offset.distance()
    camera.orthographic()
  }

  // Re-anchor the remaining finger after a pinch. Orbit only clears state on touchend.
  function reanchor(event: TouchEvent) {
    if (event.touches.length !== 1) return
    const start = new Event('touchstart', { cancelable: true })
    Object.defineProperty(start, 'touches', { value: event.touches })
    canvas.dispatchEvent(start)
  }
  function drag(event: MouseEvent) {
    if (event.buttons) invalidate()
  }
  canvas.addEventListener('touchend', reanchor)
  canvas.addEventListener('touchmove', invalidate)
  canvas.addEventListener('wheel', invalidate)
  window.addEventListener('mousemove', drag)
  return {
    update,
    remove() {
      controls.remove()
      canvas.removeEventListener('touchend', reanchor)
      canvas.removeEventListener('touchmove', invalidate)
      canvas.removeEventListener('wheel', invalidate)
      window.removeEventListener('mousemove', drag)
    },
  }
}
