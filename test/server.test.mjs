import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { request } from 'node:http'
import { fileURLToPath } from 'node:url'
import { experiments } from '../catalogue.mjs'

const port = 4397
const get = (path,{host='127.0.0.1:'+port,method='GET'}={}) => new Promise((resolve,reject)=>{
  request({port,host:'127.0.0.1',path,method,headers:{host}},response=>{
    let body = ''
    response.on('data',chunk=>{body+=chunk}).on('end',()=>resolve({status:response.statusCode,headers:response.headers,body}))
  }).on('error',reject).end()
})
test('the local server hands out the viewer and nothing else', async t => {
  const server = spawn(process.execPath,[fileURLToPath(new URL('../serve.mjs',import.meta.url))],{env:{...process.env,PORT:String(port)}})
  t.after(()=>server.kill())
  const [greeting] = await once(server.stdout,'data')
  assert.match(String(greeting),/^Open http:\/\/127\.0\.0\.1:4397\//)
  const page = await get('/')
  assert.equal(page.status,200)
  assert.match(page.headers['content-security-policy'],/^default-src 'none'; script-src 'self'/)
  for (const [slug] of experiments) assert.equal((await get('/models/'+slug+'.mjs')).status,200,slug)
  assert.equal((await get('/',{host:'localhost:'+port})).status,200)
  // A website that points its own name at this machine gets nothing.
  assert.equal((await get('/',{host:'example.com'})).status,403)
  assert.equal((await get('/',{method:'POST'})).status,403)
  for (const path of ['/package.json','/serve.mjs','/../package.json','/models/../serve.mjs','/%2e%2e/etc/passwd','/.git/config']) {
    assert.equal((await get(path)).status,404,path)
  }
})
