import {countSteps,countFrames,bonusReason,scoreFormula,scoreReason} from './score-count.mjs?v=43'
import {dreamArt} from './dream-face.mjs?v=54'
import {baseId} from './lineup-cards.mjs?v=43'

// Play only after all final swaps are committed. This viewer never advances the game.
export function showCount(v,who,sound,onFinish){
 if(!v.winners?.length||document.querySelector('.scoreShow'))return
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 // Online tables share one order (countOrder). Solo play counts you last.
 const order=v.countOrder??v.players.map((_,k)=>(k+1)%v.players.length)
 const teams=order.map(i=>{
  const slots=v.players[i].slots
  const steps=countSteps(slots),frames=countFrames(steps)
  return {i,slots,steps,frames,total:frames.at(-1).total,name:who(i),title:i?who(i)+'’s team':'Your team'}
 })
 const dialog=document.createElement('dialog')
 dialog.className='scoreShow'
 dialog.autofocus=true
 dialog.setAttribute('aria-label','Final count')
 dialog.setAttribute('aria-describedby','countHelp')
 dialog.innerHTML=`
  <div class="countTools"><b>Final count</b>
   <button class="countPause"></button><button class="countSpeed"></button>
   <button class="countSkip" aria-label="Skip to results">Results ›</button>
  </div>
  <div class="countHead">
   <div class="countTitle"><small></small><h2></h2></div>
   <div class="countTotal"><strong>0</strong> ★</div>
  </div>
  <div class="countMat" role="group" aria-label="Inspect a card score">
   ${teams[0].slots.map(()=>'<button class="countTile"><img alt=""><span></span><b></b></button>').join('')}
  </div>
  <div class="countTrack" aria-hidden="true">${teams[0].slots.map(()=>'<i></i>').join('')}</div>
  <div class="countRead" role="status" aria-atomic="true"><b></b><div></div><small></small></div>
  <div class="countTeams" role="group" aria-label="Replay a team">
   ${teams.map(()=>'<button><span></span><b>–</b></button>').join('')}
  </div>
  <div id="countHelp">Tap a card for the math or a team to replay.</div>`
 const el=s=>dialog.querySelector(s),number=el('.countHead strong')
 const tiles=[...el('.countMat').children],seats=[...el('.countTeams').children]
 const marks=[...el('.countTrack').children]
 seats.forEach((seat,k)=>{
  seat.querySelector('span').textContent=teams[k].name
  seat.title=teams[k].title
 })
 const pause=el('.countPause'),speed=el('.countSpeed')
 let team=0,frame=0,loaded=-1,fast=v.pace==='Fast',paused=false,ended=false
 let timer,remaining=0,started=0
 const toggle=document.getElementById('sound')
 if(toggle){
  const mute=document.createElement('button')
  mute.className='countMute'
  const sync=()=>{
   mute.innerHTML=toggle.innerHTML
   mute.title=toggle.title
   mute.setAttribute('aria-label',toggle.title)
  }
  mute.onclick=()=>{toggle.click();sync()}
  sync()
  speed.before(mute)
 }
 function controls(){
  speed.textContent=fast?'2×':'1×'
  speed.title=fast?'Return to normal speed':'Double counting speed'
  speed.setAttribute('aria-label',speed.title)
  pause.title=paused?'Resume count':'Pause count'
  pause.setAttribute('aria-label',pause.title)
  pause.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="'+(paused?'M3 1L15 8 3 15Z':'M3 2H7V14H3ZM9 2H13V14H9Z')+'"/></svg>'+(paused?'Resume':'Pause')
  dialog.classList.toggle('countPaused',paused)
 }
 function finish(celebrate=false){
  if(ended)return
  ended=true
  clearTimeout(timer)
  sound?.stopCount()
  dialog.close()
  dialog.remove()
  onFinish()
  if(celebrate&&!reduce)celebrateResults()
 }
 function schedule(){
  if(paused||ended)return
  started=performance.now()
  timer=setTimeout(()=>{
   if(++frame===teams[team].frames.length){
    if(++team===teams.length){finish(true);return}
    frame=0
   }
   show()
  },remaining/(fast?2:1))
 }
 function hold(){
  clearTimeout(timer)
  if(!paused)remaining=Math.max(0,remaining-(performance.now()-started)*(fast?2:1))
 }
 speed.onclick=()=>{
  hold()
  fast=!fast
  controls()
  schedule()
 }
 pause.onclick=()=>{
  hold()
  paused=!paused
  if(paused)sound?.stopCount()
  controls()
  schedule()
 }
 el('.countSkip').onclick=()=>finish()
 dialog.oncancel=e=>{e.preventDefault();finish()}

 function pulse(node,scale=1.15){
  if(!reduce)node.animate([{transform:'scale(1)'},{transform:'scale('+scale+')',offset:.35},{transform:'scale(1)'}],{duration:fast?155:270,easing:'ease-out'})
 }
 // Walk through each bonus before sending the finished card's stars to the total.
 function gather(indices,target,label){
  if(reduce||paused)return
  indices.forEach((source,k)=>fly(tiles[source],target,label,390,k*65))
 }
 function bank(tile,points){
  if(!points||reduce)return
  pulse(number,points>=5?1.2:1.12)
  fly(tile,number,'+'+points,280)
 }
 function fly(tile,target,text,ms,delay=0){
  const a=tile.getBoundingClientRect(),b=target.getBoundingClientRect()
  const chip=document.createElement('span')
  chip.className='countFly'
  chip.setAttribute('aria-hidden','true')
  chip.textContent=text
  const rect=dialog.getBoundingClientRect()
  chip.style.left=a.x+a.width/2-rect.x+dialog.scrollLeft+'px'
  chip.style.top=a.y+a.height/2-rect.y+dialog.scrollTop+'px'
  dialog.append(chip)
  const x=b.x+b.width/2-a.x-a.width/2,y=b.y+b.height/2-a.y-a.height/2
  chip.animate([{transform:'scale(.7)',opacity:0},{transform:'translateY(-12px) scale(1)',opacity:1,offset:.27},
   {transform:'translate('+x+'px,'+y+'px) scale(.65)',opacity:0}],{duration:ms/(fast?2:1),delay:delay/(fast?2:1),easing:'ease-in',fill:'backwards'}).onfinish=()=>chip.remove()
 }
 function say(label,math,why=''){
  el('.countRead b').textContent=label
  el('.countRead div').textContent=math
  el('.countRead small').textContent=why
 }
 function show(){
  const t=teams[team],{slots,steps,frames}=t
  const {phase,slot,ms,total}=frames[frame]
  const step=steps[slot],done=phase==='total'
  const doubled=step?.double&&(phase==='double'||phase==='bank')
  const added=step?.add&&phase!=='base'
  remaining=ms
  dialog.dataset.stage=phase
  marks.forEach((mark,k)=>mark.className=done||k<slot||k===slot&&phase==='bank'?'earned':k===slot?'current':'')
  if(loaded!==team){
   loaded=team
   el('.countHead h2').textContent=t.title
   tiles.forEach((tile,k)=>{
    const c=slots[k]
    tile.querySelector('img').src=dreamArt(c.id)
    if(!reduce&&!paused){
     const rate=fast?2:1
     tile.animate([{translate:'0 12px',opacity:0,rotate:'-3deg'},{translate:'0 0',opacity:1,rotate:'0deg'}],
      {duration:270/rate,delay:k*39/rate,fill:'backwards',easing:'ease-out'})
    }
    tile.querySelector('span').textContent=c.height>1?c.height+' Chefs':c.name.slice(0,-4)
   })
  }
  dialog.classList.toggle('teamTallied',done)
  el('.countTitle small').textContent='Team '+(team+1)+' of '+teams.length+(slot>=0?' · Card '+(slot+1)+'/6':'')
  number.textContent=total
  seats.forEach((seat,k)=>{
   seat.className=k===team?'countNow':k<team?'countDone':''
   const score=k===team?total:k<team?teams[k].total:null
   seat.querySelector('b').textContent=score??'–'
   seat.setAttribute('aria-label','Replay '+teams[k].title+(score!=null?', '+score+' stars':''))
  })
  tiles.forEach((tile,k)=>{
   const s=steps[k],active=k===slot
   const counted=done||k<slot
   // A second eligible multiplier never doubles the score again.
   const boost=doubled&&step.boosters[0]===k
   const source=added&&(!doubled||paused)&&step.sources.includes(k)
   tile.className='countTile'+(active?' countActive':'')+(counted?' counted':'')+(source||boost?' countLink':'')+(active&&doubled?' countX':'')
   if(source)tile.dataset.plus='+'+step.add/step.sources.length
   else delete tile.dataset.plus
   tile.classList.toggle('countBooster',!!boost)
   const points=counted||active&&doubled?s.points:s.base+(active&&added?s.add:0)
   tile.querySelector('b').textContent=points+' ★'
   tile.setAttribute('aria-label','Inspect '+tile.querySelector('span').textContent+', '+points+' stars')
  })
  if(done){
   const best=Math.max(...teams.slice(0,team).map(other=>other.total))
   const standing=team===0?'':total>best?'New leader':total===best?'Tied for first':(best-total)+' ★ behind the lead'
   say(t.i?t.name+'’s total':'Your total',steps.map(s=>s.points).join(' + ')+' = '+total+' ★',standing)
   sound?.play('countBank')
   pulse(el('.countTotal'))
  }else if(step){
   const card=slots[slot],badge=tiles[slot].querySelector('b')
   const label=card.height>1?card.height+' Chefs':card.name
   const math=doubled||phase==='bank'?scoreFormula(step):added?step.base+' + '+step.add+' = '+(step.base+step.add)+' ★':step.base+' ★'
   const explain=phase==='bank'||doubled||(!step.add&&!step.double)
   say(label,math,explain?scoreReason(step,steps,slots):added?bonusReason(step):'Printed stars')
   if(!paused){
    if(phase==='base'){
     if(!fast)sound?.countCard(baseId(card.id))
     sound?.play('count'+slot)
    }else if(phase==='bank')bank(tiles[slot],step.points)
    else{
     if(doubled)gather(step.boosters.slice(0,1),badge,'×2')
     else if(step.sources.length)gather(step.sources,badge,'+'+step.add/step.sources.length)
     pulse(badge,doubled?1.3:1.14)
     sound?.play(doubled?'countDouble':'countBonus')
    }
   }
  }else{
   const leader=team?Math.max(...teams.slice(0,team).map(other=>other.total)):null
   say('Six cards',leader===null?'Count the stars':(leader+1)+' ★ to lead','Add bonuses, then double once.')
  }
  schedule()
 }
 function seek(k,slot){
  clearTimeout(timer)
  sound?.stopCount()
  dialog.querySelectorAll('.countFly').forEach(chip=>chip.remove())
  team=k
  paused=slot!=null
  frame=paused?teams[k].frames.findIndex(f=>f.slot===slot&&f.phase==='bank'):0
  controls()
  show()
  sound?.play(paused?'count'+slot:'pickup')
 }
 tiles.forEach((tile,k)=>tile.onclick=()=>seek(team,k))
 seats.forEach((seat,k)=>seat.onclick=()=>seek(k))
 dialog.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault()
  const {slot,phase}=teams[team].frames[frame]
  const start=phase==='total'?6:phase==='intro'?0:slot
  const delta=e.key==='ArrowRight'?(phase==='intro'||phase==='total'?0:1):-1
  const next=Math.max(0,Math.min(teams.length*6-1,team*6+start+delta))
  seek(Math.floor(next/6),next%6)
  tiles[next%6].focus({preventScroll:true})
 }
 document.body.append(dialog)
 dialog.showModal()
 controls()
 show()
}


// A short burst from the winning row. The skip button goes straight to the
// scores, and no extra nodes survive a replay, reduced-motion visit or new game.
function celebrateResults(){
 const target=document.querySelector('.matchFinal .victor .finalCup')
 if(!target)return
 const rect=target.getBoundingClientRect()
 for(let k=0;k<20;k++){
  const piece=document.createElement('i')
  piece.className='finalRibbon'
  piece.setAttribute('aria-hidden','true')
  piece.style.left=rect.left+rect.width/2+'px'
  piece.style.top=rect.top+'px'
  document.body.append(piece)
  const angle=Math.PI*(.06+.88*k/19)
  const radius=65+37*(k%4),x=radius*Math.cos(angle),y=-radius*Math.sin(angle)
  piece.animate([
   {transform:'scale(.25)'},
   {transform:'translate('+x+'px,'+y+'px) rotate('+(k*61)+'deg)',offset:.43,opacity:1},
   {transform:'translate('+x*1.5+'px,'+(y+135)+'px) rotate('+(k*61+180)+'deg)',opacity:0}
  ],{duration:785+k%5*65,easing:'ease-out'}).onfinish=()=>piece.remove()
 }
}
