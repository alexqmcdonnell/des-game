import {scoringPreview} from './scoring-preview.mjs'
import {cards,getCard,baseId,stackSize,pancakeId,pile,LAWN,lawnId,growth,YOGA,stillId,score,DINER,buffet,consumed,unwrap,around,put} from './lineup-cards.mjs?v=83'
import {dreamArt} from './dream-face.mjs?v=83'
import {countSteps,scoreFormula,scoreReason} from './score-count.mjs?v=55'
import {scoreEdges} from './final.mjs?v=84'

const blank=()=>Array(6).fill(null)
const deckSize=cards.reduce((n,c)=>n+c.count,0)
const chef=13
const short=c=>c.name.replace(/ Des$/,'')
const label=s=>['Top left','Top middle','Top right','Bottom left','Bottom middle','Bottom right'][s]
const icon=path=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'

// Reserve one card per empty spot. The + shortcut tucks an unspecified card,
// while a direct tuck reserves that particular copy until it leaves the team.
function spare(row){
 return deckSize-row.reduce((sum,id)=>sum+Math.max(1,stackSize(id))+growth(id)+consumed(id),0)
}
function remaining(row,id,tucks=[]){
 return cards[id].count-tucks.flat().filter(c=>c===id).length-row.reduce((n,c)=>n+(baseId(c)===id?stackSize(c)||1:0),0)
}
export function exploreMove(row,action,s,value,tucks=[]){
 const next=row.slice(),id=row[s]
 if(action==='clear')return blank()
 if(action==='draw'){
  if(!cards[value]||remaining(row,value,tucks)<=0)return row
  if(stackSize(id)&&value===chef&&!spare(row))return row
  if(value===DINER){
   const meal=buffet(put(row,s,DINER),s)
   if(meal)return spare(meal.row)>=0?meal.row:row
  }
  next[s]=value===YOGA&&row.includes(stillId)?stillId:pile(row,s,value)
 }else if(action==='swap'){
  if(s===value)return row
  if(stackSize(id)&&stackSize(row[value])){
   if(!spare(row))return row
   next[s]=pancakeId(stackSize(id)+stackSize(row[value]))
   next[value]=null
  }else{
   // Moving Lawn Care sheds all its face-down cards.
   next[s]=growth(row[value])?LAWN:row[value]
   next[value]=growth(id)?LAWN:id
  }
 }else if(action==='remove')next[s]=null
 else if(action==='hold'&&baseId(id)===YOGA){
  return row.map(c=>baseId(c)===YOGA?(id===stillId?YOGA:stillId):c)
 }else if(action==='tuck'&&baseId(id)===LAWN){
  if(!spare(row)||!cards[value]||remaining(row,value,tucks)<=0)return row
  next[s]=lawnId(growth(id)+1)
 }else if(action==='more'||action==='less'){
  const up=action==='more'
  if(up&&!spare(row))return row
  if(stackSize(id)){
   if(up?remaining(row,chef,tucks)<=0:stackSize(id)===1)return row
   next[s]=pancakeId(stackSize(id)+(up?1:-1))
  }else if(baseId(id)===LAWN){
   if(!up&&!growth(id))return row
   next[s]=lawnId(growth(id)+(up?1:-1))
  }
 }
 return next
}

function tile(c,stars){
 return '<img alt="" draggable="false" src="'+dreamArt(c.id)+'"><span>'+short(c)+'</span><b>'+stars+'★</b>'
}

