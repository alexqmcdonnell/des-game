const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches

// Both tap and hold lift the same printed face, including the stack badge.
// Paint from the already decoded image while the large illustration loads.
function lift(layer,source){
 const card=layer.querySelector('.zoom')
 const thumb=source.querySelector('.portrait')
 if(thumb?.naturalWidth&&!window.artURL){
  card.querySelector('.portrait').style.backgroundImage='url("'+thumb.currentSrc+'")'
 }
 const start=source.getBoundingClientRect()
 const end=card.getBoundingClientRect()
 const pose=r=>'translate('+(r.left+r.width/2-end.left-end.width/2)+'px,'+
  (r.top+r.height/2-end.top-end.height/2)+'px) scale('+r.width/end.width+')'
 source.classList.add('readingSource')
 let arrival
 if(motion()&&start.width&&end.width){
  arrival=card.animate([{transform:pose(start)},{transform:'none'}],
   {duration:270,easing:'cubic-bezier(.18,.84,.22,1)'})
 }
 let returning=false
 function restore(){
  source.classList.remove('readingSource')
 }
 function lower(finish){
  if(returning)return
  returning=true
  if(!motion()||!layer.isConnected||!source.isConnected){restore();finish();return}
  const from=card.getBoundingClientRect(),to=source.getBoundingClientRect()
  if(!from.width||!to.width){restore();finish();return}
  arrival?.cancel()
  card.style.transform='none'
  layer.classList.add('lowering')
  const out=card.animate([{transform:pose(from)},{transform:pose(to)}],
   {duration:190,easing:'cubic-bezier(.37,0,.34,1)',fill:'both'})
  const done=()=>{restore();finish()}
  out.finished.then(done,done)
 }
 return {restore,lower}
}

