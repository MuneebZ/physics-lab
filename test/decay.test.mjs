import test from 'node:test'
import assert from 'node:assert/strict'
import {hatchIndex, run, thermal} from '../models/leptogenesis.mjs'

test('the final hatch samples the last bin when its offset rounds up at wraparound', () => {
  const count = run(2,6).bins.length
  const phase = 1 - Number.EPSILON / 2
  for (const lines of [96,151,280]) {
    assert.equal(lines - 1 + phase,lines)
    assert.equal(hatchIndex(lines-1,lines,phase,count),count-1)
    assert.equal(hatchIndex(0,lines,0,count),0)
    assert.equal(hatchIndex(lines-1,lines,0,count),Math.floor((lines-1)/lines*count))
  }
})

test('thermal rates recover K₁(1), K₂(1) and the high-temperature limit', () => {
  const {eq,d,w} = thermal(1)
  const k1 = .6019072301972346, k2 = 1.6248388986351774
  assert.ok(Math.abs(eq-3/8*k2) < 1e-12)
  assert.ok(Math.abs(d-k1/k2) < 1e-12)
  assert.ok(Math.abs(w-k1/4) < 1e-12)
  assert.ok(Math.abs(thermal(.02).eq-.75) < .0001)
})

test('thermal start and zero bias or zero net reactions produce no asymmetry', () => {
  assert.equal(run(2,0).final.A,0)
  assert.equal(run(0,10).final.A,0)
})

test('backwards survival weighting agrees with forward abundance', () => {
  for (const K of [.1,1,2,5,10,20]) {
    const {bins,h,final} = run(K,10)
    assert.ok(Math.abs(bins.reduce((a,b)=>a+b.kept*h,0)-final.A)<1e-11)
    assert.ok(Math.abs(bins.reduce((a,b)=>a+b.produced*h,0)-final.produced)<1e-11)
    assert.ok(bins.every(b=> b.kept>=0 && b.kept<=b.produced && b.produced<=3.25))
    assert.ok(Math.abs(run(K,10,9592).final.A/final.A-1)<.0002)
  }
})

test('linear bias and decreasing efficiency across the thermal demonstration', () => {
  const a = run(2,6).final.A
  assert.equal(run(2,3).final.A,a/2)
  assert.ok(a > 1.323 && a < 1.325)
  assert.ok(run(.1,6).final.A>a && a>run(10,6).final.A)
})
