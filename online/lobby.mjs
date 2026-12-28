import {shareTitle} from '../lobby-share.mjs'
import {dreamArt} from '../dream-face.mjs'
import {getCard} from '../lineup.mjs'
import {presence,arrival,lobbyInvites,knownName} from '../presence.mjs'
import {tableChat} from '../table-chat.mjs'
import {face,faceCount,freeFace} from '../faces.mjs'
import {artWall,menuCover,backArrow,arrow} from '../intro.mjs?v=69'
// Room URLs contain an invitation only. The random key proving ownership
// of a seat stays in the player's browser and goes only to the game API.
import {renderSVG} from '../invite-qr.mjs'
import {teach} from '../teach.mjs?v=54'

const $=selector=>document.querySelector(selector)
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const newCode=()=>Array.from(random(10),b=>alphabet[b%32]).join('')
const newKey=()=>Array.from(random(32),b=>b.toString(16).padStart(2,'0')).join('')
const format=code=>code.slice(0,5)+' '+code.slice(5)
const clean=s=>s.trim().split('#').at(-1).replace(/[\s-]/g,'').toUpperCase()
const valid=code=>/^[A-Z2-9]{10}$/.test(code)
const watchKey=code=>'des.online.watch.'+code
const seatKey=code=>'des.online.seat.'+code
const lastKey='des.online.last'
const lobbyKey='des.online.lobby'
const finishedGame=data=>data?.status==='finished'&&(!data.ready||data.ready.length===data.names.length)&&(!data.tie||data.tie.champion!=null)
const savedName='des.online.name'
function get(key){
 try{return localStorage.getItem(key)}catch{return null}
}
function save(key,value){
 try{
  if(value)localStorage.setItem(key,value)
  else localStorage.removeItem(key)
  return true
 }catch{return false}
}
function invite(code,host){
 const url=new URL('online.html',location.href)
 if(host)url.searchParams.set('host',host)
 url.hash=code
 return url.href
}
const artwork=menuCover('roomCover')
const linkIcon='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 13a5 5 0 0 0 7.5.6l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.6l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>'


// An in-person invite encodes the same URL as Copy link. No seat token
// or network request is needed, even on the home Wi-Fi edition.
function setupQR(url){
 const toggle=$('#roomToggleQR'),panel=$('#roomQR')
 try{
  toggle.innerHTML=renderSVG(url,{border:4,ecc:'M',pixelSize:1})
  toggle.firstElementChild.setAttribute('aria-hidden','true')
 }catch{
  toggle.hidden=true
  return
 }
 panel.replaceChildren()
 const sheet=$('#roomScan')
 toggle.onclick=()=>{
  if(!panel.firstChild)panel.append(toggle.firstElementChild.cloneNode(true))
  panel.hidden=false
  toggle.setAttribute('aria-expanded','true')
  sheet.showModal()
 }
 sheet.onclose=()=>{
  panel.hidden=true
  toggle.setAttribute('aria-expanded','false')
 }
}

