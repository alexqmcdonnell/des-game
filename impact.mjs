export function guardPulse(slot,threat,pace){
 if(!slot||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const grid=slot.parentElement,home=+slot.dataset.slot,base=slot.getBoundingClientRect()
 const speed=pace==='Fast'?.28:1
 // The attack is stopped even if its target is not beside Defender. Flash
 // the saved card once, then send locks only to edge-sharing neighbours.
 const saved=threat!=null&&grid.querySelector('[data-slot="'+threat+'"] .playing')
 if(saved)saved.animate([
  {outline:'3px solid #ffb388',outlineOffset:'4px'},
  {outline:'3px solid #fffbef',outlineOffset:'1px',offset:.55},
  {outline:'3px solid transparent',outlineOffset:'2px'}
 ],{delay:95*speed,duration:440*speed})
 for(const badge of grid.querySelectorAll('.protectedCard')){
  const cell=badge.closest('.position'),k=+cell.dataset.slot
  if(Math.abs(k%3-home%3)+Math.abs(Math.floor(k/3)-Math.floor(home/3))!==1)continue
  const end=badge.getBoundingClientRect()
  const dx=base.left+base.width/2-end.left-end.width/2
  const dy=base.top+base.height/2-end.top-end.height/2
  const delay=270*speed
  badge.animate([
   {transform:'translate('+dx+'px,'+dy+'px) scale(.4)',opacity:0},
   {opacity:1,offset:.18},
   {transform:'scale(1.25)',offset:.8},
   {transform:'none'}
  ],{delay,duration:345*speed,easing:'cubic-bezier(.3,.1,.35,1)',fill:'backwards'})
  cell.querySelector('.playing')?.animate([
   {boxShadow:'0 0 0 0 #fff0'},
   {boxShadow:'0 0 0 2px #72e0cf,0 0 12px 3px #72e0cf80'},
   {boxShadow:'0 0 0 5px #fff0'}
  ],{delay:delay+135*speed,duration:435*speed})
 }
}

// Use a temporary layer outside the table. The receiving snapshot rebuilds
// the board, so keeping either moving card inside it would cut off its path.
export function takeout({actor,target,discard,name,sound,pace,land,finish}){
 const layer=document.createElement('div')
 layer.className='spotlight iceShot'
 const button=document.createElement('button')
 button.type='button'
 button.textContent='Skipper knocks '+name+' into Discard'
 layer.append(button)
 const center=el=>{
  const {left,top,width,height}=el.getBoundingClientRect()
  return {x:left+width/2,y:top+height/2,w:width}
 }
 const start=center(actor),hit=center(target),end=center(discard||target)
 // On compact phones the rival can be just above the visible area.
 const width=Math.min(innerWidth*.26,innerHeight*.21,158)
 const bound=(p,w)=>({x:Math.max(w*.52,Math.min(innerWidth-w*.52,p.x)),
  y:Math.max(w*.72,Math.min(innerHeight-w*.72,p.y)),w})
 const aim=bound(hit,Math.max(hit.w,width*.57))
 const launch=bound({x:start.x,y:start.y},width)
 const t=pace==='Fast'?685:pace==='Learn'?1690:1280
 const move=(p,angle=0)=>'translate3d('+(p.x-width/2)+'px,'+(p.y-width*.7)+'px,0) rotate('+angle+'deg) scale('+p.w/width+')'
 const fly=(original,frames)=>{
  const shell=document.createElement('div')
  shell.className='icePiece'
  shell.style.width=width+'px'
  shell.append(original.querySelector('.fullArt').cloneNode(true))
  layer.append(shell)
  shell.animate(frames.map(([offset,pos,angle=0])=>({offset,transform:move(pos,angle),easing:'cubic-bezier(.2,.7,.4,1)'})),{duration:t,fill:'both'})
 }
 const dx=aim.x-launch.x,dy=aim.y-launch.y,d=Math.hypot(dx,dy)||1
 const shift=(p,n,w)=>({x:p.x+dx/d*n,y:p.y+dy/d*n,w})
 const contact=shift(aim,-aim.w*.65,aim.w*1.1)
 document.body.append(layer)
 actor.style.visibility=target.style.visibility='hidden'
 fly(target,[[0,hit],[.25,aim],[.44,aim],[.56,shift(aim,aim.w*.66,aim.w*1.16),-18],
  [.74,{x:(aim.x+end.x)/2,y:(aim.y+end.y)/2-36,w:width*.85},15],[.94,end,0],[1,end]])
 fly(actor,[[0,start],[.2,launch,-6],[.31,shift(launch,-12,width),-8],
  [.44,contact,5],[.56,shift(launch,d*.38,width*.72),-10],[.83,start],[1,start]])
 for(let i=0;i<14;i++){
  const ray=document.createElement('i'),a=i*360/14
  ray.style.left=aim.x+'px'
  ray.style.top=aim.y+'px'
  layer.append(ray)
  ray.animate([{transform:'rotate('+a+'deg) translateX(4px)',opacity:1},
   {transform:'rotate('+a+'deg) translateX('+(aim.w*(i%2?1.22:.88))+'px) scaleX(.25)',opacity:0}],{delay:t*.44,duration:t*.29,easing:'ease-out'})
 }
 let landed=false,closed=false
 function commit(){
  if(landed)return
  landed=true
  actor.style.visibility=target.style.visibility=''
  layer.querySelectorAll('.icePiece').forEach(el=>el.remove())
  land()
 }
 function cleanup(){
  closed=true
  clearTimeout(collision);clearTimeout(timer)
  actor.style.visibility=target.style.visibility=''
  layer.remove()
 }
 function next(){
  if(closed)return
  commit();cleanup();finish()
 }
 const collision=setTimeout(()=>{sound?.countCard(10)},t*.44)
 const timer=setTimeout(()=>{
  if(pace!=='Step')return next()
  commit()
  button.textContent+=' · Continue'
 },t)
 layer.onclick=next
 button.focus({preventScroll:true})
 return cleanup
}
