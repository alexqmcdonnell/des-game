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
 if(activity?.mode==='results'&&!later())activity={mode:'home'}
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
 if(mode!=='ai')prompt?.close()
 activity={mode,...options}
 if(mode==='ai'){
  activity.available=true
  inbox()
 }
 if(!timer){
  setInterval(inbox,4000)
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
// A one-use navigation intent avoids auto-joining from an arbitrary URL.
// Reuse the friends form so missing names and collisions work as usual.
function friends(intent){
 try{sessionStorage.setItem('des.arrival',JSON.stringify(intent))}catch{}
 location.assign('online.html'+(intent.code?'#'+intent.code:''))
}
export function arrival(code){
 try{
  const intent=JSON.parse(sessionStorage.getItem('des.arrival'))
  sessionStorage.removeItem('des.arrival')
  if(intent&&(intent.code||'')===code)return intent
 }catch{}
}
async function social(mode,fields={}){
 const r=await fetch('/api/live',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({session:sessionKey(),mode,...fields}),signal:AbortSignal.timeout(8000)})
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'Please try again.')
 return result
}
let prompt,seen='',checking=false
function later(value){
 try{
  if(value===null)sessionStorage.removeItem('des.later')
  else if(value)sessionStorage.setItem('des.later',JSON.stringify({...value,until:Date.now()+1800000}))
  const saved=JSON.parse(sessionStorage.getItem('des.later'))
  if(saved?.until>Date.now())return saved
 }catch{}
}
export function soloFinished(){
 if(activity?.mode==='ai'&&later()){
  // Only an actual result can signal that a guest is about to join.
  presence('results',{name:activity.name,face:activity.face})
 }else presence('home')
}
export function joinAfter(button){
 const saved=later()
 if(!saved)return false
 button.classList.add('joinGame')
 button.textContent='Join '+saved.name+'’s game'
 button.onclick=()=>{later(null);friends({code:saved.code})}
 return true
}
async function inbox(){
 if(activity?.mode!=='ai'||document.hidden||!navigator.onLine||checking)return
 checking=true
 const current=activity
 try{
  const {offer}=await social('inbox')
  if(current!==activity||document.hidden)return
  if(!offer){
   prompt?.close()
   if(later())later(null)
   return
  }
  if(offer.later){
   if(!later())later(offer)
   return
  }
  if(seen===offer.id||document.querySelector('dialog[open]'))return
  seen=offer.id
  const d=prompt=document.createElement('dialog')
  d.className='gameOffer'
  d.setAttribute('aria-labelledby','offerTitle')
  d.innerHTML='<h2 id="offerTitle"></h2><div><button class="ui-primary">Join now</button><button>After this game</button></div><small role="status"></small>'
  d.querySelector('h2').textContent=offer.name+' invited you to play!'
  document.body.append(d)
  const end=setTimeout(()=>d.close(),15000)
  d.onclose=()=>{clearTimeout(end);d.remove();if(prompt===d)prompt=null}
  d.onkeydown=e=>e.stopPropagation()
  d.querySelector('button').onclick=()=>{
   later(null)
   d.close()
   friends({code:offer.code})
  }
  d.querySelector('button:last-child').onclick=async e=>{
   e.currentTarget.disabled=true
   clearTimeout(end)
   try{
    const reply=await social('later',{id:offer.id})
    if(reply.offer?.id!==offer.id)throw Error()
    later(offer)
    d.close()
   }catch{
    d.querySelector('small').textContent='Couldn’t save this invite. Try joining now.'
    setTimeout(()=>d.close(),4000)
   }
  }
  d.showModal()
 }catch{}finally{checking=false}
}
const playerRow=(name,face,id,label)=>'<div class="liveRow">'+person({names:[name],faces:[face]},0)+
 (id?'<button type="button" class="liveAction" data-target="'+id+'">'+label+'</button>':'')+'</div>'