export function openExplore(existing,back){
 if(existing){
  existing.showModal()
  return existing
 }
 const dlg=document.createElement('dialog')
 dlg.className='explorer'
 dlg.setAttribute('aria-labelledby','exploreHeading')
 const deck=[...cards].sort((a,b)=>Number(b.timing==='score')-Number(a.timing==='score')||a.name.localeCompare(b.name))
 dlg.innerHTML='<div class="labBar">'+
  '<button data-do="back" aria-label="Back to main menu" autofocus>'+icon('M20 12H4m6-6-6 6 6 6')+'</button>'+
  '<h2 id="exploreHeading">Explore</h2><output aria-label="Team score"></output>'+
  '<button data-do="undo" aria-label="Undo" title="Undo">'+icon('M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2')+'</button>'+
  '<button data-do="clear">Clear</button></div>'+
  '<div class="labMat"><div class="finalTeam" role="group" aria-label="Your team">'+
  blank().map((_,s)=>'<button class="labCard" data-spot="'+s+'"></button>').join('')+'</div></div>'+
  '<section class="labTray" aria-label="Choose from the deck">'+
  '<div class="labCue"><div role="status"></div><div class="labTools"></div></div>'+
  '<div class="labDeck">'+deck.map(c=>'<button class="labCard" data-draw="'+c.id+'">'+tile(c,c.stars)+'</button>').join('')+'</div></section>'
 document.body.append(dlg)
 const find=sel=>dlg.querySelector(sel)
 const spots=[...dlg.querySelectorAll('[data-spot]')]
 const choices=[...dlg.querySelectorAll('[data-draw]')]
 const team=find('.finalTeam'),total=find('output'),tools=find('.labTools')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const undo=[]
 let row=blank(),tucks=blank().map(()=>[]),selected=null,pending=null,recent=null
 const clearPreview=scoringPreview(dlg,'.labCard:not(.labEmpty,.labGhost)',el=>
  getCard(el.hasAttribute('data-draw')?Number(el.dataset.draw):row[el.dataset.spot]))
 const leftOf=id=>remaining(row,id,tucks)
 function tool(cmd,text,description,disabled=false,active=null){
  return '<button data-do="'+cmd+'" aria-label="'+description+'"'+(disabled?' disabled':'')+
   (active==null?'':' aria-pressed="'+active+'"')+'>'+text+'</button>'
 }
 function render(){
  clearPreview()
  const slots=row.map(getCard),steps=countSteps(slots)
  const points=score(row)+' ★'
  if(total.textContent!==points){
   if(total.textContent&&!reduced.matches)total.animate([{scale:1},{scale:1.15,offset:.35},{scale:1}],{duration:260})
   total.textContent=points
  }
  find('[data-do="undo"]').disabled=!undo.length
  find('[data-do="clear"]').disabled=!slots.some(Boolean)
  for(const [s,el] of spots.entries()){
   const c=slots[s],step=steps[s]
   el.setAttribute('aria-pressed',s===selected)
   el.classList.toggle('labEmpty',!c)
   el.setAttribute('aria-label',label(s)+(c?', '+c.name+', '+scoreFormula(step):', empty'))
   const depth=stackSize(row[s])
   el.classList.toggle('labStack',depth>1||growth(row[s])>0||consumed(row[s])>0)
   el.classList.toggle('stackTarget',pending===chef&&depth>0)
   const tag=depth>1?depth+'':step.echo?'×2':step.add&&!step.sources.length?'+'+step.add:''
   const key=row[s]+'/'+step.points+'/'+tag
   if(el.dataset.key!==key){
    el.dataset.key=key
    el.dataset.art=c?baseId(c.id):''
    el.innerHTML=c?tile(c,step.points)+(tag?'<i class="scoreOwn">'+tag+'</i>':''):icon('M4 12h16M12 4v16')
   }
  }
  team.querySelectorAll('.scoreEdge').forEach(el=>el.remove())
  team.insertAdjacentHTML('beforeend',scoreEdges(steps,slots))
  for(const el of choices){
   const id=Number(el.dataset.draw),left=leftOf(id),c=cards[id]
   el.disabled=!left
   el.setAttribute('aria-pressed',pending===id)
   el.setAttribute('aria-label',c.name+', '+c.stars+' stars, '+left+' left')
  }
  const s=selected??recent,c=slots[s],step=steps[s]
  let title,detail='',buttons=''
  if(pending!=null){
   title='Where should '+short(cards[pending])+' go?'
   detail=pending===chef&&row.some(stackSize)?'Tap a Chef to stack or another spot to place.':'Tap a teammate to replace.'
   buttons=tool('cancel','Cancel','Cancel replacement')
  }else if(c){
   title=short(c)+' · '+scoreFormula(step)
   detail=scoreReason(step,steps,slots)
   if(selected!==null){
    if(stackSize(c.id)||baseId(c.id)===LAWN){
     const chefMode=!!stackSize(c.id)
     const count=chefMode?stackSize(c.id):growth(c.id)
     detail=chefMode?'Pancake Stack · '+count+' of '+cards[chef].count:'Cards tucked · '+count
     buttons+=tool('less','−',chefMode?'Unstack Chef':'Remove tuck',count<=(chefMode?1:0))+
      tool('more','+',chefMode?'Stack Chef':'Tuck a card',!spare(row)||chefMode&&!leftOf(chef))
    }else if(baseId(c.id)===YOGA){
     detail='All Yogas · +3★ each if unchanged'
     buttons+=tool('hold','Hold','Hold all Yoga poses',false,c.id===stillId)
    }else if(detail==='Printed stars')detail='Tap a spot to move or a card to replace.'
    buttons+=tool('remove',icon('M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'),'Remove '+c.name)
   }else if(stackSize(c.id))detail='Drop another Chef here to stack.'
   else if(baseId(c.id)===LAWN)detail='Drop a card here to tuck it for +1★.'
   else if(c.id===DINER)detail='No adjacent cards when played.'
   else if(baseId(c.id)===YOGA)detail='Tap Yoga to try holding the pose.'
   else if(detail==='Printed stars')detail='Tap a teammate to move or replace.'
  }else{
   title=selected!==null?'Choose a card for this spot':row.includes(null)?'Tap a card to add it':'Try another combination'
   detail=selected!==null?'Or tap a teammate to move here.':'Drag to place, swap or return to the deck.'
  }
  find('[role="status"]').innerHTML='<strong>'+title+'</strong><small>'+detail+'</small>'
  const focused=tools.contains(document.activeElement)&&document.activeElement.dataset.do
  tools.innerHTML=buttons
  if(focused)(tools.querySelector('[data-do="'+focused+'"]:enabled')||spots[s]||find('[data-do="back"]')).focus({preventScroll:true})
 }
 function reset(){selected=pending=recent=null}
 function change(cmd,s,value,from){
  const saved=cmd==='undo'?undo.pop():null
  const next=saved?.row??exploreMove(row,cmd,s,value,tucks)
  if(!saved&&next.every((id,k)=>id===row[k])){reset();render();return}
  const food=cmd==='draw'&&value===DINER&&consumed(next[s])?around(row,s):[]
  if(saved)tucks=saved.tucks
  else{
   undo.push({row,tucks})
   if(undo.length>100)undo.shift()
   tucks=next.map((id,i)=>{
    if(consumed(id)){
     // Keep every copy off the deck, even inside a second meal. Only
     // Lawn Care's own card joins the meal. Its tucks return to the deck.
     if(food.length&&i===s)return food.flatMap(k=>
      [...unwrap(row[k]),...(consumed(row[k])?tucks[k]:[])])
     if(cmd==='swap'&&(s===i||value===i))return tucks[i===s?value:s]
     return tucks[i]
    }
    if(!growth(id))return []
    if(growth(id)>growth(row[i]))return [...tucks[i],cmd==='tuck'?value:null]
    return tucks[i].slice(0,growth(id))
   })
  }
  const adjusting=['hold','more','less','tuck'].includes(cmd)
  const swapped=cmd==='swap'?spots[value].getBoundingClientRect():null
  const to=spots[s]?.getBoundingClientRect()
  const bites=reduced.matches?[]:food.map(i=>spots[i].querySelector('img'))
  row=next
  reset()
  if(adjusting)selected=s
  else if(row[s]!=null)recent=s
  render()
  if(!from||!to||reduced.matches)return
  function fly(el,a,b){
   if(!el||el.classList.contains('labEmpty'))return
   const x=a.left-b.left+(a.width-b.width)/2,y=a.top-b.top+(a.height-b.height)/2
   el.animate([{transform:'translate('+x+'px,'+y+'px) scale('+a.width/b.width+') rotate(-4deg)',zIndex:5},
    {transform:'none',zIndex:5}],{duration:240,easing:'cubic-bezier(.2,.75,.3,1)'})
  }
  // Draw the portraits from their original spots under the arriving Dining.
  // Keep the empty destinations tappable throughout.
  for(const [k,img] of bites.entries()){
   const source=spots[food[k]]
   const x=spots[s].offsetLeft-source.offsetLeft,y=spots[s].offsetTop-source.offsetTop
   img.className='mealCard'
   Object.assign(img.style,{left:source.offsetLeft+'px',top:source.offsetTop+'px',width:source.offsetWidth+'px',height:source.offsetHeight+'px'})
   team.append(img)
   const slide=img.animate([{transform:'none'},{transform:'translate('+x+'px,'+y+'px) scale(.9)',opacity:0}],
    {duration:285,delay:55,easing:'ease-in'})
   slide.onfinish=slide.oncancel=()=>img.remove()
  }
  fly(spots[s],from,to)
  if(cmd==='swap')fly(spots[value],to,swapped)
 }
 function place(origin,s,from){
  const drawn=origin.hasAttribute('data-draw')
  const tuck=drawn&&from&&baseId(row[s])===LAWN
  from??=origin.getBoundingClientRect()
  if(drawn)change(tuck?'tuck':'draw',s,Number(origin.dataset.draw),from)
  else change('swap',s,Number(origin.dataset.spot),from)
 }
 dlg.onclick=e=>{
  const el=e.target.closest('button')
  if(!el||el.disabled)return
  const {draw,spot,do:cmd}=el.dataset
  if(cmd==='back')return dlg.close()
  if(cmd==='cancel'){reset();render();return}
  if(cmd)return change(cmd,selected)
  if(draw!=null){
   const to=selected??(Number(draw)===chef&&row.some(stackSize)?-1:row.indexOf(null))
   if(to!==-1)return place(el,to)
   pending=pending===Number(draw)?null:Number(draw)
   recent=null
  }else if(spot!=null){
   const s=Number(spot)
   if(pending!=null)return place(find('[data-draw="'+pending+'"]'),s)
   if(selected!=null&&s!==selected){
    if(row[selected]!=null)return place(spots[selected],s)
    if(row[s]!=null)return place(el,selected)
   }
   selected=selected===s?null:s
   recent=null
  }
  render()
 }
 dlg.oncancel=e=>{
  if(selected!=null||pending!=null){e.preventDefault();reset();render()}
 }
 dlg.onclose=()=>{reset();render();back()}
 dragCards(dlg,place,s=>change('remove',s), (origin,s)=>{
  if(s==null)return ''
  const draw=origin.dataset.draw
  if(stackSize(row[s])&&(draw!=null?Number(draw)===chef:stackSize(row[origin.dataset.spot])))return 'Stack'
  if(draw!=null&&baseId(row[s])===LAWN)return 'Tuck +1★'
  if(Number(draw)===DINER){
   const meal=buffet(put(row,s,DINER),s)
   return meal&&spare(meal.row)<0?'Return cards to the deck first':cards[DINER].power+' · +'+2*(meal?.meal??0)+'★'
  }
  return ''
 })
 render()
 dlg.showModal()
 return dlg
}

