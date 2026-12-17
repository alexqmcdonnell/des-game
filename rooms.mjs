import {Relay} from './relay.mjs'
// The host owns the turn generator. Guests can only return an index for their prompt.
import {seats,names} from './seven-engine.mjs'
const leave='<button class="gold" id="leave">Leave and play solo</button>'
const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const valid=id=>/^[A-HJ-NP-Z2-9]{6}(?:[A-HJ-NP-Z2-9]{6})?$/.test(id)
const mode=new URLSearchParams(location.search).get('game') || 'seven'
const roomID=id=>'des-decisions-'+mode+'-'+id
export function rooms({start,receive,move,drop}){
const links=new Map()
let peer,host,code='',me=0,waiting=false,deadline
const modal=document.querySelector('#lobby')
const $=s=>modal.querySelector(s)
function show(title,body,kind='info'){
 modal.dataset.kind=kind
 modal.innerHTML='<button class="close" aria-label="Close">×</button><h2>'+title+'</h2>'+body
 $('.close').onclick=()=>modal.close()
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function exitRoom(reason=''){
 clearTimeout(deadline)
 const old=peer
 modal.close();waiting=false;peer=host=null;code='';me=0;links.clear()
 old?.destroy()
 history.replaceState(null,'',location.pathname+location.search)
 start()
 if(reason)show('Room closed','<p>'+reason+'</p><button class="gold" id="retry">Multiplayer</button>')
}
function lobby(title,body){
 show(title,body+'<p>'+leave+'</p>','lobby')
 modal.querySelector('.close').remove()
}
modal.addEventListener('cancel',e=>{if(modal.dataset.kind==='lobby')e.preventDefault()})
function displayRoom(){
 const link=new URL(location.href)
 link.hash=code
 lobby('Room '+code,`<p>Share this link or the room code. Keep this tab open while playing.</p>
 <input readonly id="invite" aria-label="Room link" value="${link.href}" style="width:100%;font:inherit;padding:8px">
 <p><button id="copy">Copy link</button></p>
 <p>You’re hosting · ${links.size+1}/4 players</p>
 <p>${seats.slice(1).map(i=>names[i]+(links.has(i)?' ✓':' · AI')).join(' &nbsp; ')}</p>
 <button class="gold" id="begin">Start game</button><p>Open seats will play as AI.</p>`)
 $('#invite').onclick=e=>e.target.select()
 $('#copy').onclick=async e=>{
  try{await navigator.clipboard.writeText(link.href);e.target.textContent='Copied!'}
  catch{$('#invite').select();e.target.textContent='Select and copy the link'}
 }
 $('#begin').onclick=()=>{waiting=false;modal.close();start()}
}
function admit(connection,active){
 connection.on('open',()=>{
  const i=seats.find(i=>i&&!links.has(i))
  if(!waiting||active!==peer||!i){
   connection.send({closed:true})
   setTimeout(()=>connection.close(),800)
   return
  }
  links.set(i,connection)
  connection.send({seat:i})
  displayRoom()
  connection.on('data',msg=>{
   if(waiting||links.get(i)!==connection||!Number.isInteger(msg?.serial)||!Number.isInteger(msg.index))return
   move(i,msg.index,msg.serial)
  })
  function disconnected(){
   if(links.get(i)!==connection)return
   links.delete(i)
   if(waiting){displayRoom();return}
   drop(i)
  }
  connection.on('close',disconnected)
  connection.on('error',disconnected)
 })
}
function connect(id,size=12){

 waiting=true
 code=id||Array.from(crypto.getRandomValues(new Uint8Array(size)),n=>chars[n%chars.length]).join('')
 lobby('Room '+code,'<p>Connecting…</p>')
 const active=peer=code.length===12?new Relay(mode+code,!!id):new Peer(id?undefined:roomID(code),{secure:true})
 const fail=reason=>{if(peer===active)exitRoom(reason)}
 deadline=setTimeout(()=>fail('Couldn’t reach the room. Check the code or try another network.'),25000)
 active.on('error',e=>{
  if(peer!==active)return
  if(active instanceof Relay){fail('The room relay disconnected. Try a direct room or play solo.');return}
  if(!waiting)return
  if(e.type==='peer-unavailable')fail('No room found. Check that the host is still waiting.')
  else if(!active.open||id)fail('The room service didn’t connect. Try again or play solo.')
 })
 active.on('connection',c=>{
  if(id||active!==peer)c.close()
  else admit(c,active)
 })
 active.on('open',()=>{
  if(peer!==active)return
  if(!id){clearTimeout(deadline);displayRoom();return}
  const c=host=active.connect(roomID(id),{reliable:true})
  c.on('close',()=>fail('Lost contact with the host.'))
  c.on('error',()=>fail('The connection to the host failed.'))
  c.on('data',state=>{
   if(c!==host)return
   clearTimeout(deadline)
   if(state?.closed){fail('That room is full or already playing.');return}
   if(state?.seat&&seats.includes(state.seat)){
    me=state.seat
    lobby('Room '+code,'<p>You’re playing as '+names[me]+'. Waiting for the host to deal…</p>')
    return
   }
   if(state?.me!==me||!Number.isInteger(state.serial)||/[<>]/.test(JSON.stringify(state)))return
   if(waiting)modal.close()
   waiting=false
   receive(state)

  })
 })
}
modal.addEventListener('click',e=>{
 if(e.target.id==='leave')exitRoom()
 if(e.target.id==='retry')open()
})
function open(){
 if(code){show('Room '+code,'<p>'+(me?'You’re playing as '+names[me]+'. Leaving lets an AI take over.':'You’re hosting. Leaving closes the room for everyone.')+'</p>'+leave);return}
 show('Multiplayer',`<p>Play a new game with up to three friends. Anyone with the code can join before the deal.</p>
 <button class="gold" id="make">Host a room</button><p>Uses an encrypted relay. For a peer-to-peer connection, <button id="direct">Host direct</button></p>
 <form id="join"><p>Already have a code?</p>
 <input id="roomcode" placeholder="Room code" autocomplete="off" aria-label="Room code" maxlength="12" required style="width:12em;text-transform:uppercase;font:inherit;padding:8px">
 <button>Join</button></form>`)
 $('#make').onclick=()=>connect()
 $('#direct').onclick=()=>connect(null,6)
 $('#join').onsubmit=e=>{
  e.preventDefault()
  const field=$('#roomcode'),id=field.value.trim().toUpperCase()
  if(valid(id))connect(id)
  else{field.setCustomValidity('Enter a 6 or 12 character room code.');field.reportValidity();field.oninput=()=>field.setCustomValidity('')}
 }
}
return {
 links,open,leave:()=>exitRoom(),
 get guest(){return !!host},
 get code(){return code},
 get waiting(){return waiting},
 send(index,serial){host?.send({index,serial})},
 init(){
  const invite=location.hash.slice(1).toUpperCase()
  if(valid(invite))connect(invite)
 }
}
}
