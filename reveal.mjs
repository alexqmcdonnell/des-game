// Map the rendered card face (without its destination label) onto its slot.
function fit(from,to){
 const x=to.left+to.width/2-from.left-from.width/2
 const y=to.top+to.height/2-from.top-from.height/2
 return 'translate('+x+'px,'+y+'px) scale('+to.width/from.width+','+to.height/from.height+')'
}

function landingFaces(destinations,count){
 const targets=Array.isArray(destinations)?destinations:
  count===2?[document.querySelector('.middleCards'),destinations]:[destinations]
 return targets.map(el=>{
  if(el?.matches('.position,.middleCards'))return el.querySelector('.playing,.emptyPile')||el
  // The hand backs disappear as the rival grid grows during targeting.
  if(el?.matches('.hiddenCards')&&!el.offsetWidth)return el.closest('.seat')?.querySelector('.profile')
  return el
 })
}

const hiddenHand=el=>el?.matches?.('.profile,.myrow,.hiddenCards,.arena')
function cardBounds(el){
 const box=el?.getBoundingClientRect()
 if(!box?.width||!hiddenHand(el))return box
 const tip=el.querySelector('i:last-child')?.getBoundingClientRect()
 if(el.matches('.hiddenCards')&&tip?.width)return tip
 const anchor=el.querySelector('h3')?.getBoundingClientRect()||box
 const height=Math.min(anchor.height,anchor.width*1.4,64),width=height*5/7
 return {left:anchor.left+(anchor.width-width)/2,top:anchor.top+(anchor.height-height)/2,width,height}
}

