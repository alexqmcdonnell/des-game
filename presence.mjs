import {playerIcon} from './faces.mjs'
// A single browser represents one player. Hidden tabs stop advertising.
// Neither the public directory nor the receiving browser sees a seat key.
let session,activity,timer,request
function sessionKey(){
 if(session)return session
 const fresh=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
 try{
  const key='des.playerPresence',saved=JSON.parse(localStorage.getItem(key))
  session=saved?.until>Date.now()?saved.id:fresh
  localStorage.setItem(key,JSON.stringify({id:session,until:Date.now()+86400000}))
 }catch{session=fresh}
 return session
}
function notify(data){
 const button=document.querySelector('.openLive')
 if(button){
  button.hidden=!data?.count
  button.textContent='Live: '+(data?.count||0)+' online'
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
  if(body.mode==='home'&&knownName())Object.assign(body,{mode:'menu',name:knownName(),available:true})
  if(body.mode==='room')body.mode='friends'
  const r=await fetch('/api/live',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:controller.signal})
  if(!r.ok)throw Error()
  const data=await r.json()
  if(request===controller&&activity.mode==='home')notify(data)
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
 prompt?.close()
 activity={mode,...options}
 if(mode==='ai'||mode==='results')activity.available=true
 if(!timer){
  setInterval(inbox,4000)
  timer=setInterval(pulse,10000)
  document.addEventListener('visibilitychange',()=>{pulse();inbox()})
  window.addEventListener('pageshow',e=>{if(e.persisted)pulse()})
  window.addEventListener('online',pulse)
  window.addEventListener('offline',()=>notify(null))
 }
 pulse()
 inbox()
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
 if(!activity||document.hidden||!navigator.onLine||checking)return
 if(activity.mode==='room'&&!activity.lobby||activity.mode==='home'&&!knownName())return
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
  if(seen===offer.id||document.querySelector('dialog[open]:not(.dreamWelcome):not(.liveNow)'))return
  const solo=current.mode==='ai'
  const leaving=current.mode==='room'
  if(leaving&&current.code===offer.code)return
  seen=offer.id
  const d=prompt=document.createElement('dialog')
  d.className='gameOffer'
  d.setAttribute('aria-labelledby','offerTitle')
  d.innerHTML='<h2 id="offerTitle"></h2><div><button class="ui-primary">Join now</button><button>After this game</button></div><small role="status"></small>'
  d.querySelector('h2').textContent=offer.name+' invited you to play'
  if(!solo)d.querySelector('button:last-child').textContent=leaving?'Stay here':'Not now'
  if(leaving){
   const msg=document.createElement('p')
   msg.textContent=current.host&&current.group?'Leave this lobby and pass hosting to the next player?':'Joining will leave this lobby.'
   d.querySelector('h2').after(msg)
  }
  document.body.append(d)
  const end=solo?popDown(d):setTimeout(()=>d.close(),15000)
  d.onclose=()=>{clearTimeout(end);d.remove();if(prompt===d)prompt=null}
  d.onkeydown=e=>e.stopPropagation()
  d.querySelector('button').onclick=async()=>{
   if(leaving){
    clearTimeout(end)
    for(const b of d.querySelectorAll('button'))b.disabled=true
    try{
     const {offer:check}=await social('inbox')
     if(check?.id!==offer.id||current!==activity)throw Error()
     const r=await fetch('/api/table',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({code:current.code,token:current.token,action:'leave',switching:true}),signal:AbortSignal.timeout(8000)})
     if(!r.ok||!(await r.json()).left)throw Error()
    }catch{
     d.querySelector('small').textContent='Couldn’t switch lobbies. Check the current game.'
     setTimeout(()=>d.close(),3000)
     return
    }
   }
   later(null)
   d.close()
   friends({code:offer.code})
  }
  d.querySelector('button:last-child').onclick=async e=>{
   if(!solo)return d.close()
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
  if(!solo)d.showModal()
 }catch{}finally{checking=false}
}
const activityLabel={lobby:'In a lobby',menu:'Main menu',ai:'Playing AI',results:'Results',finished:'Results'}
const playerRow=(name,face,id,label,status)=>'<div class="liveRow"><div>'+person({names:[name],faces:[face]},0)+
 (status?'<small>'+activityLabel[status]+'</small>':'')+'</div>'+
 (id?'<button type="button" class="liveAction" data-target="'+id+'">'+label+'</button>':'')+'</div>'
