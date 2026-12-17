// Map the rendered card face (without its destination label) onto its slot.
function fit(from,to){
 const x=to.left+to.width/2-from.left-from.width/2
 const y=to.top+to.height/2-from.top-from.height/2
 return 'translate('+x+'px,'+y+'px) scale('+to.width/from.width+','+to.height/from.height+')'
}

function landingFaces(destinations,count){
 const targets=Array.isArray(destinations)?destinations:
  count===2?[document.querySelector('.middleCards'),destinations]:[destinations]
 return targets.map(el=>el?.matches('.position,.middleCards')?el.querySelector('.playing')||el:el)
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

function landCards(veil,destinations,starts,speed){
 const cards=[...veil.querySelectorAll('.focusCards .zoom')]
 const faces=landingFaces(destinations,cards.length)
 const rects=faces.map(el=>el?.getBoundingClientRect())
 const cross=rects[0]?.right>rects[1]?.left
 const duration=280*speed
 veil.style.setProperty('--depart',130*speed+'ms')
 veil.classList.add('landing')
 return cards.map((card,i)=>{
  const face=faces[i],from=card.getBoundingClientRect(),to=rects[i]
  const start=fit(from,starts[i])
  const frames=[{transform:start,opacity:1}]
  if(to?.width&&to.height){
   // A rival's hidden hand is represented by a wide profile, not a card.
   // Shrink into its center without stretching the artwork or hiding the name.
   const hidden=face.matches('.profile,.myrow,.hiddenCards')
   const width=to.height*from.width/from.height
   const end=fit(from,hidden?{left:to.x+(to.width-width)/2,top:to.y,width,height:to.height}:to)
   // Keep the faces apart. When swapping sides, separate them vertically
   // before crossing, then align with the destination columns before landing.
   if(cards.length===2){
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
   if(!hidden){
    frames.push({transform:end+' scale(1.042) rotate(1deg)',offset:.85})
    markLanding(face,duration*.88,speed<1)
   }
   frames.push({transform:end,opacity:hidden?0:1,offset:1})
   // The updated board is already in place. Uncover the destination just
   // as the moving face arrives, then settle it without changing its layout.
   if(!hidden)face.animate([{opacity:0},{opacity:1}],{delay:duration*.78,duration:duration*.22,fill:'backwards'})
   face.animate([{filter:'brightness(1.35)'},{filter:'brightness(1)'}],
    {delay:duration,duration:230*speed,easing:'ease-out'})
  }else frames.push({transform:'translateY(28px) scale(.6)',opacity:0})
  return card.animate(frames,{duration,easing:'cubic-bezier(.38,0,.22,1)',fill:'forwards'})
 })
}

// Reveal a public play over the old table. Move it into the updated table
// before allowing another choice. A tap skips the hold, never the play.
export function reveal({content,title,result,source,departure,land,kind='',pause=false,fast=false,finish}){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const lineup=!!document.querySelector('#board.lineup')
 const veil=document.createElement('div')
 veil.className='spotlight '+kind+(lineup?' teamReveal':'')
 veil.innerHTML='<button class="spot" aria-label="Continue"><b>'+title+'</b><div class="focusCards">'+content+'</div><strong>'+result+'</strong><small>'+(pause?'Tap to continue':'Tap to skip')+'</small></button>'
 document.body.append(veil)
 const block=veil.querySelector('.focusCards')
 const offset=el=>{
  const r=el?.getBoundingClientRect()
  if(!r||r.height===0)return 'translateY(30px) scale(.52)'
  const b=block.getBoundingClientRect()
  return 'translate('+(r.x+r.width/2-b.x-b.width/2)+'px,'+(r.y+r.height/2-b.y-b.height/2)+'px) scale('+Math.min(.95,r.height/b.height)+')'
 }
 const speed=fast?0.28:1
 let wait,ended=false,entrance,cancelled=false
 if(!reduce){
  veil.animate([{opacity:0},{opacity:1}],{duration:150*speed})
  if(lineup){
   const faces=[...block.querySelectorAll('.zoom')]
   const flights=faces.map((card,k)=>{
    const origin=(k===0&&faces.length===2?departure:source)
    const from=origin?.getBoundingClientRect(),to=card.getBoundingClientRect()
    const narrow=origin?.matches('.profile,.myrow,.arena')
    const start=from?.height?fit(to,narrow?{left:from.left+(from.width-from.height*5/7)/2,top:from.top,width:from.height*5/7,height:from.height}:from):'scale(.6)'
    return card.animate([{transform:start,opacity:from?.height?1:0},
     {transform:'scale(1.025) rotate('+(k?1:-1)+'deg)',offset:.79,opacity:1},
     {transform:'none',opacity:1}],{duration:350*speed,easing:'cubic-bezier(.22,.72,.26,1)'})
   })
   entrance={cancel:()=>flights.forEach(a=>a.cancel())}
  }else entrance=block.animate([{transform:offset(source)+(lineup?'':' rotate(-9deg)')},{transform:lineup?'scale(1.02)':'scale(1.045)',offset:.77},{transform:'none'}],{duration:320*speed,easing:'ease-out'})
 }
 function exit(){
  if(ended)return
  ended=true
  clearTimeout(wait)
  // Capture a mid-zoom tap before replacing the board or cancelling the zoom.
  if(lineup&&!reduce){
   const starts=[...block.querySelectorAll('.zoom')].map(card=>card.getBoundingClientRect())
   entrance.cancel()
   const flights=landCards(veil,land(),starts,speed)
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
 veil.onclick=exit
 // A moving card can swallow the synthetic click during the zoom.
 veil.addEventListener('touchend',e=>{
  if(e.touches.length)return
  if(e.cancelable)e.preventDefault()
  exit()
 },{passive:false})
 veil.querySelector('button').focus({preventScroll:true})
 return ()=>{clearTimeout(wait);ended=true;cancelled=true;veil.remove()}
}
