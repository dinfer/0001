import assert from 'node:assert/strict'
import test from 'node:test'
import { garden } from '../src/garden.ts'

test('garden geometry is deterministic and fits the portrait scene budget', (t) => {
  const data = garden()
  const { position, tint, foliage } = data
  assert.deepEqual(data, garden())
  assert.equal(foliage.length, tint.length)
  assert(position.every(Number.isFinite))
  assert.equal(position.length % 9, 0)
  assert.equal(tint.length, (position.length / 3) * 4)
  const triangles = position.length / 9
  assert(triangles > 0 && triangles <= 100000)
  assert(tint.some((weight, i) => i % 4 === 3 && weight > 0))
  t.diagnostic(
    `${triangles} triangles, ${position.byteLength + tint.byteLength + foliage.byteLength} bytes`,
  )
})
