import test from 'node:test'
import assert from 'node:assert/strict'
import { experiments } from '../catalogue.mjs'

// Stand-ins for the browser. Every number passed to the canvas has to be finite.
globalThis.Path2D ??= class { moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} }
const context = (width,height) => new Proxy({canvas:{width,height,ownerDocument:{createElement:()=>({getContext:()=>null})}}}, {
  get: (object,key) => key in object ? object[key]
    : key==='measureText' ? text=>({width:7*text.length})
    : /^create/.test(key) ? ()=>({addColorStop() {}})
    : (...values) => {for (const v of values) if (typeof v==='number') assert.ok(Number.isFinite(v),key+' received '+v)},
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
