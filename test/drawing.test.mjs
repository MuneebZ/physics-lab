import test from 'node:test'
import assert from 'node:assert/strict'
import { experiments } from '../catalogue.mjs'

// Stand-ins for the browser. Every number passed to the canvas has to be finite.
const finite = (name,values) => {for (const v of values) if (typeof v==='number') assert.ok(Number.isFinite(v),name+' received '+v)}
const pen = name => (...values) => finite(name,values)
globalThis.Path2D ??= class { moveTo=pen('moveTo'); lineTo=pen('lineTo'); arc=pen('arc'); rect=pen('rect'); closePath() {} }
// The off-screen canvas a plot paints its pixels on.
let painted = 0
const surface = () => {
  const canvas = {getContext:()=>({canvas,
    createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),
    putImageData:({data})=>{painted+=data.some(v=>v>0 && v<255)}
  })}
  return canvas
}
const context = (width,height) => new Proxy({canvas:{width,height,ownerDocument:{createElement:surface}}}, {
  get: (object,key) => key in object ? object[key]
    : key==='measureText' ? text=>({width:7*text.length})
    : /^create/.test(key) ? ()=>({addColorStop() {}})
    : pen(key),
  set: () => true
})
const load = async slug => (await import('../models/'+slug+'.mjs')).lab
const opening = lab => Object.fromEntries(lab.controls.map(c=>[c.key,c.value]))

test('every plot draws at both ends of every slider, on a phone and on a desk', async () => {
  for (const [slug] of experiments) {
    const lab = await load(slug)
    for (const [w,h] of [[350,270],[760,560]]) {
      const model = lab.create(), ctx = context(w,h)
      for (const {key,min,max} of lab.controls) for (const value of [min,max]) {
        const reading = model.draw(ctx,w,h,{...opening(lab),[key]:value},lab.startTime ?? 0)
        assert.ok(reading.length>5 && !/NaN|undefined|Infinity/.test(reading),slug+' '+key+'='+value+' reads '+reading)
      }
    }
  }
  assert.ok(painted,'phase separation paints its field')
})
test('finite runs draw at their first and last moments', async () => {
  for (const [slug] of experiments) {
    const lab = await load(slug)
    if (!lab.duration) continue
    for (const time of [0,lab.duration]) assert.ok(lab.create().draw(context(760,560),760,560,opening(lab),time),slug+' at '+time)
  }
})
test('the merger label keeps enough digits to agree with its plot', async () => {
  const lab = await load('probability')
  assert.match(lab.create().draw(context(760,560),760,560,{age:1,distance:3.1},0),/Merge at t = 2\.1525/)
})
test('each source is a named https link', async () => {
  for (const [slug] of experiments) for (const {title,url} of (await load(slug)).sources) {
    assert.ok(title.length>5 && new URL(url).protocol==='https:',slug+' '+url)
  }
})

// What each plot reads when it opens. A change here means the calculation or its wording has changed.
const readings = {
  'time-reversal': 'First leg  ·  RMS displacement 0.0000',
  'langevin': 'RMS radius  1.04  ·  Theory  1.15',
  'probability': 'Two peaks  ·  Merge at t = 2',
  'phase-separation': 'Mean 0.00  ·  Free energy / site 0.1894',
  'phase-space': 'Both wells · Period 9.83',
  'oscillator-bath': '33 masses · t = 12.6 · Total energy 0.50',
  'maxwells-demon': '91 of 144 sorted · 34 readings',
  'aggregation': '241 sites  ·  Radius 23.1',
  'stochastic-heat': 'RMS height 0.473   ·   RMS slope 1.733',
  'greens-functions': 'ν = 0.251  ·  Single 0.5013  ·  Pair 0.1187  ·  Gap 0.3826',
  'matsubara': 'Highest |ν| = 9π/β  ·  Sum at 0 = -0.422',
  'quantum-monte-carlo': '⟨x²⟩ 0.448 ± 0.017  ·  Sliced 0.448  ·  Exact 0.500',
  'ising-defect': '43 of 60 pairs agree   ·   Sweep 64',
  'critical-exponents': 'Tail ×1.057 per decade  ·  Critical T, equal 2.269, 60:1 0.567',
  'fredholm': '7.74% of the ripple survives',
  'regularisation': 'Data misfit · Tikhonov 1.8% · SVD 1.7%',
  'fluorescence': 'Expected after gate · Silver 53.5% · Orange 87.0%',
  'affleck-dine': 't = 3.70   ·   Q = 0.400   ·   n = 0.226',
  'leptogenesis': 'Final B−L = 1.324 × 10⁻⁶   ·   29.4% retained',
}
test('each plot opens on the published reading', async () => {
  assert.deepEqual(Object.keys(readings).sort(),experiments.map(([slug])=>slug).sort())
  for (const [slug,reading] of Object.entries(readings)) {
    const lab = await load(slug)
    assert.equal(lab.create().draw(context(760,560),760,560,opening(lab),lab.startTime ?? 0),reading,slug)
  }
})
