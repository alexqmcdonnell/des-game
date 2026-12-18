import {cards,getCard,baseId,stackSize,pancakeId,LAWN,lawnId,growth,YOGA,stillId,score} from './lineup-cards.mjs?v=83'
import {dreamArt} from './dream-face.mjs?v=83'
import {countSteps,scoreFormula,scoreReason} from './score-count.mjs?v=55'
import {scoreEdges} from './final.mjs?v=84'

const blank=()=>Array(6).fill(null)
const deckSize=cards.reduce((n,c)=>n+c.count,0)
const chef=13
const short=c=>c.name.replace(/ Des$/,'')
const label=s=>['Top left','Top middle','Top right','Bottom left','Bottom middle','Bottom right'][s]
const icon=path=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>'

// Tucks are anonymous in Explore. Leave enough physical cards to draw the
// remaining team. A single Final Optimization choice applies to every Yoga.
function spare(row){
 return deckSize-row.reduce((sum,id)=>sum+Math.max(1,stackSize(id))+growth(id),0)
}
function remaining(row,id){
 return cards[id].count-row.reduce((n,c)=>n+(baseId(c)===id?stackSize(c)||1:0),0)
}
export function exploreMove(row,action,s,value){
 const next=row.slice(),id=row[s]
 if(action==='clear')return blank()
 if(action==='draw'){
  if(!cards[value]||!remaining(row,value))return row
  next[s]=value===YOGA&&row.includes(stillId)?stillId:value
 }else if(action==='swap'){
  next[s]=row[value]
  next[value]=id
 }else if(action==='remove')next[s]=null
 else if(action==='hold'&&baseId(id)===YOGA){
  return row.map(c=>baseId(c)===YOGA?(id===stillId?YOGA:stillId):c)
 }else if(action==='more'||action==='less'){
  const up=action==='more'
  if(up&&!spare(row))return row
  if(stackSize(id)){
   if(up?!remaining(row,chef):stackSize(id)===1)return row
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
 let row=blank(),selected=null,pending=null,recent=null
 function tool(cmd,text,description,disabled=false,active=null){
  return '<button data-do="'+cmd+'" aria-label="'+description+'"'+(disabled?' disabled':'')+
   (active==null?'':' aria-pressed="'+active+'"')+'>'+text+'</button>'
 }
 function render(){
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
   const tag=step.echo?'×2':step.add&&!step.sources.length?'+'+step.add:''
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
   const id=Number(el.dataset.draw),left=remaining(row,id),c=cards[id]
   el.disabled=!left
   el.setAttribute('aria-pressed',pending===id)
   el.setAttribute('aria-label',c.name+', '+c.stars+' stars, '+left+' left')
  }
  const s=selected??recent,c=slots[s],step=steps[s]
  let title,detail='',buttons=''
  if(pending!=null){
   title='Where should '+short(cards[pending])+' go?'
   detail='Tap a teammate to replace.'
   buttons=tool('cancel','Cancel','Cancel replacement')
  }else if(c){
   title=short(c)+' · '+scoreFormula(step)
   detail=scoreReason(step,steps,slots)
   if(selected!==null){
    if(stackSize(c.id)||baseId(c.id)===LAWN){
     const chefMode=!!stackSize(c.id)
     const count=chefMode?stackSize(c.id):growth(c.id)
     detail=chefMode?'Chef stack · '+count:'Cards tucked · '+count
     buttons+=tool('less','−',chefMode?'Unstack Chef':'Remove tuck',count<=(chefMode?1:0))+
      tool('more','+',chefMode?'Stack Chef':'Tuck a card',!spare(row)||chefMode&&!remaining(row,chef))
    }else if(baseId(c.id)===YOGA){
     detail='All Yogas · +3★ each if unchanged'
     buttons+=tool('hold','Hold','Hold all Yoga poses',false,c.id===stillId)
    }else if(detail==='Printed stars')detail='Tap a spot to move or a card to replace.'
    buttons+=tool('remove',icon('M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'),'Remove '+c.name)
   }else if(cardNeedsSetup(c))detail='Tap '+short(c)+' on your team to adjust.'
   else if(detail==='Printed stars')detail='Tap a teammate to move or replace.'
  }else{
   title=selected!==null?'Choose a card for this spot':row.includes(null)?'Tap a card to add it':'Try another combination'
   detail=selected!==null?'Or tap a teammate to move here.':'Drag to place or swap. Only scoring powers count.'
  }
  find('[role="status"]').innerHTML='<strong>'+title+'</strong><small>'+detail+'</small>'
  const focused=tools.contains(document.activeElement)&&document.activeElement.dataset.do
  tools.innerHTML=buttons
  if(focused)(tools.querySelector('[data-do="'+focused+'"]:enabled')||spots[s]||find('[data-do="back"]')).focus({preventScroll:true})
 }
 function cardNeedsSetup(c){return [chef,LAWN,YOGA].includes(baseId(c.id))}
 function reset(){selected=pending=recent=null}
 function change(cmd,s,value,from){
  const next=cmd==='undo'?undo.pop():exploreMove(row,cmd,s,value)
  if(!next||next.every((id,k)=>id===row[k])){reset();render();return}
  if(cmd!=='undo'){
   undo.push(row)
   if(undo.length>100)undo.shift()
  }
  const adjusting=['hold','more','less'].includes(cmd)
  const swapped=cmd==='swap'?spots[value].getBoundingClientRect():null
  const to=spots[s]?.getBoundingClientRect()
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
  fly(spots[s],from,to)
  if(cmd==='swap')fly(spots[value],to,swapped)
 }
 function place(origin,s,from=origin.getBoundingClientRect()){
  if(origin.hasAttribute('data-draw'))change('draw',s,Number(origin.dataset.draw),from)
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
   const to=selected??row.indexOf(null)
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
 dragCards(dlg,place)
 render()
 dlg.showModal()
 return dlg
}

function dragCards(dlg,place){
 let drag
 function finish(e){
  if(!drag||drag.id!==e.pointerId)return
  const {origin,ghost,target}=drag
  drag=null
  if(!ghost)return
  const from=ghost.getBoundingClientRect()
  ghost.remove()
  target?.classList.remove('dropHere')
  if(e.type==='pointerup'&&target&&target!==origin)place(origin,Number(target.dataset.spot),from)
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
   ghost.removeAttribute('data-draw')
   ghost.classList.add('labGhost')
   ghost.setAttribute('aria-hidden','true')
   ghost.tabIndex=-1
   dlg.append(ghost)
   drag.ghost=ghost
  }
  drag.ghost.style.left=e.clientX+'px'
  drag.ghost.style.top=e.clientY+'px'
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-spot]')
  if(target!==drag.target){
   drag.target?.classList.remove('dropHere')
   drag.target=target
   target?.classList.add('dropHere')
  }
 }
 dlg.onpointerup=dlg.onpointercancel=finish
 // Touch implicitly captures the card first. Its release bubbles when the
 // dialog takes over, while the finger is still moving.
 dlg.onlostpointercapture=e=>{if(e.target===dlg)finish(e)}
}
