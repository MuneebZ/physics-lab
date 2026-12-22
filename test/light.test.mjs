import test from 'node:test'
import assert from 'node:assert/strict'
import { kept, photons } from '../models/fluorescence.mjs'

test('an ideal delayed gate keeps the exponential tail', () => {
  for (const tau of [.4, 1.8, 3]) {
    assert.equal(kept(0, tau), 1)
    assert.equal(kept(tau, tau), Math.exp(-1))
    assert.ok(kept(1, tau) > kept(2, tau))
  }
  assert.equal(kept(1, .4).toFixed(3), '0.082')
  assert.equal(kept(1, 1.8).toFixed(3), '0.574')
})

test('seeded photon counts track the analytical tail across gate settings', () => {
  for (const [seed, outer] of [[1639, false], [8703, true]]) {
    const { delay } = photons(seed, outer)
    assert.deepEqual(delay, photons(seed, outer).delay)
    for (const gate of [0, .1, 1, 2, 3]) {
      for (const tau of [.4, 1.8, 3]) {
        const observed = delay.filter(d => d * tau >= gate).length / delay.length
        assert.ok(Math.abs(observed - kept(gate, tau)) < .015)
      }
    }
  }
})
