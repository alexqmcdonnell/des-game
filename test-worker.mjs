import {trailerResponse} from './test-trailer.mjs'
import media from 'test-media'
import server from './online/server.mjs'
import files from 'test-assets'
import shell from './testing.html'
import {sharePage} from './lobby-share.mjs'
const headers={'X-Robots-Tag':'noindex, nofollow, noarchive','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(!/^\/testing(?:\/|$)/.test(url.pathname))return fetch(req)
 const path=url.pathname.slice(8)||'/'
 if(path.startsWith('/api/')){
   url.pathname=path
   return server.fetch(new Request(url,req),env)
 }
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405})
 if(path==='/expansion-trailer.mp4'||path==='/expansion-poster.jpg')return trailerResponse(req,env.TRAILER,path.endsWith('.jpg'),headers)
 let name=path.slice(1)
 if(!name||['online.html','index.html'].includes(name)){
  if(!name||(!url.searchParams.has('inside')&&req.headers.get('Sec-Fetch-Dest')!=='iframe')){
   url.pathname=path
   return new Response(sharePage(url,shell)||shell,{headers:{...headers,'Content-Type':'text/html;charset=UTF-8','Content-Security-Policy':"frame-ancestors 'self'"}})
  }
 }
 if(name==='index.html'&&url.searchParams.has('cards'))name='cards.html'
 if(Object.hasOwn(media,name))return new Response(Uint8Array.from(atob(media[name]),x=>x.charCodeAt(0)),{headers:{...headers,"Content-Type":name.endsWith("mp3")?"audio/mpeg":"image/webp","Cache-Control":"private,max-age=3600"}})
 if(Object.hasOwn(files,name)){
  const [type,data]=files[name]
  const bytes=Uint8Array.from(atob(data),x=>x.charCodeAt(0))
  return new Response(new Response(bytes).body.pipeThrough(new DecompressionStream('gzip')),{headers:{...headers,'Content-Type':type+';charset=UTF-8','Content-Security-Policy':"frame-ancestors 'self'"}})
 }
 return new Response('Not found',{status:404,headers})
}}
