import {holdTicker,rollTicker} from './turn.mjs?v=83'
import {tickerLine,seatLabel} from './narration.mjs?v=83'
import {playerIcon} from './faces.mjs'

const svg=path=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg>'

// Keep a single composer across board redraws. The same message and
// timer survive turn changes and local card selections.
export function tableChat(post){
 const button=document.createElement('button')
 button.id='tableChat'
 button.setAttribute('aria-label','Chat')
 button.innerHTML=svg('M6 4h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-7l-6 4v-4a4 4 0 0 1-3-4V8a4 4 0 0 1 4-4Z M7 11h.1m4.9 0h.1m4.9 0h.1')
 const form=document.createElement('form')
 form.id='chatEntry'
 form.setAttribute('aria-label','Chat')
 form.innerHTML='<button type="button" aria-label="Cancel message">'+svg('M6 6l12 12M18 6 6 18')+'</button>'+
  '<input aria-label="Message" autocomplete="off" maxlength="60" placeholder="Message" enterkeyhint="send" required>'+
  '<button type="submit" aria-label="Send message" disabled>'+svg('M12 20V4m-7 7 7-7 7 7')+'</button>'
 const input=form.querySelector('input'),send=form.lastElementChild
 const bubble=document.createElement('div')
 bubble.className='chatCall'
 bubble.setAttribute('role','status')
 bubble.setAttribute('aria-atomic','true')
 const queue=[]
 let last=0,shared,timer,exit,editing=false,current,resume,disposed=false,ownFace=0
 function release(){
  resume?.()
  resume=null
 }
 function dismiss(){
  release()
  if(exit){
   exit.onfinish=null
   exit.cancel()
   exit=null
  }
  bubble.remove()
  bubble.classList.remove('leaving')
  current=null
  clearTimeout(timer)
  if(queue.length)timer=setTimeout(show,0)
 }
 function leave(){
  if(exit)return
  clearTimeout(timer)
  const ticker=shared?.querySelector('.ticker')
  if(!ticker?.animate||!bubble.isConnected||matchMedia('(prefers-reduced-motion: reduce)').matches)return dismiss()
  release()
  bubble.classList.add('leaving')
  exit=rollTicker(bubble,ticker)
  exit.onfinish=dismiss
 }
 function show(){
  if(!shared?.isConnected||current||!queue.length)return
  clearTimeout(timer)
  if(document.hidden||!shared.offsetWidth||document.querySelector('dialog[open],.spotlight')){
   timer=setTimeout(show,350)
   return
  }
  resume=holdTicker(shared.querySelector('.ticker'))
  current=queue.shift()
  bubble.style.animation=''
  bubble.classList.toggle('outgoing',current.own)
  bubble.innerHTML=playerIcon(current.face)+'<b></b><span dir="auto"></span>'
  bubble.querySelector('b').textContent=current.name
  const text=bubble.lastElementChild
  text.textContent=current.text
  shared.append(bubble)
  const overflow=text.scrollWidth-text.clientWidth
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const duration=5000
  if(overflow>0){
   const pages=Math.ceil(text.scrollWidth/Math.max(1,text.clientWidth-12))
   const start=performance.now()
   function pan(){
    if(bubble.lastElementChild!==text||!bubble.isConnected)return
    const t=performance.now()-start
    const offset=reduced?Math.floor(t*pages/duration)*(text.clientWidth-12):
     Math.max(0,(t-500)/(duration-900))*overflow
    text.scrollLeft=(text.matches(':dir(rtl)')?-1:1)*Math.min(overflow,offset)
    if(t<duration)requestAnimationFrame(pan)
   }
   requestAnimationFrame(pan)
  }
  timer=setTimeout(leave,duration)
 }
 // Keep one transcript and one draft as the room moves between screens.
 const strip=document.createElement('button')
 strip.type='button'
 strip.className='roomChatTicker'
 strip.setAttribute('aria-haspopup','dialog')
 strip.innerHTML='<span class="chatRoll" aria-live="polite"><span>Chat</span></span>'+button.innerHTML
 const roll=strip.firstElementChild
 function headline(text){
  const previous=roll.lastElementChild
  const next=document.createElement('span')
  next.textContent=text
  roll.replaceChildren(previous,next)
  if(!strip.isConnected||dialog.open||matchMedia('(prefers-reduced-motion: reduce)').matches){
   previous.remove()
   return
  }
  previous.setAttribute('aria-hidden','true')
  rollTicker(previous,next).onfinish=()=>previous.remove()
 }
 const dialog=document.createElement('dialog')
 dialog.className='chatHistory'
 dialog.setAttribute('aria-label','Chat')
 dialog.innerHTML='<div class="chatHead"><h2>Chat</h2><button type="button" aria-label="Close chat">'+svg('M6 6l12 12M18 6 6 18')+'</button></div>'+
  '<div role="log" aria-live="polite"></div><small role="status"></small>'
 const log=dialog.querySelector('[role=log]')
 const error=dialog.querySelector('small')
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
 let viewportEvents,closing,pending
 const {viewport,bounds}=chatViewport()
 // The quick reply normally covers the private prompt. While the keyboard
 // is open, follow its edge even if Safari pans after the initial resize.
 let quickEvents
 function fitReply(){
  const {top,bottom}=bounds()
  const keyboardUp=bottom-top<innerHeight-90
  form.classList.toggle('keyboardReply',keyboardUp)
  if(keyboardUp)form.style.setProperty('--reply-bottom',bottom+'px')
  else form.style.removeProperty('--reply-bottom')
 }
 function endReply(){
  quickEvents?.abort()
  quickEvents=null
  form.classList.remove('keyboardReply')
  form.style.removeProperty('--reply-bottom')
  editing=false
  button.hidden=false
 }
 function fitChat(){
  const pinned=log.scrollHeight-log.scrollTop-log.clientHeight<20
  const {top,bottom}=bounds()
  dialog.style.setProperty('--chat-top',top+'px')
  dialog.style.setProperty('--chat-height',Math.max(0,bottom-top)+'px')
  dialog.classList.toggle('keyboardUp',bottom-top<innerHeight-90)
  if(pinned)log.scrollTop=log.scrollHeight
 }
 function closeHistory(){
  if(closing)return
  if(reducedMotion.matches||!dialog.animate){dialog.close();return}
  closing=dialog.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(9px) scale(.96)'}],
   {duration:110,easing:'ease-in'})
  closing.onfinish=()=>dialog.close()
 }
 send.onpointerdown=e=>{
  if(document.activeElement===input)e.preventDefault()
 }
 function openHistory(){
  if(dialog.open)return
  dialog.classList.toggle('lobbyPopup',strip.isConnected&&strip.nextElementSibling?.id==='roomNote')
  if(current)leave()
  endReply()
  document.body.append(dialog)
  dialog.append(form)
  viewportEvents=new AbortController()
  const options={signal:viewportEvents.signal}
  viewport?.addEventListener('resize',fitChat,options)
  viewport?.addEventListener('scroll',fitChat,options)
  window.addEventListener('resize',fitChat,options)
  input.autofocus=dialog.classList.contains('lobbyPopup')||!log.childElementCount
  dialog.showModal()
  if(input.autofocus)input.focus({preventScroll:true})
  fitChat()
  log.scrollTop=log.scrollHeight
  if(!reducedMotion.matches)dialog.animate?.([{opacity:0,transform:'translateY(14px) scale(.94)'},{opacity:1,transform:'none'}],
   {duration:165,easing:'ease-out'})

 }
 function historyTrigger(el){
  if(!el)return
  el.tabIndex=0
  el.setAttribute('role','button')
  el.setAttribute('aria-haspopup','dialog')
  el.setAttribute('aria-label','Open game history and chat')
  el.onclick=openHistory
  el.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();openHistory()}
  }
 }
 strip.onclick=openHistory
 historyTrigger(bubble)
 dialog.querySelector('[aria-label="Close chat"]').onclick=closeHistory
 dialog.oncancel=e=>{e.preventDefault();closeHistory()}
 // A dialog receives backdrop taps itself. Require both ends outside so
 // scrolling the log or tapping the padding cannot dismiss a draft.
 function outside(e){
  if(e.target!==dialog)return false
  const r=dialog.getBoundingClientRect()
  return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom
 }
 let backdrop=false
 dialog.onpointerdown=e=>{backdrop=outside(e)}
 dialog.onclick=e=>{if(backdrop&&outside(e))closeHistory();backdrop=false}
 dialog.onkeydown=e=>e.stopPropagation()
 dialog.onclose=()=>{
  if(dialog.open)return
  viewportEvents?.abort()
  closing=null
  if(!dock)form.remove()
  dialog.remove()
  error.textContent=''
  show()
 }
 let dock,pendingPitch
 const pill=document.createElement('button')
 pill.type='button'
 pill.className='riffPill'
 pill.innerHTML='<span aria-live="polite"></span>'+button.innerHTML
 const latest=pill.firstElementChild
 pill.onclick=()=>{
  if(!dock)return
  dock.replaceChildren(form)
  input.focus({preventScroll:true})
 }
 function foldRiff(){
  if(!dock)return
  input.blur()
  dock.replaceChildren(pill)
 }
 function mountRiff(el){
  if(dock===el)return
  dock=el
  if(!dock){
   if(!dialog.open)form.remove()
   return
  }
  if(dialog.open)dialog.close()
  endReply()
  latest.textContent='Chat'
  if(pendingPitch)riffMessage(pendingPitch)
  pendingPitch=null
  dock.append(pill)
 }
 function riffMessage(message){
  if(!dock)return
  latest.textContent=message.name+' · '+message.text
  if(!reducedMotion.matches)latest.animate?.([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:180})
 }
 let eventCount=0,seenDeal=false,replyTimer
 function insert(row,order){
  row.dataset.order=order
  let next=null
  for(let n=log.lastElementChild;n&&Number(n.dataset.order)>order;n=n.previousElementSibling)next=n
  log.insertBefore(row,next)
 }
 function syncPlays(timeline){
  if(!timeline)return
  const {log:events,who,name=who,faces}=timeline
  pendingPitch=null
  const pinned=log.scrollHeight-log.scrollTop-log.clientHeight<20
  while(eventCount<events.length){
   const index=events.length-1-eventCount++
   const line=tickerLine(events[index],events[index+1])
   if(line){
    const row=document.createElement('p')
    row.textContent=line.map((part,k)=>typeof part==='number'?seatLabel(line,k,who,timeline.spectating):part).join('')
    insert(row,eventCount)
   }
   const talk=events[index].talk
   if(!talk)continue
   const {speaker,target,prefix,suffix}=talk
   const message={name:who(speaker),face:faces?.[speaker]??0,text:(prefix+name(target)+suffix).toLowerCase()}
   record(message,eventCount)
   if(index===0&&events[index].riffChallenge!=null&&!dock)pendingPitch=message
   if(!seenDeal)continue // Restore history silently on reconnect.
   clearTimeout(replyTimer)
   // Give the knockout its own beat first. A live chat always wins.
   replyTimer=setTimeout(()=>{
    if(current||queue.length||editing||dialog.open||dock||!shared?.isConnected||document.hidden)return
    queue.push(message)
    show()
   },1500)
  }
  seenDeal=true
  if(pinned)log.scrollTop=log.scrollHeight
 }
 function record(message,after,initial=false){
  const pinned=log.scrollHeight-log.scrollTop-log.clientHeight<20
  const row=document.createElement('div'),name=document.createElement('b'),body=document.createElement('span')
  name.textContent=message.name
  body.textContent=message.text
  body.dir='auto'
  if(message.own)row.className='own'
  row.append(name,body)
  insert(row,(after??eventCount)+.5)
  if(dialog.open&&!reducedMotion.matches)row.animate?.([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
   {duration:140,easing:'ease-out'})
  if(!initial)riffMessage(message)
  if(!message.pending)headline(message.name+' · '+message.text)
  if(pinned||message.own)log.scrollTop=log.scrollHeight
  return row
 }
 function close(){
  if(dock){foldRiff();return}
  if(dialog.open){closeHistory();return}
  endReply()
  form.remove()
  show()
 }
 button.onclick=()=>{
  editing=true
  button.hidden=true
  shared.parentElement.querySelector('.personal').append(form)
  quickEvents=new AbortController()
  const options={signal:quickEvents.signal}
  viewport?.addEventListener('resize',fitReply,options)
  viewport?.addEventListener('scroll',fitReply,options)
  window.addEventListener('resize',fitReply,options)
  fitReply()
  input.focus({preventScroll:true})
 }
 form.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();close();button.focus({preventScroll:true})}
 }
 // Keep the keyboard and dialog position stable between pointerdown and click.
 form.firstElementChild.onpointerdown=e=>{if(dock&&document.activeElement===input)e.preventDefault()}
 form.firstElementChild.onclick=close
 // Show local sends immediately. Serialize the requests so a poll and
 // the POST can acknowledge the same row, even for identical messages.
 const outbox=[]
 function validate(){send.disabled=!input.value.trim()||outbox.length>=8}
 input.oninput=validate
 function announce(message){
  if(current)dismiss()
  queue.unshift(message)
  show()
 }
 async function deliver(){
  while(outbox.length&&!disposed){
   const item=outbox[0]
   pending=item
   try{
    await post(item.text,item.after)
   }catch(e){
    if(disposed)return
    if(pending===item){ // A successful poll supersedes a lost POST response.
     item.row.remove()
     const index=queue.indexOf(item)
     if(index!==-1)queue.splice(index,1)
     if(current===item)dismiss()
     if(!input.value)input.value=item.text
     const notice=input.value===item.text?e.message:'Not sent — '+item.text
     if(dock){latest.textContent=notice;foldRiff()}
     else if(dialog.open)error.textContent=notice
     else if(strip.isConnected)headline(notice)
     else announce({name:'Chat',text:notice,face:0})
    }
   }finally{
    pending=null
    outbox.shift()
    validate()
   }
  }
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const text=input.value.normalize('NFC').replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/gu,' ').trim()
  if(!text||outbox.length>=8)return
  const item={own:true,name:'You',face:ownFace,text,after:eventCount,pending:true}
  item.row=record(item,item.after)
  item.row.setAttribute('aria-busy','true')
  outbox.push(item)
  input.value=''
  error.textContent=''
  validate()
  if(dialog.open)input.focus({preventScroll:true})
  else if(dock)foldRiff()
  else{
   close()
   announce(item)
  }
  if(outbox.length===1)deliver()
 }
 return {
  mountRiff,
  get last(){return last},
  update(room,items,initial){
   ownFace=room.faces?.[room.me]??ownFace
   if(!items?.length||items.at(-1).id<=last)return
   for(const m of items){
    if(m.id<=last)continue
    last=m.id
    const own=m.seat===room.me
    const message={own,name:own?'You':m.author??room.names[m.seat],face:room.faces?.[m.seat]??0,text:m.text}
    if(own&&pending?.text===m.text){
     const row=pending.row
     pending=null
     row.removeAttribute('aria-busy')
     row.lastElementChild.textContent=m.text
     const order=(m.after??eventCount)+.5
     if(Number(row.dataset.order)!==order){row.remove();insert(row,order)}
     headline(message.name+' · '+message.text)
     continue
    }
    record(message,m.after,initial)
    if(initial||dock||dialog.open||strip.isConnected||room.status==='lobby')continue
    queue.push(message)
    if(queue.length>5){
     const oldest=queue.findIndex(entry=>!entry.own)
     if(oldest!==-1)queue.splice(oldest,1)
    }
   }
   show()
  },
  mount(el,anchor,timeline){
   syncPlays(timeline)
   if(anchor){
    if(strip.nextElementSibling!==anchor)anchor.before(strip)
    const lobby=anchor.id==='roomNote'
    strip.setAttribute('aria-label',lobby?'Open lobby chat':'Open table chat')
   }else strip.remove()
   shared=el
   historyTrigger(shared?.querySelector('.ticker'))
   if(!shared){
    if(current&&!exit)queue.unshift(current)
    dismiss()
    if(!dialog.open&&!dock)close()
    return
   }
   shared.append(button)
   if(exit)dismiss()
   button.hidden=editing
   if(editing){
    shared.parentElement.querySelector('.personal').append(form)
    queueMicrotask(()=>{if(editing&&form.isConnected)input.focus({preventScroll:true})})
   }
   if(current){
    bubble.style.animation='none'
    shared.append(bubble)
    return
   }
   if(queue.length)queueMicrotask(show)
  },
  dispose(){
   endReply()
   disposed=true
   outbox.length=0
   clearTimeout(replyTimer)
   strip.remove()
   viewportEvents?.abort()
   closing?.cancel()
   dialog.close()
   dialog.remove()
   queue.length=0
   dismiss()
   shared=null
   button.remove()
   form.remove()
  }
 }
}

// The Testing shell owns the visual viewport. Map its visible area into game coordinates.
export function chatViewport(){
 const frame=window.frameElement
 const viewport=(frame?parent:window).visualViewport
 function bounds(){
  const origin=(viewport?.offsetTop??0)-(frame?.getBoundingClientRect().top??0)
  const top=Math.max(0,origin)
  const bottom=Math.min(innerHeight,origin+(viewport?.height??innerHeight))
  return {top,bottom}
 }
 return {viewport,bounds}
}
