import {holdTicker,rollTicker} from './turn.mjs?v=83'
import {playerIcon} from './faces.mjs'

const svg=path=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg>'

// Keep a single composer across board redraws. The same message and
// timer survive turn changes and local card selections.
export function tableChat(post){
 const button=document.createElement('button')
 button.id='tableChat'
 button.setAttribute('aria-label','Message the table')
 button.innerHTML=svg('M6 4h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-7l-6 4v-4a4 4 0 0 1-3-4V8a4 4 0 0 1 4-4Z M7 11h.1m4.9 0h.1m4.9 0h.1')
 const form=document.createElement('form')
 form.id='chatEntry'
 form.setAttribute('aria-label','Table chat')
 form.innerHTML='<button type="button" aria-label="Cancel message">'+svg('M6 6l12 12M18 6 6 18')+'</button>'+
  '<input aria-label="Message" autocomplete="off" maxlength="60" placeholder="Message the table" enterkeyhint="send" required>'+
  '<button type="submit" aria-label="Send message" disabled>'+svg('M12 20V4m-7 7 7-7 7 7')+'</button>'
 const input=form.querySelector('input'),send=form.lastElementChild
 const bubble=document.createElement('div')
 bubble.className='chatCall'
 bubble.setAttribute('role','status')
 bubble.setAttribute('aria-atomic','true')
 const queue=[]
 let last=0,shared,timer,exit,editing=false,sending=false,current,resume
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
 bubble.onclick=leave
 function close(){
  editing=false
  form.remove()
  button.hidden=false
  show()
 }
 button.onclick=()=>{
  editing=true
  button.hidden=true
  shared.parentElement.querySelector('.personal').append(form)
  input.focus({preventScroll:true})
 }
 form.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();close();button.focus({preventScroll:true})}
 }
 form.firstElementChild.onclick=close
 function validate(){send.disabled=sending||!input.value.trim()}
 input.oninput=validate
 form.onsubmit=async e=>{
  e.preventDefault()
  if(sending||!input.value.trim())return
  const text=input.value.trim()
  sending=true
  validate()
  close()
  try{
   await post(text)
   if(input.value.trim()===text)input.value=''
  }catch(e){
   queue.unshift({name:'Chat',text:e.message,face:0})
   show()
  }finally{sending=false;validate()}
 }
 return {
  get last(){return last},
  update(room,items,initial){
   if(!items?.length||items.at(-1).id<=last)return
   for(const m of items){
    if(m.id<=last)continue
    last=m.id
    if(initial)continue
    queue.push({own:m.seat===room.me,name:m.seat===room.me?'You':room.names[m.seat],face:room.faces?.[m.seat]??m.seat,text:m.text})
    if(queue.length>5)queue.shift()
   }
   show()
  },
  mount(el){
   shared=el
   if(!shared){
    if(current&&!exit)queue.unshift(current)
    dismiss()
    close()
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
   queue.length=0
   dismiss()
   shared=null
   button.remove()
   form.remove()
  }
 }
}
