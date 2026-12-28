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
 const url=new URL('online.html',location.href)
 if(intent.code)url.hash=intent.code
 // Play vs friends can render under a pushed /online.html route while
 // the menu is still mounted. A hash-only jump there just closes it.
 if(location.pathname===url.pathname){
  history.replaceState(null,'',url)
  location.reload()
 }else location.assign(url.href)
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
let prompt,seen='',checking=false,refreshReplay
function later(value){
 try{
  if(value===null)sessionStorage.removeItem('des.later')
  else if(value)sessionStorage.setItem('des.later',JSON.stringify({...value,until:Date.now()+1800000}))
  if(value!==undefined)refreshReplay?.()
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
export function joinAfter(button,replay){
 const original=button.innerHTML
 refreshReplay=()=>{
  if(!button.isConnected){refreshReplay=null;return}
  const saved=later()
  button.classList.toggle('joinGame',!!saved)
  if(!saved){
   button.innerHTML=original
   button.onclick=replay
   return
  }
  button.textContent='Join '+saved.name+'’s game'
  button.onclick=()=>{later(null);friends({code:saved.code})}
 }
 refreshReplay()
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
   if(later()?.id!==offer.id)later(offer)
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
   msg.textContent=switchMessage(current)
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
     if(check?.id!==offer.id||current!==activity)throw Error('This invitation is no longer available.')
     await current.switchSeat(offer.code)
    }catch(error){
     d.querySelector('small').textContent=error.message||'Couldn’t switch lobbies. Check the current game.'
     d.querySelector('button:last-child').disabled=false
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
const switchMessage=current=>current.host&&current.group?'Leave this lobby and pass hosting to the next player?':'Joining will leave this lobby.'
const activityLabel={lobby:'In a lobby',menu:'Main menu',ai:'Playing AI',playing:'Playing friends',results:'Results',finished:'Results'}
function playerRow({name,face,id,status,watch,later,lobby},seated){
 const join=lobby&&id?`<button type="button" class="liveAction" data-join="${id}" data-room="${lobby}">${seated?'Join':'Join lobby'}</button>`:''

 const action=later!=null?'<small class="pending">'+['Invited','Finishing a game','Joining soon'][later]+'</small>':
  join&&!seated?join:
  watch?'<button type="button" class="liveAction" data-watch="'+watch+'">Spectate</button>':
  id?'<button type="button" class="liveAction" data-target="'+id+'">Invite</button>':''
 return '<div class="liveRow"><div>'+person({names:[name],faces:[face]},0)+
  '<small>'+activityLabel[status]+'</small></div>'+
  (seated&&join&&later==null?'<span class="lobbyChoice">'+join+action+'</span>':action)+'</div>'
}

// Both entry points use the same alphabetical list. A status change must not
// move a player to a different section while someone is reading or scrolling.
function directory(panel,lobby=false){
 panel.innerHTML=`<div class="inviteHead"><h3>Online players</h3>
  <button class="closeOnline" type="button" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button>
 </div>
 <input type="search" placeholder="Find a player" aria-label="Find a player" autocomplete="off" hidden>
 <div class="inviteScroll"><div class="onlineList" ${lobby?'id="roomExpected"':''}></div></div>
 <div role="status"></div>`
 const note=panel.querySelector('[role=status]'),list=panel.querySelector('.onlineList')
 const search=panel.querySelector('input'),scroll=panel.querySelector('.inviteScroll')
 let previous,players=[]
 function draw(){
  const query=search.value.trim().toLowerCase()
  const shown=players.filter(p=>p.name.toLowerCase().includes(query))
  const key=JSON.stringify(shown)+query
  if(key===previous)return
  previous=key
  const position=scroll.scrollTop
  const focus=list.contains(document.activeElement)&&document.activeElement.dataset.target
  list.innerHTML=shown.map(p=>playerRow(p,lobby)).join('')||
   '<p class="nobodyOnline">'+(query?'No matches':'No one else online')+'</p>'
  if(focus)list.querySelector('[data-target="'+focus+'"]')?.focus({preventScroll:true})
  scroll.scrollTop=position
 }
 function show(rows){
  players=rows.slice().sort((a,b)=>a.name.localeCompare(b.name,'en',{sensitivity:'base',numeric:true}))
  panel.querySelector('h3').textContent=players.length+' '+(players.length===1?'player':'players')+' online'
  search.hidden=players.length<8&&!search.value
  draw()
 }
 search.oninput=()=>{draw();scroll.scrollTop=0}
 panel.querySelector('.closeOnline').onclick=()=>panel.close()
 panel.onkeydown=e=>e.stopPropagation()
 panel.onclick=e=>{
  if(e.target!==panel)return
  const r=panel.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()
 }
 panel.addEventListener('close',()=>{search.value='';show(players);scroll.scrollTop=0})
 return {note,list,show}
}
export function lobbyInvites(auth,initial,signal){
 const panel=document.querySelector('#onlineGuests')
 const trigger=document.querySelector('#onlineTrigger'),count=document.querySelector('#onlineCount')
 const {note,list,show}=directory(panel,true)
 const valid=()=>panel.isConnected&&!signal.aborted&&!panel.classList.contains('full')
 let busy=false,refreshing=false,players=[]
 async function refresh(){
  if(!valid()||document.hidden||busy||refreshing)return
  refreshing=true
  try{
   const data=await social('lobby',auth)
   if(!valid()||busy)return
   players=data.players
   trigger.hidden=!players.length&&!panel.open
   count.textContent=players.length+' online'
   show(players)
   if(note.dataset.retry)note.textContent=''
  }catch{
   note.dataset.retry='1'
   note.textContent='Checking connection…'
  }finally{refreshing=false}
 }
 function open(){
  if(!valid()||panel.open)return
  panel.showModal()
  refresh()
 }
 trigger.onclick=open
 panel.addEventListener('rosterchange',refresh)
 panel.onclose=()=>{
  trigger.hidden=!valid()||!players.length
  if(!busy)note.textContent=''
 }
 async function send(target){
  if(busy||!valid())return
  busy=true
  delete note.dataset.retry
  note.textContent='Inviting…'
  try{
   await social('invite',{...auth,target})
   note.textContent=''
   const person=players.find(p=>p.id===target)
   if(person){person.later=0;show(players)}
  }catch(e){note.textContent=e.message}
  finally{busy=false;await refresh()}
 }
 list.onclick=e=>{
  const {target,join,room}=e.target.dataset
  if(target)return send(target)
  const player=players.find(p=>p.id===join&&p.lobby===room)
  if(!busy&&join&&player)confirmSwitch(player)
 }
 function confirmSwitch(player){
  const d=document.createElement('dialog')
  d.className='gameOffer'
  d.innerHTML='<h2></h2><p></p><div><button>Join lobby</button><button>Stay here</button></div><small role="status"></small>'
  d.querySelector('h2').textContent='Join '+player.name+'’s lobby?'
  d.querySelector('p').textContent=switchMessage(activity)
  panel.append(d)
  d.onclose=()=>d.remove()
  d.onkeydown=e=>e.stopPropagation()
  const [go,cancel]=d.querySelectorAll('button')
  cancel.onclick=()=>d.close()
  go.onclick=async()=>{
   if(busy||!valid())return
   busy=go.disabled=cancel.disabled=true
   d.oncancel=e=>e.preventDefault()
   try{
    const {code}=await social('joinLobby',{target:player.id,room:player.lobby})
    if(!valid()||activity.code!==auth.code||code===auth.code)throw Error('Check your current lobby.')
    await activity.switchSeat(code)
    later(null)
    friends({code})
   }catch(error){
    d.querySelector('small').textContent=error.message
    busy=go.disabled=cancel.disabled=false
    d.oncancel=null
   }
  }
  d.showModal()
 }
 const poll=setInterval(()=>{if(!panel.isConnected||signal.aborted)clearInterval(poll);else refresh()},3500)
 signal.addEventListener('abort',()=>{clearInterval(poll);panel.close()},{once:true})
 if(initial)send(initial).then(open)
 else refresh()
}
export function liveNow(){
 const d=document.createElement('dialog')
 d.className='liveNow playerDirectory'
 d.setAttribute('aria-label','Online players')
 const {note,list,show}=directory(d)
 document.body.append(d)
 function update({detail:data}){
  if(!data){note.textContent='Couldn’t refresh. Retrying…';return}
  note.textContent=''
  show(data.groups.flatMap(g=>g.names.map((name,i)=>({name,face:g.faces[i],status:g.status,id:g.targets?.[i],watch:g.watch,lobby:g.lobbies?.[i]}))))
 }
 document.addEventListener('liveUpdate',update)
 d.onclose=()=>{document.removeEventListener('liveUpdate',update);d.remove()}
 list.onclick=async e=>{
  const {target,watch,join,room}=e.target.dataset
  if(target)return friends({target})
  if(!watch&&!join)return
  e.target.disabled=true
  try{
   const {code}=await social(join?'joinLobby':'watch',{target:join||watch,room})
   if(d.open)friends({code,watch:!!watch})
  }catch(err){
   note.textContent=err.message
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
