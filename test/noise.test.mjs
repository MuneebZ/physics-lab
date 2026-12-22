import test from 'node:test'
import assert from 'node:assert/strict'
import { lab, initial, processFor, transition, sample, measure } from '../models/stochastic-heat.mjs'

function close(actual, expected, tolerance = 1e-11) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' vs ' + expected)
}

test('a mode keeps its stationary variance after a finite step', () => {
  for (const k of [1, 7, 48]) {
    const { decay, scale } = transition(k, 1, 1, .002)
    const variance = 1 / (2 * k ** 2)
    close(decay, Math.exp(-.002 * k ** 2))
    close(decay ** 2 * variance + scale ** 2, variance)
  }
})

test('ring averages zero, reconstructed heights agree with Parseval and the cutoff preserves coarse modes', () => {
  const a = initial().modes
  assert.deepEqual(a, initial().modes)
  const u = sample(a, 48), v = sample(a, 2)
  const mean = values => values.reduce((s,x) => s + x, 0) / values.length
  close(mean(u), 0)
  close(mean(u.map(x => x ** 2)), measure(a, 48, 1).height ** 2)
  close(mean(v.map((x, j) => x * (u[j] - x))), 0)
  assert.deepEqual(measure(a, 48, 0), {height:0, slope:0})
})

test('stationary ensemble has finite expected energy and linear slope variance in frequency limit', () => {
  const s = processFor(184)
  const n = 5000
  for (const limit of [1, 12, 48]) {
    let sum = 0, square = 0
    for (let i = 0; i < n; i++) {
      s.advance(1, 1, Infinity)
      const {height, slope} = measure(s.modes, limit, 1)
      sum += slope ** 2
      square += height ** 2
    }
    const coefficient = 1 / (2 * Math.PI)
    const heightPower = Array.from({length:limit}, (_,i) => coefficient / (i+1)**2).reduce((a,b) => a+b)
    close(sum / n, coefficient * limit, .04 * coefficient * limit)
    close(square / n, heightPower, .04 * heightPower)
  }
})

test('first reading reproduces locally and pausing preserves the sample through resolution changes', () => {
  const ctx = new Proxy({}, {get: () => () => {}})
  const {draw} = lab.create()
  const metric = cutoff => draw(ctx, 500, 330, {noise:1, cutoff}, 0)
  const first = metric(28)
  assert.ok(first.includes(measure(initial().modes, 28, 1).height.toFixed(3)))
  assert.notEqual(metric(1), first)
  assert.equal(metric(28), first)
})
