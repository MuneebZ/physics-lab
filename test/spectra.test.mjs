import { test } from 'node:test'
import assert from 'node:assert/strict'
import { density, sample } from '../models/greens-functions.mjs'

// Independent midpoint quadrature on R via the substitution E = tan(t).
function integral(f) {
  const count = 8192
  const step = Math.PI / count
  let sum = 0
  for (let j = 0; j < count; ++j) {
    const e = Math.tan((j + 0.5) * step - Math.PI / 2)
    sum += f(e) * (1 + e * e)
  }
  return sum * step
}

test('unit spectral weight and correct Matsubara transform across the control range', () => {
  for (const split of [0, 1.8, 4]) {
    assert.ok(Math.abs(integral(e => density(e, split)) - 1) < 1e-10)
    for (const temperature of [0.02, 0.08, 1]) {
      for (const index of [0, 3, 11]) {
        const { nu, imaginary, scaled } = sample(index, temperature, split)
        const estimate = integral(e => density(e, split) * nu ** 2 / (nu ** 2 + e ** 2))
        assert.ok(Math.abs(estimate - scaled) < 1e-10)
        assert.equal(sample(-index - 1, temperature, split).imaginary, -imaginary)
        assert.ok(scaled > 0 && scaled <= sample(index, temperature, 0).scaled)
      }
    }
  }
})

test('the opening challenge is reproducible', () => {
  assert.equal(sample(11, 1, 1.8).scaled.toFixed(2), sample(11, 1, 0).scaled.toFixed(2))
  assert.ok(sample(0, 0.08, 0).scaled - sample(0, 0.08, 1.8).scaled > 0.35)
})
