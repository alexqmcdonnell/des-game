import {playerIcon} from './faces.mjs'
// One short-lived identity shared by tabs. Never send the solo game state.
let session,activity,timer,request
function sessionKey(){
 if(session)return session
 const fresh=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 try{
  const key='des.live',saved=JSON.parse(localStorage.getItem(key))
  session=saved?.until>Date.now()?saved.id:fresh
  localStorage.setItem(key,JSON.stringify({id:session,until:Date.now()+3600000}))
 }catch{session=fresh}
 return session
}
function notify(data){
 const button=document.querySelector('.openLive')
 if(button)button.textContent=data?'Live: '+data.count+' online':'Live now'
 document.dispatchEvent(new CustomEvent('liveUpdate',{detail:data}))
}
async function pulse(){
 if(!activity||document.hidden||navigator.onLine===false)return
 request?.abort()
 const controller=request=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),9000)
 try{
  const body={session:sessionKey(),...activity}
  if(body.mode==='home')body.name=knownName()
  const r=await fetch('/api/live',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal})
  if(!r.ok)throw Error()
  const data=await r.json()
  if(request===controller&&body.mode==='home')notify(data)
 }catch{if(request===controller&&activity.mode==='home')notify(null)}
 finally{clearTimeout(timeout)}
}
let memory=''
export function validName(n){
 return /^[\p{L}\p{N}]{1,10}$/u.test(n)&&!/^(you|host)$/i.test(n)
}
export function knownName(){
 try{
  const name=localStorage.getItem('des.online.name')?.normalize('NFC').trim()
  if(name&&validName(name))return name
 }catch{}
 return memory
}
export function rememberName(name){
 memory=name
 try{localStorage.setItem('des.online.name',name)}catch{}
}
export function presence(mode,options={}){
 if(!location.protocol.startsWith('http')||window.artURL)return
 activity={mode,...options}
 if(!timer){
  timer=setInterval(pulse,15000)
  document.addEventListener('visibilitychange',pulse)
  window.addEventListener('pageshow',e=>{if(e.persisted)pulse()})
  window.addEventListener('online',pulse)
  window.addEventListener('offline',()=>notify(null))
 }
 pulse()
}
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const person=(g,i)=>'<span class="gamePerson">'+playerIcon(g.faces[i])+'<bdi>'+escape(g.names[i])+'</bdi></span>'
export function liveNow(){
 const d=document.createElement('dialog')
 d.className='liveNow'
 d.setAttribute('aria-label','Live now')
 d.innerHTML='<div class="feedHead"><div class="powerHead"><h2>Live now</h2><button type="button" aria-label="Close">×</button></div><div class="feedLine" role="status">Checking players…</div></div><div class="gameList"></div>'
 document.body.append(d)
 function update({detail:data}){
  d.querySelector('.feedLine').textContent=data?data.count+' online':'Couldn’t refresh. Retrying…'
  const list=d.querySelector('.gameList')
  const labels={ai:'Playing AI',home:'Main menu',lobby:'In the lobby',finished:'Viewing results'}
  const groups=data?.groups||[]
  const rank=g=>g.status==='home'?3:g.status==='ai'?2:g.status==='lobby'?1:0
  const markup=groups.sort((a,b)=>rank(a)-rank(b)).map(g=>{
   const label=labels[g.status]||'Playing with friends'
   return '<section><div class="gameHeading"><b>'+label+'</b></div><div class="feedRoster">'+g.names.map((_,i)=>person(g,i)).join('')+'</div></section>'
  }).join('')
  if(list.innerHTML!==markup)list.innerHTML=markup
 }
 document.addEventListener('liveUpdate',update)
 d.onclose=()=>{document.removeEventListener('liveUpdate',update);d.remove()}
 d.querySelector('button').onclick=()=>d.close()
 d.showModal()
 pulse()
}
