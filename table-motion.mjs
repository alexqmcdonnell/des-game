const isDraw=e=>Number.isInteger(e.delta)&&e.delta>0&&e.msg?.startsWith('drew ')

// A single move can draw for more than one player, or draw twice for one.
export function drawGroups(events){
 const totals=new Map()
 for(const e of events)if(isDraw(e))totals.set(e.i,(totals.get(e.i)||0)+e.delta)
 return Array.from(totals,([i,count])=>({i,count}))
}

// Match physical copies, not just names. If the middle of three identical
// cards is played, only the cards to its right should close the gap.
export function handOrigins(before,after,events){
 const slots=before.map((_,k)=>k)
 for(const e of events){
  if(e.i!==0||!Number.isInteger(e.delta))continue
  if(e.trade){
   // A DJ offer stays in its original position until the exchange resolves.
   slots.splice(e.hand,1,...Array(1+e.delta).fill(null))
  }else if(e.delta<0){
   // Defender is the first copy in hand. For an undisclosed removal use
   // the first differing slot. Never infer a card from an opponent's hand.
   const index=e.hand??slots.findIndex((old,k)=>old!=null&&
    (e.card?before[old].id===e.card.id:before[old].id!==after[k]?.id))
   // A private loss followed by drawing the same role leaves all IDs equal.
   slots.splice(index<0?slots.length-1:index,-e.delta)
  }else if(e.delta)slots.push(...Array(e.delta).fill(null))
 }
 return after.map((card,k)=>before[slots[k]]?.id===card.id?slots[k]:null)
}

// Render groups in acquisition order, retaining the real index for actions.
// A trade writes into the offered slot in the engine but arrives last visually.
export function handOrder(hand,previous=[],events=[],order=[]){
 const slots=handOrigins(previous,hand,events)
 const groups=new Map()
 for(const index of order){
  const k=slots.indexOf(index)
  if(k>=0)groups.set(hand[k].id,[])
 }
 hand.forEach(({id},k)=>{
  if(!groups.has(id))groups.set(id,[])
  groups.get(id).push(k)
 })
 return [...groups.values()].flat()
}

// Flights address the original hand, even when the fan groups duplicates.
function bySlot(row){
 return [...(row?.querySelectorAll('[data-hand]')??[])].sort((a,b)=>a.dataset.hand-b.dataset.hand)
}

// Only deck draws and undisclosed hand-to-hand transfers travel face down.
// Everything announced publicly has its own reveal, including Dining.
export function backFlights(events,handSize){
 const flights=[]
 let end=handSize
 for(let k=events.length-1;k>=0;k--){
  const e=events[k],loss=events[k-1]
  if(!Number.isInteger(e.delta)||e.delta<=0)continue
  if(e.i===0)end-=e.delta
  if(isDraw(e)){
   for(let j=e.delta-1;j>=0;j--)flights.unshift({i:e.i,index:e.i===0?end+j:null})
  }else if(!e.card&&!e.trade&&e.delta===1&&loss?.delta===-1&&!loss.card&&loss.i!==e.i){
   flights.unshift({i:e.i,index:e.i===0?end:null,from:loss.i})
  }
 }
 return flights
}

function arrivalCount(anchor,count,label,fast,delay){
 if(!anchor)return
 const badge=document.createElement('span')
 badge.className='motionNote'
 badge.setAttribute('role','status')
 badge.setAttribute('aria-label',label)
 badge.textContent='+'+count
 anchor.append(badge)
 const duration=fast?650:1320
 if(reduced()){
  setTimeout(()=>badge.remove(),duration)
  return
 }
 const pop=badge.animate([
  {opacity:0,transform:'translateY(3px) scale(.93)'},
  {opacity:1,transform:'none',offset:.12},
  {opacity:1,transform:'none',offset:.78},
  {opacity:0,transform:'none'}
 ],{duration,delay,fill:'both',easing:'ease-out'})
 pop.onfinish=pop.oncancel=()=>badge.remove()
}

