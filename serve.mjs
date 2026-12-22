// Run with node serve.mjs. Only explicitly listed files are served on loopback.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { experiments } from './catalogue.mjs'

const assets = new Map([
  ['/', 'index.html'],
  ['/viewer.css', 'viewer.css'],
  ['/viewer.mjs', 'viewer.mjs'],
  ['/catalogue.mjs', 'catalogue.mjs'],
  ...experiments.map(([slug])=>['/models/'+slug+'.mjs','models/'+slug+'.mjs'])
])
const types = {html:'text/html',css:'text/css',mjs:'text/javascript'}
const host = '127.0.0.1', port = 4319
createServer(async (request, response)=>{
  if (request.headers.host !== host+':'+port || request.method !== 'GET') return response.writeHead(403).end()
  const file = assets.get(request.url)
  if (!file) return response.writeHead(404).end()
  try {
    const body = await readFile(new URL(file,import.meta.url))
    response.writeHead(200,{
      'Content-Type': types[file.split('.').at(-1)]+'; charset=utf-8',
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':'no-store',
      'Referrer-Policy':'no-referrer'
    }).end(body)
  } catch {
    response.writeHead(500).end('Missing file in the local checkout.')
  }
}).listen(port, host, ()=>console.log('Open http://'+host+':'+port+'/  (Ctrl+C to stop)'))
