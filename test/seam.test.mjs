import { ising, probability } from '../models/ising-defect.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'

test('heat bath obeys spin inversion and Boltzmann odds', () => {
  for (const h of [-2.1, 0, 1.125, 3]) {
    const p = probability(h, 2.27)
    assert.ok(Math.abs(p + probability(-h, 2.27) - 1) < 1e-12)
    assert.ok(Math.abs(p / (1 - p) - Math.exp(2 * h / 2.27)) < 1e-12)
  }
})

test('seeded checkerboard sweeps replay and seam count agrees with the lattice', () => {
  const a = ising(2.27, .2), b = ising(2.27, .2)
  a.sweep()
  b.sweep()
  assert.deepEqual(a.spin,b.spin)
  assert.ok(a.spin.every(x => Math.abs(x) === 1))
  let sum = 0
  for (let y = 0; y < 60; y++)
    sum += a.spin[96*y+47] * a.spin[96*y+48]
  assert.equal(a.alignment(),sum / 60)
})

test('the cut removes mean alignment across independent starts and reversing bonds reverses the sign', () => {
  for (const b of [-1,0,1]) {
    let sum = 0
    for (let i = 0; i < 20; i++) sum += ising(2.27, b, 9 + i * 305).alignment()
    if (b === 0) assert.ok(Math.abs(sum / 20) < .15)
    else assert.ok(b * sum / 20 > .45)
  }
})
