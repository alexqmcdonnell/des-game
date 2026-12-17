// Same request handler and migration as the hosted tables.
// By default only this computer can connect. Use --lan for a trusted home network.
import {networkInterfaces} from "node:os"
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import worker from './server.mjs'
const base=fileURLToPath(new URL('../',import.meta.url))
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync(new URL('./drizzle/0000_rooms.sql',import.meta.url),'utf8'))
const DB={
 prepare(query){
  const stmt=sql.prepare(query)
  return {bind:(...args)=>({
   first:()=>stmt.get(...args),
   run:()=>({meta:stmt.run(...args)})
  })}
 },
 batch(ops){
  sql.exec('BEGIN')
  try{const rows=ops.map(op=>op.run());sql.exec('COMMIT');return rows}
  catch(e){sql.exec('ROLLBACK');throw e}
 }
}
const types={'.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.ttf':'font/ttf','.woff':'font/woff','.mp3':'audio/mpeg','.wav':'audio/wav','.jpg':'image/jpeg'}
const port=Number(process.argv.slice(2).find(a=>/^\d+$/.test(a))||4193)
const lan=process.argv.includes('--lan')
const addresses=Object.values(networkInterfaces()).flat()
 .filter(n=>n.family==='IPv4'&&!n.internal&&/^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(n.address))
 .map(n=>n.address)
const bind=lan?addresses[0]:'127.0.0.1'
if(!bind)throw Error('Connect this computer to your home Wi-Fi, then try again.')
const allowed=new Set([bind,...(lan?[]:['localhost'])].map(host=>host+':'+port))
createServer(async(req,res)=>{
 try{
  if(!allowed.has(req.headers.host))throw Error()
  const url=new URL(req.url,'http://'+req.headers.host)
  if(url.host!==req.headers.host)throw Error()
  if(url.pathname==='/api/table'){
   const request=new Request(url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:req,duplex:'half'}:{})})
   const response=await worker.fetch(request,{DB})
   res.writeHead(response.status,Object.fromEntries(response.headers))
   return res.end(Buffer.from(await response.arrayBuffer()))
  }
  const path=resolve(base,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname))
  const type=types[extname(path)]
  if(!path.startsWith(base)||!type)throw Error()
  const file=path.slice(base.length).split(sep).join('/')
  if(!/^(?:[A-Za-z0-9_-]+\.(?:css|ttf|mjs)|(?:index|online)\.html|online\/lobby\.(?:css|mjs)|packaging\/posters\/premiere\.webp|dream\/(?:[0-9]+\.webp|team-back\.svg)|sounds\/[0-9]+\.mp3|fonts\/samples\/(?:title|body)\/[a-z-]+\.woff2)$/.test(file))throw Error()
  const body=await readFile(path)
  res.writeHead(200,{'content-type':type,'cache-control':'no-store'});res.end(body)
 }catch{res.writeHead(404);res.end()}
}).listen(port,bind,()=>{
 console.log('Des of All Trades · '+(lan?'Home Wi-Fi':'Local test'))
 console.log('Open http://'+bind+':'+port+'/online.html')
 console.log('Leave this window open until the game ends. Press Ctrl+C to close all tables.')
})
