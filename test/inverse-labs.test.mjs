import { test } from 'node:test'
import assert from 'node:assert/strict'
import { experiment, gain } from '../models/fredholm.mjs'
import { solve } from '../models/regularisation.mjs'

function close(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' ≠ ' + expected)
}

test('Fredholm output agrees with direct integration of a wrapped Gaussian', () => {
  const N = 512
  for (const [width, k] of [[1, 12], [6, 6], [10, 1], [10, 12]]) {
    const result = experiment(width, k)
    const s = width / 100
    for (const x of [0, 0.13, 0.48, 0.99]) {
      let ref = 0, altered = 0
      for (let j = 0; j < N; j++) {
        const centre = (j + 0.5) / N
        const v = result.at(centre)
        for (let image = -2; image <= 2; image++) {
          const z = (x - centre + image) / s
          const psi = Math.exp(-z * z / 2) / (N * Math.sqrt(2 * Math.PI) * s)
          ref += psi * v.ref
          altered += psi * v.weight
        }
      }
      close(result.at(x).out, ref)
      close(result.at(x).output, altered)
    }
  }
})

test('width suppresses fine detail without creating an exact null mode', () => {
  for (const width of [1, 6, 10]) {
    close(gain(0, width), 1)
    for (let k = 1; k <= 12; k++) {
      const r = experiment(width, k)
      assert.ok(r.response > 0 && r.response < gain(k - 1, width))
      close(r.at(0).weight - r.at(0).ref, 0.6)
      close(r.at(0).output - r.at(0).out, r.peaks.output)
    }
  }
  assert.ok(experiment(10, 6).peaks.output < 0.0005)
  assert.ok(experiment(10, 1).peaks.output > 0.49)
})

// Assemble the blur independently in sample space using its cosine kernel.
const grid = Array.from({ length: 25 }, (_, j) => j / 25)
function blur(values) {
  return grid.map(x => values.reduce((sum, u, j) => {
    let kernel = 1
    for (let k = 1; k <= 12; k++) {
      kernel += 2 * gain(k, 5) * Math.cos(2 * Math.PI * k * (x - grid[j]))
    }
    return sum + u * kernel / 25
  }, 0))
}
const diff = (a, b) => a.map((v, j) => v - b[j])
const norm = a => Math.hypot(...a)

test('Tikhonov satisfies its normal equation and reports independent relative errors', () => {
  for (const [strength, noise] of [[0, 3], [6, 3], [17, 0], [100, 10]]) {
    const r = solve(strength, noise)
    const original = grid.map(r.at)
    const clean = blur(original)
    close(norm(diff(r.data, clean)) / norm(clean), noise / 100)
    for (const method of [r.soft, r.hard]) {
      const fit = blur(method.values)
      close(method.error, norm(diff(method.values, original)) / norm(original))
      close(method.residual, norm(diff(fit, r.data)) / norm(r.data))
    }
    const normal = blur(diff(r.data, blur(r.soft.values)))
    normal.forEach((v, i) => close(v, (strength / 100) ** 2 * r.soft.values[i]))
  }
})

test('truncated SVD preserves the measured modes above threshold and discards the rest', () => {
  const r = solve(6, 3)
  const fit = blur(r.hard.values)
  assert.ok(gain(7, 5) > 0.06 && gain(8, 5) < 0.06)
  for (let k = 0; k <= 12; k++) {
    for (const fn of [Math.sin, Math.cos]) {
      const component = data => data.reduce((sum, v, j) => sum + v * fn(2 * Math.PI * k * grid[j]), 0)
      close(component(fit), k <= 7 ? component(r.data) : 0)
    }
  }
})

test('a modest penalty improves the noisy answer despite a worse fit', () => {
  for (const name of ['soft', 'hard']) {
    const unfiltered = solve(0, 3)[name]
    const moderate = solve(6, 3)[name]
    close(solve(0, 0)[name].error, 0)
    close(unfiltered.residual, 0)
    assert.ok(unfiltered.error > 7)
    assert.ok(moderate.residual > 0.01 && moderate.error < 0.15)
    assert.ok(solve(80, 3)[name].error > 0.5)
  }
  const flat = solve(100, 3).hard.values
  flat.forEach(v => close(v, flat[0]))
})
