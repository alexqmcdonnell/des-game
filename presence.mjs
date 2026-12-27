import {playerIcon} from './faces.mjs'
// Keep a menu tab from clearing a game in another tab. Never send the solo game state.
let session,activity,timer,request
function sessionKey(){
 if(session)return session
 const fresh=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 try{
  const key='des.live',saved=JSON.parse(sessionStorage.getItem(key))
  session=saved?.until>Date.now()?saved.id:fresh
  sessionStorage.setItem(key,JSON.stringify({id:session,until:Date.now()+3600000}))
 }catch{session=fresh}
 return session
}
function notify(data){
 const button=document.querySelector('.openLive')
 if(button){
  button.hidden=!data?.count
  button.textContent='Live: '+(data?.count||0)+' playing'
 }
 document.dispatchEvent(new CustomEvent('liveUpdate',{detail:data}))
}
async function pulse(){
 if(!activity||document.hidden||navigator.onLine===false)return
 request?.abort()
 const controller=request=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),9000)
 try{
  const body={session:sessionKey(),...activity}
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
  const line=d.querySelector('.feedLine')
  const list=d.querySelector('.gameList')
  if(!data){
   line.textContent='Couldn’t refresh. Retrying…'
   list.replaceChildren()
   return
  }
  const rooms=data.groups.filter(g=>g.status==='playing')
  const solo=data.groups.find(g=>g.status==='ai')
  line.textContent=data.count?data.count+(data.count===1?' player':' players')+' in game':'No one’s playing right now.'
  const roster=g=>'<div class="feedRoster">'+g.names.map((_,i)=>person(g,i)).join('')+'</div>'
  const section=(title,content)=>'<section><h3 class="gameHeading">'+title+'</h3>'+content+'</section>'
  const markup=(rooms.length?section('Playing with friends',rooms.map(roster).join('')):'')
   +(solo?section('Playing AI',roster(solo)):'')
  if(list.innerHTML!==markup)list.innerHTML=markup
 }
 document.addEventListener('liveUpdate',update)
 d.onclose=()=>{document.removeEventListener('liveUpdate',update);d.remove()}
 d.querySelector('button').onclick=()=>d.close()
 d.showModal()
 pulse()
}
