import test from 'node:test'
import assert from 'node:assert/strict'
import {solve} from '../models/affleck-dine.mjs'

test('radial symmetry and fourfold symmetry lines keep charge zero', () => {
  for (const [angle, strength] of [[22,0],[0,1],[45,1],[-45,.5]]) {
    for (const {Q} of solve(angle,strength)) assert.ok(Math.abs(Q) < 1e-12)
  }
})

test('conjugate initial phases generate opposite charges', () => {
  const a = solve(22,.65), b = solve(-22,.65)
  assert.ok(a.at(-1).Q > .35)
  for (const [i, {x, y, Q}] of a.entries()) {
    assert.equal(x, b[i].x)
    assert.equal(y, -b[i].y)
    assert.ok(Math.abs(Q + b[i].Q) < 1e-12)
  }
})

test('integrated polar torque agrees with Cartesian final charge', () => {
  for (const [angle,strength] of [[22,.65],[41,1],[-9,.35]]) {
    const samples = solve(angle,strength)
    const integral = samples.reduce((sum, {t,x,y}, i) => {
      const source = (1+t/8)**1.5 * strength * Math.exp(-t/4) *
        Math.hypot(x,y)**4 * Math.sin(4*Math.atan2(y,x))
      const weight = i===0 || i===samples.length-1 ? 1 : i%2 ? 4 : 2
      return sum + weight*source
    },0) * .02/3
    assert.ok(Math.abs(integral - samples.at(-1).Q) < 1e-6)
  }
})

test('step halving preserves final charge, position and density', () => {
  for (const [angle,strength] of [[22,.65],[-37,1],[11,.3]]) {
    const a = solve(angle,strength).at(-1), b = solve(angle,strength,3600).at(-1)
    for (const key of ['Q','n','x','y']) assert.ok(Math.abs(a[key]-b[key]) < 1e-6)
  }
})

test('a late reversal can undo the first turn at full strength', () => {
  const run = solve(8,1)
  assert.ok(run[50].Q > 0)
  assert.ok(run.at(-1).Q < -.05)
})
