import assert from 'node:assert/strict'
import test from 'node:test'
import { garden } from '../src/garden.ts'

test('garden geometry is deterministic and fits the portrait scene budget', (t) => {
  const data = garden()
  const { position, tint, foliage, cards, blades } = data
  assert.deepEqual(data, garden())
  assert.equal(foliage.length, tint.length)
  assert(position.every(Number.isFinite))
  assert.equal(position.length % 9, 0)
  assert.equal(tint.length, (position.length / 3) * 4)
  assert.equal(cards.length % 12, 0)
  assert(cards.every(Number.isFinite))
  assert.equal(blades.length % 12, 0)
  assert(blades.every(Number.isFinite))
  const triangles = position.length / 9 + cards.length / 6 + blades.length / 12 + 3
  assert(triangles > 0 && triangles <= 100000)
  assert(tint.some((weight, i) => i % 4 === 3 && weight > 0))
  t.diagnostic(
    `${triangles} triangles, ${position.byteLength + tint.byteLength + foliage.byteLength + cards.byteLength + blades.byteLength} bytes`,
  )
})
