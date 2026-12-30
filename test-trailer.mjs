// The 40-second cut lives in Testing KV as ny40c-0 through ny40c-20 and ny40c-poster.
// Serve just the requested bytes so mobile players can seek without loading the full film.
const chunkSize=750000
export async function trailerResponse(req,store,poster,base){
 const size=poster?196342:15116589
 const headers={...base,'Content-Type':poster?'image/jpeg':'video/mp4','Cache-Control':'private, max-age=3600','Accept-Ranges':'bytes'}
 const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.get('Range')||'')
 let start=0,end=size-1,status=200
 if(range&&(range[1]||range[2])){
  start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]))
  if(range[1]&&range[2])end=Math.min(end,Number(range[2]))
  if(start>end)return new Response(null,{status:416,headers:{...headers,'Content-Range':'bytes */'+size}})
  status=206
  headers['Content-Range']='bytes '+start+'-'+end+'/'+size
 }
 headers['Content-Length']=String(end-start+1)
 if(req.method==='HEAD')return new Response(null,{status,headers})
 const stream=new ReadableStream({
  async pull(controller){
   const index=Math.floor(start/chunkSize)
   const data=await store.get(poster?'ny40c-poster':'ny40c-'+index,'arrayBuffer')
   const next=Math.min(end+1,(index+1)*chunkSize)
   controller.enqueue(new Uint8Array(data,start%chunkSize,next-start))
   start=next
   if(start>end)controller.close()
  }
 })
 // Workers derives Content-Length from the body, including for Safari's initial probe.
 if(typeof FixedLengthStream!=='undefined'){
  const fixed=new FixedLengthStream(end-start+1)
  stream.pipeTo(fixed.writable).catch(()=>{}) // A seek cancels the previous response.
  return new Response(fixed.readable,{status,headers})
 }
 return new Response(stream,{status,headers})
}
