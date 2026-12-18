import {byCardName} from './lineup-cards.mjs?v=83'
import {dreamFace,dreamArt} from './dream-face.mjs?v=83'

// The fan holds physical copies. Recovery options identify a role, while
// inspection options identify an exact hand index. Keep those indices intact.
export function browseCards({p,trash,cards,who,modal,open,sound,initial=0,remember}){
 if(!p)return
 const fromPile=p.type==='recover',ask=p.type==='request'
 const entries=fromPile?trash.slice().reverse().map(id=>{
  const action=p.options.findIndex(o=>o.id===id)
  return {card:p.options[action]?.card??cards[id],action}
 })
  :p.options.map(({card},action)=>({card,action}))
 // Diner names a role. Retain the action assigned before sorting.
 if(ask)entries.sort((a,b)=>byCardName(a.card,b.card))
 const n=entries.length
 if(!n)return open('Discard pile','<p>No discards yet.</p>')
 // Capture the ability source before showModal changes focus or scroll position.
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const source=fromPile?'.pitch .playing:has(.art0), #browseChoices':ask?'.pitch .playing:has(.art9), #browseChoices':'.seat.p'+p.j
 const origin=!reduce&&[...document.querySelectorAll(source)].map(el=>el.getBoundingClientRect()).find(r=>r.width&&r.height)
 const title=fromPile?'Discard pile':ask?'Ask '+who(p.j)+' for a Des':who(p.j)+'’s hand'
 const hint=ask?'If they don’t have it, they choose what to give.':
  p.type==='inspect'?'Take one into your hand.':
  'Recover to your hand or an empty spot.'
 // Jump directly to a name without rearranging the physical pile. Duplicates
 // still point to separate positions, even when recovery uses the same action.
 const jump=n>5?'<select class="fanJump" aria-label="Find a card by name"><option value="">Find card</option>'+
  entries.map(({card},index)=>({name:card.name,index})).sort(byCardName).map(({name,index})=>
   '<option value="'+index+'">'+name+(ask?'':' · '+(index+1))+'</option>').join('')+'</select>':''
 const arrow='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>'
 open(title,`<div class="fanHint">${hint}</div>
  <div class="cardFan sliding" role="group" aria-label="${title}">
   ${entries.map(({card},i)=>`<button type="button" tabindex="-1" class="fanCard" data-index="${i}" aria-label="${card.name}, ${card.stars} stars. ${card.condition}">${dreamFace(card)}</button>`).join('')}
  </div>
  ${n>1?`<div class="fanNav">
   <button class="fanPrev" aria-label="Previous card">${arrow}</button>
   <div class="fanStrip">${entries.map(({card},i)=>`<button data-index="${i}" aria-label="View ${card.name}, ${i+1} of ${n}"><img draggable="false" src="${dreamArt(card.id)}" alt=""></button>`).join('')}</div>
   <button class="fanNext" aria-label="Next card">${arrow}</button>
   </div>`:''}
  <div class="fanFoot"><span aria-live="polite" aria-atomic="true"></span>${jump}<button class="fanConfirm"></button></div>`,'act')
 const fan=modal.querySelector('.cardFan'),faces=[...fan.children]
 const strip=modal.querySelector('.fanStrip'),confirm=modal.querySelector('.fanConfirm')
 const jumpList=modal.querySelector('.fanJump')
 if(jumpList)jumpList.onchange=()=>{
  if(jumpList.value==='')return
  select(Number(jumpList.value))
  jumpList.value=''
 }
 let at=initial
 let opening=[]
 function settle(){
  for(const animation of opening)animation.cancel()
  opening=[]
 }
 function select(index,animate=true){
  const next=Math.min(n-1,Math.max(0,index))
  settle()
  if(next!==at)sound?.play('pickup')
  at=next
  remember?.(at)
  const {card,action}=entries[at]
  faces.forEach((face,i)=>{
   const offset=i-at,d=Math.abs(offset),side=Math.sign(offset)
   face.classList.toggle('current',!d)
   face.classList.toggle('offstage',d>2)
   face.style.zIndex=6-Math.min(6,d)
   face.style.setProperty('--offset',side*(d===0?0:d===1?70:d===2?108:146)+'%')
   face.style.setProperty('--lean',side*Math.min(3,d)*8+'deg')
   face.style.setProperty('--fall',Math.min(3,d)*7+'%')
   // The strip and the live readout provide equivalent keyboard access.
   face.setAttribute('aria-hidden',String(d!==0))
   if(strip){
    strip.children[i].setAttribute('aria-pressed',String(!d))
    strip.children[i].tabIndex=d?-1:0
   }
  })
  if(strip){
   const thumb=strip.children[at]
   const focused=document.activeElement
   if(strip.contains(focused)||!at&&focused.matches('.fanPrev')||at===n-1&&focused.matches('.fanNext')){
    thumb.focus({preventScroll:true})
   }
   strip.scrollTo({left:thumb.offsetLeft-(strip.clientWidth-thumb.offsetWidth)/2,behavior:animate&&!reduce?'smooth':'instant'})
   modal.querySelector('.fanPrev').disabled=!at
   modal.querySelector('.fanNext').disabled=at===n-1
  }
  const status=modal.querySelector('.fanFoot span')
  status.textContent=n===1?'1 card':(at+1)+' / '+n
  const description=document.createElement('span')
  description.className='fanReadout'
  description.textContent='. '+card.name+'. '+card.power+'. '+card.condition
  status.append(description)
  confirm.dataset.action=action
  confirm.textContent=(ask?'Ask for ':fromPile?'Recover ':'Take ')+card.name
 }
 select(initial,false)
 // Lay out offstage cards without running an entrance transition on every
 // unseen copy. Give keyboard controls the same starting card as touch.
 const chosen=strip?.children[at]??confirm
 chosen?.focus({preventScroll:true})
 fan.getBoundingClientRect()
 fan.classList.remove('sliding')
 const browse=e=>{
  const target=e.target.closest('[data-index]')
  if(target)select(+target.dataset.index)
 }
 if(strip){
  strip.onclick=browse
  modal.querySelector('.fanPrev').onclick=()=>select(at-1)
  modal.querySelector('.fanNext').onclick=()=>select(at+1)
 }
 const keys=e=>{
  if(!fan.isConnected||e.target===jumpList||e.ctrlKey||e.altKey||e.metaKey)return
  const next={ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:n-1}[e.key]
  if(Number.isInteger(next)){e.preventDefault();select(next)}
 }
 modal.onkeydown=keys
 function close(){
  // A previous dialog's queued close event can arrive after reopening.
  if(modal.open&&fan.isConnected)return
  modal.removeEventListener('close',close)
  settle()
  if(modal.onkeydown===keys)modal.onkeydown=null
 }
 modal.addEventListener('close',close)
 let start=null,dragged=false
 fan.onpointerdown=e=>{
  if(e.button||!e.isPrimary||n<2)return
  if(e.pointerType==='mouse')e.preventDefault()
  settle()
  start=e.clientX;dragged=false
  e.target.setPointerCapture(e.pointerId)
 }
 fan.onpointermove=e=>{
  if(start===null||!e.isPrimary)return
  const dx=e.clientX-start
  if(Math.abs(dx)>7)dragged=true
  if(dragged&&!reduce){
   fan.classList.add('sliding')
   const edge=(!at&&dx>0)||(at===n-1&&dx<0)
   const shift=Math.max(-120,Math.min(120,dx*(edge ? .15 : .85)))
   fan.style.setProperty('--slide',shift+'px')
   fan.style.setProperty('--tip',shift*.045+'deg')
  }
 }
 fan.onpointerup=fan.onpointercancel=e=>{
  if(start===null||!e.isPrimary)return
  const dx=e.clientX-start
  start=null
  fan.classList.remove('sliding')
  fan.style.removeProperty('--slide')
  fan.style.removeProperty('--tip')
  if(e.type==='pointerup'&&Math.abs(dx)>30){
   dragged=true
   const steps=Math.max(1,Math.round(Math.abs(dx)/(.72*faces[at].offsetWidth)))
   select(at-Math.sign(dx)*steps)
  }
 }
 fan.onclick=e=>{if(!dragged||!e.detail)browse(e)}
 if(strip)fan.style.cursor='grab'
 if(origin){
  // Move the dialog with the stack so its overflow never clips the flight.
  // Hold the side cards together until the stack is clear of the table.
  const b=faces[at].getBoundingClientRect(),box=modal.getBoundingClientRect()
  const x=b.left+b.width/2,y=b.top+b.height/2
  const dx=origin.left+origin.width/2-x,dy=origin.top+origin.height/2-y
  const scale=Math.min(.7,origin.width/b.width,origin.height/b.height)
  const pivot=(x-box.left)+'px '+(y-box.top)+'px'
  const timing={duration:350,easing:'cubic-bezier(.2,.72,.26,1)'}
  opening.push(modal.animate([
   {transformOrigin:pivot,transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',backgroundColor:'transparent',boxShadow:'none'},
   {transformOrigin:pivot,transform:'none'}
  ],timing))
  for(const face of fan.querySelectorAll('.fanCard:not(.offstage,.current)')){
   opening.push(face.animate([{transform:'translateY(2%) scale(.95)'},{}],{...timing,delay:80,fill:'backwards'}))
  }
  for(const el of modal.children)if(el!==fan)
   opening.push(el.animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],timing))
 }
}