// A lobby refresh never replaces the roster, an open chat, or a name edit.
export function lobbyInvites(auth,initial,signal){
 const panel=document.querySelector('#onlineGuests'),expected=document.querySelector('#roomExpected')
 let busy=false,refreshing=false,previous,priorRoster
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
   const html=available.map(p=>playerRow(p.name,p.face,p.id,'Invite',p.status)).join('')||
    '<p class="nobodyOnline">No one else online</p>'
   if(previous!==html){
    list.innerHTML=html
    previous=html
    panel.querySelector('#onlineCount').textContent=available.length||''
   }
   if(note.dataset.retry)note.textContent=''
  }catch{
   note.dataset.retry='1'
   note.textContent='Checking connection…'
  }finally{refreshing=false}
 }
 async function send(target){
  if(busy||!valid())return
  busy=true
  delete note.dataset.retry
  panel.hidden=false
  note.textContent='Inviting…'
  try{
   await social('invite',{...auth,target})
   note.textContent=''
  }catch(e){note.textContent=e.message}
  finally{busy=false;refresh()}
 }
 list.onclick=e=>{if(e.target.dataset.target)send(e.target.dataset.target)}
 const poll=setInterval(()=>{if(!valid())clearInterval(poll);else refresh()},3500)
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
  const available=data.groups.filter(g=>g.status!=='playing')
  line.textContent=data.count?data.count+(data.count===1?' player':' players')+' online':'No one else is online.'
  const roster=g=>'<div class="feedRoster"><div class="liveMembers">'+g.names.map((_,i)=>person(g,i)).join('')+'</div>'+(g.watch?'<button class="liveAction" data-watch="'+g.watch+'">Spectate</button>':'')+'</div>'
  const section=(title,content)=>'<section><h3 class="gameHeading">'+title+'</h3>'+content+'</section>'
  const markup=(rooms.length?section('Playing with friends',rooms.map(roster).join('')):'')
   +available.map(g=>section(activityLabel[g.status],g.names.map((name,i)=>playerRow(name,g.faces[i],g.targets?.[i],'Invite')).join(''))).join('')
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

// Keep social events out of the turn log and leave the table interactive.
function popDown(d){
 d.classList.add('socialToast')
 d.setAttribute('role','status')
 let start,closing=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const end=setTimeout(dismiss,5000)
 function dismiss(){
  if(closing)return
  closing=true
  clearTimeout(end)
  d.style.pointerEvents='none'
  const finish=()=>d.close()
  if(reduced)return finish()
  d.animate([{}, {transform:'translateY(-130%)',opacity:0}],{duration:165,easing:'ease-in',fill:'forwards'}).finished.then(finish,finish)
 }
 d.onpointerdown=e=>{if(e.isPrimary)start=e.clientY}
 d.onpointermove=e=>{
  if(start==null||!e.isPrimary||closing)return
  const dy=Math.min(0,e.clientY-start)
  if(dy<-6)d.setPointerCapture(e.pointerId)
  if(!reduced)d.style.transform='translateY('+dy+'px)'
  if(dy<-30)dismiss()
 }
 d.onpointercancel=d.onpointerup=()=>{start=null;d.style.transform=''}
 d.addEventListener('click',e=>{if(closing)e.stopImmediatePropagation()},true)
 d.addEventListener('close',()=>clearTimeout(end))
 // Non-modal show() would steal focus from chat or the current move.
 d.open=true
 if(!reduced)d.animate([{transform:'translateY(-130%)'},{transform:'translateY(4px)',offset:.8},{transform:'none'}],{duration:300,easing:'ease-out'})
 return end
}
