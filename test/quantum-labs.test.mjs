import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exact, mode, reconstruct } from '../models/matsubara.mjs'
import { ising } from '../models/critical-exponents.mjs'
import { sample, variances } from '../models/quantum-monte-carlo.mjs'

function near(a,b,eps=1e-10) {
  assert.ok(Math.abs(a-b) <= eps, String(a) + ' differs from ' + b)
}

test('One fermion has a unit jump, thermal antiperiodicity and conjugate pairs', () => {
  for (const a of [-6,-1,0,3,6]) {
    near(exact(0,a) - exact(-1e-12,a), -1)
    for (const u of [-.91,-.21,.1,.67]) {
      near(exact(u+1,a),-exact(u,a))
      near(reconstruct(u+1,a,17),-reconstruct(u,a,17))
      near(reconstruct(u,a,1024),exact(u,a),.001)
    }
    for (const n of [0,1,7,31]) {
      const left = mode(-n-1,a), right = mode(n,a)
      near(left.re,right.re)
      near(left.im,-right.im)
    }
  }
  near(reconstruct(0,0,32),0)
})

test('Midpoint integration of the thermal correlation reproduces the complex coefficients', () => {
  const M = 32768
  for (const a of [-4,0,5]) {
    const n = 3
    let real = 0, imaginary = 0
    for (let j=0; j<M; ++j) {
      const u = (j+.5)/M
      real += exact(u,a)*Math.cos(7*Math.PI*u)/M
      imaginary += exact(u,a)*Math.sin(7*Math.PI*u)/M
    }
    near(mode(n,a).re,real,2e-9)
    near(mode(n,a).im,imaginary,2e-9)
  }
})

test('Changing the positive bond ratio changes Tc but preserves the limiting slope', () => {
  const square = ising(1)
  near(square.tc,2/Math.asinh(1))
  for (const ratio of [1,2,33,100]) {
    const m = ising(ratio)
    near(Math.sinh(2/m.tc)*Math.sinh(2/(ratio*m.tc)),1)
    if (ratio > 1) assert.ok(m.tc < square.tc)
    assert.equal(m.magnetisation(0),0)
    assert.equal(m.magnetisation(1),1)
    near(m.slope(.00001),1/8,4e-6)
  }
  const t = .2
  near(square.magnetisation(t)**8,1-Math.sinh(2/(square.tc*(1-t)))**-4)
})

test('Oscillator samples reproduce a four-slice grid and converge quadratically to the continuum', () => {
  const coarse = sample(8,4,1024)
  near(coarse.finite,17/48)
  near(coarse.exact,.5 + 1/Math.expm1(8))
  assert.ok(Math.abs(coarse.finite-coarse.mean) < 4*coarse.stderr)
  assert.ok(coarse.exact-coarse.mean > 8*coarse.stderr)
  const bias = p => coarse.exact - variances(8,p).reduce((a,b)=>a+b)
  near(bias(128)/bias(256),4,.01)
  assert.throws(()=>sample(4,7,16),RangeError)
})

test('The displayed closed loops reproduce their measurements and standard error', () => {
  for (const p of [4,12,64]) {
    const {running, paths, mean, stderr} = sample(5,p,16)
    const measurements = paths.map(path => {
      assert.equal(path[0],path[p])
      return path.slice(0,p).reduce((s,x)=>s+x*x,0)/p
    })
    near(mean,measurements.reduce((s,x)=>s+x,0)/16)
    near(stderr,Math.sqrt(measurements.reduce((s,x)=>s+(x-mean)**2,0)/(16*15)))
    assert.deepEqual(running,sample(5,p,32).running.slice(0,16))
    assert.notEqual(mean,sample(5,p,16,13).mean)
  }
})

test('the oscillator trace also matches an independent closed form at every slider grid',()=>{
  for (let b=10;b<=120;b++) for(let p=4;p<=64;p+=4) {
    const beta=b/10
    const u=beta/(2*p)
    const fromKernel=1/(2*Math.sqrt(1+u*u)*Math.tanh(p*Math.asinh(u)))
    near(variances(beta,p).reduce((a,x)=>a+x,0),fromKernel,2e-14)
  }
})