// All motion is attached to this render. A new decision can replace it at
// any time, without waiting for a transition or changing the game state.
export function animateTable(root,oldState,v,events,sound,live,who){
 if(!oldState||!events.length||document.hidden)return
 const reduce=reduced()
 const speed=v.pace==='Fast'?.32:1
 const delay=landingTime(root,speed)
 const mat=root.querySelector('.mat')
 const cue=(name,offset=0)=>{
  if(!sound||v.winners?.length)return
  const wait=reduce?0:delay+offset*speed
  if(wait)setTimeout(()=>{if(mat?.isConnected)sound.play(name)},wait)
  else sound.play(name)
 }
 let gain=false
 if(live)v.players.forEach((p,i)=>{
  const old=oldState.players[i]
  const from=parseInt(old.score,10),to=parseInt(p.score,10)
  if(to>from)gain=true
  if(reduce)return
  const area=root.querySelector(i?'.p'+i:'.pitch')
  if(!area)return
  if(from!==to)countScore(area.querySelector('[data-points]'),from,to,delay,speed)
  // Compare local totals independently. Removing a multiplier can lower
  // a neighbor's value even when the whole team went up.
  p.slots.forEach((card,s)=>{
   const change=points(p,s)-points(old,s)
   if(!change)return
   const slot=area.querySelector('[data-slot="'+s+'"]')
   const color=change>0?'#62c2ff':'#df6854'
   slot?.animate([
    {boxShadow:'0 0 0 0 transparent'},
    {boxShadow:'0 0 0 3px '+color+', 0 0 15px '+color+'77',offset:.28},
    {boxShadow:'0 0 0 6px transparent'}
   ],{delay,duration:710*speed,easing:'ease-out'})
  })
 })
 if(gain)cue('score')
 if(!reduce&&delay)spreadStack(root,oldState.hand.length,events,delay,speed)
 const flights=backFlights(events,v.hand.length)
 if(!mat)return
 const start=delay+(gain?100:0)*speed
 if(flights.some(f=>f.from==null))cue('draw',gain?100:0)
 // Stagger the next turn's draw behind a transfer or a multi-card power.
 let wait=start
 const notes=new Map()
 // Public transfers already fly in the reveal. Count only the incoming
 // cards here. A DJ trade logs the net change after giving one away.
 for(const e of events){
  if(!e.i||isDraw(e)||!(e.trade||e.card&&e.delta>0))continue
  const count=(e.trade?1:0)+e.delta
  const note=notes.get(e.i)??{count:0,anchor:root.querySelector('.p'+e.i),when:delay*.9,received:true}
  note.count+=count
  notes.set(e.i,note)
 }
 for(const [k,f] of flights.entries()){
  if(k)wait+=(f.i===flights[k-1].i?78:165)*speed
  const {i,index,from}=f
  const anchor=root.querySelector(i?'.p'+i:'.handHeading h2')
  const target=recipient(root,i,index)
  const transfer=from!=null
  const duration=(from===0?870:transfer?355:310)*speed
  const note=notes.get(i)??{count:0,anchor,when:wait+duration*.72,from}
  note.count++
  notes.set(i,note)
  if(reduce||!target)continue
  const source=transfer?handBounds(recipient(root,from,null)):dealOrigin(mat)
  const origin=from===0?departures.get(events):null
  const visible=origin&&origin.right>0&&origin.left<innerWidth
  // Deal into distinct slots at the end of a visible fan, including a
  // transfer followed by a draw. Closed packets never disclose a count.
  const tail=flights.slice(k).filter(next=>next.i===i).length
  deal(root,visible?origin:source,target,wait,duration,from,-tail)
  if(from===0)wait+=duration*.65
 }
 for(const [i,{count,anchor,when,from,received}] of notes){
  const label=received?who(i)+' received '+count+(count===1?' card':' cards'):from==null?who(i)+' drew '+count:
   who(i)+' received a card from '+who(from)+(count>1?' and drew '+(count-1):'')
  arrivalCount(anchor,count,label,v.pace==='Fast',when)
 }
}

// A public steal or exchange moves one stack to the hand, where each Chef
// becomes a playable copy. Spread the extras only when that stack lands.
function spreadStack(root,oldSize,events,delay,speed){
 const take=events.find(e=>e.i===0&&e.target!=null&&e.delta>(e.trade?0:1))
 if(!take)return
 const first=take.trade?take.hand:oldSize
 const last=first+take.delta-(take.trade?0:1)
 const center=take.trade?first:last
 const cards=bySlot(root.querySelector('.hand'))
 if(!cards[center])return
 const origin=cards[center].getBoundingClientRect()
 for(let k=first;k<=last;k++){
  if(k===center||!cards[k])continue
  const card=cards[k],rect=card.getBoundingClientRect()
  const frames=handTravel(origin,rect)
  if(!frames)continue
  frames[0].opacity=0
  frames[1].opacity=1
  const split=card.animate(frames,{delay,duration:255*speed,fill:'backwards',easing:'ease-out'})
  finishOnInput(card,split,()=>split.finish())
 }
}

function points(player,s){
 const card=player.slots[s]
 return card?card.stars+player.bonuses[s]:0
}

