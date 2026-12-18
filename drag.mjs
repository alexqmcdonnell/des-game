// A single pointer gesture survives the board re-render that exposes destinations.
// Ordinary taps and keyboard clicks stay with the existing button handlers.
export function installDrag(root,{getState,canSelectHand,selectDes,placement,swap,clearPeek,busy}){
 let drag=null,frame=0,suppressClick=false

 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function clearTarget(d){
  if(!d.target)return
  d.hint?.remove()
  if(d.displaced){
   const el=d.displaced
   el.style.translate=''
   el.classList.remove('slidingAside')
   d.displaced=null
  }
  d.target.classList.remove('dragTarget')
  delete d.target.dataset.drop
 }
 function pose(d,rect){
  return 'translate('+rect.x+'px,'+rect.y+'px) scale('+rect.width/d.width+')'
 }
 function putBack(d,a){
  if(!d.origin?.isConnected||reduced.matches)return d.ghost.remove()
  const b=d.origin.getBoundingClientRect()
  const duration=205
  d.ghost.className='returningCard'
  d.origin.animate([{opacity:.25},{opacity:.25,offset:.76},{opacity:1}],{duration})
  const flight=d.ghost.animate([
   {transform:pose(d,a)},
   {transform:pose(d,{x:(a.x+b.x)/2,y:(a.y+b.y)/2-12,width:(a.width+b.width)/2}),offset:.5},
   {transform:pose(d,b),opacity:1,offset:.94},
   {transform:pose(d,b),opacity:0}
  ],{duration,easing:'cubic-bezier(.24,.52,.36,1)'})
  flight.onfinish=flight.oncancel=()=>d.ghost.remove()
 }
 // Keep the released card where the player left it while the server
 // confirms the move. Only the next accepted play consumes its origin.
 function park(d,rect,release){
  d.ghost.className='returningCard pendingDrop'
  d.ghost.style.transform=pose(d,rect)
  document.body.append(d.ghost)
  d.origin?.classList.add('pendingDrop')
  const banner=document.getElementById('roomBanner')
  const observer=new MutationObserver(()=>{
   if(!root.hasAttribute('aria-busy')||!d.origin?.isConnected||banner&&!banner.hidden)clear()
  })
  observer.observe(root,{childList:true,attributes:true,attributeFilter:['aria-busy']})
  if(banner)observer.observe(banner,{attributes:true,attributeFilter:['hidden']})
  const timeout=setTimeout(clear,5000)
  window.addEventListener('resize',clear)
  function clear(){
   observer.disconnect()
   clearTimeout(timeout)
   window.removeEventListener('resize',clear)
   d.origin?.classList.remove('pendingDrop')
   if(release())putBack(d,rect)
   else d.ghost.remove()
  }
 }
 function cancel(returnCard=false){
  if(!drag)return
  const d=drag
  drag=null
  cancelAnimationFrame(frame)
  frame=0
  const rect=returnCard===true&&d.ghost?.getBoundingClientRect()
  d.snapMotion?.cancel()
  d.origin?.classList.remove('dragOrigin')
  clearTarget(d)
  root.classList.remove('draggingCard')
  if(rect)putBack(d,rect)
  else d.ghost?.remove()
  if(root.hasPointerCapture(d.pointer))root.releasePointerCapture(d.pointer)
 }
 function targetAt(d){
  const hit=document.elementFromPoint(d.x,d.y)
  if(!d.team.contains(hit))return null
  const selector=d.remix?'[data-mix]':'[data-pick]'
  const cell=hit.closest('.position')
  if(cell)return cell.matches(selector)&&!(d.remix&&+cell.dataset.mix===d.index)?cell:null
  // Split only the thin gaps in the grid between adjacent slots. Never
  // redirect a release from an occupied or otherwise ineligible spot.
  let closest=null,distance=Infinity
  for(const candidate of d.team.querySelectorAll('.position')){
   const box=candidate.getBoundingClientRect()
   const gap=Math.hypot(Math.max(box.left-d.x,0,d.x-box.right),Math.max(box.top-d.y,0,d.y-box.bottom))
   if(gap<distance){closest=candidate;distance=gap}
  }
  return distance<=7&&closest.matches(selector)&&!(d.remix&&+closest.dataset.mix===d.index)?closest:null
 }
 function dropLabel(d,cell){
  if(d.block)return 'Block'
  const occupied=cell.querySelector('.playing')
  if(d.remix)return occupied?'Swap':'Move'
  if(!occupied)return 'Play'
  const prev=d.state.players[0].slots[+cell.dataset.slot]
  return d.type!=='finalSwap'&&prev?.height&&d.state.hand[d.index]?.id===13?'Stack':'Replace'
 }
 // Keep the action outside the card and the player's fingertip. There is
 // usually space beside the whole grid. On narrow phones use its other row.
 function showDrop(d,grid,box){
  const hint=d.hint
  const w=hint.offsetWidth,h=hint.offsetHeight
  const right=box.left+box.width/2>grid.left+grid.width/2+1
  const edge=d.team.querySelector('[data-slot="'+(right?2:0)+'"]').getBoundingClientRect()
  let x=right?edge.right+10:edge.left-w-10
  let y=box.top+(box.height-h)/2
  if(x<5||x+w>innerWidth-5){
   x=box.left+(box.width-w)/2
   y=box.top<grid.top+grid.height/2?box.bottom+10:box.top-h-10
   if(d.target.querySelector('.playing'))y=box.bottom+10
  }
  hint.style.left=Math.round(Math.max(5,Math.min(innerWidth-w-5,x)))+'px'
  hint.style.top=Math.round(Math.max(5,Math.min(innerHeight-h-5,y)))+'px'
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
   clearTarget(d)
   d.target=next
   if(next){
    next.dataset.drop=dropLabel(d,next)
    next.classList.add('dragTarget')
    // The other teammate physically makes space before the drop. The
    // original slot remains the hit target if the pointer changes course.
    if(d.remix&&!reduced.matches){
     const other=next.querySelector('.playing')
     if(other){
      const a=d.origin.parentElement.getBoundingClientRect(),b=next.getBoundingClientRect()
      other.classList.add('slidingAside')
      other.style.translate=(a.left-b.left)+'px '+(a.top-b.top)+'px'
      d.displaced=other
     }
    }
    d.hint??=document.createElement('div')
    d.hint.className='dropHint'
    d.hint.setAttribute('aria-hidden','true')
    d.hint.dataset.action=d.hint.textContent=next.dataset.drop
    document.body.append(d.hint)
   }
   d.ghost.classList.toggle('overSlot',!!next)
  }
  // The face follows the pointer directly until it enters a valid spot.
  // There it tracks the slot, with slight give as the pointer moves.
  const box=next?.getBoundingClientRect()
  if(box)showDrop(d,bounds,box)
  const scale=box?box.width/d.width:1
  const occupied=!d.remix&&next?.querySelector('.playing')
  const x=box?box.left+(occupied?box.width*.33:0)+.06*(d.x-box.left-box.width/2):d.x-d.width/2
  const y=box?box.top-(occupied?box.height*.52:0)+.09*(d.y-box.top-box.height/2):Math.max(3,d.y-d.width*(d.touch?1.49:1))
  const transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')'
  if((!d.ghost.style.transform||d.snap!==next)&&!reduced.matches){
   // Animate a shrinking offset from the old rect, so even during lift
   // the card follows each new pointer position without a delayed jump.
   const starting=!d.ghost.style.transform
   const old=starting?d.lift:d.ghost.getBoundingClientRect()
   d.snap=next
   d.snapMotion?.cancel()
   const ratio=old.width/(scale*d.width)
   // Apply the residual transform *inside* the current pointer transform.
   // A large reader card then follows a 10px movement by exactly 10px
   // even while it is still several times larger than its hand copy.
   const from='translate('+((old.left-x)/scale)+'px,'+((old.top-y)/scale)+'px) scale('+ratio+')'
   d.snapMotion=d.ghost.animate([{transform:from},{transform:'translate(0px,0px) scale(1)'}],
    {composite:'add',duration:starting&&d.focus?200:105,easing:'cubic-bezier(.2,.74,.32,1)'})
  }
  d.ghost.style.transform=transform
 }
 function begin(d){
  clearPeek()
  suppressClick=true
  // Capture on the permanent root before replacing any child nodes.
  root.setPointerCapture(d.pointer)
  const ghost=document.createElement('div')
  ghost.className='desDragGhost'+(d.touch?' touch':'')
  ghost.setAttribute('aria-hidden','true')
  const hand=d.source.getBoundingClientRect()
  d.lift=d.focus||hand
  d.width=Math.min(hand.width,120)
  ghost.style.width=d.width+'px'
  // Include the layered paper and count when lifting a Chef stack.
  for(const layer of d.source.querySelectorAll(':scope > .fullArt,:scope > .chefLayer'))ghost.append(layer.cloneNode(true))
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
 function prepare(e,target){
  if(!root.contains(target)||busy())return
  const type=getState()?.question?.type,block=type==='block'
  const remix=type==='remix'||(type==='finalSwap'&&!target.closest('.hand'))
  if(!remix&&!block&&type!=='finalSwap'&&type!=='play'&&type!=='place')return
  const source=target.closest(remix?'.lineupHome [data-mix] .playing':'.hand .playing[data-hand]')
  if(!source?.offsetWidth)return
  const index=remix?+source.closest('[data-mix]').dataset.mix:+source.dataset.hand
  if(block&&getState().hand[index]?.id!==5)return
  if(!remix&&!block&&!canSelectHand(index))return
  return {source,index,type,remix,block,state:getState(),pointer:e.pointerId,touch:e.pointerType==='touch',
   startX:e.clientX,startY:e.clientY}
 }
 window.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  suppressClick=false
  if(drag)cancel()
  drag=prepare(e,e.target)||null
 },true)
 window.addEventListener('pointermove',e=>{
  const d=drag
  if(!d||e.pointerId!==d.pointer)return
  if(busy()||getState()!==d.state)return cancel()
  d.x=e.clientX;d.y=e.clientY
  if(!d.ghost){
   const dx=Math.abs(d.x-d.startX),dy=Math.abs(d.y-d.startY)
   if(Math.hypot(dx,dy)<(d.touch?9:4))return
   // Decide before capturing the pointer or replacing the hand DOM.
   // A horizontal swipe stays with the native scroller, even at its ends.
   if(d.touch&&!d.remix&&dx>dy){
    const hand=d.source.closest('.hand')
    if(hand.scrollWidth>hand.clientWidth){
     suppressClick=true
     return cancel()
    }
   }
   begin(d)
  }else if(!frame)frame=requestAnimationFrame(paint)
 },true)
 window.addEventListener('pointerup',e=>{
  const d=drag
  if(!d||e.pointerId!==d.pointer)return
  if(!d.ghost||busy()||getState()!==d.state)return cancel()
  d.x=e.clientX;d.y=e.clientY
  const target=targetAt(d)
  const rect=d.ghost.getBoundingClientRect()
  if(target&&d.remix){
   // Keep the lifted face available just through the synchronous redraw.
   // The swap animation starts where the player released it.
   // Snapshot the displacement first, then clear its CSS before measuring
   // the new destinations in slideTeam.
   try{swap(+target.dataset.mix,false,()=>{clearTarget(d);root.classList.remove("draggingCard")})}finally{cancel()}
   return
  }
  cancel(!target)
  if(target)placement(+target.dataset.pick,{
   getBoundingClientRect:()=>rect,matches:()=>false,
   hold:release=>park(d,rect,release)
  })
 },true)
 window.addEventListener('pointercancel',e=>{if(drag?.pointer===e.pointerId)cancel(true)},true)
 root.addEventListener('lostpointercapture',e=>{
  if(e.target===root&&drag?.pointer===e.pointerId)cancel()
 })
 window.addEventListener('blur',cancel)
 root.addEventListener('cardread',cancel)
 window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel(true)})
 window.addEventListener('click',e=>{
  if(!suppressClick||e.detail===0)return
  suppressClick=false
  e.preventDefault()
  e.stopImmediatePropagation()
 },true)
 root.addEventListener('dragstart',e=>e.preventDefault())
 root.addEventListener('contextmenu',e=>{if(drag?.touch)e.preventDefault()})
 const isDragging=()=>drag!==null
 // The reader has already recognised a drag and closed its dialog. Take
 // capture on the board now, before the next event goes to the old target.
 isDragging.fromFocus=(e,handButton,zoomRect)=>{
  if(drag||!e.isPrimary||!(e.buttons&1)||!zoomRect?.width||!handButton?.matches('.hand .playing[data-hand]'))return false
  const d=prepare(e,handButton)
  if(!d)return false
  drag={...d,focus:zoomRect,x:e.clientX,y:e.clientY}
  begin(drag)
  return !!drag?.ghost
 }
 return isDragging
}