// Place the lifted card in unused space beside or above the actual team.
// Keep every slot where it was so tapping and dragging agree on the target.
function placeBesideTeam(layer,source,slots){
 const team=document.querySelector('.formation.yours')
 if(!team)return
 const cells=Array.from(team.querySelectorAll('[data-slot]'),cell=>({cell,box:cell.getBoundingClientRect()}))
 if(!cells.length)return
 const top=Math.min(...cells.map(c=>c.box.top)),right=Math.max(...cells.map(c=>c.box.right))
 const hand=source.getBoundingClientRect(),center=hand.left+hand.width/2
 const width=innerWidth,height=innerHeight
 const gap=12,pad=10
 const side=width-right-gap-2*pad
 const above=top-gap-2*pad
 const compact=height<490
 const across=Math.min(405,side-(compact?116:0),(height-2*pad-(compact?0:74))/1.4)
 const high=Math.min(350,width-2*pad-116,above/1.4)
 const portrait=high>across
 const split=portrait&&width<560
 const cardWidth=Math.floor(split?Math.min(above/1.4,width*.44):portrait?high:across)
 // The full reader and Play remain available on unusually cramped screens.
 if(cardWidth<(split?110:138)||cells.some(({box})=>box.width<32||box.left<0||box.right>width||box.bottom>height))return
 const stacked=!portrait&&!compact
 const rightHand=portrait&&center>width/2
 const span=cardWidth+(stacked?0:116)
 const minX=portrait?pad:right+gap+pad
 const x=Math.max(minX,Math.min(width-pad-span,center-cardWidth/2-(rightHand?116:0)))
 const y=portrait?top-gap-pad-cardWidth*1.4:(height-cardWidth*1.4-(stacked?74:0))/2
 const focus=layer.querySelector('.playFocus')
 layer.classList.add('besideTeam')
 layer.classList.toggle('aboveTeam',portrait)
 layer.style.setProperty('--peek-edge',(portrait?top:right)+'px')
 focus.classList.toggle('sideControls',!stacked)
 focus.classList.toggle('controlsFirst',rightHand)
 Object.assign(focus.style,{left:x+'px',top:y+'px',width:span+'px'})
 focus.style.setProperty('--face-width',cardWidth+'px')
 // On phones give the rules the other half of the lift. Use the actual
 // printed text, so long abilities stay readable without covering the face.
 if(split){
  focus.classList.remove('sideControls','controlsFirst')
  focus.classList.add('phoneLift')
  const room=Math.min(above,Math.max(225,cardWidth*1.4))
  Object.assign(focus.style,{left:pad+'px',top:pad+(above-room)/2+'px',width:width-2*pad+'px',height:room+'px'})
  const rules=focus.querySelector('.ability')
  // The portrait has its own space in the split reader. Put timing there
  // so the full rule and its exception stay visible beside it.
  const unlock=rules.querySelector('.powerUnlock')
  if(unlock)focus.querySelector('.fullArt').append(unlock)
  rules.id='readingRules'
  focus.append(rules)
  focus.querySelector('[data-play-card]').setAttribute('aria-describedby','readingFace readingRules')
 }
 // A native dialog makes the underlying board inert. Mirror only legal
 // areas, with a real button for each destination for keyboard users.
 for(const {cell,box} of cells){
  if(!slots.includes(+cell.dataset.slot))continue
  const hit=document.createElement('button')
  hit.type='button'
  hit.dataset.destination=cell.dataset.slot
  hit.setAttribute('aria-label','Play here. '+cell.querySelector('button').getAttribute('aria-label'))
  hit.textContent=cell.querySelector('.vacant')?'+':''
  Object.assign(hit.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'})
  layer.append(hit)
 }
}

export function readCard(modal,source,name,html,actions,reuse=false){
 // Reading a card from the rules should leave the original dialog intact.
 const nested=modal.open&&!reuse
 const layer=nested?document.createElement('dialog'):modal
 if(nested)document.body.append(layer)
 layer.classList.remove('danger','lowering')
 layer.dataset.kind='read'
 layer.setAttribute('aria-label',name)
 layer.innerHTML=actions?
  '<div class="playFocus"><div class="zoom" id="readingFace">'+html+'</div>'+
  '<div class="focusActions"><button type="button" data-return-card aria-label="Put card back"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>'+
  '<button type="button" data-play-card autofocus aria-describedby="readingFace">Play</button></div></div>':
  '<button type="button" class="close" aria-label="Put card back" aria-describedby="readingFace" autofocus><span class="zoom" id="readingFace">'+html+'</span></button>'
 if(actions?.confirm)layer.querySelector('[data-play-card]').textContent=actions.confirm
 if(actions?.owner){
  const panel=layer.querySelector('.playFocus')
  panel.classList.add('takeoutFocus')
  const owner=document.createElement('div')
  owner.className='takeoutOwner'
  owner.textContent=actions.owner
  panel.prepend(owner)
  const confirm=panel.querySelector('[data-play-card]')
  confirm.classList.add('commitMove')
  panel.querySelector('[data-return-card]').setAttribute('aria-label',actions.cancel)
 }
 if(!reuse)layer.showModal()
 if(actions?.slots?.length)placeBesideTeam(layer,source,actions.slots)
 const card=layer.querySelector('.zoom')
 const {restore,lower}=lift(layer,source)
 // A modal makes the hand inert. Mirror the exposed card faces in their
 // actual stacking order and leave clicks on the gaps free to dismiss.
 const hand=source.closest('.hand')
 if(actions?.switchCard&&hand&&layer.classList.contains('aboveTeam')){
  for(const item of hand.querySelectorAll('.playing.selectable')){
   if(item===source)continue
   const r=item.getBoundingClientRect()
   const hit=document.createElement('button')
   hit.type='button'
   hit.dataset.readHand=item.dataset.hand
   hit.setAttribute('aria-label','Read '+item.querySelector('.topline span').textContent)
   Object.assign(hit.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
   layer.append(hit)
  }
 }
 if(reuse)layer.querySelector('[data-play-card]').focus({preventScroll:true})
 const control=new AbortController()
 const on=(type,fn)=>layer.addEventListener(type,fn,{signal:control.signal})
 let start,dragged=false,closing=false
 function dismiss(play=false,slot){
  if(closing)return
  closing=true
  if(slot!=null&&source.isConnected){
   const rect=card.getBoundingClientRect()
   restore()
   layer.close()
   actions.play(slot,rect)
   return
  }
  lower(()=>{
   if(!layer.open||!card.isConnected)return
   layer.close()
   if(play&&source.isConnected)actions.play(slot)
  })
 }
 on('close',()=>{
  control.abort()
  layer.classList.remove('besideTeam','aboveTeam')
  layer.style.removeProperty('--peek-edge')
  restore()
  if(nested){layer.remove();return}
  if(card.isConnected&&!layer.open){
   layer.replaceChildren()
   layer.classList.remove('lowering')
   delete layer.dataset.kind
  }
 })
 if(layer.classList.contains('besideTeam'))window.addEventListener('resize',()=>dismiss(),{signal:control.signal})
 on('cancel',e=>{e.preventDefault();dismiss()})
 on('keydown',e=>e.stopPropagation())
 on('click',e=>{
  e.stopPropagation()
  // Choosing a target in the rival viewer reuses this dialog. The old
  // button's click must not count as a tap outside the newly raised card.
  if(!layer.contains(e.target))return
  if(e.detail&&dragged)return
  if(actions&&card.contains(e.target)||e.target.closest('#readingRules'))return
  const pick=e.target.closest('[data-read-hand]')
  if(pick&&!closing&&source.isConnected){
   const next=hand.querySelector('[data-hand="'+pick.dataset.readHand+'"]')
   if(!next)return
   const from=card.getBoundingClientRect(),to=source.getBoundingClientRect()
   control.abort()
   restore()
   layer.classList.remove('besideTeam','aboveTeam')
   layer.style.removeProperty('--peek-edge')
   for(const a of hand.getAnimations({subtree:true}))if(a.id==='hand-return')a.cancel()
   actions.switchCard(next)
   if(motion()&&to.width){
    const dx=from.left-to.left+(from.width-to.width)/2
    const dy=from.top-to.top+(from.height-to.height)/2
    source.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+from.width/to.width+')',transformOrigin:'center',zIndex:9},
     {transform:'none',transformOrigin:'center',zIndex:9}],{id:'hand-return',duration:185,easing:'ease-out'})
   }
   return
  }
  const dest=e.target.closest('[data-destination]')
  if(dest)return dismiss(true,+dest.dataset.destination)
  dismiss(!!e.target.closest('[data-play-card]'))
 })
 on('pointerdown',e=>{
  if(!e.isPrimary||closing)return
  dragged=false
  if(actions&&e.target.closest('button,#readingRules'))return
  start={id:e.pointerId,x:e.clientX,y:e.clientY,fromCard:actions?.drag&&card.contains(e.target)}
  layer.setPointerCapture(e.pointerId)
 })
 on('pointermove',e=>{
  if(start?.id!==e.pointerId||closing)return
  if(start.fromCard){
   if(Math.hypot(e.clientX-start.x,e.clientY-start.y)<9)return
   const rect=card.getBoundingClientRect()
   closing=true
   start=null
   layer.releasePointerCapture(e.pointerId)
   layer.close()
   restore()
   actions.drag(e,rect)
   return
  }
  const distance=Math.max(0,e.clientY-start.y)
  if(distance<8&&!dragged)return
  dragged=true
  if(!motion())return
  card.getAnimations().forEach(a=>a.cancel())
  card.style.transform='translateY('+distance+'px) scale('+(1-Math.min(.16,distance/900))+')'
 })
 function release(e){
  if(start?.id!==e.pointerId)return
  const distance=e.clientY-start.y
  start=null
  if(!dragged)return
  if(e.type==='pointerup'&&distance>=Math.min(64,innerHeight*.1)){dismiss();return}
  if(motion())card.animate([{transform:card.style.transform||'none'},{transform:'none'}],{duration:160,easing:'ease-out'})
  card.style.transform='none'
 }
 on('pointerup',release)
 on('pointercancel',release)
}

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
  const old=reader
  old?.lower(()=>old.remove())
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
  reader.lower=lift(reader,card).lower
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
