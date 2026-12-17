// A quick tap still goes to the button. Match drag.mjs's 9px threshold so
// moving first starts a drag, while holding first reserves the gesture to read.
export function installReading(root,face,busy){
 let press,reader,swallow=false
 // Keep the page scrollable until a hold wins, even on rival cards.
 function keepStill(e){if(reader&&e.cancelable)e.preventDefault()}
 function close(){
  clearTimeout(press?.timer)
  press?.card.removeEventListener('touchmove',keepStill)
  press=null
  reader?.remove()
  reader=null
 }
 function reveal(){
  const {card,x,y}=press
  if(busy()||!root.contains(card))return close()
  root.dispatchEvent(new Event('cardread'))
  swallow=true
  reader=document.createElement('div')
  reader.className='cardReader'
  reader.setAttribute('aria-hidden','true')
  reader.innerHTML='<div class="zoom">'+face(card)+'</div>'
  // Choose the largest clear region, keeping text away from the fingertip.
  const w=innerWidth,h=innerHeight,pad=12,gap=38
  const vertical=Math.max(y,h-y)-gap-pad
  const horizontal=Math.max(x,w-x)-gap-pad
  const stack=vertical/1.4>=horizontal
  const width=Math.min(330,w-2*pad,(h-2*pad)/1.4,stack?vertical/1.4:horizontal)
  const height=width*1.4
  const left=stack?(w-width)/2:x>w/2?pad:w-pad-width
  const top=!stack?(h-height)/2:y>h/2?Math.max(pad,y-gap-height):y+gap
  Object.assign(reader.firstElementChild.style,{width:width+'px',left:left+'px',top:top+'px'})
  document.body.append(reader)
 }
 window.addEventListener('pointerdown',e=>{
  close()
  if(!e.isPrimary)return
  swallow=false
  if(e.pointerType!=='touch'||busy()||!root.contains(e.target))return
  const card=e.target.closest('[data-ref]')
  if(card)press={card,id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(reveal,400)}
  card?.addEventListener('touchmove',keepStill,{passive:false})
 },true)
 window.addEventListener('pointermove',e=>{
  if(!press||reader||press.id!==e.pointerId)return
  if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>=9)close()
 },true)
 for(const event of ['pointerup','pointercancel']){
  window.addEventListener(event,e=>{if(press?.id===e.pointerId)close()},true)
 }
 root.addEventListener('contextmenu',e=>{if(press)e.preventDefault()})
 window.addEventListener('click',e=>{
  if(!swallow||!e.detail)return
  swallow=false
  e.preventDefault()
  e.stopImmediatePropagation()
 },true)
 window.addEventListener('blur',close)
 window.addEventListener('resize',close)
 document.addEventListener('visibilitychange',close)
}
