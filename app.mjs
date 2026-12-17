import "./hover.mjs"
import {create,play,cards,seats,names} from './engine.mjs'
import {choose,talk} from './ai.mjs'
const $=s=>document.querySelector(s),board=$('#board'),modal=$('#modal')
let g,run,q,timer,serial=0,busy=false,selected=-1,me=0,view,peer,host,code='',waiting=false
const links=new Map(),human=i=>!i||links.has(i)
const portraits=['','cards/p0.webp','cards/p1.webp','cards/p2.webp']
const label=i=>i===me?'You':i?names[i]:'Host'
function start(){
 clearTimeout(timer);waiting=false;modal.close();g=create();run=play(g)
 g.speech=['','I’m racing to six. Try to keep up!','I’m keeping an eye on the leader.','I like a little insurance.']
 step()
}
function step(a){
 q=run.next(a).value;serial++
 if(q&&!human(q.i)){
  const action=choose(g,q,['balance','race','attack','guard'][q.i])
  if(q.type!=='discard')g.speech[q.i]=talk(g,q,action,links.size>0)
  send()
  timer=setTimeout(()=>step(action),fast?110:q.type==='discard'?310:q.type==='play'?1320:930)
 }else send()
}
function send(){
 for(const i of [0,...links.keys()]){
  const state={me:i,serial,rows:g.rows,shield:g.shield,hand:g.hands[i],counts:g.hands.map(h=>h.length),
    deck:g.deck.length,trash:g.trash,log:g.log,round:g.round,winner:g.winners[0]??-1,
    speech:g.speech,people:[0,...links.keys()],active:q?.i,question:q?.i===i?q:null,tray:g.tray}
  if(i===0)receive(state)
  else links.get(i).send(state)
 }
}
function receive(state){view=state;me=state.me;busy=false;selected=-1;render()}
function move(a){
 if(busy||!view.question)return
 busy=true
 const index=view.question.options.indexOf(a)
 if(host)host.send({index,serial:view.serial})
 else step(a)
}
function art(c){return '<img src="cards/'+c+'.webp" alt="'+cards[c].name+' — '+cards[c].power+'. '+cards[c].text+'">'}
function face(c,cls='',action='info',index=''){
 return `<button class="card ${cls}" data-c="${c}" data-action="${action}" data-index="${index}">${art(c)}</button>`
}
function row(i){
 const r=view.rows[i]
 return '<div class="row">'+Array.from({length:Math.max(6,r.length)},(_,k)=>k<r.length?face(r[k],r[k]===5?(view.shield[i]?'shield':'spent'):''):'<span class="slot">✦</span>').join('')+'</div>'
}
function render(){
 const v=view,p=v.question,t=p?.type,w=v.winner
 const rivals=[1,2,3].map(j=>(j+me)%4)
 const title=w>=0?(me===w?'You win!':label(w)+' wins!'):p?({play:'Your turn',discard:'Discard '+(v.hand.length-4),bonus:'FastPass!',attack:'Pick a target',revive:'Resuscitate',inspect:'Inspect a hand',drink:'Pick a drink',offer:'Who gets first pick?'})[t]:label(v.active)+'’s turn'
 const sub=w>=0?'Six unique Deses on the team.':!p?v.log[0]?event(v.log[0]):'Deciding what to play…':({play:'Play a Des to join your team and use its power.',discard:'Choose cards to discard until you have four.',bonus:'Play a common Des for free.',attack:'A shield blocks one attack.',revive:'Take one discard into your hand.',inspect:'Take a card from '+label(p.j)+'’s hand.',drink:'Take one of the three cards.',offer:'A rival takes one. You keep two and draw one.'})[t]
 board.innerHTML=`<section class="top"><b>Round ${v.round}</b><strong>Build a team of <mark>6 unique Deses</mark> to win!</strong><button id="speed">${fast?'▶▶ Fast':'▶ Normal'}</button></section>
 <section class="rivals">${rivals.map(i=>`<article class="seat s${i} ${v.active===i?'active':''}"><div class="person">${i?`<img src="${portraits[i]}" alt="">`:'<b>H</b>'}
 <div><div class="name">${label(i)} <small>${v.people.includes(i)?'LIVE':'AI'}</small></div><span>${v.counts[i]} in hand</span></div><strong>${v.rows[i].length}<small>/6</small></strong></div>
 <div class="quote">${v.people.includes(i)?(v.active===i?'Choosing a move…':'At the table'):v.speech[i]}</div>${row(i)}</article>`).join('')}</section>
 <section class="middle"><div class="pile"><div class="back">DES<br>DECISIONS</div>Deck · ${v.deck}</div>
 <div class="team"><h2>Your team <mark>${v.rows[me].length}/6</mark></h2>${row(me)}</div>
 <div class="pile">${v.trash.length?face(v.trash.at(-1),'','pile'):'<button class="slot" data-action="pile">×</button>'}Discard · ${v.trash.length}</div></section>
 <section class="bottom"><div class="prompt" aria-live="polite"><h2>${title}</h2><p>${sub}</p>${w>=0&&!host?'<button class="gold" id="again">Deal again</button>':''}</div>
 <div class="hand">${v.hand.map((c,k)=>face(c,(v.rows[me].includes(c)?'repeat ':'')+(selected===k?'chosen':''),['play','discard','bonus'].includes(t)&&p.options.includes(c)?'select':'info',k)).join('')}</div></section>
 <div class="foot">Your hand · ${v.hand.length} &nbsp; / &nbsp; ${code?'Room '+code:'Solo game'}</div>`
 $('#speed').onclick=()=>{fast=!fast;render()}
 if($('#again'))$('#again').onclick=start
 if(modal.dataset.kind==='pick'||modal.dataset.kind==='hand')modal.close()
 if(t&&['attack','offer','inspect','drink','revive'].includes(t)){
  const list=t==='inspect'?p.shown:t==='drink'?v.tray:p.options
  show(title,`<p>${sub}</p>${t==="offer"?'<div class="grid">'+v.tray.map(c=>art(c)).join("")+"</div>":""}<div class="grid">${list.map(a=>{
   const j=t==='offer'?a:a.j,c=t==='attack'?a.x:t==='offer'?undefined:a
   return `<button class="choice" data-opt="${p.options.indexOf(a)}">${c!==undefined?art(c):j?'<img src="'+portraits[j]+'" alt="">':''}${j!==undefined?label(j)+(t==='attack'&&v.shield[j]?' · Shield':''):cards[c].name}</button>`
  }).join('')}</div>`,'pick')
 }
}
function event(e){return (e.i?names[e.i]:(me?'Host':'You'))+' '+(me?e.msg.replace(/\byou\b/g,'Host'):e.msg)}
function show(title,body,kind='info'){
 modal.dataset.kind=kind
 modal.innerHTML=(kind==='pick'?'':'<button class="close" aria-label="Close">×</button>')+'<h2>'+title+'</h2>'+body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
modal.oncancel=e=>{if(modal.dataset.kind==='pick')e.preventDefault()}
let fast=false
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.matches('.close')){modal.close();return}
 if(b.dataset.opt!==undefined){modal.close();move(view.question.options[+b.dataset.opt]);return}
 const c=+b.dataset.c
 if(b.dataset.action==='pile'){show('Discard pile','<div class="grid">'+(view.trash.slice().reverse().map(x=>face(x)).join('')||'No discards yet.')+'</div>');return}
 if(!Number.isInteger(c))return
 const select=b.dataset.action==='select',discard=view.question?.type==='discard'
 show(cards[c].name,`<div class="large">${art(c)}</div>${select?`<p>${discard?'This card goes to the discard pile.':view.rows[me].includes(c)?'Repeat • Replace the old copy and use the power again.':'New type • Add to your team.'}</p><button class="gold" id="commit">${discard?'Discard':'Play'} ${cards[c].name}</button>`:''}`,select?'hand':'info')
 if(select)$('#commit').onclick=()=>{modal.close();move(c)}
})
$('#rules').onclick=()=>show('How to play',`<p>Build a team of six different types of Des. Play one card per turn. Put it at the end of your team and use its power immediately. Finish the power, then refill or discard down to four.</p>
<p>The starting hands are 3, 3, 4 and 5 cards in turn order. Each has two different commons. Play a repeat to replace and discard your old copy. You still get its power, but no extra type.</p>
<p>Ref, Pickleball, Home Inspector and Curling attack one rival. A ready Officer blocks once. If there’s no legal target, draw two instead. Moving a card between teams doesn’t fire it. Disney’s bonus play does. Reshuffle discards when the deck runs out.</p>
<p>Tap cards to read them. Pick a hand card and confirm to play. The first team with six types at turn end wins.</p><div class="grid">${cards.map(c=>face(c.id)).join('')}</div>`)
$('#history').onclick=()=>show('Play log',view.log.map(e=>`<div class="entry">${e.c===undefined?'':face(e.c)} R${e.round} · ${event(e)}</div>`).join('')||'The first play is yours.')
$('#reset').onclick=()=>{
 if(host){show('Leave room?',leave);return}
 show('New game?', '<p>Deal a fresh hand to everyone at the table.</p><button class="gold" id="deal">Deal again</button>')
 $('#deal').onclick=start
}

