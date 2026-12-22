// Keep overlapping candidate rectangles: the full-width strip below a team
// can fit a rule even if the taller strip beside it cannot fit a card.
function avoid(rooms,box){
 if(!box)return rooms
 const available=[]
 for(const r of rooms){
  if(r.right<=box.left||r.left>=box.right||r.bottom<=box.top||r.top>=box.bottom){
   available.push(r)
   continue
  }
  for(const edge of ['left','right','top','bottom']){
   const part={...r,[edge]:box[{left:'right',right:'left',top:'bottom',bottom:'top'}[edge]]}
   if(part.right-part.left>=90&&part.bottom-part.top>=44)available.push(part)
  }
 }
 // Drop duplicates and rectangles already contained in a larger one.
 return available.filter((r,i)=>!available.some((s,j)=>s.left<=r.left&&s.top<=r.top&&s.right>=r.right&&s.bottom>=r.bottom&&
  (j<i||s.left<r.left||s.top<r.top||s.right>r.right||s.bottom>r.bottom)))
}

function bounds(elements,pad=7){
 const boxes=Array.from(elements,e=>e.getBoundingClientRect()).filter(b=>b.width&&b.height)
 if(!boxes.length)return null
 return {
  left:Math.min(...boxes.map(b=>b.left))-pad,right:Math.max(...boxes.map(b=>b.right))+pad,
  top:Math.min(...boxes.map(b=>b.top))-pad,bottom:Math.max(...boxes.map(b=>b.bottom))+pad
 }
}

export function positionPreview(peek,el,root){
 const source=el.getBoundingClientRect()
 const viewport={top:7,left:7,right:innerWidth-7,bottom:innerHeight-7}
 let rooms=[viewport]
 for(const team of root.querySelectorAll('.formation')){
  rooms=avoid(rooms,bounds(team.querySelectorAll('.position')))
 }
 const hand=bounds(root.querySelectorAll('.hand .playing'))
 rooms=avoid(rooms,bounds([el]))
 const clear=avoid(rooms,hand)
 const protection=peek.querySelector('.peekProtection')
 const math=peek.querySelector('.peekMath')
 // At the smallest full face, annotations take the most lines.
 if(protection||math)peek.style.width='225px'
 const padTop=protection?Math.ceil(protection.offsetHeight/2):0
 const padBottom=math?math.offsetHeight+9:0
 const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
 const width=r=>Math.floor(r.right-r.left)
 const height=r=>Math.floor(r.bottom-r.top)
 const faceSize=r=>Math.min(310,width(r),Math.floor((height(r)-padTop-padBottom)/1.4))
 const distance=r=>Math.hypot(Math.max(0,r.left-source.right,source.left-r.right),Math.max(0,r.top-source.bottom,source.top-r.bottom))
 const best=list=>list.filter(r=>faceSize(r)>=225).sort((a,b)=>faceSize(b)-faceSize(a)||distance(a)-distance(b))[0]
 const place=(r,w,h,top=0)=>{
  peek.style.width=w+'px'
  peek.style.left=clamp(source.left+(source.width-w)/2,r.left,r.right-w)+'px'
  peek.style.top=clamp(source.top+(source.height-h)/2,r.top,r.bottom-h)+top+'px'
 }
 const full=r=>{
  if(!r)return false
  const w=faceSize(r)
  place(r,w,w*1.4+padTop+padBottom,padTop)
  return true
 }
 const lineup=el.closest('.finalTeam')
 if(lineup&&el.closest('.matchFinal')){
  const beside=avoid(clear,bounds([lineup]))
  const space=avoid(avoid(beside,bounds(root.querySelectorAll('.cue'))),bounds(root.querySelectorAll('#again')))
  if(full(best(space))||full(best(beside)))return
 }
 // Scoring dialogs can use the outer margin on a wide screen. Leave the
 // active team visible whenever there's room for a full card next to it.
 if(peek.classList.contains('scoringPeek')){
  if(full(best(avoid(clear,bounds([root])))))return
  const beside=avoid(clear,bounds(root.querySelectorAll('.finalTeam,.countMat')))
  if(full(best(avoid(beside,bounds(root.querySelectorAll('.labCue,.countRead')))))||full(best(beside)))return
  // On short phones a centred long press may leave only two small strips.
  // Keep the complete illustrated card even if it has to cover the thumbnail.
  if(full(best(clear)))return
  if(faceSize(viewport)>=180&&full(viewport))return
 }

 // A shorter, wider reading panel can sit between the teams and the fan.
 // Use its actual wrapped height, including protection and scoring notes.
 const compact=(list,maxWidth=550)=>{
  const capacity=r=>Math.min(width(r),maxWidth)*Math.min(height(r),165)
  let fallback,scale=0
  peek.classList.add('rulePreview')
  for(const r of [...list].sort((a,b)=>capacity(b)-capacity(a)||distance(a)-distance(b))){
   const w=Math.min(width(r),maxWidth)
   if(w<170)continue
   peek.style.width=w+'px'
   const h=peek.offsetHeight
   if(h<=height(r)){place(r,w,h);return true}
   if(height(r)/h>scale){
    scale=height(r)/h
    fallback={r,w,h}
   }
  }
  peek.classList.remove('rulePreview')
  return fallback&&{...fallback,scale}
 }
 // Prefer a readable preview alongside the source to a marginally larger
 // one across the table. The hand needs a consistent anchor as we sweep it.
 if(innerWidth>innerHeight&&matchMedia('(hover:hover) and (pointer:fine)').matches){
  const nearby=clear.filter(r=>distance(r)<=source.width/2)
  if(hand&&el.closest('.hand')){
   // Use a strip shared by the whole fan so moving to the next card
   // doesn't switch between a portrait and a rule panel at a rival's edge.
   const above=nearby.filter(r=>r.bottom<=hand.top&&r.left<=hand.left&&r.right>=hand.right)
   if(full(best(above))||compact(above,450)===true)return
  }
  if(full(best(nearby))||compact(nearby)===true)return
 }
 if(full(best(clear))||compact(clear)===true||full(best(rooms)))return
 const fit=compact(rooms)
 if(fit===true)return
 if(fit){
  // Short split-screen windows may have only a narrow strip available.
  const {r,w,h,scale}=fit
  peek.classList.add('rulePreview')
  place(r,w,h*scale)
  peek.style.transformOrigin='center top'
  peek.style.transform='scale('+scale+')'
 }else peek.style.display='none'
}