function countScore(button,from,to,delay,speed){
 if(!button||!Number.isFinite(from+to))return
 const delta=to-from
 const counter=document.createElement('span')
 counter.className='scoreCount'+(delta<0?' loss':delta>=5?' windfall':'')
 counter.dataset.change=(delta<0?'−':'+')+Math.abs(delta)
 counter.dataset.value=from+' ★'
 // Keep the actual total in the document for assistive technology and
 // reserve its final width as the visual number changes.
 counter.append(...button.childNodes)
 button.append(counter)
 const run=()=>{
  if(!counter.isConnected)return
  counter.classList.add('ticking')
  const start=performance.now()
  function frame(now){
   if(!counter.isConnected)return
   const progress=Math.min(1,Math.max(0,(now-start)/(430*speed)))
   counter.dataset.value=Math.round(from+delta*(1-(1-progress)**2))+' ★'
   if(progress<1)requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 }
 counter.style.setProperty('--count-time',850*speed+'ms')
 counter.addEventListener('animationend',e=>{
  if(e.animationName==='teamChange')counter.replaceWith(...counter.childNodes)
 })
 if(delay)setTimeout(run,delay)
 else run()
}

const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const departures=new WeakMap()

// Direct flights already include their own pace. Return elapsed milliseconds
// so a fast turn's draw cannot overtake the preceding move.
function landingTime(root,speed){
 const direct=root.ownerDocument.querySelector('.directPlay')
 if(direct)return Number(direct.dataset.travel)
 const veil=root.ownerDocument.querySelector('.spotlight')
 return (veil?.classList.contains('relocate')?390:veil?285:0)*speed
}

function recipient(root,i,index){
 if(i===0)return index!=null&&root.querySelector('.hand [data-hand="'+index+'"]')||
  root.querySelector('.handHeading h2')||root.querySelector('.myrow')
 const seat=root.querySelector('.p'+i)
 const hidden=seat?.querySelector('.hiddenCards')
 return hidden?.offsetWidth?hidden:seat?.querySelector('.profile')
}

// Hide the entire card, including any Defender badge, until its back
// arrives. A player may still inspect, tap, drag or focus it immediately.
function turnUp(card,delay,duration,back){
 // Keep the button's hit area full size throughout the fold. A player
 // tapping or dragging during the deal can pick up the card straight away.
 const edges=card.animate([{opacity:0},{opacity:1}],{delay,duration:10,fill:'backwards'})
 const flip=card.querySelector('.fullArt')?.animate([
  {transform:'perspective(580px) rotateY(-90deg)'},
  {transform:'perspective(580px) rotateY(3deg)',offset:.82},
  {transform:'none'}
 ],{delay,duration,easing:'ease-out',fill:'backwards'})
 const glint=card.animate([
  {boxShadow:'0 0 0 0 transparent'},
  {boxShadow:'0 0 0 2px #72e0cf,0 5px 13px #0a1a2f45',offset:.25},
  {boxShadow:getComputedStyle(card).boxShadow}
 ],{delay:delay+duration*.52,duration:duration*2.7,easing:'ease-out'})
 finishOnInput(card,flip||edges,()=>{
  edges.finish()
  flip?.finish()
  glint.cancel()
  back?.remove()
 })
}

function finishOnInput(card,animation,finish){
 const controller=new AbortController()
 for(const name of ['pointerdown','focus']){
  card.addEventListener(name,()=>{
   controller.abort()
   finish()
  },{signal:controller.signal})
 }
 animation.oncancel=animation.onfinish=()=>controller.abort()
}

// Draws enter from outside the play surface. No resting pile or tap target.
function dealOrigin(mat){
 const bar=mat.querySelector('.shared')
 const y=bar?.offsetHeight?bar.getBoundingClientRect().top:innerHeight*.4
 return {left:-36,top:y,width:30,height:42}
}

// Keep both ends of a face-down transfer clear of the player name.
function handBounds(target){
 const box=target?.getBoundingClientRect()
 if(!target?.matches('.profile'))return box
 const width=Math.min(box.width,box.height/1.4)
 return {left:box.right-width,top:box.top,width,height:box.height}
}

function deal(root,origin,target,delay,duration,from,fanIndex=-1){
 if(!origin?.width||!target?.offsetWidth)return
 const personal=target.matches('.hand [data-hand]')
 const slot=target.matches('.hiddenCards.spread')&&Array.from(target.children).at(fanIndex)
 // A fan may still be opening. Measure its resting pose, not the current
 // animation frame. The arriving back replaces the placeholder on landing.
 const sample=slot&&slot.cloneNode(false)
 if(sample)target.append(sample)
 const to=handBounds(sample||target)
 const tilt=sample?sample.style.getPropertyValue('--tilt'):'0deg'
 if(sample){
  sample.remove()
  slot.animate([{opacity:0},{opacity:1}],{delay:delay+duration-12,duration:12,fill:'backwards'})
 }
 const fromHeight=Math.min(origin.height,origin.width*1.4)
 const fromWidth=fromHeight/1.4
 const x=origin.left+origin.width/2,y=origin.top+origin.height/2
 const dx=to.left+to.width/2-x,dy=to.top+to.height/2-y
 const width=personal?target.offsetWidth:slot?slot.offsetWidth:Math.min(to.height/1.4,to.width)
 const scale=width/fromWidth
 const lift=Math.min(29,Math.hypot(dx,dy)*.12)
 const turn=dx<0?-1:1
 // Create just the public back. Neither hidden role nor hand count is used.
 const back=document.createElement('div')
 back.className='backcard dreamBack tableDeal'
 if(from!=null)back.classList.add('tableTransfer')
 back.setAttribute('aria-hidden','true')
 Object.assign(back.style,{width:fromWidth+'px',height:fromHeight+'px',
  left:x-fromWidth/2+'px',top:y-fromHeight/2+'px'})
 root.append(back)
 // Enter from the left, lift over the table and settle at the actual card
 // width. Only the owner sees the second half of the turn around its edge.
 const land='translate('+dx+'px,'+dy+'px) rotate('+tilt+') scale('+scale+')'
 // Give an involuntary hand loss the same lift and pause on the owner's
 // screen. Only the common back travels, including on the owner's device.
 const pickup=from===0?[
  {transform:'perspective(580px) rotateY(-89deg)',opacity:1,easing:'ease-out'},
  {transform:'translateY(-18px) rotate('+turn*5+'deg) scale(1.1)',offset:.21},
  {transform:'translateY(-21px) rotate('+turn*3+'deg) scale(1.1)',offset:.4,easing:'ease-in'}
 ]:[{transform:'none',opacity:1,easing:'ease-in'}]
 const flight=back.animate([
  ...pickup,
  {transform:'translate('+dx*.18+'px,'+(dy*.18-lift*.72)+'px) rotate('+turn*5+'deg) scale('+(1.08+.18*(scale-1))+')',opacity:1,offset:from===0?.57:.25},
  {transform:'translate('+dx*.62+'px,'+(dy*.62-lift)+'px) rotate('+turn*7+'deg) scale('+(1.09+.62*(scale-1))+')',opacity:1,offset:from===0?.75:.51,easing:'ease-out'},
  {transform:land,opacity:1,offset:personal?.78:.96,easing:'ease-in'},
  {transform:land+(personal?' perspective(580px) rotateY(90deg)':''),opacity:1}
 ],{delay,duration})
 flight.onfinish=flight.oncancel=()=>back.remove()
 if(personal)turnUp(target,delay+duration,duration*.42,back)
}

// Measure the face, not just the bounding box. A fanned card rotates
// around a point near its foot, so its bounding box grows as it tilts.
const reflows=new WeakMap()
function handPose(card){
 const rect=card.getBoundingClientRect()
 if(!rect.width||!rect.height)return {rect,width:0}
 const style=getComputedStyle(card)
 const angle=parseFloat(style.rotate)||0,scale=parseFloat(style.scale)||1
 const rad=angle*Math.PI/180
 const pivot=(parseFloat(style.transformOrigin.split(' ')[1])-parseFloat(style.height)/2)*scale
 return {rect,angle,width:parseFloat(style.width)*scale,
  x:rect.left+rect.width/2-pivot*Math.sin(rad),y:rect.top+rect.height/2+pivot*Math.cos(rad)}
}

export function handPositions(root,hand){
 const row=root.querySelector('.hand')
 const origins=bySlot(row).map((el,i)=>({
  id:hand[i].id,...handPose(el)
 }))
 origins.scroll=row?.scrollLeft||0
 // A change of prompt (e.g. selecting a card) also replaces the hand.
 // Retain the scroll position without moving the document or a dialog.
 if(origins.scroll)queueMicrotask(()=>{
  if(origins.updated)return
  const next=root.querySelector('.hand')
  if(next&&row!==next)next.scrollLeft=origins.scroll
 })
 return origins
}

// Centre-to-centre interpolation keeps the card attached to its old position
// even when a draw triggers a second row or changes the size of every card.
export function handTravel(from,to){
 if(!from.width||!to.width||!from.height||!to.height)return
 const dx=from.left-to.left+(from.width-to.width)/2
 const dy=from.top-to.top+(from.height-to.height)/2
 return travel(dx,dy,from.width/to.width)
}

function travel(dx,dy,scale){
 const distance=Math.hypot(dx,dy)
 if(distance<2&&Math.abs(scale-1)<.035)return
 const lift=Math.min(13,distance*.08)
 return [
  {translate:dx+'px '+dy+'px',scale},
  {translate:dx*.46+'px '+(dy*.46-lift)+'px',scale:1+(scale-1)*.46+lift*.002,offset:.54},
  {translate:'0px 0px',scale:1}
 ]
}

// With additive transforms, aligning the two rotation pivots aligns all
// four corners even during an interrupted change from one row to two.
export function handReflow(from,to){
 if(!from.width||!to.width)return
 const angle=from.angle-to.angle
 const path=travel(from.x-to.x,from.y-to.y,from.width/to.width)
 if(!angle)return path
 if(!path)return [{rotate:angle+'deg'},{rotate:'0deg'}]
 path[0].rotate=angle+'deg'
 path[2].rotate='0deg'
 return path
}

export function fanHand(root,v,origins,events=[]){
 // Capture the visible pose before cancelling the previous render's motion.
 reflows.get(root)?.()
 origins.updated=true
 const row=root.querySelector('.hand')
 if(!row)return
 const cards=bySlot(row)
 const slots=handOrigins(origins,v.hand,events)
 if(row.scrollWidth>row.clientWidth+2){
  row.scrollLeft=origins.scroll
  // Bring new cards inside the horizontal hand viewport before aiming the
  // flight. Do not scroll the page or fight a gesture after the deal.
  // A DJ trade unfolds from the offered card's original position. A
  // large stack can be wider than the hand, so keep that position visible.
  const trade=events.find(e=>e.i===0&&e.trade)
  const card=cards[trade?.hand??slots.lastIndexOf(null)]
  if(card){
   const a=card.getBoundingClientRect(),b=row.getBoundingClientRect()
   if(a.right>b.right)row.scrollLeft+=a.right-b.right+7
   else if(a.left<b.left)row.scrollLeft-=b.left-a.left+7
  }
 }
 if(reduced())return
 const lost=origins.findIndex((_,i)=>!slots.includes(i))
 if(lost>=0)departures.set(events,origins[lost].rect)
 const poses=Array.from(cards,handPose),flights=[]
 const start=performance.now()
 cards.forEach((card,k)=>{
  const origin=origins[slots[k]]
  if(!origin)return
  const frames=handReflow(origin,poses[k])
  if(!frames)return
  const flight=card.animate(frames,{id:'hand-reflow',composite:'add',fill:'backwards',
   ...(handoffs.has(row)?layoutTiming:{duration:v.pace==='Fast'?120:275,easing:'cubic-bezier(.22,.64,.29,1)'})})
  flight.startTime=start
  flights.push(flight)
 })
 if(!flights.length)return
 const media=matchMedia('(prefers-reduced-motion: reduce)')
 const cancel=()=>flights.forEach(a=>a.cancel())
 reflows.set(root,cancel)
 media.addEventListener('change',cancel,{once:true})
 Promise.allSettled(flights.map(a=>a.finished)).then(()=>{
  media.removeEventListener('change',cancel)
  if(reflows.get(root)===cancel)reflows.delete(root)
 })
}

export function dealOpening(root,sound,pace,dealt,v,who){
 sound?.play('shuffle')
 const mat=root.querySelector('.mat')
 if(!mat||document.hidden)return
 const fast=pace==='Fast'
 const speed=fast?.45:1
 const n=Number(root.dataset.players)
 const interval=Math.min(74,240/n)*speed
 const origin=dealOrigin(mat)
 const reduce=reduced()
 if(!reduce){
  for(let round=0;round<dealt;round++){
   for(let k=0;k<n;k++){
    const seat=(v.turn+k)%n
    const target=recipient(root,seat,round)
    deal(root,origin,target,(round*n+k)*interval,266*speed,null,round)
   }
  }
 }
 // Deal clockwise before sending the starter's single regular draw.
 const opening=v.log.filter(isDraw)
 const delay=(dealt*n-1)*interval+252*speed
 const flights=backFlights(opening,v.hand.length)
 for(const {i,index} of flights){
  if(!reduce)deal(root,origin,recipient(root,i,index),delay,285*speed)
  arrivalCount(root.querySelector(i?'.p'+i:'.handHeading h2'),1,who(i)+' drew 1',fast,delay+180*speed)
 }
 if(flights.length)setTimeout(()=>{if(mat.isConnected)sound?.play('draw')},reduce?0:delay)
}

// Only the player taking a turn opens a hand. A response (e.g. blocking an
// attack) changes who is deciding, but must not open the responder's cards.
export function renderFans(root,v,old,events,who){
 if(v.winners.length||v.question?.type==='guess')return
 const fast=v.pace==='Fast',reduce=reduced()
 const changed=old?.turn!==v.turn
 const hold=fast?460:v.pace==='Learn'?2150:1450
 const fold=reduce?0:fast?120:310
 const speed=fast?.32:1,landing=landingTime(root,speed)
 const draws=drawGroups(events)
 function spread(i,count,closing){
  if(!i)return // Your own cards stay face up for inspection and reactions.
  const fan=root.querySelector('.p'+i+' .hiddenCards')
  if(!fan)return
  const opening=!closing&&changed
  const before=opening?0:old.openCount
  const drawn=draws.find(group=>group.i===i)?.count||0
  fan.classList.add('spread')
  fan.setAttribute('role','img')
  fan.removeAttribute('aria-hidden')
  fan.setAttribute('aria-label',who(i)+' holds '+count+(count===1?' card':' cards'))
  fan.style.setProperty('--gaps',Math.max(1,count-1))
  for(let k=0;k<count;k++){
   const back=document.createElement('i')
   const offset=k-(count-1)/2
   const arc=offset/Math.max(2,(count-1)/2)
   back.style.setProperty('--offset',offset)
   back.style.setProperty('--rise',arc*arc*.14)
   back.style.setProperty('--tilt',arc*14+'deg')
   fan.append(back)
   if(reduce)continue
   // Let the existing fan open first. Newly dealt backs join from the
   // centre as the matching deck flights land, including both Costco draws.
   const drawIndex=k-(count-drawn)
   if(opening||k>=before||drawIndex>=0){
    const delay=drawIndex>=0?landing+(195+78*drawIndex)*speed:Math.min(k,7)*20*speed
    back.animate([{transform:'scale(.88)',opacity:drawIndex>=0?0:.8},{}],
     {delay,duration:fast?105:280,fill:'backwards',easing:'cubic-bezier(.2,.8,.25,1)'})
   }else if(before!==count||drawn){
    // Close the gap as a card leaves. Shift the remaining cards as a group
    // when a draw arrives so that the half-complete fan stays centred.
    const shift=n=>({translate:'calc('+((count-n)/2)+' * var(--step)) 0'})
    const frames=drawn?[shift(before),shift(count-drawn),shift(count)]:[shift(before),shift(count)]
    back.animate(frames,{duration:drawn?landing+435*speed:235*speed,easing:'ease-in-out'})
   }
   // Let the outside cards tuck in first. Keep the end of the fold fixed
   // so the visual cue and its accessible count disappear together.
   if(closing){
    const lag=(1-Math.abs(arc))*.2*fold
    back.animate([{}, {transform:'scale(.88)',opacity:.8}],
     {delay:hold+lag,duration:fold-lag,fill:'forwards',easing:'cubic-bezier(.45,0,.2,1)'})
   }
  }
  // Every render replaces the seat. Expiry only ever touches its own fan.
  if(closing)setTimeout(()=>{
   fan.replaceChildren()
   fan.classList.remove('spread')
   fan.removeAttribute('style')
   fan.removeAttribute('role')
   fan.removeAttribute('aria-label')
   fan.setAttribute('aria-hidden','true')
  },hold+fold)
 }
 if(changed&&old&&v.closingCount!=null)spread(old.turn,v.closingCount,true)
 spread(v.turn,v.openCount,false)
}

// The same team can be a tiny grid at the top, the main target, or
// tucked alongside the hand. Remember physical slots, including gaps,
// by owner. Duplicate roles in another seat never borrow their position.
function teamLayout(root){
 const teams=new Map()
 for(const grid of root.querySelectorAll('.mat .formation[data-owner]')){
  const panel=grid.closest('.seat,.personal')
  if(!panel)continue
  const label=panel.querySelector('.profile')
  const slots=new Map()
  for(const cell of grid.querySelectorAll('[data-slot]')){
   slots.set(cell.dataset.slot,{cell,face:cell.querySelector('.fullArt')?.className,
    rect:cell.getBoundingClientRect()})
  }
  teams.set(grid.dataset.owner,{panel,opacity:getComputedStyle(panel).opacity,
   label,heading:label?.getBoundingClientRect(),slots})
 }
 return teams
}

// The cue occupies a real row. Let the board adopt its final layout at
// once, then move the existing pieces from their previous screen positions.
const handoffs=new WeakSet()
const focusPhases=new Set(['target','rival','inspect','guess','block','recoverTo','tradeOut','gift'])
export const layoutTiming={duration:500,easing:'ease-in-out'}

// Keep the real controls in the new layout. Only the painted surface moves,
// so slot and drag measurements never include a second parent transform.
function surface(panel){
 const layer=panel.querySelector(':scope > [data-paper]')||panel
 const rect=layer.getBoundingClientRect(),style=getComputedStyle(layer)
 return {rect,color:style.backgroundColor,shadow:style.boxShadow,radius:style.borderRadius}
}
function movePaper(panel,old){
 const now=surface(panel),a=old.rect,b=now.rect
 if(!a.width||!b.width)return
 if(Math.abs(a.top-b.top)+Math.abs(a.bottom-b.bottom)<2){
  if(old.color!==now.color)panel.animate([{backgroundColor:old.color},{backgroundColor:now.color}],layoutTiming)
  return
 }
 const paper=document.createElement('div')
 paper.setAttribute('aria-hidden','true')
 paper.style.cssText='position:absolute;inset:0;z-index:-1;pointer-events:none'
 paper.dataset.paper=''
 if(getComputedStyle(panel).position==='static')panel.style.position='relative'
 panel.style.isolation='isolate'
 panel.append(paper)
 const frame=s=>({top:s.rect.top-b.top+'px',bottom:b.bottom-s.rect.bottom+'px',
  backgroundColor:s.color,boxShadow:s.shadow,borderRadius:s.radius})
 const cover={backgroundColor:'transparent',boxShadow:'none'}
 const mask=panel.animate([cover,cover],{...layoutTiming,id:'paper-mask'})
 const move=paper.animate([frame(old),frame(now)],{...layoutTiming,id:'paper-shift'})
 move.onfinish=move.oncancel=()=>{paper.remove();mask.cancel()}
}

export function cueChange(root){
 if(reduced())return ()=>{}
 const select='.personal .cue'
 const cue=root.querySelector(select)
 const text=cue?.textContent,height=cue?.offsetHeight
 // Only retire the public-facing text. Never copy a control or a card.
 const heading=cue?.querySelector('h2')
 const rect=heading?.getBoundingClientRect()
 const title=heading?.innerText
 const {font,color,textAlign,letterSpacing}=heading?getComputedStyle(heading):{}
 return ()=>{
  const next=root.querySelector(select)
  if(!next||height===next.offsetHeight&&text===next.textContent)return
  if(rect?.width&&title&&(!next.offsetHeight||title!==next.querySelector('h2')?.innerText)){
   const out=document.createElement('span')
   out.setAttribute('aria-hidden','true')
   out.textContent=title
   Object.assign(out.style,{position:'fixed',pointerEvents:'none',left:rect.left+'px',top:rect.top+'px',
    width:rect.width+'px',font,color,textAlign,letterSpacing,whiteSpace:'pre-line',zIndex:1})
   root.append(out)
   const exit=out.animate([{opacity:1},{opacity:0,translate:'0 -5px',offset:.55},{opacity:0}],layoutTiming)
   exit.onfinish=exit.oncancel=()=>out.remove()
  }
  if(!next.offsetHeight)return
  next.animate([{opacity:0,translate:'0 -5px'},{opacity:1,translate:'none'}],{...layoutTiming,id:'cue-enter'})
 }
}
export function focusTransition(root,question,round){
 const next=question?.type??'waiting',previous=root.dataset.phase
 const local=!focusPhases.has(next)&&!focusPhases.has(previous)
 const panel=root.querySelector('.personal')
 if(reduced()||!previous||!panel||previous==='finished')return ()=>{}
 const phase=root.classList.contains('finalSwap')
 const paper=surface(panel),title=round.textContent
 const finishCue=cueChange(root)
 const shade=getComputedStyle(panel.querySelector('.pitch')).filter
 const shared=root.querySelector('.shared')?.getBoundingClientRect()
 const before=teamLayout(root)
 return ()=>{
  const timing=layoutTiming
  if(title!==round.textContent)round.animate([{opacity:0},{opacity:1}],timing)
  const personal=root.querySelector('.personal')
  if(!personal)return
  if(root.dataset.phase==='finished'){
   personal.animate([{opacity:0},{opacity:1}],{...timing,id:'results-enter'})
   return
  }
  finishCue()
  const bar=root.querySelector('.shared')
  if(shared?.width&&bar?.offsetWidth){
   const y=shared.top-bar.getBoundingClientRect().top
   if(Math.abs(y)>1)bar.animate([{translate:'0 '+y+'px'},{translate:'none'}],timing)
  }
  if(local){
   const hand=personal.querySelector('.hand')
   if(hand&&(previous!==root.dataset.phase||phase!==root.classList.contains('finalSwap')))handoffs.add(hand)
   if(shade!==getComputedStyle(personal.querySelector('.pitch')).filter)
    for(const el of personal.querySelectorAll('.pitch,.hand'))el.animate([{filter:shade},{}],timing)
  }
  const teams=teamLayout(root)
  if(local)movePaper(personal,paper)
  for(const [owner,team] of teams){
   const old=before.get(owner)
   if(!old)continue
   if(old.opacity!==team.opacity)team.panel.animate([{opacity:old.opacity},{opacity:team.opacity}],timing)
   if(team.heading?.width&&old.heading?.width){
    const a=old.heading,b=team.heading
    const dx=a.left-b.left+(a.width-b.width)/2,dy=a.top-b.top+(a.height-b.height)/2
    if(Math.hypot(dx,dy)>2)team.label.animate([{translate:dx+'px '+dy+'px'},{translate:'none'}],timing)
   }
   for(const [index,{cell,rect,face}] of team.slots){
    const prior=old.slots.get(index)
    // Changed faces arrive via the play or swap flight, never twice.
    if(!prior||face!==prior.face)continue
    const frames=handTravel(prior.rect,rect)
    if(frames)cell.animate(frames,{...timing,id:local?'cue-shift':'team-focus'})
   }
  }
  if(local||previous===next)return
  // Fan only the authorized hand, without cloning private faces on exit.
  const source=root.querySelector('.seat.inspected')?.getBoundingClientRect()
  if(source){
   const cards=root.querySelectorAll('[data-inspect]')
   cards.forEach((card,k)=>{
    const b=card.getBoundingClientRect()
    const x=source.left+source.width/2-b.left-b.width/2
    const y=source.top+source.height/2-b.top-b.height/2
    const angle=18*(k/Math.max(1,cards.length-1)-.5)
    card.animate([{opacity:0,transform:'translate('+x+'px,'+y+'px) scale(.25) rotate('+angle+'deg)'},
     {opacity:1,transform:'none'}],{...timing,delay:Math.min(k,6)*24,fill:'backwards'})
   })
  }
  root.querySelector('.targetBand')?.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],timing)
 }
}