import {Relay} from './relay.mjs'
// The host owns the turn generator. Guests can only return an index for their prompt.
const leave='<button class="gold" id="leave">Leave and play solo</button>'
const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const valid=id=>/^[A-HJ-NP-Z2-9]{6}(?:[A-HJ-NP-Z2-9]{6})?$/.test(id)
const roomID=id=>'des-decisions-2-'+id
let deadline
function exitRoom(reason=''){
 clearTimeout(deadline)
 const old=peer
 peer=host=null;code='';me=0;links.clear()
 old?.destroy()
 history.replaceState(null,'',location.pathname)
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
 $('#begin').onclick=start
}
function admit(connection){
 connection.on('open',()=>{
  const i=seats.find(i=>!human(i))
  if(!waiting||!i){
   connection.send({closed:true})
   setTimeout(()=>connection.close(),800)
   return
  }
  links.set(i,connection)
  connection.send({seat:i})
  displayRoom()
  connection.on('data',msg=>{
   if(waiting||links.get(i)!==connection||q?.i!==i||msg?.serial!==serial)return
   const k=msg.index
   if(Number.isInteger(k)&&k>=0&&k<q.options.length)step(q.options[k])
  })
  function drop(){
   if(links.get(i)!==connection)return
   links.delete(i)
   if(waiting){displayRoom();return}
   g.speech[i]='AI here. I’ll take over!'
   if(q?.i===i)step(choose(g,q))
   else send()
  }
  connection.on('close',drop)
  connection.on('error',drop)
 })
}
function connect(id,size=12){
 clearTimeout(timer)
 waiting=true
 code=id||Array.from(crypto.getRandomValues(new Uint8Array(size)),n=>chars[n%chars.length]).join('')
 lobby('Room '+code,'<p>Connecting…</p>')
 const active=peer=code.length===12?new Relay(code,!!id):new Peer(id?undefined:roomID(code),{secure:true})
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
  else admit(c)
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
   if(waiting||state.round===1&&!state.log.length)modal.close()
   waiting=false
   receive(state)
   $('#speed').hidden=true
  })
 })
}
document.addEventListener('click',e=>{
 if(e.target.id==='leave')exitRoom()
 if(e.target.id==='retry')$('#friends').click()
})
$('#friends').onclick=()=>{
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
start()
const invite=location.hash.slice(1).toUpperCase()
if(valid(invite))connect(invite)
