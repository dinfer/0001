import assert from 'node:assert/strict'
import test from 'node:test'
import { Camera } from 'ogl'
import { gardenOrbit } from '../src/orbit.ts'

test('portrait Orbit keeps the framing, handles pinch transitions and detaches', (t) => {
  globalThis.window = new EventTarget()
  globalThis.document = {}
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
  })
  const canvas = Object.assign(new EventTarget(), { clientHeight: 844 })
  const camera = new Camera(null, { left: -4.15, right: 4.15, top: 8.98, bottom: -8.98 })
  let changes = 0
  const orbit = gardenOrbit(camera, canvas, () => {
    changes++
  })
  function gesture(name, ...xs) {
    canvas.dispatchEvent(
      Object.assign(new Event(name, { cancelable: true }), {
        touches: xs.map((pageX) => ({ pageX, pageY: 120 })),
      }),
    )
    orbit.update()
  }
  orbit.update()
  assert(Math.abs(camera.position.z - 26) < 1e-5)
  const scale = camera.projectionMatrix[0]
  gesture('touchstart', 100)
  gesture('touchmove', 220)
  assert(Math.abs(camera.position.x) > 5)
  gesture('touchstart', 110, 180)
  gesture('touchmove', 40, 280)
  assert(Math.abs(camera.projectionMatrix[0] / scale - 2) < 1e-5)
  const pos = camera.position.clone()
  gesture('touchend', 40)
  gesture('touchmove', 40)
  assert(pos.distance(camera.position) < 1e-5)
  gesture('touchmove', 70)
  assert(pos.distance(camera.position) > 0.1)
  gesture('touchstart', 50, 250)
  gesture('touchmove', 145, 155)
  assert(Math.abs(camera.zoom - 1) < 1e-5)
  orbit.remove()
  const count = changes
  assert(count > 0)
  gesture('touchmove', 60)
  assert.equal(changes, count)
})