function dragCards(dlg,place,remove,hint){
 const tray=dlg.querySelector('.labTray')
 const cue=document.createElement('div')
 cue.className='dropCue'
 cue.setAttribute('role','status')
 tray.append(cue)
 let drag
 function dropTarget(origin,e){
  const hit=document.elementFromPoint(e.clientX,e.clientY)
  return origin.hasAttribute('data-spot')&&tray.contains(hit)?tray:hit?.closest('[data-spot]')
 }
 function finish(e){
  if(!drag||drag.id!==e.pointerId)return
  const {origin,ghost,target}=drag
  drag=null
  if(!ghost)return
  const from=ghost.getBoundingClientRect()
  ghost.remove()
  tray.classList.remove('returnHere')
  cue.textContent=''
  target?.classList.remove('dropHere')
  if(e.type!=='pointerup')return
  const drop=dropTarget(origin,e)
  if(drop===tray)return remove(Number(origin.dataset.spot))
  if(drop&&drop!==origin)place(origin,Number(drop.dataset.spot),from)
 }
 dlg.onpointerdown=e=>{
  const origin=e.target.closest('.labCard:not(.labEmpty):enabled')
  if(!origin||!e.isPrimary||e.button!==0)return
  drag={id:e.pointerId,origin,x:e.clientX,y:e.clientY}
 }
 // A fast card drag must not start an inertial scroll. Chromium otherwise
 // consumes the next tap to stop it, even when the grid did not move.
 dlg.addEventListener('touchmove',e=>{
  if(drag?.ghost&&e.cancelable)e.preventDefault()
 },{passive:false})
 dlg.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const {origin,x,y}=drag
  if(!drag.ghost){
   if(Math.hypot(e.clientX-x,e.clientY-y)<8)return
   dlg.setPointerCapture(e.pointerId)
   const ghost=origin.cloneNode(true)
   ghost.removeAttribute('data-spot')
   if(ghost.dataset.draw)ghost.dataset.art=ghost.dataset.draw
   ghost.removeAttribute('data-draw')
   ghost.classList.add('labGhost')
   ghost.setAttribute('aria-hidden','true')
   ghost.tabIndex=-1
   dlg.append(ghost)
   drag.ghost=ghost
   if(origin.hasAttribute('data-spot'))cue.textContent='Return to deck'
  }
  drag.ghost.style.left=e.clientX+'px'
  drag.ghost.style.top=e.clientY+'px'
  const target=dropTarget(origin,e)
  if(target!==drag.target){
   drag.target?.classList.remove('dropHere')
   drag.target=target
   tray.classList.toggle('returnHere',target===tray)
   cue.textContent=target&&target!==origin&&target!==tray?hint(origin,Number(target.dataset.spot)):''
   if(!cue.textContent&&origin.hasAttribute('data-spot'))cue.textContent='Return to deck'
   target?.classList.add('dropHere')
  }
 }
 dlg.onpointerup=dlg.onpointercancel=finish
 dlg.addEventListener('close',()=>{if(drag)finish({pointerId:drag.id})})
 // Touch implicitly captures the card first. Its release bubbles when the
 // dialog takes over, while the finger is still moving.
 dlg.onlostpointercapture=e=>{if(e.target===dlg)finish(e)}
}
