// The build supplies RELEASE and FILES from the playable assets only.
const prefix='des-solo-'
const cacheName=prefix+RELEASE
const paths=new Set(FILES.map(file=>file.split('?')[0]))

async function install(){
 const cache=await caches.open(cacheName)
 try{
  // Cache.addAll commits the entire batch or none of it. Keep the previous
  // worker active if the phone goes offline halfway through a download.
  await cache.addAll(FILES.map(path=>new Request(path,{cache:'reload',redirect:'error'})))
  const html=await (await cache.match('/index.html')).text()
  for(const path of FILES.filter(path=>path.includes('?v='))){
   if(!html.includes('"'+path+'"'))throw Error('Release changed during download')
   const digest=await crypto.subtle.digest('SHA-256',await (await cache.match(path)).arrayBuffer())
   const hash=Array.from(new Uint8Array(digest,0,6),b=>b.toString(16).padStart(2,'0')).join('')
   if(!path.endsWith('?v='+hash))throw Error('Incomplete game download')
  }
 }catch(error){
  await caches.delete(cacheName)
  throw error
 }
}
self.addEventListener('install',event=>event.waitUntil(install()))
// Let an open game finish before retiring its files.
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await self.clients.claim()
 for(const name of await caches.keys()){
  if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name)
 }
})()))

async function soloPage(request){
 try{
  const response=await fetch(request)
  if(response.status<500)return response
 }catch{}
 return await caches.match('/index.html',{cacheName})||Response.error()
}
self.addEventListener('fetch',event=>{
 const request=event.request
 const url=new URL(request.url)
 if(request.method!=='GET'||url.origin!==self.location.origin)return
 if(request.mode==='navigate'){
  if(url.pathname==='/index.html'||url.pathname==='/'&&['desgame.ca','localhost','127.0.0.1'].includes(url.hostname))
   event.respondWith(soloPage(request))
  return
 }
 // Keep rooms, invites, the API and the print library network-only.
 if(!paths.has(url.pathname)||url.pathname==='/index.html')return
 const versioned=url.pathname==='/table.mjs'||url.pathname==='/index.css'
 event.respondWith(caches.match(request,{cacheName,ignoreSearch:!versioned}).then(hit=>hit||fetch(request)))
})
