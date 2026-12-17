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

// Only deck draws and undisclosed hand-to-hand transfers travel face down.
// Everything announced publicly has its own reveal, including Dinner.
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
 const delay=root.ownerDocument.querySelector('.spotlight')?285*speed:0
 const deck=root.querySelector('.shared .backcard')
 const cue=(name,offset=0)=>{
  if(!sound||v.winners?.length)return
  const wait=reduce?0:delay+offset*speed
  if(wait)setTimeout(()=>{if(deck?.isConnected)sound.play(name)},wait)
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
 if(!flights.length||!deck)return
 const start=delay+(gain?100:0)*speed
 if(flights.some(f=>f.from==null))cue('draw',gain?100:0)
 // Stagger the next turn's draw behind a transfer or a multi-card power.
 let wait=start
 const notes=new Map()
 for(const [k,f] of flights.entries()){
  if(k)wait+=(f.i===flights[k-1].i?78:165)*speed
  const {i,index,from}=f
  const anchor=root.querySelector(i?'.p'+i:'.handHeading h2')
  const target=recipient(root,i,index)
  const transfer=from!=null
  const duration=(transfer?355:310)*speed
  const note=notes.get(i)??{count:0,anchor,when:wait+duration*.72,from}
  note.count++
  notes.set(i,note)
  if(reduce||!target)continue
  const source=transfer?recipient(root,from,null):deck
  const origin=from===0?departures.get(events):null
  const visible=origin&&origin.right>0&&origin.left<innerWidth
  deal(root,deck,visible?origin:source?.getBoundingClientRect(),target,wait,duration,transfer)
 }
 for(const [i,{count,anchor,when,from}] of notes){
  const label=from==null?who(i)+' drew '+count:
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
 const cards=root.querySelectorAll('.hand [data-hand]')
 if(!cards[center])return
 const origin=cards[center].getBoundingClientRect()
 for(let k=first;k<=last;k++){
  if(k===center||!cards[k])continue
  const card=cards[k],rect=card.getBoundingClientRect()
  const dx=origin.left-rect.left
  const split=card.animate([
   {opacity:0,transform:'translateX('+dx+'px) scale(.92)'},
   {opacity:1,offset:.25},
   {opacity:1,transform:'none'}
  ],{delay:delay*.84,duration:220*speed,fill:'backwards',easing:'ease-out'})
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

function recipient(root,i,index){
 if(i===0)return index!=null&&root.querySelector('.hand [data-hand="'+index+'"]')||
  root.querySelector('.handHeading h2')||root.querySelector('.myrow')
 const seat=root.querySelector('.p'+i)
 const hidden=seat?.querySelector('.hiddenCards')
 return hidden?.offsetWidth?hidden:seat?.querySelector('.profile h3')
}

// Hide the entire card, including any Defender badge, until its back
// arrives. A player may still inspect, tap, drag or focus it immediately.
function turnUp(card,delay,duration,back){
 const edges=card.animate([{opacity:0},{opacity:1}],
  {delay,duration:duration*.52,fill:'backwards',easing:'ease-out'})
 const face=card.querySelector('.fullArt')
 const flip=face?.animate([
  {transform:'perspective(580px) rotateY(-78deg)'},
  {transform:'perspective(580px) rotateY(3deg)',offset:.82},
  {transform:'none'}
 ],{delay,duration,easing:'ease-out'})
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
 for(const name of ['pointermove','pointerdown','focus']){
  card.addEventListener(name,()=>{
   controller.abort()
   finish()
  },{signal:controller.signal})
 }
 animation.oncancel=animation.onfinish=()=>controller.abort()
}

function deal(root,deck,origin,target,delay,duration,transfer=false){
 if(!origin?.width||!target?.offsetWidth)return
 const personal=target.matches('.hand [data-hand]')
 const to=target.getBoundingClientRect()
 const fromHeight=Math.min(origin.height,origin.width*1.4)
 const fromWidth=fromHeight/1.4
 const x=origin.left+origin.width/2,y=origin.top+origin.height/2
 const dx=to.left+to.width/2-x,dy=to.top+to.height/2-y
 const width=personal?target.offsetWidth:Math.min(to.height/1.4,to.width)
 const scale=width/fromWidth
 const lift=Math.min(29,Math.hypot(dx,dy)*.12)
 const turn=dx<0?-1:1
 // Clone just the public back. Neither hidden role nor hand count is used.
 const back=deck.cloneNode(false)
 back.classList.add('tableDeal')
 if(transfer)back.classList.add('tableTransfer')
 back.setAttribute('aria-hidden','true')
 Object.assign(back.style,{width:fromWidth+'px',height:fromHeight+'px',
  left:x-fromWidth/2+'px',top:y-fromHeight/2+'px'})
 root.append(back)
 const flight=back.animate([
  {transform:'none',opacity:1},
  {transform:'translate('+dx*.08+'px,'+(dy*.08-lift*.45)+'px) rotate('+turn*4+'deg) scale(1.045)',opacity:1,offset:.14},
  {transform:'translate('+dx*.54+'px,'+(dy*.54-lift)+'px) rotate('+turn*7+'deg) scale('+(1+scale)*.55+')',opacity:1,offset:.52},
  {transform:'translate('+dx*.94+'px,'+(dy*.94-lift*.25)+'px) rotate('+turn*2+'deg) scale('+scale+')',opacity:.98,offset:.8},
  {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'+(personal?' perspective(580px) rotateY(80deg)':''),opacity:0}
 ],{delay,duration,easing:'cubic-bezier(.26,.42,.42,1)'})
 flight.onfinish=flight.oncancel=()=>back.remove()
 if(personal)turnUp(target,delay+duration*.76,duration*.55,back)
}

export function handPositions(root,hand){
 const row=root.querySelector('.hand')
 const origins=[...root.querySelectorAll('.hand [data-hand]')].map((el,i)=>({
  id:hand[i].id,rect:el.getBoundingClientRect()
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

export function fanHand(root,v,origins,events=[]){
 origins.updated=true
 const row=root.querySelector('.hand')
 if(!row)return
 const cards=row.querySelectorAll('[data-hand]')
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
 cards.forEach((card,k)=>{
  const origin=origins[slots[k]]
  if(!origin)return
  const from=origin.rect,to=card.getBoundingClientRect()
  // A choice panel may have just closed. Reflow the hand sideways without
  // making buttons fly in from below the screen when the layout shrinks.
  const dx=from.left-to.left,dy=Math.max(-12,Math.min(12,from.top-to.top))
  if(Math.abs(dx)+Math.abs(dy)<4)return
  card.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],
   {composite:'add',duration:v.pace==='Fast'?85:245,easing:'cubic-bezier(.18,.7,.28,1)'})
 })
}

export function dealOpening(root,sound,pace,dealt,v,who){
 sound?.play('shuffle')
 const deck=root.querySelector('.shared .backcard')
 if(!deck||document.hidden)return
 const fast=pace==='Fast'
 const speed=fast?.45:1
 const n=Number(root.dataset.players)
 const interval=Math.min(74,240/n)*speed
 const origin=deck.getBoundingClientRect()
 const reduce=reduced()
 if(!reduce){
  for(let round=0;round<dealt;round++){
   for(let k=0;k<n;k++){
    const seat=(v.turn+k)%n
    const target=recipient(root,seat,round)
    deal(root,deck,origin,target,(round*n+k)*interval,266*speed)
   }
  }
 }
 // Deal clockwise before sending the starter's single regular draw.
 const opening=v.log.filter(isDraw)
 const delay=(dealt*n-1)*interval+252*speed
 const flights=backFlights(opening,v.hand.length)
 for(const {i,index} of flights){
  if(!reduce)deal(root,deck,origin,recipient(root,i,index),delay,285*speed)
  arrivalCount(root.querySelector(i?'.p'+i:'.handHeading h2'),1,who(i)+' drew 1',fast,delay+180*speed)
 }
 if(flights.length)setTimeout(()=>{if(deck.isConnected)sound?.play('draw')},reduce?0:delay)
}

export function slideSwap(root,a,b){
 if(reduced())return
 // Final swaps replace data-mix with a locked pair of slots.
 const slot=s=>root.querySelector('.pitch [data-slot="'+s+'"]')
 const first=slot(a),second=slot(b)
 if(!first||!second)return
 const ghost=root.classList.contains('draggingCard')&&document.querySelector('.desDragGhost')
 const A=first.getBoundingClientRect(),B=second.getBoundingClientRect()
 for(const [el,to,from,dir] of [[first,A,ghost?ghost.getBoundingClientRect():B,1],[second,B,A,-1]]){
  const card=el.querySelector('.playing')
  if(!card||!to.width)continue
  const dx=from.x-to.x+(from.width-to.width)/2,dy=from.y-to.y+(from.height-to.height)/2
  // Opposite curved paths make a diagonal exchange readable as well.
  const travel=Math.hypot(dx,dy),lift=Math.min(.34,to.width*.45/(travel||1))
  const tilt=dir*Math.min(6,travel/12)
  const duration=ghost&&dir===1?160:315
  el.animate([{zIndex:dir===1?7:6},{zIndex:dir===1?7:6}],{duration})
  card.animate([
   {transform:'translate('+dx+'px,'+dy+'px) scale('+from.width/to.width+')'},
   {transform:'translate('+(dx*.5+dy*lift)+'px,'+(dy*.5-dx*lift)+'px) rotate('+tilt+'deg) scale(1.035)',boxShadow:'0 10px 18px #03131560',offset:.5},
   {transform:'none'}
  ],{duration,easing:'cubic-bezier(.25,.56,.3,1)'})
  card.animate([{filter:'brightness(1.16)'},{filter:'none'}],{duration:185,delay:duration-30})
 }
}

// Only the player taking a turn opens a hand. A response (e.g. blocking an
// attack) changes who is deciding, but must not open the responder's cards.
export function renderFans(root,v,old,events,who){
 if(v.winners.length||v.question?.type==='guess')return
 const fast=v.pace==='Fast',reduce=reduced()
 const changed=old?.turn!==v.turn
 const hold=fast?460:v.pace==='Learn'?2150:1450
 const fold=reduce?0:fast?120:310
 const landing=root.ownerDocument.querySelector('.spotlight')?285:0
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
    const delay=drawIndex>=0?(landing+195+78*drawIndex):Math.min(k,7)*20
    back.animate([{transform:'scale(.88)',opacity:drawIndex>=0?0:.8},{}],
     {delay:delay*(fast?.32:1),duration:fast?105:280,fill:'backwards',easing:'cubic-bezier(.2,.8,.25,1)'})
   }else if(before!==count||drawn){
    // Close the gap as a card leaves. Shift the remaining cards as a group
    // when a draw arrives so that the half-complete fan stays centred.
    const shift=n=>({translate:'calc('+((count-n)/2)+' * var(--step)) 0'})
    const frames=drawn?[shift(before),shift(count-drawn),shift(count)]:[shift(before),shift(count)]
    back.animate(frames,{duration:(drawn?landing+435:235)*(fast?.32:1),easing:'ease-in-out'})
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
