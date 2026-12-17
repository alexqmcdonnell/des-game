// Test the release itself, including all generated routes, without a DB or a network.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {gameAssets} from './node-assets.mjs'
import worker from '../dist/worker/index.js'
const base='https://test.invalid/'
const req=(path,options)=>worker.fetch(new Request(new URL(path,base),options),{})
async function verify(path,type){
 const res=await req(path)
 assert.equal(res.status,200,path)
 assert.ok(res.headers.get('Content-Type').startsWith(type),path)
 return res
}
for(const name of ['online','index']){
 const url=name==='online'?'/':'/index.html'
 const page=await (await verify(url,'text/html')).text()
 assert.match(page,/src="\/table\.mjs"/)
 assert.equal(page.match(/rel="stylesheet"/g).length,1)
 assert.ok(page.includes('href="/'+name+'.css"'))
 const css=await (await verify('/'+name+'.css','text/css')).text()
 for(const [,src] of css.matchAll(/url\(["']?([^"')]+)/g))
  if(!src.startsWith('data:'))await verify(src,'')
}
const code=await (await verify('/table.mjs','text/javascript')).text()
assert.ok(code.includes('dream/web/'))
assert.ok(!code.includes('data:image/webp;base64,'))
let media=0,thumb=0,source=0,detail=0
for(const [path,{body,type}] of gameAssets()){
 if(/^\/dream\/\d+\.webp$/.test(path)){source+=body.length;continue}
 if(type.startsWith('text/')||path.startsWith('/packaging/'))continue
 const res=await verify(path+'?v=35',type)
 assert.ok(body.equals(Buffer.from(await res.arrayBuffer())),path)
 const tag=res.headers.get('etag')
 assert.ok(tag)
 assert.equal((await req(path,{headers:{'If-None-Match':tag}})).status,304)
 assert.equal((await req(path,{method:'HEAD'})).body,null)
 if(/^\/dream\/web\/\d/.test(path))thumb+=body.length
 if(path.startsWith('/dream/web/large/'))detail+=body.length
 media++
}
for(const path of ['/online/server.mjs','/.openai/hosting.json','/.des-data/rooms.sqlite','/constructor','/dream/0.webp'])
 assert.equal((await req(path)).status,404)
const workerBytes=gzipSync(await readFile(new URL('../dist/worker/index.js',import.meta.url))).length
assert.ok(thumb>0 && thumb*10<source && detail>thumb,'Check card image budget')
assert.ok(workerBytes<3*1024*1024,'Check compressed Worker size')
console.log({media,source,thumb,detail,tableJS:Buffer.byteLength(code),workerBytes})
