// A single pointer gesture survives the board re-render that exposes destinations.
// Ordinary taps and keyboard clicks stay with the existing button handlers.
export function installDrag(root,{getState,selectDes,placement,swap,clearPeek,busy}){
 let drag=null,frame=0,suppressClick=false

 function cancel(){
  if(!drag)return
  const d=drag
  drag=null
  cancelAnimationFrame(frame)
  frame=0
  d.ghost?.remove()
  d.origin?.classList.remove('dragOrigin')
  d.target?.classList.remove('dragTarget')
  root.classList.remove('draggingCard')
  if(root.hasPointerCapture(d.pointer))root.releasePointerCapture(d.pointer)
 }
 function targetAt(d){
  const cell=document.elementFromPoint(d.x,d.y)?.closest(d.remix?'[data-mix]':'[data-pick]')
  if(!cell||!root.contains(cell)||!cell.closest('.lineupHome'))return null
  if(d.remix&&+cell.dataset.mix===d.index)return null
  return cell
 }
 function paint(){
  frame=0
  const d=drag
  if(!d?.ghost)return
  if(busy()||getState()!==d.state)return cancel()
  // On short screens, pan toward the team only when the pointer reaches an
  // edge and there are still slots outside the visible portion of the board.
  const bounds=d.team.getBoundingClientRect()
  const edge=Math.min(64,innerHeight*.12)
  const top=d.y<edge&&bounds.top<0
  const bottom=d.y>innerHeight-edge&&bounds.bottom>innerHeight
  if(top||bottom){
   const speed=Math.ceil(12*Math.min(1,1-(top?d.y:innerHeight-d.y)/edge))
   const before=scrollY
   window.scrollBy({top:top?-speed:speed,behavior:'instant'})
   if(scrollY!==before)frame=requestAnimationFrame(paint)
  }
  const next=targetAt(d)
  if(next!==d.target){
   d.target?.classList.remove('dragTarget')
   d.target=next
   next?.classList.add('dragTarget')
   d.ghost.classList.toggle('overSlot',!!next)
  }
  d.ghost.style.transform='translate3d('+d.x+'px,'+d.y+'px,0)'
 }
 function begin(d){
  clearPeek()
  suppressClick=true
  // Capture on the permanent root before replacing any child nodes.
  root.setPointerCapture(d.pointer)
  const ghost=document.createElement('div')
  ghost.className='desDragGhost'+(d.touch?' touch':'')
  ghost.setAttribute('aria-hidden','true')
  ghost.style.width=Math.min(d.source.getBoundingClientRect().width,120)+'px'
  ghost.append(d.source.firstElementChild.cloneNode(true))
  if(d.remix)swap(d.index,true)
  else if(!d.block)selectDes(d.index,true)
  d.state=getState()
  if(busy()||d.state.question?.type!==(d.remix||d.type==='finalSwap'?d.type:d.block?'block':'place'))return cancel()
  d.team=root.querySelector('.lineupHome .formation')
  d.origin=root.querySelector(d.remix?'[data-mix="'+d.index+'"] .playing':'.hand [data-hand="'+d.index+'"]')
  d.origin?.classList.add('dragOrigin')
  root.classList.add('draggingCard')
  d.ghost=ghost
  document.body.append(ghost)
  paint()
 }
 window.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  suppressClick=false
  if(drag)cancel()
  if(!root.contains(e.target)||busy())return
  const type=getState()?.question?.type,block=type==='block'
  const remix=type==='remix'||(type==='finalSwap'&&!e.target.closest('.hand'))
  if(!remix&&!block&&type!=='finalSwap'&&type!=='play'&&type!=='place')return
  const source=e.target.closest(remix?'.lineupHome [data-mix] .playing':'.hand .playing[data-hand]')
  if(!source)return
  const index=remix?+source.closest('[data-mix]').dataset.mix:+source.dataset.hand
  if(block&&getState().hand[index]?.id!==5)return
  if(!remix&&!block&&!getState().closing&&getState().hand[index]?.id===5)return
  drag={source,index,type,remix,block,state:getState(),pointer:e.pointerId,touch:e.pointerType==='touch',
   startX:e.clientX,startY:e.clientY}
 },true)
 window.addEventListener('pointermove',e=>{
  const d=drag
  if(!d||e.pointerId!==d.pointer)return
  if(busy()||getState()!==d.state)return cancel()
  d.x=e.clientX;d.y=e.clientY
  if(!d.ghost){
   if(Math.hypot(d.x-d.startX,d.y-d.startY)<(d.touch?9:4))return
   begin(d)
  }else if(!frame)frame=requestAnimationFrame(paint)
 },true)
 window.addEventListener('pointerup',e=>{
  const d=drag
  if(!d||e.pointerId!==d.pointer)return
  if(!d.ghost||busy()||getState()!==d.state)return cancel()
  d.x=e.clientX;d.y=e.clientY
  const target=targetAt(d)
  const rect=d.ghost.firstElementChild.getBoundingClientRect()
  cancel()
  if(!target)return
  if(d.remix)swap(+target.dataset.mix)
  else placement(+target.dataset.pick,{getBoundingClientRect:()=>rect,matches:()=>false})
 },true)
 window.addEventListener('pointercancel',e=>{if(drag?.pointer===e.pointerId)cancel()},true)
 root.addEventListener('lostpointercapture',e=>{
  if(e.target===root&&drag?.pointer===e.pointerId)cancel()
 })
 window.addEventListener('blur',cancel)
 root.addEventListener('cardread',cancel)
 window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()})
 window.addEventListener('click',e=>{
  if(!suppressClick||e.detail===0)return
  suppressClick=false
  e.preventDefault()
  e.stopImmediatePropagation()
 },true)
 root.addEventListener('dragstart',e=>e.preventDefault())
 root.addEventListener('contextmenu',e=>{if(drag?.touch)e.preventDefault()})
 return ()=>drag!==null
}
