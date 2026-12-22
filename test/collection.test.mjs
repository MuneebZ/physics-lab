import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {experiments} from '../catalogue.mjs'

const models = new URL('../models/',import.meta.url)
test('every catalogue entry maps to a portable experiment with valid controls and references', async ()=>{
  const names=experiments.map(([slug])=>slug+'.mjs')
  assert.deepEqual(names.sort(),readdirSync(models).sort())
  assert.equal(new Set(names).size,names.length)
  const readme=readFileSync(new URL('../README.md',import.meta.url),'utf8')
  for(const name of names){
    const path=new URL(name,models)
    const source=readFileSync(path,'utf8')
    assert.ok(source.includes('./'+name),name)
    assert.ok(readme.includes('(models/'+name+')'),name)
    const {lab}=await import(path)
    assert.equal(typeof lab.create().draw,'function',name)
    assert.equal(lab.layers.length,5,name)
    assert.ok(lab.controls.length>=2 && lab.sources.length>=2)
    for(const key of ['intro','question','alt','challenge']) assert.ok(lab[key]?.trim(),name+' '+key)
    for(const {min,max,step,value,label,unit} of lab.controls){
      assert.ok(min<=value && value<=max && step>0 && label,name)
      assert.equal(typeof unit,'string',name)
      const ticks=(value-min)/step
      assert.ok(Math.abs(ticks-Math.round(ticks))<1e-7,name)
    }
    for(const {url} of lab.sources) assert.equal(new URL(url).protocol,'https:')
  }
})
