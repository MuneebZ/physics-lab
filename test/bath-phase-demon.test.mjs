import test from 'node:test'
import assert from 'node:assert/strict'
import { energyAt, orbit } from '../models/phase-space.mjs'
import { chain } from '../models/oscillator-bath.mjs'
import { gas, gateSample } from '../models/maxwells-demon.mjs'

const close = (x,y,tol = 1e-11) => assert.ok(Math.abs(x-y)<tol, x+' vs '+y)

test('phase-space orbits conserve energy and follow the Hamiltonian clock', () => {
  for (const E of [.02,.29,.3,.31,.8]) {
    const path = orbit(E,.3)
    for (const t of [0,.15,.58,1.8,3,4.4,8,11,50]) {
      const {x,p} = path.at(t)
      close(energyAt(x,p,.3),E)
      const h = 1e-5, a = path.at(t-h), b = path.at(t+h)
      close((b.x-a.x)/(2*h),p,2e-5)
      close((b.p-a.p)/(2*h),1.2*x*(1-x*x),2e-5)
    }
  }
})

test('a saddle splits trapped and crossing trajectories, with slower returns near it', () => {
  const low = orbit(.29,.3), edge = orbit(.3,.3), high = orbit(.31,.3)
  assert.ok(low.at(low.period/2).x>0)
  assert.equal(edge.period,Infinity)
  close(edge.at(0).x,Math.SQRT2)
  assert.ok(edge.at(20).x>0 && edge.at(20).x<1e-7)
  close(high.at(high.period/2).x,-high.at(0).x)
  close(high.at(high.period/4).p,-Math.sqrt(.02))
  assert.ok(low.period>orbit(.2,.3).period)
  assert.ok(high.period>orbit(.4,.3).period)
})

test('the central velocity kick has the right initial state, symmetry and total energy', () => {
  for (const m of [2,16,24]) for (const k of [0,.05,1,3]) {
    const system = chain(m,k)
    const start = system.at(0)
    start.v.forEach((speed,j) => close(speed,j===m ? 1 : 0))
    for (const t of [0,.1,1,12.6,37,456.7]) {
      const {x,v,energy,total,centre} = system.at(t)
      close(total,.5)
      x.forEach((z,j) => {
        close(z,x[2*m-j])
        close(v[j],v[2*m-j])
        assert.ok(energy[j]>=0)
      })
      if (k===0) {
        close(centre,1)
        close(x[m],Math.sin(t))
        close(v[m],Math.cos(t))
      }
    }
  }
})

test('normal modes solve the pinned chain including the two fixed end springs', () => {
  const k = 1.5, chain5 = chain(2,k)
  const h = 1e-5, t = 1.8, {x,v} = chain5.at(t)
  const a = chain5.at(t-h), b = chain5.at(t+h)
  x.forEach((z,j)=>{
    const force = -z+k*((x[j-1]??0)-2*z+(x[j+1]??0))
    close((b.v[j]-a.v[j])/(2*h),force,1e-8)
    close((b.x[j]-a.x[j])/(2*h),v[j],1e-8)
  })
})

test('gate errors are keyed to the particle and encounter, never shifted launch draws', () => {
  const samples = new Set()
  for (let i=0;i<144;i++) for (let v=1;v<=64;v++) {
    const p = gateSample(i,v)
    assert.ok(p>=0 && p<1)
    assert.equal(p,gateSample(i,v,625))
    assert.notEqual(p,gateSample(i,v,626))
    samples.add(p)
  }
  assert.equal(samples.size,144*64)
})

test('a closed gate retains the two equal populations and a perfect gate sorts monotonically', () => {
  const closed = gas(100,0), open = gas(100,100)
  let previous = 72
  for (let i=0;i<=60;i++) {
    const t = i/10, shut = closed.at(t), step = open.at(t)
    assert.equal(shut.sorted,72)
    assert.equal(shut.readings,0)
    close(shut.leftEnergy,90)
    assert.ok(step.sorted>=previous)
    previous = step.sorted
    close(step.leftEnergy+step.rightEnergy,180)
    assert.ok(step.particles.every(p=>p.x>=0 && p.x<=2 && p.y>=0 && p.y<=1))
  }
  // Every normal speed is at least cos(1.2), so all have hit by 6.
  assert.equal(previous,144)
  close(open.at(6).leftEnergy,36)
  close(open.at(6).rightEnergy,144)
})

test('skipped frames and rewinding reproduce the same fallible decisions', () => {
  const model = gas(77,35)
  const first = model.at(1.27)
  for (let t=2;t<15;t+=.14) model.at(t)
  assert.deepEqual(model.at(21),gas(77,35).at(21))
  assert.deepEqual(model.at(1.27),first)
  const random = Array.from({length:32},(_,seed)=>gas(50,100,seed).at(8).sorted)
  close(random.reduce((a,b)=>a+b)/random.length,72,6)
})
