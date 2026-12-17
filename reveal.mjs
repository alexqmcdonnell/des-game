// Reveal a public play over the old table. Move it into the updated table
// before allowing another choice. A tap skips the hold, never the play.
export function reveal({content,title,result,source,land,kind='',pause=false,fast=false,finish}){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const veil=document.createElement('div')
 veil.className='spotlight '+kind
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
 let wait,ended=false
 if(!reduce){
  veil.animate([{opacity:0},{opacity:1}],{duration:150*speed})
  block.animate([{transform:offset(source)+' rotate(-9deg)'},{transform:'scale(1.045)',offset:.77},{transform:'none'}],{duration:320*speed,easing:'ease-out'})
 }
 function exit(){
  if(ended)return
  ended=true
  clearTimeout(wait)
  const end=land()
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
 return ()=>{clearTimeout(wait);ended=true;veil.remove()}
}