export function connect({endpoint,onState,cover}){
 const incoming=arrival(clean(location.hash))
 let target=incoming?.target
 const lifetime=new AbortController()
 const events={signal:lifetime.signal}
 const board=$('#board')
 const menu=document.createElement('dialog')
 menu.id='roomMenu'
 menu.className='roomPanel'
 menu.setAttribute('aria-labelledby','roomHeading')
 menu.addEventListener('keydown',e=>e.stopPropagation())
 const banner=document.createElement('div')
 banner.id='roomBanner'
 banner.hidden=true
 banner.setAttribute('role','status')
 const message=document.createElement('span')
 const retry=document.createElement('button')
 retry.textContent='Retry'
 retry.onclick=()=>sync()
 banner.append(message,retry)
 document.body.append(menu,banner)

 const watchSession=newKey()
 let auth=null,data=null,draft=null,request=null,timer,offline=false,checkMove=false,storageOK=true
 let chat
 function clearChat(){chat?.dispose();chat=null}
 async function postMessage(text){
  const current=chat,game=data.game
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),10000)
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
    credentials:'same-origin',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal,
    body:JSON.stringify({action:'chat',...auth,game,text,after:data.snapshot?.v.log.length??0})})
   const reply=await response.json()
   if(!response.ok)throw Error(reply.error||'Message not sent.')
   if(chat===current&&reply.game===game)chat.update(replayLobby??data,reply.chat)
  }catch(e){
   if(e instanceof TypeError||e.name==='AbortError')throw Error('Check your connection and try again.')
   throw e
  }finally{clearTimeout(timeout)}
 }
 function show(msg='',recover=false){
  if(!data||data.status==='lobby'||menu.open){
   const note=$('#renameSeat[open] [role=status]')||$('#roomNote')
   if(note)note.textContent=msg
  }
  // A non-modal banner leaves the board readable during an interruption.
  if(msg&&recover)document.querySelector('dialog.rallyChoice[open]')?.close()
  message.textContent=msg
  retry.hidden=!recover
  banner.hidden=!msg||!data||data.status==='lobby'||menu.open
 }
 menu.onclose=()=>{
  menu.replaceChildren()
  if(offline)show(message.textContent,true)
 }
 function shell(content){
  if(cover){
   const panel=cover.querySelector('.roomPanel')
   panel.innerHTML=content
   cover.scrollTop=0
  }else{
   document.body.classList.add('atLobby')
   $('header nav').hidden=true
   const wall=board.querySelector('.artWall')||artWall()
   board.innerHTML='<div class="roomSpread">'+artwork+'<section class="roomPanel">'+content+'</section></div>'
   board.prepend(wall)
  }
  const heading=(cover||board).querySelector('#roomHeading')
  const row=document.createElement('div')
  row.className='roomTitleRow'
  heading.replaceWith(row)
  row.innerHTML='<a class="menuBack" href="index.html" aria-label="Back to main menu">'+backArrow+'</a>'
  row.append(heading)
  if($('#roomInvite')){
   const logo=$('header .wordmark').cloneNode(true)
   logo.setAttribute('aria-hidden','true')
   row.append(logo)
  }
  if(cover){
   heading.tabIndex=-1
   heading.focus({preventScroll:true})
  }
 }
 function form(code='',note=''){
  const last=get(lastKey)
  const resume=valid(last)&&get(seatKey(last))&&last!==code
  const invited=valid(code)&&!note
  shell(`<h2 id="roomHeading">Play vs friends</h2>
   <form id="roomForm" novalidate>
    <div class="roomTabs" role="group" aria-label="Game options">
     <button id="roomCreateTab" type="button">Host</button>
     <button id="roomJoinTab" type="button">Join</button>
    </div>
    <div class="roomNameField">
     <label for="roomName">Your name</label>
     <input id="roomName" required autocomplete="nickname" enterkeyhint="go" maxlength="20" placeholder="Name" spellcheck="false" aria-describedby="roomNote">
    </div>
    <div id="roomCodeField">
     <label for="roomCode">Invite link or code</label>
     <input id="roomCode" placeholder="Link or code" autocomplete="off" enterkeyhint="go" autocapitalize="none" spellcheck="false" aria-describedby="roomNote">

    </div>
    <div id="roomNote" role="status"></div>
    <button class="roomPrimary" id="roomSubmit"><span></span>${arrow}</button>
   </form>
   ${resume&&!invited?`<button class="roomMinor" id="roomResume">Return to ${get(lobbyKey)===last?'lobby':'your game'}</button>`:''}`)
  const name=$('#roomName'),input=$('#roomCode'),submit=$('#roomSubmit span')
  const create=$('#roomCreateTab'),join=$('#roomJoinTab')
  name.value=knownName()
  input.value=valid(code)?format(code):''
  function mode(joining){
   $('#roomForm').classList.toggle('invited',invited)
   $('#roomHeading').textContent=invited?'You’re invited!':'Play vs friends'
   $('.roomTabs').hidden=invited
   input.readOnly=invited
   create.setAttribute('aria-pressed',!joining)
   join.setAttribute('aria-pressed',joining)
   $('#roomCodeField').hidden=!joining||invited
   input.required=joining
   name.enterKeyHint=joining&&!input.value?'next':'go'
   submit.textContent=joining?'Join':'Create'
   show()
  }
  mode(!!code)
  create.onclick=()=>mode(false)
  join.onclick=()=>mode(true)
  name.onkeydown=e=>{
   if(e.key==='Enter'&&!e.isComposing&&input.required&&!input.value&&name.value.trim()){
    e.preventDefault()
    input.focus()
   }
  }
  name.oninput=input.oninput=()=>show()
  input.onblur=()=>{if(!input.value.includes('#')&&valid(clean(input.value)))input.value=format(clean(input.value))}
  if($('#roomResume'))$('#roomResume').onclick=()=>{if(!request)openSeat(last)}
  show(note)
  $('#roomForm').onsubmit=async e=>{
   e.preventDefault()
   if(request)return
   const n=name.value.normalize('NFC').trim(),joining=input.required
   if(!/^[\p{L}\p{N}]{1,10}$/u.test(n)||/^(you|host)$/i.test(n)){
    name.focus()
    if(!n)return show('Enter your name to play.')
    return show('Choose 1–10 letters or numbers. “You” and “Host” are reserved.')
   }
   const entered=clean(input.value)
   if(joining&&!valid(entered)){
    input.focus()
    return show('Paste a game invite link or enter the 10-character code.')
   }
   const action=joining?'join':'create'
   // Preserve both credentials through a timeout, so retrying the same
   // form cannot occupy two seats if the first response was lost.
   if(draft?.action!==action||joining&&draft.code!==entered){
    const saved=joining&&get(seatKey(entered))
    document.activeElement?.blur()
    draft={action,code:joining?entered:newCode(),token:saved||newKey()}
   }
   if(joining)target=null
   auth={code:draft.code,token:draft.token}
   send(action,{name:n,watch:joining})
  }
 }
 function busy(value){
  const form=$('#roomForm')
  const input=$('#seatName')
  if(input)input.readOnly=value
  if(form){
   for(const el of form.elements)el.disabled=value
   const joining=$('#roomCode').required
   $('#roomSubmit span').textContent=value?(joining?'Joining…':'Creating…'):(joining?'Join':'Create')
   if(value)show()
  }
  for(const button of document.querySelectorAll('.roomPanel [data-command]')){
   button.disabled=value||(button.id==='roomStart'&&!canStart())
  }
 }
 // Paint taps synchronously, keeping at most one face request in flight.
 // A later tap supersedes earlier choices, including a full wraparound.
 let desiredFace=null,afterFace=null
 function freeExpression(id){
  return freeFace(data.faces.filter((_,i)=>i!==data.me),id)
 }
 function paintFace(button,id,animate=true){
  button.parentElement.dataset.face=id
  button.innerHTML=face(id)
  // The new SVG starts the same animation for local taps and remote updates.
  const icon=button.firstElementChild
  if(animate)icon.classList.add('facePop')
  if(button.matches('button'))button.setAttribute('aria-label','Change your avatar. '+icon.getAttribute('aria-label'))
 }
 function cycleFace(button){
  const id=freeExpression((Number(button.parentElement.dataset.face)+1)%faceCount)
  paintFace(button,id)
  desiredFace=id
  if(request?.action!=='face')send('face',{expression:id})
 }
 // Keep the results snapshot intact while the next roster changes independently.
 let replayLobby=null
 function replayMessage(){
  if(!replayLobby?.replayReady)return ''
  const {names,bots,replayReady,me}=replayLobby
  const humans=names.filter((_,seat)=>!bots?.includes(seat)&&replayReady[seat]!=null)
  const ready=names.filter((_,seat)=>seat!==me&&!bots?.includes(seat)&&replayReady[seat]===true)
  if(!ready.length)return ''
  return ready.length===1?ready[0]+' wants to play again':ready.length+' of '+humans.length+' players want to play again'
 }
 function canStart(){
  return data?.status==='lobby'&&data.names.length>=2&&data.lobbyReady?.every(Boolean)
 }
 function updateReplaySeat(li,seat){
  if(data.status!=='lobby'||!seat||data.bots?.includes(seat))return
  let status=li.querySelector('.replaySeat')
  if(!status){
   status=document.createElement('span')
   status.className='replaySeat'
   li.querySelector('small').append(status)
  }
  const ready=data.lobbyReady[seat]
  const label=ready?'✓ Ready':data.replayReady?.[seat]===false?'Viewing results':'Waiting'
  if(status.textContent!==label){
   status.textContent=label
   status.classList.toggle('confirmed',ready)
  }
 }
 function updateActions(){
  const start=$('#roomStart'),ready=$('#roomReady')
  if(start){
   start.disabled=!canStart()
   const pending=data.lobbyReady.filter(v=>!v).length
   const label=data.names.length<2?'Waiting for players':pending?(pending===1?'Waiting for 1 player':'Waiting for '+pending+' players'):'Start game'
   if(start.firstElementChild.textContent!==label)start.firstElementChild.textContent=label
  }
  if(ready){
   const checked=data.lobbyReady[data.me]
   ready.setAttribute('aria-pressed',String(checked))
   ready.textContent=checked?'✓ Ready · Undo':'Ready'
   ready.onclick=()=>send('lobbyReady',{game:data.game,value:!checked})
  }
 }
 function roomView(){
  const {code,names,me,status}=data
  const host=me===0,lobby=status==='lobby'
  const finished=finishedGame(data)
  const startLabel='Start game'
  const heading=`<h2 id="roomHeading">${lobby?'Lobby':finished?'Play again?':'Game details'}</h2>`
  const content=(lobby?heading:`<div class="roomTitleRow">${heading}
    <button type="button" id="roomBack" aria-label="Back to game">
     <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M6 6l12 12M6 18 18 6"/></svg>
    </button>
   </div>`)+`
   ${lobby?`
    <div class="roomInviteBar">
     <div class="roomCodes">
      <div id="roomInvite" class="roomTools">
       <button id="roomCopy">${linkIcon}<span aria-live="polite">Copy link</span></button>
       <button id="roomToggleQR" aria-label="Enlarge invite QR code" aria-controls="roomScan" aria-haspopup="dialog" aria-expanded="false"></button>
      </div>
      <input id="roomManual" aria-label="Invite link" readonly hidden>
     </div>
     <dialog id="roomScan" aria-labelledby="scanTitle">
      <h3 id="scanTitle">Scan to join</h3>
      <div id="roomQR" role="img" aria-label="Scan to join the game" hidden></div>
      <form method="dialog"><button>Done</button></form>
     </dialog>
    </div>`:`<p>Game ${data.game}</p>`}
   ${lobby?`<dialog id="renameSeat" aria-labelledby="renameTitle">
    <form novalidate>
     <label id="renameTitle" for="seatName">Your name</label>
     <input id="seatName" autocomplete="nickname" maxlength="20" enterkeyhint="done" spellcheck="false" aria-describedby="nameError">
     <div id="nameError" role="status"></div>
     <div class="renameActions"><button type="button" data-command>Cancel</button><button type="submit" class="ui-primary" data-command>Save</button></div>
    </form>
   </dialog>`:''}
   <div class="seatedPlayers"><div class="roomRoster">
    <h3>Players <span id="roomCount" aria-live="polite">${names.length} / 6</span></h3>
    ${lobby&&host?'<button type="button" id="roomAddBot" data-command="addBot"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14M10 3v14"/></svg>Add AI</button>':''}
   </div>
   <ol id="roomSeats" aria-live="polite" aria-label="Players in this game"></ol>
   ${lobby?'<div id="roomExpected" aria-live="polite"></div>':''}
   </div>
   ${lobby?`<section id="onlineGuests"><h3>Online <span id="onlineCount"></span></h3><div class="onlineList"></div><div role="status"></div></section>`:''}
   <div class="lobbyActions"><div id="roomNote" role="status"></div>
   ${lobby?host?`<button class="roomPrimary" id="roomStart" data-command ${names.length<2?'disabled':''}><span>${startLabel}</span>${arrow}</button>`:
    '<button class="roomPrimary" id="roomReady" data-command>Ready</button>':
    finished?'<button class="roomPrimary" id="roomRematch" data-command>Play Again'+arrow+'</button>':
    '<p class="roomWait">Your seat stays yours. If you leave, reopen the same link in this browser to continue.</p>'}
   ${!storageOK?'<p class="roomWarn">This browser can’t save your seat. Keep this tab open.</p>':''}
   ${lobby?`<div class="roomLinks"><button class="roomFoot" id="roomRules" aria-haspopup="dialog">How to play</button><button class="roomFoot" id="roomLeave" data-command>${host?'Close game':'Leave game'}</button></div>`:
    '<a class="roomFoot" href="index.html">Exit game</a>'}</div>`
  // Preserve focus on the share controls as people arrive.
  const updating=lobby&&!!$('#roomToggleQR')&&!!$('#roomStart')===host
  if(!lobby)menu.innerHTML=content
  else if(!updating)shell(content)
  else{
   $('#roomCount').textContent=names.length+' / 6'
   if(host){
    $('#roomStart').disabled=names.length<2
    $('#roomStart span').textContent=startLabel
   }
  }
  if(lobby){
   updateActions()
   const panel=$('#onlineGuests')
   panel.classList.toggle('full',names.length>=6)
   $('#roomExpected').hidden=names.length>=6
   if(!updating){
    lobbyInvites(auth,target,lifetime.signal)
    target=null
   }
  }
  if(lobby)chat?.mount(null,$('#roomNote'))
  const list=$('#roomSeats')
  const previousCount=list.childElementCount
  const refocus=list.contains(document.activeElement)&&document.activeElement.matches('.seatPortrait')
  const prior=new Map([...list.children].map(li=>[li.querySelector('b').textContent,li.dataset.face]))
  list.replaceChildren()
  names.forEach((name,seat)=>{
   const li=document.createElement('li')
   const bot=data.bots?.includes(seat)
   const editable=lobby&&seat===me
   const number=document.createElement(editable?'button':'span'),label=document.createElement('b'),detail=document.createElement('small')
   const id=editable&&desiredFace!=null?freeExpression(desiredFace):data.faces?.[seat]??seat
   number.className='seatPortrait'
   li.append(number)
   paintFace(number,id,prior.has(name)&&prior.get(name)!==String(id))
   if(editable){
    number.type='button'
    number.dataset.command='face'
    number.title='Change your avatar'
    number.onclick=()=>cycleFace(number)
   }
   if(seat===me)li.className='ownSeat'
   if(bot)li.classList.add('botSeat')
   if(editable){
    const edit=document.createElement('button')
    edit.className='editSeatName'
    edit.type='button'
    edit.dataset.command='rename'
    edit.textContent=name
    if(!host)edit.insertAdjacentHTML('beforeend','<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-left:6px;vertical-align:-1px;color:var(--ui-muted)"><path d="m15 5 4 4M4 16 17 3a2.83 2.83 0 0 1 4 4L8 20l-5 1z"/></svg>')
    edit.setAttribute('aria-label','Change your name, '+name)
    edit.onclick=()=>{
     const dialog=$('#renameSeat'),input=$('#seatName')
     show()
     $('#nameError').textContent=''
     input.value=data.names[data.me]
     dialog.showModal()
     input.focus()
     input.select()
    }
    label.append(edit)
   }else label.textContent=name
   detail.textContent=bot?'AI':seat===me?(host?'You · Host':lobby?'':'You'):seat===0?'Host':''
   if(updating&&seat>=previousCount)li.classList.add('roomArrived')
   li.append(label,detail)
   updateReplaySeat(li,seat)
   if(lobby&&host&&seat!==me){
    const remove=document.createElement('button')
    remove.setAttribute('aria-label','Remove '+name)
    remove.dataset.remove=seat
    remove.dataset.command='remove'
    remove.textContent='×'
    remove.onclick=()=>send('remove',{seat})
    li.append(remove)
   }
   list.append(li)
   if(editable&&refocus)number.focus({preventScroll:true})
  })
  if(lobby){
   for(const row of [...$('#roomExpected').children])if(names.includes(row.querySelector('bdi').textContent))row.remove()
   const url=invite(code,names[0])
   document.title=shareTitle(names[0])
   const qr=$('#roomToggleQR')
   if(qr.dataset.host!==names[0]){
    qr.dataset.host=names[0]
    setupQR(url)
   }
   if(!updating){
    const dialog=$('#renameSeat'),input=$('#seatName')
    dialog.querySelector('[type=button]').onclick=()=>dialog.close()
    dialog.onkeydown=e=>e.stopPropagation()
    dialog.oncancel=e=>{if(request?.action==='rename')e.preventDefault()}
    input.oninput=()=>{$('#nameError').textContent=''}
    dialog.querySelector('form').onsubmit=e=>{
     e.preventDefault()
     const name=input.value.normalize('NFC').trim()
     if(name===data.names[data.me])return dialog.close()
     if(!name){show('Enter your name.');input.focus();return}
     send('rename',{name})
    }
    $('#roomRules').onclick=()=>teach()
   }
   const copy=$('#roomCopy')
   copy.onclick=async()=>{
    try{
     await navigator.clipboard.writeText(url)
     copy.classList.add('roomCopied')
     copy.querySelector('span').textContent='Copied'
     setTimeout(()=>{
      copy.classList.remove('roomCopied')
      copy.querySelector('span').textContent='Copy link'
     },2000)
    }catch{
     const field=$('#roomManual')
     if(!field)return
     field.hidden=false
     field.value=url
     field.select()
     show('Copy this link to invite a player.')
    }
   }
   if(host){
    const add=$('#roomAddBot')
    add.hidden=names.length>=6
    add.onclick=()=>send('addBot')
    $('#roomStart').onclick=()=>send('start')
   }
   $('#roomLeave').onclick=()=>{
    if(!host||names.length===1||confirm('Close this game for everyone?'))send('leave')
   }
  }else{
   $('#roomBack').onclick=()=>menu.close()
   if(finished)$('#roomRematch').onclick=playAgain
  }
 }
 function playAgain(){
  if(finishedGame(data))send('reopen',{game:data.game})
 }
 function room(){
  if(!data||data.status==='lobby')return
  roomView()
  menu.showModal()
  if(offline)show(message.textContent,true)
 }
 function clearSeat(){
  if(!auth)return
  document.title='Play Des of All Trades'
  save(watchKey(auth.code),null)
  if(get(seatKey(auth.code))===auth.token)save(seatKey(auth.code),null)
  if(get(lastKey)===auth.code)save(lastKey,null)
  desiredFace=afterFace=null
  clearChat()
  replayLobby=null
  auth=draft=data=null
  presence('home')
  offline=checkMove=false
  banner.hidden=true
  for(const dlg of document.querySelectorAll('dialog[open]'))if(dlg!==cover)dlg.close()
  clearTimeout(timer)
  history.replaceState(history.state,'',invite(''))
 }
 function watchView(next){
  if(!data){
   presence('home')
   save(watchKey(auth.code),auth.token)
   save(savedName,next.viewer)
   history.replaceState(history.state,'',invite(auth.code))
   shell(`<h2 id="roomHeading">Watching live</h2>
    <div class="watchCall" role="status"></div><div class="watchTeams"></div>
    <p id="watchSeat"></p><button class="roomFoot" id="stopWatching">Stop watching</button><div id="roomNote" role="status"></div>`)
   $('#stopWatching').onclick=()=>send('unwatch')
   $('.roomTitleRow .menuBack').onclick=()=>{
    save(watchKey(auth.code),null)
    fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
     body:JSON.stringify({...auth,action:'unwatch'})}).catch(()=>{})
   }
  }
  data=next
  const {rows,names,active,faces,scores,champion}=next
  $('#roomHeading').textContent=!rows?'Waiting for a seat':scores?'Final scores':
   next.final?'Final Optimization':active==null?'Final scoring':'Watching · Round '+next.round
  $('.watchCall').textContent=scores?names[champion]+' wins!':rows?next.call||'The game has started.':'The table is full.'
  $('#watchSeat').textContent=next.waiting?'You’ll join when a seat opens.':'You’ll automatically join the next game.'
  const grid=$('.watchTeams')
  grid.replaceChildren()
  for(const [i,name] of names.entries()){
   const team=document.createElement('section')
   if(active===i)team.className='watchActive'
   const label=document.createElement('h3')
   label.innerHTML=face(faces[i])
   label.append(name)
   if(scores){
    const total=document.createElement('strong')
    total.textContent=scores[i]+'★'
    label.append(total)
   }
   team.append(label)
   for(const id of rows?.[i]??[]){
    const cell=document.createElement('span')
    if(id!=null){
     const card=getCard(id),img=new Image()
     img.src=dreamArt(id)
     img.alt=card.name
     const title=document.createElement('small')
     title.textContent=card.name.replace(/ Des$/,'')
     cell.append(img,title)
     const bonus=card.mealBonus||card.growth
     if(card.height>1||bonus){
      const mark=document.createElement('b')
      mark.textContent=bonus?'+'+bonus:card.height
      cell.append(mark)
     }
    }
    team.append(cell)
   }
   grid.append(team)
  }
 }
 let lastArrival,arrivalTimeout
 function accept(next,action){
  if(next.arrival&&next.arrival.id!==lastArrival&&(next.status??data?.status)==='playing'){
   lastArrival=next.arrival.id
   const header=document.querySelector('header .roundInfo')
   if(header){
    // The round continues to update underneath the transient status.
    const notice=document.createElement('div')
    notice.className='watchNotice'
    notice.setAttribute('role','status')
    notice.textContent=next.arrival.name+' started watching'
    clearTimeout(arrivalTimeout)
    header.parentElement.querySelector('.watchNotice')?.remove()
    header.after(notice)
    arrivalTimeout=setTimeout(()=>notice.remove(),5000)
    let y
    notice.onpointerdown=e=>{y=e.clientY;notice.setPointerCapture(e.pointerId)}
    notice.onpointermove=e=>{if(notice.hasPointerCapture(e.pointerId)&&y-e.clientY>16)notice.remove()}
   }
  }
  if(next.status==='watching'){
   offline=false
   show()
   watchView(next)
   return
  }
  if(data?.status==='watching'&&!next.unchanged){
   save(watchKey(auth.code),null)
   data=null
   if(!cover)board.innerHTML=''
  }
  if(!next.unchanged){
   if(next.code!==auth.code||!Array.isArray(next.names))throw Error('Invalid room')
   if(!data){
    storageOK=save(seatKey(auth.code),auth.token)
    save(savedName,next.names[next.me])
    history.replaceState(history.state,'',invite(auth.code))
   }
   if(data&&next.rev<data.rev)return
   if(action==='rename'||data&&data.names[data.me]!==next.names[next.me]){
    save(savedName,next.names[next.me])
    $('#renameSeat[open]')?.close()
   }
  }
  // A friend may be back in the lobby while we're reading our results.
  // Keep our own view until we tap Play Again or the host deals.
  if(action==='poll'&&next.status==='lobby'&&finishedGame(data)&&next.game===data.game){
   replayLobby=next
   chat?.update(next,next.chat)
   const ticker=$('#replayInterest'),text=replayMessage()
   if(ticker&&ticker.textContent!==text)ticker.textContent=text
   if(offline)show()
   offline=false
   return
  }
  const changed=!next.unchanged&&next.rev!==data?.rev
  const previous=data
  if(changed){
   if(previous?.game!==next.game)clearChat()
   data=next
   if(!previous||previous.status!==data.status||previous.me!==data.me||previous.names[0]!==data.names[0]||previous.names.length!==data.names.length){
    presence('room',{...auth,lobby:data.status==='lobby',host:data.me===0,group:data.names.length>1})
   }
   replayLobby=null
   if(finishedGame(data)){
    if(get(lastKey)===auth.code)save(lastKey,null)
   }else if(!previous||previous.status!==data.status||previous.game!==data.game){
    save(lastKey,auth.code)
    save(lobbyKey,data.status==='lobby'?auth.code:null)
   }
   chat??=tableChat(postMessage)
  }
  chat?.update(replayLobby??data,next.chat,!previous||previous.game!==data.game)
  if(offline||changed)show()
  offline=false
  const refresh=checkMove&&!changed
  checkMove=false
  if(!changed&&!refresh)return
  if(data.status==='lobby'){
   if(previous&&previous.status!=='lobby'){
    if(menu.open)menu.close()
    document.title='Des of All Trades'
    board.removeAttribute('data-phase')
    window.scrollTo({top:0,behavior:'instant'})
   }
   // Acknowledging our own tap should not replace the button under a finger.
   const same=previous?.status==='lobby'&&previous.names.length===data.names.length&&
    previous.names.every((name,i)=>name===data.names[i]&&previous.bots?.includes(i)===data.bots?.includes(i))&&previous.me===data.me
   if(same){
    updateActions()
    const seats=$('#roomSeats').children
    data.faces.forEach((value,i)=>{
     const id=i===data.me&&desiredFace!=null?freeExpression(desiredFace):value
     const li=seats[i]
     updateReplaySeat(li,i)
     if(li.dataset.face!==String(id))paintFace(li.querySelector('.seatPortrait'),id)
    })
   }else roomView()
   // Reserve the seat before teaching. The deal can start while a guest reads.
   if(!previous)teach({firstOnly:true})
   // Opening the same invite directly skips the old scoreboard.
   if(!previous&&data.replayReady?.[data.me]===false)send('reopen',{game:data.game})
  }else{
   if(previous?.status==='lobby'){
    $('#renameSeat[open]')?.close()
    $('#roomScan[open]')?.close()
    $('.desTour[open]')?.close()
   }
   document.body.classList.remove('atLobby')
   if(menu.open&&previous?.game!==data.game)menu.close()
   if(menu.open&&previous?.status!==data.status)roomView()
   cover=null
   onState(data,!previous&&finishedGame(data))
   if(refresh)show('Your move didn’t arrive. Choose it again.')
  }
 }
 function schedule(){
  clearTimeout(timer)
  if(!auth||(!data&&!offline)||document.hidden||request)return
  // A lone host or a settled scoreboard needs fewer refreshes. Keep the
  // fast interval through the last Ready vote. User actions always send now.
  const settled=data?.status==='finished'&&(!data.ready||data.ready.length===data.names.length)
  const alone=data?.status==='lobby'&&data.names.length===1
  const delay=offline?3000:data?.tie&&data.tie.champion==null?650:settled?2000:alone?2500:data?.status==='lobby'?700:1250
  timer=setTimeout(sync,delay)
 }
 function sync(){
  if(request||!auth||(!data&&!offline))return
  const poll={notices:true,chatId:chat?.last??0}
  if(replayLobby)poll.rev=replayLobby.rev
  // Keep bot throws behind the score reveal, even when we're spectating.
  if(data?.tie&&data.tie.champion==null&&!$('.lastRally[open]'))poll.counting=true
  if(data?.status==='watching')send('watch')
  else send('poll',poll)
 }
 async function send(action,extra={}){
  const poll=action==='poll'||action==='watch',entry=action==='create'||action==='join'
  if(request){
   if(request.action==='face'&&!poll){
    afterFace??=()=>send(action,extra)
    return
   }
   if(!['poll','watch'].includes(request.action)||poll)return
   request.controller.abort()
  }
  clearTimeout(timer)
  const controller=new AbortController()
  request={action,controller}
  if(!poll&&action!=='face')busy(true)
  const timeout=setTimeout(()=>controller.abort(),12000)
  let result
  try{
   const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
    credentials:'same-origin',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal,
    body:JSON.stringify({action,...auth,rev:data?.rev,...extra,
     ...(action==='watch'||extra.watch?{watchSession}:{})})})
   const body=await response.json()
   if(!response.ok)throw Object.assign(Error(body.error||'Please try again.'),{status:response.status})
   result=body
  }catch(e){
   if(request?.controller!==controller)return
   if(e.status===401||e.status===404){
    const code=action==='join'?auth.code:''
    clearSeat()
    form(code,e.message)
   }else if(!e.status||e.status>=500){
    if(entry)show('Couldn’t reach the game. Check your connection and try again.')
    else{
     offline=true
     if(action==='move'||action==='rally')checkMove=true
     show('Connection interrupted. Reconnecting…',true)
    }
   }else{
    if(action==='move'||action==='rally')checkMove=true
    show(e.message)
    if(entry&&e.status===409)draft=null
   }
  }finally{
   clearTimeout(timeout)
   if(request?.controller===controller){
    request=null
    if(!poll&&action!=='face')busy(false)
    if(action==='face'&&(!result||desiredFace===extra.expression))desiredFace=null
    if(result?.left){
     clearSeat()
     form()
    }else if(result)accept(result,action)
    if(action==='face'){
     // A queued Deal must wait for the final local expression, even if
     // several taps arrived while the first request was in flight.
     if(data?.status==='lobby'&&desiredFace!=null)return send('face',{expression:desiredFace})
     const next=afterFace
     afterFace=null
     if(data?.status==='lobby'){
      if(!result)roomView()
      if(next)return next()
     }
     desiredFace=null
    }
    if(!poll&&checkMove&&!offline)sync()
    else schedule()
   }
  }
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)clearTimeout(timer)
  else sync()
 },events)
 window.addEventListener('hashchange',()=>{if(!cover)location.reload()},events)
 window.addEventListener('online',sync,events)
 // Release the queue position on navigation without forfeiting a seat
 // already granted by the host. Reloads renew it from a new page session.
 window.addEventListener('pagehide',()=>{
  if(data?.status!=='watching'||!auth)return
  fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,
   body:JSON.stringify({...auth,action:'watch',away:true,watchSession})}).catch(()=>{})
 },events)
 window.addEventListener('pageshow',sync,events)
 function dispose(){
  clearChat()
  lifetime.abort()
  clearTimeout(timer)
  request?.controller.abort()
  request=null
  menu.remove()
  banner.remove()
 }
 function openSeat(code){
  const watch=valid(code)&&get(watchKey(code))
  const token=valid(code)&&(watch||get(seatKey(code)))
  if(!token){presence('home');return form(code,code&&!valid(code)?'Check the code in your invite.':'')}
  auth={code,token}
  history.replaceState(history.state,'',invite(code))
  shell('<h2 id="roomHeading">Returning to your game</h2><p id="roomNote" role="status">Checking your seat…</p><a class="roomFoot" href="index.html#ai">Play vs AI</a>')
  send(watch?'watch':'poll')
 }
 openSeat(clean(location.hash))
 if(incoming&&$('#roomForm')){
  $('#roomHeading').textContent=incoming.watch?'Watch live':incoming.target?'Invite to a game':'Join game'
  if(incoming.target)$('#roomSubmit span').textContent='Create & invite'
  if(incoming.watch)$('#roomSubmit span').textContent='Spectate'
  if(knownName())$('#roomForm').requestSubmit()
 }
 return {dispose,playAgain,replayMessage,mountChat(el,anchor,timeline){chat?.mount(el,anchor,timeline)},rally(point,index){send('rally',{game:data.game,point,index})},move(index){if(data?.status==='playing')send('move',{index})},ready(){if(data?.status==='finished')send('ready')},room}
}
