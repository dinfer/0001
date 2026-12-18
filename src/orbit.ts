import { Orbit, Vec3, type Camera } from 'ogl'

export const focusDistance = Math.hypot(15.5, 5.7)

export function gardenOrbit(camera: Camera, canvas: HTMLCanvasElement, invalidate: () => void) {
  const target = new Vec3(0, 1.75, 0)
  camera.position.set(0, 7.45, 15.5)
  const controls = new Orbit(camera, {
    element: canvas,
    target,
    enablePan: false,
    ease: 1,
    inertia: 0,
    rotateSpeed: 0.68,
    minPolarAngle: Math.PI / 7,
    maxPolarAngle: Math.atan2(15.5, 5.7),
    minDistance: focusDistance / 2,
    maxDistance: focusDistance,
  })

  // Keep the lens fixed, dolly towards the courtyard on pinch.
  function update() {
    controls.update()
    return controls.offset.distance()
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
