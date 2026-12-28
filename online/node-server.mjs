import {sharePage} from '../lobby-share.mjs'
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import worker from './server.mjs'
import {gameAssets} from './node-assets.mjs'

function database(filename){
 const sql=new DatabaseSync(filename,{timeout:5000})
 const migration=readFileSync(new URL('./drizzle/0000_rooms.sql',import.meta.url),'utf8')
 function transaction(work){
  sql.exec('BEGIN IMMEDIATE')
  try{const result=work();sql.exec('COMMIT');return result}
  catch(e){sql.exec('ROLLBACK');throw e}
 }
 transaction(()=>{
  if(!sql.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='des_rooms'").get())
   sql.exec(migration)
  sql.exec(readFileSync(new URL('./drizzle/0005_presence.sql',import.meta.url),'utf8'))
 sql.exec(readFileSync(new URL('./drizzle/0008_leaderboard.sql',import.meta.url),'utf8'))
  sql.exec(readFileSync(new URL('./drizzle/0009_invites.sql',import.meta.url),'utf8'))
 })
 return {
  close:()=>sql.close(),
  prepare(query){
   const stmt=sql.prepare(query)
   return {bind:(...args)=>({
    all:()=>({results:stmt.all(...args)}),
    first:()=>stmt.get(...args),
    run:()=>({meta:stmt.run(...args)})
   })}
  },
  batch:ops=>transaction(()=>ops.map(op=>op.run()))
 }
}

// Validate against the configured site. Never infer public origin from forwarded headers.
export function tableServer({origins,filename=':memory:',home='/online.html'}){
 const sites=new Map(origins.map(url=>[new URL(url).host,new URL(url).origin]))
 const assets=gameAssets()
 for(const asset of assets.values()){
  asset.tag='W/"'+createHash('sha256').update(asset.body).digest('base64url')+'"'
  if(asset.type.startsWith('text/')||asset.type==='image/svg+xml')asset.gzip=gzipSync(asset.body)
 }
 const DB=database(filename)
 const server=createServer({requestTimeout:20000,headersTimeout:10000},async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:")
  const fail=status=>{res.writeHead(status);res.end()}
  try{
   const origin=sites.get(req.headers.host)
   if(!origin||!req.url.startsWith('/'))return fail(400)
   const url=new URL(req.url,origin)
   if(url.origin!==origin)return fail(400)
   if(url.pathname==='/api/leaderboard'||url.pathname==='/api/table'||url.pathname==='/api/live'){
    if(req.headers.origin&&req.headers.origin!==origin)return fail(403)
    const request=new Request(url,{method:req.method,headers:req.headers,
     ...(req.method==='POST'?{body:req,duplex:'half'}:{})})
    const response=await worker.fetch(request,{DB})
    res.writeHead(response.status,Object.fromEntries(response.headers))
    return res.end(Buffer.from(await response.arrayBuffer()))
   }
   if(!['GET','HEAD'].includes(req.method))return fail(405)
   const asset=assets.get(url.pathname==='/'?home:url.pathname)
   if(!asset)return fail(404)
   if(url.pathname==='/online.html'){
    const shared=sharePage(url,asset.body.toString())
    if(shared){
     res.writeHead(200,{'Content-Type':asset.type})
     return res.end(req.method==='HEAD'?undefined:shared)
    }
   }
   // Revalidate changed builds without re-downloading unchanged artwork.
   res.setHeader('Cache-Control','public, no-cache')
   res.setHeader('ETag',asset.tag)
   res.setHeader('Vary','Accept-Encoding')
   if(req.headers['if-none-match']===asset.tag){res.writeHead(304);return res.end()}
   const gzip=asset.gzip&&req.headers['accept-encoding']?.split(',').some(v=>v.trim()==='gzip')
   const body=gzip?asset.gzip:asset.body
   if(gzip)res.setHeader('Content-Encoding','gzip')
   res.writeHead(200,{'Content-Type':asset.type,'Content-Length':body.length})
   res.end(req.method==='HEAD'?undefined:body)
  }catch{fail(400)}
 })
 server.on('close',()=>DB.close())
 return server
}