// Compact prompts sometimes replace the entire hand, team or pile. Save
// the slot before rendering and use its new equivalent when it's visible.
function oldSlot(event){
 if(event?.slot==null)return
 const player=event.target??event.i
 return cardBounds(document.querySelector((player?'.p'+player:'.pitch')+' [data-slot="'+event.slot+'"]'))
}
function endpoint(el,slot){
 const rect=cardBounds(el)
 if(rect?.width&&rect.height)return rect
 if(el?.closest?.('.middleCards')){
  const width=Math.min(48,innerWidth*.105)
  return {left:innerWidth-width-15,top:innerHeight*.11,width,height:width*1.4,pile:true}
 }
 if(el?.closest?.('.position')&&slot?.width)return slot
 const seat=el?.closest?.('.seat')
 const top=seat?0:innerHeight-46
 return {left:innerWidth/2-22,top,width:44,height:61.6}
}
function pileOutline(veil,rect,duration){
 const edge=document.createElement('i')
 edge.className='pileOutline'
 edge.setAttribute('aria-hidden','true')
 edge.textContent='Discard'
 Object.assign(edge.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'})
 veil.append(edge)
 edge.animate([{opacity:0},{opacity:1,offset:.3},{opacity:1}],{duration})
}

// Only the announced public face and the common back ever enter this layer.
function flip(card,enter,timing){
 const back=document.createElement('i')
 back.className='foldBack'
 back.setAttribute('aria-hidden','true')
 card.append(back)
 const edge=enter?.3:.84
 const start=enter?1:0
 const anim=back.animate([{opacity:start},{opacity:start,offset:edge-.002},
  {opacity:1-start,offset:edge+.002},{opacity:1-start}],{...timing,fill:'both'})
 if(enter)anim.onfinish=anim.oncancel=()=>back.remove()
 return anim
}

// Keep a short cue at the point of departure even as the rest of the table
// dims. No cloned hand card or private metadata goes into the overlay.
function originEdge(veil,box,speed,lifted){
 if(!box?.width)return
 const edge=document.createElement('i')
 edge.className='originEdge'
 if(lifted)edge.classList.add('liftEdge')
 edge.setAttribute('aria-hidden','true')
 Object.assign(edge.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'})
 veil.append(edge)
 const glow=edge.animate([{opacity:.95},{opacity:.7,offset:.55},{opacity:0}],
  {duration:(lifted?455:265)*speed,easing:'ease-out'})
 glow.oncancel=glow.onfinish=()=>edge.remove()
}

// Give the receiving slot a short-lived paper edge. Keep the actual button's
// shadow free for score changes, focus and input, even during the landing.
function markLanding(face,delay,fast){
 if(!face?.matches('.playing'))return
 const edge=document.createElement('i')
 edge.className='landingEdge'
 edge.setAttribute('aria-hidden','true')
 edge.style.setProperty('--impact-delay',delay+'ms')
 face.append(edge)
 setTimeout(()=>edge.remove(),delay+(fast?310:520))
}

const travelTime=(rival,pair)=>rival?460:pair?350:280

function landCards(veil,destinations,starts,speed,slot,fromRival=false){
 const cards=[...veil.querySelectorAll('.focusCards .zoom')]
 const faces=landingFaces(destinations,cards.length)
 const brief=document.querySelector('.targetBrief img')
 const portrait=cards[0].querySelector('.portrait')
 // On a phone the chosen attack becomes a small portrait over the target grid.
 if(cards.length===1&&brief?.offsetWidth&&faces[0]?.closest('.position')&&!faces[0].offsetWidth&&
  brief.src.split('/').pop().split('?')[0]===portrait?.src.split('/').pop().split('?')[0])faces[0]=brief
 const rects=faces.map(face=>endpoint(face,slot))
 const cross=rects[0]?.left>rects[1]?.left
 const transfer=veil.classList.contains('relocate')
 const duration=(transfer?390:travelTime(fromRival,cards.length>1))*speed
 const easing=transfer?'cubic-bezier(.32,.08,.35,1)':'cubic-bezier(.38,0,.22,1)'
 veil.style.setProperty('--depart',105*speed+'ms')
 veil.classList.add('landing')
 return cards.map((card,i)=>{
  const face=faces[i],from=card.getBoundingClientRect(),to=rects[i]
  const start=fit(from,starts[i])
  const frames=[{transform:start,opacity:1}]
  if(to?.width&&to.height){
   // A rival's hidden hand is represented by a wide profile, not a card.
   // Shrink into its center without stretching the artwork or hiding the name.
   const hidden=hiddenHand(face)
   if(to.pile)pileOutline(veil,to,duration)
   const end=fit(from,to)
   // Keep the faces apart. When swapping sides, separate them vertically
   // before crossing, then align with the destination columns before landing.
   if(fromRival&&i===cards.length-1){
    // Lift a generic card back from the fan. Even on a six-seat phone
    // board, give the announced face a moment of scale before it settles.
    const a=starts[i],dx=to.left+to.width/2-a.left-a.width/2
    const w=Math.min(Math.max(to.width*1.25,72),innerWidth*.26,innerHeight*.22)
    const h=w*1.4
    const left=Math.max(6,Math.min(innerWidth-w-6,a.left+(a.width-w)/2+dx*.62))
    const top=Math.max(8,(a.top+to.top)/2+(a.height+to.height)/4-h/2-9)
    const edge={left:(a.left+left)/2,top:(a.top+top)/2,width:(a.width+w)/2,height:(a.height+h)/2}
    flip(card,true,{duration,easing})
    frames.push({transform:fit(from,edge)+' scaleX(.035)',offset:.3},
     {transform:fit(from,{left,top,width:w,height:h})+' rotate('+Math.sign(dx)*4+'deg)',offset:.55})
   }else if(cards.length===1){
    const a=starts[i],dx=to.left+to.width/2-a.left-a.width/2
    const arc=Math.min(20,Math.abs(dx)*.09)
    const half={left:(a.left+to.left)/2,top:(a.top+to.top)/2-arc,
     width:(a.width+to.width)/2,height:(a.height+to.height)/2}
    frames.push({transform:fit(from,half)+' rotate('+Math.sign(dx)*2+'deg)',offset:.48})
   }else if(cards.length===2){
    const a=starts[i],direction=to.top>=rects[1-i]?.top?1:-1
    const sign=rects[0]?.top===rects[1]?.top?(i?-1:1):direction
    if(cross){
     const width=a.width*.54,height=a.height*.54
     const left=a.left+(a.width-width)*(i?.16:.84)
     const top=a.top+(a.height-height)/2+sign*height*.6
     frames.push({transform:fit(from,{left,top,width,height}),offset:.33})
     frames.push({transform:fit(from,{left:to.left,top:to.top+sign*to.height*.57,width:to.width,height:to.height}),offset:.76})
    }else{
     const width=(a.width+to.width)/2,height=(a.height+to.height)/2
     const left=(a.left+to.left)/2,top=(a.top+to.top)/2+sign*height*.22
     frames.push({transform:fit(from,{left,top,width,height}),offset:.5})
    }
   }
   if(hidden){
    // Fold public artwork back over just before it lands in a rival hand.
    // This back is generic and never clones hand contents or a card count.
    flip(card,false,{duration,easing})
    const w=to.width*1.8,h=to.height*1.8
    const edge={left:to.left+(to.width-w)/2,top:to.top+(to.height-h)/2,width:w,height:h}
    frames.push({transform:fit(from,edge)+' scaleX(.045)',opacity:1,offset:.84},
     {transform:end,opacity:1,offset:.96})
    face.closest('.seat')?.querySelector('.profile h3')?.animate([
     {backgroundColor:'#72e0cf',color:'#0a1a2f',boxShadow:'0 0 0 3px #72e0cf'},{}
    ],{delay:duration*.9,duration:450*speed,easing:'ease-out'})
   }else if(!hidden){
    frames.push({transform:end+' scale(1.042) rotate(1deg)',offset:.85})
    markLanding(face,duration*.88,speed<1)
   }
   frames.push({transform:end,opacity:hidden?0:1,offset:1})
   // The updated board is already in place. Uncover the destination just
   // as the moving face arrives, then settle it without changing its layout.
   // Adding a Chef leaves the existing team card on the table. Uncover
   // the new count as the top card touches down.
   const stack=face?.closest('.position')&&face.querySelector('.chefCount:not(.growthCount)')
   const arrival=stack||face
   if(!hidden)arrival?.animate([{opacity:0},{opacity:1}],{delay:duration*.78,duration:duration*.22,fill:'backwards'})
   face?.animate([{filter:'brightness(1.14)'},{filter:'brightness(1)'}],
    {delay:duration,duration:230*speed,easing:'ease-out'})
  }else frames.push({transform:'translateY(28px) scale(.6)',opacity:0})
  return card.animate(frames,{duration,easing,fill:'forwards'})
 })
}

// Direct plays travel on the board. Narrated reveals pause for Continue
// only at the QA Step pace.
export function reveal({event,content,title,result,source,departure,land,direct=false,kind='',pause=false,fast=false,finish}){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const lineup=!!document.querySelector('#board.lineup')
 // Reuse the landing path without a stop in the center of the screen.
 // Capture the source before land() replaces the table. A released drag
 // may already be on target, in which case only the landing edge is needed.
 if(direct){
  let cancelled=false,flights=[],overlay
  const fromRival=source?.matches?.('.profile,.hiddenCards')
  const pair=event.old!=null||event.removed!=null
  const starts=pair?[cardBounds(departure),cardBounds(source)]:[cardBounds(source)]
  const slot=oldSlot(event)
  queueMicrotask(()=>{
   if(cancelled)return
   // Publish the flight time before rendering, so any new draws and
   // separated Chef cards wait for their incoming card to land.
   const speed=fast?.65:1.18
   if(!reduce&&starts.every(a=>a?.width)){
    overlay=document.createElement('div')
    overlay.className='directPlay teamReveal'
    overlay.setAttribute('aria-hidden','true')
    overlay.dataset.travel=travelTime(fromRival,pair)*speed
    overlay.innerHTML='<div class="focusCards">'+content+'</div>'
    document.body.append(overlay)
   }
   const dest=land()
   const faces=landingFaces(dest,starts.length),start=starts[0],end=faces[0]?.getBoundingClientRect()
   if(!overlay||!faces.some(face=>face?.offsetWidth)||
      (!pair&&end?.width&&Math.hypot(start.left-end.left,start.top-end.top)<10&&Math.abs(start.width-end.width)<8)){
    overlay?.remove()
    faces.forEach(face=>markLanding(face,0,fast))
    finish()
    return
   }
   flights=landCards(overlay,dest,starts,speed,slot,fromRival)
   Promise.allSettled(flights.map(a=>a.finished)).then(()=>{
    overlay.remove()
    if(!cancelled)finish()
   })
  })
  return ()=>{cancelled=true;flights.forEach(a=>a.cancel());overlay?.remove()}
 }
 const veil=document.createElement('div')
 veil.className='spotlight '+kind+(pause?' paused':'')+(lineup?' teamReveal':'')
 const theft=event?.target!=null&&event.delta>0&&!event.trade
 const relocate=theft||event?.trade||event?.gift!=null||!!event?.offer
 if(relocate)veil.classList.add('relocate')
 if(event?.blocked!=null)veil.classList.add('guarded')
 const prompt=pause?'Continue':''
 veil.innerHTML='<button class="spot" aria-label="'+(pause?'Continue':'Bot play')+'"><b>'+title+'</b><div class="focusCards">'+content+'</div>'+(result?'<strong>'+result+'</strong>':'')+(prompt?'<small>'+prompt+'</small>':'')+'</button>'
 document.body.append(veil)
 const block=veil.querySelector('.focusCards')
 const button=veil.querySelector('button')
 if(lineup){
  const label=[button.querySelector(':scope>b').textContent]
  for(const face of block.querySelectorAll('.zoom')){
   const name=face.querySelector('.topline span')?.textContent
   const destination=face.closest('.transferCard')?.querySelector(':scope>b')?.textContent
   if(name&&!label[0].includes(name))label.push(name+(destination?' '+destination:''))
  }
  label.push(button.querySelector(':scope>strong')?.textContent||'',pause?'Continue':'')
  button.setAttribute('aria-label',label.filter(Boolean).map(s=>s.replace(/[.]$/,'')).join('. '))
  // This is a one-button modal. Keep keyboard input off the old table while
  // the public play is paused, especially in Step mode.
  veil.addEventListener('keydown',e=>{
   if(e.key==='Tab')e.preventDefault()
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(pause)exit()}
  })
 }
 const offset=el=>{
  const r=el?.getBoundingClientRect()
  if(!r||r.height===0)return 'translateY(30px) scale(.52)'
  const b=block.getBoundingClientRect()
  return 'translate('+(r.x+r.width/2-b.x-b.width/2)+'px,'+(r.y+r.height/2-b.y-b.height/2)+'px) scale('+Math.min(.95,r.height/b.height)+')'
 }
 const speed=fast?0.28:1
 const slot=lineup&&!reduce?oldSlot(event):null
 let wait,ended=false,entrance,cancelled=false
 if(!reduce){
  if(lineup){
   // Let the card start moving immediately. Fade the background separately
   // so the player can see the source during the first few frames.
   veil.style.setProperty('--lift',(relocate?435:235)*speed+'ms')
   const faces=[...block.querySelectorAll('.zoom')]
   const originals=[],turns=[]
   const flights=faces.map((card,k)=>{
    const origin=(k===0&&faces.length===2?departure:source)
    const from=endpoint(origin,slot),to=card.getBoundingClientRect()
    const plucked=origin?.matches?.('.position .playing')
    const turnUp=origin?.matches?.('.profile,.hiddenCards')
    originEdge(veil,from,speed,plucked)
    // Keep the source's place in layout. A drag reports its last floating
    // rect instead of the DOM button. Doctor may recover a deeper discard.
    const physical=origin?.matches?.('.playing')?origin:
     !event.i&&event.hand!=null?document.querySelector('.hand [data-hand="'+event.hand+'"]'):null
    const art=card.querySelector('.fullArt')?.className.match(/\bart[0-9]+\b/)?.[0]
    if(physical&&art&&physical.querySelector('.'+art)){
     originals.push(physical)
     physical.classList.add('liftedAway')
    }
    const start=from?.height?fit(to,from):'scale(.6)'
    // Tilt away from the source, then square up for reading. Only the
    // public face moves. Labels and the table stay level throughout.
    const turn=from?.left>to.left?1:-1
    const frames=[{transform:start,opacity:from?.height?1:0}]
    if(plucked){
     const size=Math.min(to.width*.8,from.width*1.36)
     const raised={width:size,height:size*1.4,left:from.left+(from.width-size)/2,
      top:Math.max(4,from.top+(from.height-size*1.4)/2-9)}
     frames.push({transform:fit(to,raised)+' rotate('+turn*7+'deg)',offset:.24})
    }
    if(turnUp){
     const mid={left:from.left*.74+to.left*.26,top:from.top*.74+to.top*.26-9,
      width:from.width*.74+to.width*.26,height:from.height*.74+to.height*.26}
     frames.push({transform:fit(to,mid)+' scaleX(.04)',offset:.3})
    }
    if(from?.width&&faces.length===1){
     const lerp=(a,b)=>a+(b-a)*.56
     const arc={left:lerp(from.left,to.left),top:lerp(from.top,to.top)-14,
      width:lerp(from.width,to.width),height:lerp(from.height,to.height)}
     frames.push({transform:fit(to,arc)+' rotate('+turn*3+'deg)',offset:.44})
    }
    frames.push({transform:'scale(1.017) rotate('+turn*.65+'deg)',offset:.8,opacity:1},
     {transform:'none',opacity:1})
    const delay=relocate&&k?105*speed:0
    const timing={duration:(relocate?480:turnUp?385:320)*speed-delay,delay,fill:'backwards',
     easing:relocate||turnUp?'cubic-bezier(.42,.18,.24,1)':'cubic-bezier(.32,.45,.24,1)'}
    if(turnUp)turns.push(flip(card,true,timing))
    return card.animate(frames,timing)
   })
   entrance={cancel:()=>{
    turns.forEach(a=>{a.effect.target.remove();a.cancel()})
    flights.forEach(a=>a.cancel())
    originals.forEach(el=>el.classList.remove('liftedAway'))
   }}
  }else{
   veil.animate([{opacity:0},{opacity:1}],{duration:150*speed})
   entrance=block.animate([{transform:offset(source)+(lineup?'':' rotate(-9deg)')},{transform:lineup?'scale(1.02)':'scale(1.045)',offset:.77},{transform:'none'}],{duration:320*speed,easing:'ease-out'})
  }
 }
 function exit(){
  if(ended)return
  ended=true
  clearTimeout(wait)
  // Capture a mid-zoom tap before replacing the board or cancelling the zoom.
  if(lineup&&!reduce){
   const starts=[...block.querySelectorAll('.zoom')].map(card=>card.getBoundingClientRect())
   entrance.cancel()
   const flights=landCards(veil,land(),starts,speed,slot)
   Promise.allSettled(flights.map(animation=>animation.finished)).then(()=>{
    if(!cancelled){veil.remove();finish()}
   })
   return
  }
  const end=land()
  if(lineup&&reduce){
   for(const face of landingFaces(end,block.querySelectorAll('.zoom').length))markLanding(face,0,fast)
  }
  if(!reduce){
   block.animate([{transform:'none'},{transform:offset(end)}],{duration:260*speed,easing:'ease-in',fill:'forwards'})
   veil.animate([{opacity:1},{opacity:0}],{duration:290*speed,fill:'forwards'})
   end?.animate([{filter:'brightness(2)',transform:'scale(1.1)'},{filter:'brightness(1)',transform:'none'}],{delay:220*speed,duration:400*speed})
  }
  wait=setTimeout(()=>{veil.remove();finish()},reduce?0:285*speed)
 }
 if(!pause)wait=setTimeout(exit,(result.length>50?2200:1620)*speed)
 veil.onclick=()=>{if(pause)exit()}
 // A moving card can swallow the synthetic click during the zoom.
 veil.addEventListener('touchend',e=>{
  if(e.touches.length)return
  if(e.cancelable)e.preventDefault()
  if(pause)exit()
 },{passive:false})
 button.focus({preventScroll:true})
 return ()=>{clearTimeout(wait);ended=true;cancelled=true;entrance?.cancel();veil.remove()}
}
