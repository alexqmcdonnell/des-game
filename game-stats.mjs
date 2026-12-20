// First-party, per-browser counts. Never send a deal seed, seat token or chat.
const key='des.stats.'
const read=k=>{try{return JSON.parse(localStorage.getItem(key+k))}catch{return null}}
const write=(k,v)=>{try{localStorage.setItem(key+k,JSON.stringify(v));return true}catch{return false}}
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
const enabled=()=>read('off')!==true
const day=86400000
export function deviceId(){
 if(!enabled())return null
 const info=read('device')
 if(info?.until>Date.now())return info.id
 const id=random()
 return write('device',{id,until:Date.now()+30*day})?id:null
}
export function statsOption(parent,friends=false){
 const label=document.createElement('label')
 label.className='statsPreference'
 const extra=document.createElement('label')
 extra.className='connectionPreference'
 const share=document.createElement('input')
 share.type='checkbox'
 share.autocomplete='off'
 let name=''
 if(!friends)try{name=localStorage.getItem('des.online.name')?.trim()||''}catch{}
 extra.append(share,'Share IP'+(name?' and '+name:'')+' with game owner (24h)')
 const box=document.createElement('input')
 box.type='checkbox'
 box.checked=enabled()
 extra.hidden=!box.checked
 box.onchange=()=>{
  for(const other of document.querySelectorAll('.statsPreference input'))other.checked=box.checked
  for(const el of document.querySelectorAll('.connectionPreference')){
   el.hidden=!box.checked
   if(!box.checked)el.querySelector('input').checked=false
  }
  write('off',!box.checked)
  if(!box.checked)for(const k of ['device','pending','deal'])write(k,null)
 }
 label.append(box,friends?'Private stats with my name (30 days)':'Device stats (30 days)')
 parent.before(label,extra)
 return ()=>box.checked&&share.checked?{shareIP:true,...(name?{name}:{})}:{}
}

function queue(){
 const list=read('pending')
 return Array.isArray(list)?list.filter(m=>m?.started>Date.now()-7*day):[]
}
let sending=false
async function flush(consent){
 if(sending||!enabled()||!navigator.onLine)return
 sending=true
 try{
  while(enabled()&&queue().length){
   const event=queue()[0]
   if(!event)return
   // Consent travels only with the immediate start request, never in storage.
   const payload=event.id===consent?.id&&!event.finished?{...event,...consent}:event
   const r=await fetch('/api/solo-stats',{method:'POST',headers:{'Content-Type':'application/json'},
    signal:AbortSignal.timeout?.(10000),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,body:JSON.stringify(payload)})
   if(!r.ok&&r.status!==400)break
   // A completion may have superseded this start during the request.
   if(!write('pending',queue().filter(m=>m.id!==event.id||m.finished!==event.finished)))break
  }
 }catch{}finally{sending=false}
}
function send(event,sharing){
 write('pending',[...queue().filter(m=>m.id!==event.id),event].slice(-40))
 void flush(sharing?.shareIP?{...sharing,id:event.id}:null)
}
export function trackDeal(seed,seats,resuming,rematch,sharing){
 const device=deviceId()
 if(!device)return
 const prior=read('deal')
 if(resuming&&(prior?.seed!==seed||!prior.event))return
 const event=resuming?prior.event:{id:random(),device,seats,rematch,started:Date.now(),finished:null}
 if(!resuming){
  write('deal',{seed,event})
  send(event,sharing)
 }
 return ()=>{
  if(enabled()&&read('deal')?.event?.id===event.id){
   write('deal',null)
   send({...event,finished:Date.now()})
  }
 }
}
if(typeof window!=='undefined'){
 window.addEventListener('online',flush)
 window.addEventListener('pageshow',flush)
 void flush()
}
