// The release serves both playable pages and every gameplay asset locally.
// No room credentials or visitor data are included in the asset manifest.
import table from './server.mjs'
import files from 'des-assets'
export default {
 fetch(req,env){
  const {pathname}=new URL(req.url)
  if(pathname==='/api/table')return table.fetch(req,env)
  const path=pathname==='/'?'/online.html':pathname
  if(!Object.hasOwn(files,path))return new Response('Not found',{status:404})
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response(null,{status:405})
  const [type,body,etag]=files[path]
  const headers={'Content-Type':type,'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
   'Cache-Control':path.endsWith('.html')?'no-store':path.endsWith('.css')||path.endsWith('.mjs')?
     'public, max-age=0, must-revalidate':'public, max-age=86400',ETag:etag}
  if(req.headers.get('If-None-Match')===etag)return new Response(null,{status:304,headers})
  const content=req.method==='HEAD'?null:type.startsWith('text/')?body:Uint8Array.from(atob(body),c=>c.charCodeAt(0))
  return new Response(content,{headers})
 }
}