// A lobby refresh never replaces the roster, an open chat, or a name edit.
export function lobbyInvites(auth,initial,signal){
 const panel=document.querySelector('#onlineGuests'),expected=document.querySelector('#roomExpected')
 let busy=false,refreshing=false,previous,priorRoster,compact
 const details=panel.querySelector('details')
 const note=panel.querySelector('[role=status]'),list=panel.querySelector('.onlineList')
 const valid=()=>panel.isConnected&&!signal.aborted
 async function refresh(){
  if(!valid()||document.hidden||busy||refreshing||panel.classList.contains('full'))return
  refreshing=true
  try{
   const {players}=await social('lobby',auth)
   if(!valid()||busy)return
   const pending=players.filter(p=>p.later!=null)
   const roster=pending.map(p=>'<div class="liveRow">'+person({names:[p.name],faces:[p.face]},0)+
    '<small>'+['Invited','Finishing a game','Joining soon'][p.later]+'</small></div>').join('')
   if(priorRoster!==roster||expected.childElementCount!==pending.length){expected.innerHTML=roster;priorRoster=roster}
   const available=players.filter(p=>p.later==null)
   const html=available.map(p=>playerRow(p.name,p.face,p.id,'Invite')).join('')
   if(previous!==html){
    list.innerHTML=html
    previous=html
    if(compact!==(available.length>2)){
     compact=available.length>2
     details.open=!compact
    }
    details.querySelector('summary').textContent=compact?'Invite players · '+available.length+' playing AI':'Playing AI'
   }
   panel.hidden=!html&&!note.textContent
  }catch{}finally{refreshing=false}
 }
 async function send(target){
  if(busy||!valid())return
  busy=true
  panel.hidden=false
  note.textContent='Inviting…'
  try{
   await social('invite',{...auth,target})
   note.textContent=''
  }catch(e){note.textContent=e.message}
  finally{busy=false;refresh()}
 }
 list.onclick=e=>{if(e.target.dataset.target)send(e.target.dataset.target)}
 const poll=setInterval(()=>{if(!valid())clearInterval(poll);else refresh()},4000)
 signal.addEventListener('abort',()=>clearInterval(poll),{once:true})
 if(initial)send(initial)
 else refresh()
}
export function liveNow(){
 const d=document.createElement('dialog')
 d.className='liveNow'
 d.onclick=e=>{
  if(e.target!==d)return
  const rect=d.getBoundingClientRect()
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)d.close()
 }
 d.setAttribute('aria-label','Live now')
 d.innerHTML='<div class="feedHead"><div class="powerHead"><h2>Live now</h2><button type="button" aria-label="Close">×</button></div><div class="feedLine" role="status">Checking players…</div></div><div class="gameList"></div>'
 document.body.append(d)
 let last
 function update({detail:data}){
  const line=d.querySelector('.feedLine')
  const list=d.querySelector('.gameList')
  if(!data){
   line.textContent='Couldn’t refresh. Retrying…'
   last=null
   list.replaceChildren()
   return
  }
  const rooms=data.groups.filter(g=>g.status==='playing')
  const solo=data.groups.find(g=>g.status==='ai')
  line.textContent=data.count?data.count+(data.count===1?' player':' players')+' in game':'No one’s playing right now.'
  const roster=g=>'<div class="feedRoster"><div class="liveMembers">'+g.names.map((_,i)=>person(g,i)).join('')+'</div>'+(g.watch?'<button class="liveAction" data-watch="'+g.watch+'">Spectate</button>':'')+'</div>'
  const section=(title,content)=>'<section><h3 class="gameHeading">'+title+'</h3>'+content+'</section>'
  const markup=(rooms.length?section('Playing with friends',rooms.map(roster).join('')):'')
   +(solo?section('Playing AI',solo.names.map((name,i)=>playerRow(name,solo.faces[i],solo.targets?.[i],'Invite')).join('')):'')
  if(last!==markup){list.innerHTML=markup;last=markup}
 }
 document.addEventListener('liveUpdate',update)
 d.onclose=()=>{document.removeEventListener('liveUpdate',update);d.remove()}
 d.querySelector('button').onclick=()=>d.close()
 d.querySelector('.gameList').onclick=async e=>{
  const {target,watch}=e.target.dataset
  if(target)return friends({target})
  if(!watch)return
  e.target.disabled=true
  try{
   const {code}=await social('watch',{target:watch})
   if(d.open)friends({code,watch:true})
  }catch(err){
   d.querySelector('.feedLine').textContent=err.message
   e.target.disabled=false
  }
 }
 d.showModal()
 pulse()
}
