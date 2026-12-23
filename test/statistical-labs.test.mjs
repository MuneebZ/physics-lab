import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cloud, variance } from '../models/langevin.mjs'
import { landscape } from '../models/probability.mjs'
import { measure, mixture, step, timeline } from '../models/phase-separation.mjs'
import { echo, fly } from '../models/time-reversal.mjs'
import { cluster } from '../models/aggregation.mjs'

function near(x,y,tol=1e-10) { assert.ok(Math.abs(x-y)<tol,x+' vs '+y) }

test('Langevin diffusion approaches free and stationary limits with consistent trajectories',()=>{
  near(variance(0,.7,2),2.8)
  near(variance(1e-12,.7,2),2.8)
  near(variance(2,.7,100),.35)
  for (const k of [0,.4,3]) {
    const run=cloud(k,.7,1,16000)
    near(run.rms,Math.sqrt(2*variance(k,.7,1)),.03)
    const shorter=cloud(k,.7,.5,16000)
    for (const i of [0,12,124]) near(shorter.y[(i+1)*31-1],run.y[i*61+30])
  }
})

test('Gaussian mixture has unit mass and the predicted change of curvature',()=>{
  for (const d of [1.1,2,3,6]) {
    const merge=(d/2)**2-.25
    for (const delta of [-.01,.01]) {
      const {split,density,profile,variance:v}=landscape(d,merge+delta)
      assert.equal(split,delta<0)
      assert.equal(profile(.001)>profile(0),split)
      let column=0
      for(let j=-1600;j<=1600;j++) column+=.02*density(.02*j,0)
      near(column*Math.sqrt(2*Math.PI*v),1,1e-9)
    }
    assert.equal(landscape(d,merge).split,false)
  }
})

test('going back in phase separation gives the same field as starting again',()=>{
  const at=timeline()
  for(const [mean,depth,target] of [[0,1,430],[0,1,399],[0,1,400],[0,1,101],[0,1,0],[0,1,430],[.2,1,150],[0,1,99]]) {
    const fresh=mixture(mean)
    step(fresh,depth,target)
    assert.deepEqual(at(mean,depth,target).field,fresh.field,mean+' at '+target)
  }
})
test('Cahn-Hilliard flow conserves composition and dissipates energy at slider extrema',()=>{
  for (const m of [-.4,0,.4]) for (const a of [.4,1,1.2]) {
    const s=mixture(m)
    let last=measure(s,a).energy
    for (let i=0;i<80;i++) {
      step(s,a,20)
      const {mean,energy}=measure(s,a)
      near(mean,m,1e-12)
      assert.ok(energy<=last+1e-12)
      last=energy
    }
  }
})

test('circular billiard conserves angular momentum and speed through collisions',()=>{
  const [x,y,u,v]=fly([.3,0,.4,.6],11)
  near(u*u+v*v,.52)
  near(x*v-y*u,.18)
  near(fly([.95,0,1,0],.15)[0],.9)
  for (const length of [1,4,12]) {
    near(echo(10,0,length).miss,0,1e-11)
    assert.ok(echo(10,1,length).miss>1e-4)
    const before=echo(2,0,length).points, after=echo(8,0,length).points
    before.forEach(({state:a},i)=>{
      const b=after[i].state
      near(a[0],b[0]); near(a[1],b[1]); near(a[2],-b[2]); near(a[3],-b[3])
    })
  }
})

test('aggregation never overwrites a site, branches stay connected and rewinds are exact',()=>{
  for (const seed of [1,7,12]) for (const stick of [.1,1]) {
    const run=cluster(seed,stick), {points,radius}=run.grow(1201)
    const sites=new Set(['0,0'])
    for (const [x,y] of points.slice(1)) {
      assert.ok(!sites.has([x,y].join()))
      assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([a,b])=>sites.has([x+a,y+b].join())))
      sites.add([x,y].join())
    }
    near(radius,Math.max(...points.map(p=>Math.hypot(...p))))
    assert.deepEqual(run.grow(241),cluster(seed,stick).grow(241))
  }
})
