const isDraw=e=>Number.isInteger(e.delta)&&e.delta>0&&e.msg.startsWith('drew ')

// A single move can draw for more than one player, or draw twice for one.
export function drawGroups(events){
 const totals=new Map()
 for(const e of events)if(isDraw(e))totals.set(e.i,(totals.get(e.i)||0)+e.delta)
 return Array.from(totals,([i,count])=>({i,count}))
}

function showDrawCount(deck,text,pace,delay=0){
 if(!deck||!text)return
 const badge=document.createElement('div')
 badge.className='drawCount'
 badge.setAttribute('role','status')
 badge.textContent=text
 deck.parentElement.querySelector('.drawCount')?.remove()
 deck.parentElement.append(badge)
 const duration=pace==='Fast'?850:pace==='Learn'?2100:1600
 if(reduced()){
  setTimeout(()=>badge.remove(),duration)
  return
 }
 const pop=badge.animate([
  {opacity:0,transform:'translateY(6px) scale(.94)'},
  {opacity:1,transform:'none',offset:.1},
  {opacity:1,transform:'none',offset:.83},
  {opacity:0,transform:'translateY(-4px)'}
 ],{duration,delay,fill:'both',easing:'ease-out'})
 pop.onfinish=pop.oncancel=()=>badge.remove()
}

