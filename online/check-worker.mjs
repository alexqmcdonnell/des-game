// Test the release itself, including all generated routes, without a DB or a network.
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {gameAssets} from './node-assets.mjs'
import worker from '../dist/worker/index.js'
const base='https://test.invalid/'
for(const host of ['http://desgame.ca','http://www.desgame.ca','https://www.desgame.ca']){
 const res=await worker.fetch(new Request(host+'/online.html?invite=1'),{})
 assert.equal(res.status,308)
 assert.equal(res.headers.get('Location'),'https://desgame.ca/online.html?invite=1')
}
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
 const script=page.match(/src="(\/table\.mjs\?v=[a-f0-9]{12})"/)?.[1]
 assert.ok(script)
 await verify(script,'text/javascript')
 assert.equal(page.match(/rel="stylesheet"/g).length,1)
 const style=page.match(/href="(\/(?:index|online)\.css\?v=[a-f0-9]{12})"/)?.[1]
 assert.ok(style?.startsWith('/'+name+'.css?'))
 await verify(style,'text/css')
 const css=await (await verify('/'+name+'.css','text/css')).text()
 for(const [,src] of css.matchAll(/url\(["']?([^"')]+)/g))
  if(!src.startsWith('data:'))await verify(src,'')
}
const apple=Buffer.from(await (await verify('/apple-touch-icon.png','image/png')).arrayBuffer())
assert.deepEqual([apple.readUInt32BE(16),apple.readUInt32BE(20)],[180,180])
const manifest=await (await verify('/des.webmanifest','application/manifest+json')).json()
assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512'])
for(const icon of manifest.icons)await verify('/'+icon.src,icon.type)
const code=await (await verify('/table.mjs','text/javascript')).text()
assert.ok(code.includes('dream/web/'))
assert.ok(!code.includes('data:image/webp;base64,'))
let media=0,thumb=0,source=0,detail=0
const staticPaths=['/table.mjs','/online.css','/index.css']
const assets=gameAssets()
for(const [path,{body,type}] of assets){
 if(/^\/dream\/\d+\.webp$/.test(path)){source+=body.length;continue}
 if(type.startsWith('text/')||path.startsWith('/packaging/'))continue
 const res=await verify(path+'?v=35',type)
 const portrait=/^\/dream\/web\/\d+\.webp$/.test(path)
 const expected=portrait?assets.get(path.replace('/web/','/web/large/')).body:
  /^\/expansion\/\d+\.webp$/.test(path)?await readFile(new URL('../test-assets/web/'+path.split('/').at(-1),import.meta.url)):body
 assert.ok(expected.equals(Buffer.from(await res.arrayBuffer())),path)
 const tag=res.headers.get('etag')
 assert.ok(tag)
 assert.equal((await req(path,{headers:{'If-None-Match':tag}})).status,304)
 assert.equal((await req(path,{method:'HEAD'})).body,null)
 if(/^\/dream\/web\/\d/.test(path))thumb+=body.length
 if(path.startsWith('/dream/web/large/'))detail+=body.length
 staticPaths.push(path)
 media++
}
for(const path of ['/online/server.mjs','/.openai/hosting.json','/.des-data/rooms.sqlite','/constructor','/dream/0.webp'])
 assert.equal((await req(path)).status,404)
const workerBytes=gzipSync(await readFile(new URL('../dist/worker/index.js',import.meta.url))).length
assert.ok(thumb>0 && thumb*10<source && detail>thumb,'Check card image budget')
assert.ok(workerBytes<3*1024*1024,'Check compressed Worker size')
console.log({media,source,thumb,detail,tableJS:Buffer.byteLength(code),workerBytes})

// Cloudflare serves static assets first, then falls through to the Worker.
// Compare both distributions so a successful portable build cannot mask
// missing browser files, wrong game modes, or an unreachable API.
const {default:cloud}=await import('../dist/cloudflare/index.js')
const cloudFetch=path=>cloud.fetch(new Request(new URL(path,base)),{})
for(const route of ['/','/index.html','/online.html']){
 const response=await cloudFetch(route)
 assert.equal(response.status,200)
 const html=await response.text()
 assert.equal(html,await (await req(route)).text())
 assert.ok(html.includes('<title>Play Des of All Trades</title>'))
 assert.ok(html.includes('rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png"'))
 assert.ok(html.includes('rel="manifest" href="des.webmanifest"'))
 assert.ok(html.includes('property="og:image" content="https://desgame.ca/des-hero.jpg"'))
 assert.ok(html.includes('property="og:title" content="Play Des of All Trades"'))
}
assert.equal((await cloudFetch('/api/table')).status,405)
for(const route of staticPaths){
 const file=await readFile(new URL('../dist/public'+route,import.meta.url))
 const expected=assets.get(route)?.body??Buffer.from(await (await verify(route,'')).arrayBuffer())
 assert.ok(file.equals(expected),route)
 assert.equal((await cloudFetch(route)).status,404,'Unexpected embedded asset '+route)
}
// Review pages and the long trailer must never enter the offline preload.
for(const file of ['expansion.mjs','testing.css','expansion-poster.jpg','expansion-trailer.mp4']){
 const publicCopy=await readFile(new URL('../dist/public/'+file,import.meta.url))
 assert.deepEqual(publicCopy,await readFile(new URL('../'+file,import.meta.url)))
 assert.equal((await req('/'+file)).status,404)
}
const film=await readFile(new URL('../dist/public/expansion-trailer.mp4',import.meta.url))
const video=range=>cloud.fetch(new Request(base+'expansion-trailer.mp4',{headers:{Range:range}}),{
 ASSETS:{fetch:()=>new Response(new Blob([film]).stream())}
})
for(const [range,start,end] of [['0-1',0,1],['65534-65539',65534,65539],['-2',film.length-2,film.length-1],['10000000-',10000000,film.length-1]]){
 const res=await video('bytes='+range)
 assert.equal(res.status,206)
 assert.equal(res.headers.get('Content-Range'),`bytes ${start}-${end}/${film.length}`)
 assert.deepEqual(Buffer.from(await res.arrayBuffer()),film.subarray(start,end+1))
}
assert.equal((await video('bytes='+film.length+'-')).status,416)
const cloudBytes=gzipSync(await readFile(new URL('../dist/cloudflare/index.js',import.meta.url))).length
assert.ok(cloudBytes<128*1024,'Check Cloudflare Worker for embedded assets')
console.log({cloudBytes})

// Existing workers.dev invites use the lobby at /, the custom domain opens the menu.
const site=path=>cloud.fetch(new Request('https://desgame.ca'+path),{})
assert.equal(await (await site('/')).text(),await (await cloudFetch('/index.html')).text())
assert.equal(await (await site('/online.html')).text(),await (await cloudFetch('/')).text())
assert.ok(code.includes('href="about.html"')&&!code.includes('href="boxes.html"')&&code.includes('href="index.html?leaderboard"')&&code.includes('href="cards.html"'))
for(const name of ['about','cards','boxes','guide','review','report','swipe','backs']){
 const html=await readFile(new URL('../dist/public/'+name+'.html',import.meta.url),'utf8')
 assert.match(html,/<!doctype html>/i)
}
for(const path of ['/design/lineup/review-20.pdf','/print/Des-Minuteman-90-Cards.pdf']){
 const ASSETS={fetch:async url=>new Response(await readFile(new URL('../dist/public'+new URL(url).pathname,import.meta.url)))}
 const res=await cloud.fetch(new Request(base+path.slice(1)),{ASSETS})
 const actual=Buffer.from(await res.arrayBuffer())
 assert.ok(actual.equals(await readFile(new URL('..'+path,import.meta.url))),path)
}

assert.deepEqual(await readFile(new URL('../dist/public/des-hero.jpg',import.meta.url)),
 await readFile(new URL('../des-hero.jpg',import.meta.url)))

// The MPC order includes large files and printer sources. Keep it out of the public library.
const publicFiles=await readdir(new URL("../dist/public/",import.meta.url),{recursive:true})
assert.deepEqual(publicFiles.filter(name=>/mpc-v21|easy-flip|des-mpc-|des-box-3d/i.test(name)),[])
const box='print/Des-Minuteman-Tuck-Box.pdf'
assert.deepEqual(await readFile(new URL('../dist/public/'+box,import.meta.url)),
                 await readFile(new URL('../'+box,import.meta.url)))
const review=await readFile(new URL('../dist/public/review.html',import.meta.url),'utf8')
assert.deepEqual([...review.matchAll(/href="([^"]+?\.pdf)[^"]*"/g)].map(m=>m[1]),
 ['print/Des-Minuteman-90-Cards.pdf',box])
