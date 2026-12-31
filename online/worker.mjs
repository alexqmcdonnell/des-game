import {sharePage} from '../lobby-share.mjs'
// The release serves both playable pages and every gameplay asset locally.
// No room credentials or visitor data are included in the asset manifest.
import table from './server.mjs'
import files from 'des-assets'
export default {
 fetch(req,env){
  const url=new URL(req.url),{pathname}=url
  if(url.hostname==='www.desgame.ca'||(url.hostname==='desgame.ca'&&url.protocol==='http:')){
   url.protocol='https:'
   url.hostname='desgame.ca'
   return Response.redirect(url.href,308)
  }
  if(pathname==='/api/leaderboard'||pathname==='/api/table'||pathname==='/api/live'){
   // Tabs opened before the four new roles shipped send no deck version.
   const classic=!(Number(req.headers.get('X-Des-Rules'))>=29)
   return table.fetch(req,env,classic)
  }
  const home=url.hostname==='desgame.ca'?'/index.html':'/online.html'
  const path=pathname==='/'?home:pathname
  if(files[path]?.videoBytes&&env.ASSETS)return trailer(req,env.ASSETS,files[path].videoBytes)
  if(!Object.hasOwn(files,path))return new Response('Not found',{status:404})
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response(null,{status:405})
  if(files[path].parts)return printFile(req,env,files[path])
  const [type,body,etag,compressed]=files[path]
  const headers={'Content-Type':type,'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
   'Cache-Control':path.endsWith('.html')?'no-store':path.endsWith('.css')||path.endsWith('.mjs')?
     'public, max-age=0, must-revalidate':'public, max-age=86400',ETag:etag}
  const shared=sharePage(url,body)
  if(shared){
   delete headers.ETag
   return new Response(req.method==='HEAD'?null:shared,{headers})
  }
  if(req.headers.get('If-None-Match')===etag)return new Response(null,{status:304,headers})
  const content=req.method==='HEAD'?null:type.startsWith('text/')?body:Uint8Array.from(atob(body),c=>c.charCodeAt(0))
  if(compressed&&content)return new Response(new Blob([content]).stream().pipeThrough(new DecompressionStream('gzip')),{headers})
  return new Response(content,{headers})
 }
}

// Stream original print files over the 25 MiB per-asset limit without
// buffering the deck in Worker memory. Part names come from the build only.
async function printFile(req,env,{parts,hash}){
 const headers={'Content-Type':'application/pdf','ETag':'"'+hash+'"','Cache-Control':'public, max-age=0, must-revalidate'}
 if(req.headers.get('If-None-Match')===headers.ETag)return new Response(null,{status:304,headers})
 if(req.method==='HEAD')return new Response(null,{headers})
 const chunks=await Promise.all(parts.map(path=>env.ASSETS.fetch(new URL(path,req.url).href)))
 if(chunks.some(r=>!r.ok))return new Response('Print file unavailable',{status:503})
 const {readable,writable}=new TransformStream()
 async function stream(){
  for(const [i,r] of chunks.entries())await r.body.pipeTo(writable,{preventClose:i<chunks.length-1})
 }
 stream().catch(err=>writable.abort(err))
 return new Response(readable,{headers})
}

// Static hosting can ignore Range on a cold cache. Handle Safari's probe
// and subsequent seeks without loading the film into the Worker heap.
async function trailer(req,assets,size){
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405})
 const file=await assets.fetch(new Request(req.url,{method:req.method}))
 if(file.status!==200)return file
 const headers=new Headers(file.headers)
 headers.set('Accept-Ranges','bytes')
 headers.set('Cache-Control','private, max-age=3600')
 const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range')||'')
 if(req.method==='HEAD'||!range||!(range[1]||range[2]))return new Response(file.body,{headers})
 const start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]))
 const end=range[1]&&range[2]?Math.min(size-1,Number(range[2])):size-1
 if(start>end){
  file.body.cancel().catch(()=>{})
  return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
 }
 headers.set('Content-Range',`bytes ${start}-${end}/${size}`)
 headers.set('Content-Length',String(end-start+1))
 const reader=file.body.getReader()
 let offset=0
 const body=new ReadableStream({
  async pull(controller){
   while(offset<=end){
    const {done,value}=await reader.read()
    if(done)throw Error('Incomplete trailer')
    const from=offset
    offset+=value.length
    if(offset<=start)continue
    controller.enqueue(value.subarray(Math.max(0,start-from),end+1-from))
    if(offset>end){
     controller.close()
     await reader.cancel()
    }
    return
   }
  },
  cancel(){return reader.cancel()}
 })
 if(typeof FixedLengthStream==='undefined')return new Response(body,{status:206,headers})
 const fixed=new FixedLengthStream(end-start+1)
 body.pipeTo(fixed.writable).catch(()=>{}) // The player may cancel a seek.
 return new Response(fixed.readable,{status:206,headers})
}