// All motion is attached to this render. A new decision can replace it at
// any time, without waiting for a transition or changing the game state.
export function animateTable(root,oldState,v,events,sound,live,who){
 if(!oldState||!events.length||document.hidden)return
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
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
 // Draws append to the hand, even if they duplicate an earlier card.
 // Walk backwards past other pickups so only actual draws are highlighted.
 const draws=[]
 let end=v.hand.length
 for(let k=events.length-1;k>=0;k--){
  const {i,delta}=events[k]
  if(!(delta>0))continue
  if(isDraw(events[k])){
   for(let j=1;j<=delta;j++)draws.unshift({i,index:i===0?end-j:null})
  }
  if(i===0)end-=delta
 }
 if(!draws.length)return
 const start=gain?135:0
 cue('draw',start)
 const label=drawGroups(events).map(({i,count})=>who(i)+' drew '+count).join('\n')
 showDrawCount(deck,label,v.pace,delay+start*speed)
 if(reduce||!deck)return
 const origin=deck.getBoundingClientRect()
 draws.forEach(({i,index},k)=>{
  const card=i===0?root.querySelector('.hand [data-hand="'+index+'"]'):null
  const hidden=root.querySelector('.p'+i+' .hiddenCards')
  const target=card||(hidden?.offsetWidth?hidden:null)||root.querySelector(i?'.p'+i+' .profile':'.myrow')
  if(!target)return
  const wait=delay+(start+70*k)*speed,flight=340*speed
  deal(root,deck,origin,target.getBoundingClientRect(),!!card,wait,flight)
  if(card){
   // Keep the real button in place and responsive throughout the reveal.
   card.querySelector('.fullArt')?.animate([
    {opacity:.22,transform:'perspective(460px) rotateY(68deg)'},
    {opacity:1,transform:'perspective(460px) rotateY(0)'}
   ],{delay:wait+flight*.8,duration:200*speed,fill:'backwards',easing:'ease-out'})
   card.animate([
    {boxShadow:'0 0 0 0 transparent'},
    {boxShadow:'0 0 0 3px #69bff5, 0 0 18px #3a95ed66',offset:.25},
    {boxShadow:getComputedStyle(card).boxShadow}
   ],{delay:wait+flight,duration:740*speed,easing:'ease-out'})
  }
 })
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

function deal(root,deck,from,to,personal,delay,duration){
 if(!from.width||!to.width)return
 // Clone only the public back, never an opponent's card.
 const back=deck.cloneNode(false)
 back.textContent=deck.textContent
 back.classList.add('tableDeal')
 back.setAttribute('aria-hidden','true')
 const dx=to.left+to.width/2-from.left-from.width/2
 const dy=to.top+to.height/2-from.top-from.height/2
 const scale=personal?Math.min(to.width/from.width,5):Math.min(1,to.height/from.height)
 const lift=Math.min(27,Math.hypot(dx,dy)*.12)
 const turn=dx<0?-1:1
 Object.assign(back.style,{width:from.width+'px',height:from.height+'px',
  left:from.left+'px',top:from.top+'px',fontSize:from.width*.46+'px'})
 root.append(back)
 const flight=back.animate([
  {transform:'none',opacity:1},
  {transform:'translate('+dx*.54+'px,'+(dy*.54-lift)+'px) rotate('+turn*8+'deg) scale('+(1+scale)*.55+')',opacity:1,offset:.5},
  {transform:'translate('+dx*.94+'px,'+(dy*.94-lift*.25)+'px) rotate('+turn*2+'deg) scale('+scale+')',opacity:.94,offset:.86},
  {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',opacity:0}
 ],{delay,duration,easing:'cubic-bezier(.26,.42,.42,1)'})
 flight.onfinish=flight.oncancel=()=>back.remove()
}

const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
export function handPositions(root,hand){
 if(reduced())return
 return [...root.querySelectorAll('.hand [data-hand]')].map((el,i)=>({id:hand[i].id,rect:el.getBoundingClientRect()}))
}
export function fanHand(root,v,origins){
 if(reduced())return
 const cards=root.querySelectorAll('.hand [data-hand]')
 cards.forEach((card,k)=>{
  const index=origins.findIndex(x=>x.id===v.hand[k].id)
  if(index<0)return
  const from=origins.splice(index,1)[0].rect,to=card.getBoundingClientRect()
  const dx=from.left-to.left,dy=from.top-to.top
  if(Math.abs(dx)+Math.abs(dy)<4)return
  card.animate([{translate:dx+'px '+dy+'px'},{translate:'0px 0px'}],
   {duration:v.pace==='Fast'?95:300,easing:'cubic-bezier(.18,.7,.28,1)'})
 })
}

export function dealOpening(root,sound,pace,dealt,v,who){
 sound?.play('shuffle')
 const deck=root.querySelector('.shared .backcard')
 if(!deck)return
 const from=deck.getBoundingClientRect(),speed=pace==='Fast'?.45:1
 const cards=[...root.querySelectorAll('.hand [data-hand]')]
 // Separate the initial deal from the first player's ordinary draw.
 const opening=v.log.filter(isDraw)
 showDrawCount(deck,dealt+' each',pace)
 const start=()=>{
  if(!deck.isConnected)return
  animateTable(root,v,v,opening,sound,false,who)
 }
 const delay=pace==='Fast'?400:900
 setTimeout(start,delay)
 if(reduced())return
 for(const extra of cards.slice(dealt)){
  extra.querySelector('.fullArt')?.animate([{opacity:0},{opacity:0}],{duration:delay})
 }
 for(let round=0;round<dealt;round++){
  for(let j=1;j<Number(root.dataset.players);j++){
   let to=root.querySelector('.p'+j+' .hiddenCards')
   if(!to?.offsetWidth)to=root.querySelector('.p'+j+' .profile')
   if(to?.offsetWidth)deal(root,deck,from,to.getBoundingClientRect(),false,(round*140+j*30)*speed,270*speed)
  }
  const card=cards[round]
  if(!card)continue
  const start=round*140*speed,flight=275*speed
  deal(root,deck,from,card.getBoundingClientRect(),true,start,flight)
  card.querySelector('.fullArt').animate([
   {opacity:0,transform:'perspective(550px) rotateY(-82deg)'},
   {opacity:1,transform:'perspective(550px) rotateY(0)'}
  ],{fill:'backwards',delay:start+flight*.64,duration:205*speed,easing:'ease-out'})
 }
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
