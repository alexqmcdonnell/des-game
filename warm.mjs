import {cards} from './lineup-cards.mjs?v=55'
import {dreamArt} from './dream-face.mjs?v=55'

// Keep decoded thumbnails alive for the game. Only retain the four most
// recent closeups (about 6 MB at 520 × 728), never an entire extra deck.
const thumbnails=new Map(),details=new Map(),pending=new Set()
const order=[...new Set([2,4,6,...cards.map(card=>card.id)])]
let started=false,ready=false,scheduled=false,detail=null

function allowed(){
 return typeof window!=='undefined'&&!window.artURL&&
  document.documentElement.hasAttribute('data-play')&&
  navigator.onLine!==false&&!navigator.connection?.saveData
}

function load(src,cache){
 const img=new Image()
 pending.add(src)
 img.decoding='async'
 img.fetchPriority='low'
 let settled=false
 const timeout=setTimeout(()=>finish(false),8000)
 function finish(ok){
  if(settled)return
  settled=true
  pending.delete(src)
  clearTimeout(timeout)
  img.onerror=img.onload=null
  if(ok){
   cache.set(src,img)
   if(cache===details&&details.size>4)details.delete(details.keys().next().value)
  }else img.removeAttribute('src')
  schedule()
 }
 img.onerror=()=>finish(false)
 img.onload=async()=>{
  try{await img.decode?.();finish(true)}
  catch{finish(false)}
 }
 img.src=src
}

// Two slots shared by both sizes. A deliberate read gets the next slot;
// sweeping the pointer across a hand never queues all those large images.
function schedule(){
 if(scheduled||pending.size>=2||(!detail&&(!ready||!order.length)))return
 scheduled=true
 const run=()=>{
  scheduled=false
  if(!allowed())return
  if(document.hidden){
   document.addEventListener('visibilitychange',schedule,{once:true})
   return
  }
  if(detail){
   const src=detail
   detail=null
   load(src,details)
  }else if(ready&&order.length)load(dreamArt(order.shift()),thumbnails)
  schedule()
 }
 if(window.requestIdleCallback)window.requestIdleCallback(run,{timeout:350})
 else setTimeout(run,32)
}

export function warmCards(){
 if(started||!allowed())return
 started=true
 const begin=()=>{ready=true;schedule()}
 // Let the cover, fonts and any already visible cards go first.
 if(document.readyState==='complete')begin()
 else window.addEventListener('load',begin,{once:true})
}

export function warmDetail(id){
 if(!Number.isInteger(id)||id<0||id>22||!allowed())return
 const src=dreamArt(id,true)
 detail=null
 if(details.has(src)){
  const img=details.get(src)
  details.delete(src)
  details.set(src,img)
 }else if(!pending.has(src)){
  detail=src
  schedule()
 }
}