// Lawn Care previews a private hand card. Dining gathers public teammates
// as he lands, so all seats can watch them tuck.
export function tuckFlight(root,event,origin=null){
 const team=event.i?'.p'+event.i:'.yours'
 const card=root.querySelector(event.from!=null?team+' [data-slot="'+event.from+'"] .playing':'.hand [data-hand="'+event.hand+'"]')
 if(!card?.offsetWidth||card.classList.contains('inPreview'))return
 const start=origin||card.getBoundingClientRect(),face=card.querySelector('.fullArt').cloneNode(true)
 return ()=>{
  const host=root.querySelector(team+' [data-slot="'+(event.eat??event.mowed)+'"] .playing')
  if(!host?.offsetWidth)return
  const end=host.getBoundingClientRect(),flight=document.createElement('div')
  flight.className=event.i?'tuckFlight public rivalFlight':'tuckFlight'
  flight.setAttribute('aria-hidden','true')
  Object.assign(flight.style,{left:start.left+'px',top:start.top+'px',width:start.width+'px',height:start.height+'px'})
  flight.append(face)
  document.body.append(flight)
  const x=end.left-start.left+(end.width-start.width)/2,y=end.top-start.top+(end.height-start.height)/2
  const path=flight.animate([
   {transform:'none'},
   {transform:'translateY(-14px) rotate(-5deg) scaleX(.015)',offset:.24},
   {transform:'translate('+x+'px,'+(y-end.height*.28)+'px) scale('+end.width/start.width+') rotate(5deg)',offset:.73},
   {transform:'translate('+x+'px,'+y+'px) scale('+end.width/start.width*.9+')',opacity:0}
  ],{duration:510,easing:'ease-in-out'})
  face.animate([{opacity:1},{opacity:1,offset:.23},{opacity:0,offset:.24},{opacity:0}],{duration:510,easing:'ease-in-out',fill:'forwards'})
  host.querySelector('.growthCount')?.animate([{scale:.6,opacity:0},{scale:1.18},{scale:1}],{delay:370,duration:240,fill:'backwards'})
  path.onfinish=path.oncancel=()=>flight.remove()
 }
}
