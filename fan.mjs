import {dreamFace,dreamArt} from './dream-face.mjs?v=32'

// The fan holds physical copies. Recovery options identify a role, while
// inspection options identify an exact hand index. Keep those indices intact.
export function browseCards({p,trash,cards,who,modal,open,sound,initial=0,remember}){
 const fromPile=!p||p.type==='recover',ask=p?.type==='request'
 const entries=fromPile?trash.slice().reverse().map(id=>({card:cards[id],action:p?.options.findIndex(o=>o.id===id)}))
  :p.options.map(({card},action)=>({card,action}))
 const n=entries.length
 if(!n)return open('Discard pile','<p>No discards yet.</p>')
 const title=fromPile?'Discard pile':ask?'Ask '+who(p.j)+' for a Des':who(p.j)+'’s hand'
 const hint=!p?'Newest discard first.':ask?'If they don’t have it, they choose what to give.':
  p.type==='inspect'?'Choose one card to take into your hand.':
  'Pick a card, then choose your hand or an empty spot.'
 // Jump directly to a name without rearranging the physical pile. Duplicates
 // still point to separate positions, even when recovery uses the same action.
 const jump=n>5?'<select class="fanJump" aria-label="Find a card by name"><option value="">Find card</option>'+
  entries.map(({card},index)=>({name:card.name,index})).sort((a,b)=>a.name.localeCompare(b.name)).map(({name,index})=>
   '<option value="'+index+'">'+name+(ask?'':' · '+(index+1))+'</option>').join('')+'</select>':''
 const arrow='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>'
 open(title,`<div class="fanHint">${hint}</div>
  <div class="cardFan" role="group" aria-label="${title}">
   ${entries.map(({card},i)=>`<button type="button" tabindex="-1" class="fanCard" data-index="${i}" aria-label="${card.name}, ${card.stars} stars. ${card.condition}">${dreamFace(card)}</button>`).join('')}
  </div>
  ${n>1?`<div class="fanNav">
   <button class="fanPrev" aria-label="Previous card">${arrow}</button>
   <div class="fanStrip">${entries.map(({card},i)=>`<button data-index="${i}" aria-label="View ${card.name}, ${i+1} of ${n}"><img draggable="false" src="${dreamArt(card.id)}" alt=""></button>`).join('')}</div>
   <button class="fanNext" aria-label="Next card">${arrow}</button>
   </div>`:''}
  <div class="fanFoot"><span aria-live="polite" aria-atomic="true"></span>${jump}${p?'<button class="fanConfirm"></button>':''}</div>`,p?'act':'info')
 const fan=modal.querySelector('.cardFan'),faces=[...fan.children]
 const strip=modal.querySelector('.fanStrip'),confirm=modal.querySelector('.fanConfirm')
 const jumpList=modal.querySelector('.fanJump')
 if(jumpList)jumpList.onchange=()=>{
  if(jumpList.value==='')return
  select(Number(jumpList.value))
  jumpList.value=''
 }
 let at=initial
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 function select(index,animate=true){
  const next=Math.min(n-1,Math.max(0,index))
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
   if(strip.contains(document.activeElement))thumb.focus({preventScroll:true})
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
  if(confirm){
   confirm.dataset.action=action
   confirm.textContent=(ask?'Ask for ':fromPile?'Recover ':'Take ')+card.name
  }
 }
 select(initial,false)
 const browse=e=>{
  const target=e.target.closest('[data-index]')
  if(target)select(+target.dataset.index)
 }
 if(strip){
  strip.onclick=browse
  modal.querySelector('.fanPrev').onclick=()=>select(at-1)
  modal.querySelector('.fanNext').onclick=()=>select(at+1)
 }
 modal.onkeydown=e=>{
  if(!fan.isConnected||e.target===jumpList||e.ctrlKey||e.altKey||e.metaKey)return
  const next={ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:n-1}[e.key]
  if(Number.isInteger(next)){e.preventDefault();select(next)}
 }
 modal.addEventListener('close',()=>{modal.onkeydown=null},{once:true})
 let start=null,dragged=false
 fan.onpointerdown=e=>{
  if(e.button||!e.isPrimary||n<2)return
  if(e.pointerType==='mouse')e.preventDefault()
  start=e.clientX;dragged=false
  e.target.setPointerCapture(e.pointerId)
 }
 fan.onpointermove=e=>{
  if(start===null||!e.isPrimary)return
  const dx=e.clientX-start
  if(Math.abs(dx)>7)dragged=true
  if(dragged&&!reduce){
   fan.classList.add('sliding')
   fan.style.setProperty('--slide',Math.min(100,Math.max(-100,dx*.65))+'px')
  }
 }
 fan.onpointerup=fan.onpointercancel=e=>{
  if(start===null||!e.isPrimary)return
  const dx=e.clientX-start
  start=null
  fan.classList.remove('sliding')
  fan.style.removeProperty('--slide')
  if(e.type==='pointerup'&&Math.abs(dx)>30){dragged=true;select(at-Math.sign(dx))}
 }
 fan.onclick=e=>{if(!dragged)browse(e)}
 if(strip)fan.style.cursor='grab'
 if(!reduce){
  const source=document.querySelector(fromPile?'.shared .middleCards':ask?'.personal .pitch':'.seat.p'+p.j)
  const a=source?.getBoundingClientRect(),b=fan.getBoundingClientRect()
  if(a?.width)fan.animate([{transform:'translate('+(a.x+a.width/2-b.x-b.width/2)+'px,'+(a.y+a.height/2-b.y-b.height/2)+'px) scale(.24)',opacity:.2},{transform:'none',opacity:1}],{duration:285,easing:'cubic-bezier(.2,.75,.2,1)'})
 }
}
