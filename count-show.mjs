import {scoringPreview} from './scoring-preview.mjs'
import {countSteps,countFrames,bonusReason,scoreFormula,scoreReason} from './score-count.mjs?v=55'
import {dreamArt} from './dream-face.mjs?v=55'
import {baseId} from './lineup-cards.mjs?v=55'

// Play only after all final swaps are committed. This viewer never advances the game.
export function showCount(v,who,sound,onFinish){
 if(!v.winners?.length||document.querySelector('.scoreShow'))return
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 // Online tables share one order (countOrder). Solo play counts you last.
 const order=v.countOrder??v.players.map((_,k)=>(k+1)%v.players.length)
 const teams=order.map(i=>{
  const slots=v.players[i].slots
  const steps=countSteps(slots,v.rules),frames=countFrames(steps)
  return {i,slots,steps,frames,total:frames.at(-1).total,name:who(i),title:i?who(i)+'’s team':'Your team'}
 })
 const dialog=document.createElement('dialog')
 dialog.className='scoreShow'
 dialog.autofocus=true
 dialog.setAttribute('aria-label','Final count')
 dialog.innerHTML=`
  <div class="countHead countTools">
   <h2></h2>
   <div class="countTotal"><strong>0</strong> ★</div>
  </div>
  <div class="countMat" role="group" aria-label="Team cards">
   ${teams[0].slots.map(()=>'<div class="countTile" role="img"><img alt=""><span></span><b></b></div>').join('')}
  </div>
  <div class="countRead accessibleLabel" role="status" aria-atomic="true"><span class="accessibleLabel"></span><div></div><span class="accessibleLabel"></span></div>
  <div class="countTeams" role="list" aria-label="Team scores">
   ${teams.map(()=>'<div role="listitem"><span></span><b>–</b></div>').join('')}
  </div>`
 const el=s=>dialog.querySelector(s),number=el('.countHead strong')
 const tiles=[...el('.countMat').children],seats=[...el('.countTeams').children]
 seats.forEach((seat,k)=>{
  seat.querySelector('span').textContent=teams[k].name
 })
 let team=0,frame=0,loaded=-1,ended=false,timer
 const clearPreview=scoringPreview(dialog,'.countTile',el=>teams[team].slots[tiles.indexOf(el)])
 function finish(){
  if(ended)return
  ended=true
  clearTimeout(timer)
  sound?.stopCount()
  dialog.close()
  dialog.remove()
  onFinish()
 }
 function schedule(delay){
  if(ended)return
  timer=setTimeout(()=>{
   if(++frame===teams[team].frames.length){
    if(++team===teams.length){finish();return}
    frame=0
   }
   show()
  },delay)
 }
 dialog.oncancel=e=>{e.preventDefault();finish()}

 function pulse(node,scale=1.15){
  if(!reduce)node.animate([{transform:'scale(1)'},{transform:'scale('+scale+')',offset:.35},{transform:'scale(1)'}],{duration:270,easing:'ease-out'})
 }
 // Walk through each bonus before sending the finished card's stars to the total.
 function gather(indices,target,label){
  if(reduce)return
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
   {transform:'translate('+x+'px,'+y+'px) scale(.65)',opacity:0}],{duration:ms,delay,easing:'ease-in',fill:'backwards'}).onfinish=()=>chip.remove()
 }
 function say(label,math,why=''){
  el('.countRead span').textContent=label+' '
  el('.countRead div').textContent=math
  el('.countRead span:last-child').textContent=' '+why
 }
 function show(){
  const t=teams[team],{slots,steps,frames}=t
  const {phase,slot,ms,total}=frames[frame]
  const step=steps[slot],done=phase==='total'
  const doubled=step?.double&&(phase==='double'||phase==='bank')
  const added=step?.add&&phase!=='base'
  dialog.dataset.stage=phase
  if(loaded!==team){
   clearPreview()
   loaded=team
   el('.countHead h2').textContent=t.name
   if(team&&!reduce)el('.countHead').animate([{opacity:0},{opacity:1}],{duration:500,easing:'ease-in-out'})
   tiles.forEach((tile,k)=>{
    const c=slots[k]
    tile.querySelector('img').src=dreamArt(c.id)
    if(!reduce){
     tile.animate([{translate:'0 12px',opacity:0,rotate:'-3deg'},{translate:'0 0',opacity:1,rotate:'0deg'}],
      {duration:270,delay:k*39,fill:'backwards',easing:'ease-out'})
    }
    tile.querySelector('span').textContent=c.height>1?c.height+' Chefs':c.name.slice(0,-4)
   })
  }
  dialog.classList.toggle('teamTallied',done)
  number.textContent=total
  seats.forEach((seat,k)=>{
   seat.className=k===team?'countNow':k<team?'countDone':''
   const score=k===team?total:k<team?teams[k].total:null
   seat.querySelector('b').textContent=score??'–'
   seat.setAttribute('aria-current',String(k===team))
  })
  tiles.forEach((tile,k)=>{
   const s=steps[k],active=k===slot
   const counted=done||k<slot
   const boost=doubled&&(step.count>1?step.boosters.includes(k):step.boosters[0]===k)
   const source=added&&!doubled&&step.sources.includes(k)
   tile.className='countTile'+(active?' countActive':'')+(counted?' counted':'')+(source||boost?' countLink':'')+(active&&doubled?' countX':'')
   if(source)tile.dataset.plus='+'+step.add/step.sources.length
   else delete tile.dataset.plus
   tile.classList.toggle('countBooster',!!boost)
   const points=counted||active&&doubled?s.points:s.base+(active&&added?s.add:0)
   tile.querySelector('b').textContent=points+' ★'
   tile.setAttribute('aria-label',tile.querySelector('span').textContent+', '+points+' stars')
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
   if(phase==='base'){
    sound?.countCard(baseId(card.id))
    sound?.play('count'+slot)
   }else if(phase==='bank')bank(tiles[slot],step.points)
   else{
    if(doubled)gather(step.boosters.slice(0,step.count??1),badge,'×2')
    else if(step.sources.length)gather(step.sources,badge,'+'+step.add/step.sources.length)
    pulse(badge,doubled?1.3:1.14)
    sound?.play(doubled?'countDouble':'countBonus')
   }
  }else{
   const leader=team?Math.max(...teams.slice(0,team).map(other=>other.total)):null
   say(t.title,leader===null?'':(leader+1)+' ★ to lead')
  }
  // The leaderboard and cards are read-only. Only the clock advances the count.
  if(done&&!reduce&&team===teams.length-1){
   timer=setTimeout(()=>{dialog.classList.add('retiring');schedule(500)},ms-500)
  }else schedule(ms)
 }
 document.body.append(dialog)
 dialog.showModal()
 show()
 return finish
}

// Only the settled winner gets this beat. Keep the results timers behind it.
export function showWinner(v,winner,name,avatar,results){
 const slots=v.players[winner].slots
 const steps=countSteps(slots,v.rules)
 const dialog=document.createElement('dialog')
 dialog.className='winnerShow'
 dialog.setAttribute('aria-labelledby','winnerName winnerTotal')
 dialog.innerHTML=`<div class="winnerBurst" aria-hidden="true"></div>
  <div class="winnerIntro">${avatar}<h2 id="winnerName"></h2>
  <strong id="winnerTotal">${steps.reduce((sum,s)=>sum+s.points,0)} ★</strong></div>
  <div class="countMat">${slots.map((c,k)=>`<div class="countTile counted">
   <img alt="" src="${dreamArt(c.id)}"><span>${c.height>1?c.height+' Chefs':c.name.slice(0,-4)}</span>
   <b>${steps[k].points} ★</b></div>`).join('')}</div>`
 dialog.querySelector('h2').textContent=name==='You'?'You win!':name+' wins!'
 document.body.append(dialog)
 dialog.showModal()
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 if(!reduce){
  const burst=dialog.querySelector('.winnerBurst')
  for(let i=0;i<80;i++){
   const piece=document.createElement('i')
   const side=i%2?-1:1,reach=(i*37%73)+3,peak=15+i*17%60
   piece.style.left=side===1?'0':'100%'
   burst.append(piece)
   piece.animate(Array.from({length:21},(_,k)=>{
    const t=k/20,x=side*reach*t,y=55-peak*4*t*(1-t)+60*t*t
    return {transform:`translate(${x}vw,${y}dvh) rotate(${i*43+t*640}deg) rotateX(${t*1040}deg)`}
   }),{delay:i%7*43,duration:1820+i*61%1150,fill:'both'})
  }
 }
 let timer=setTimeout(leave,2800),leaving=false
 function close(){
  clearTimeout(timer)
  dialog.close()
  dialog.remove()
 }
 function leave(){
  if(leaving)return
  leaving=true
  clearTimeout(timer)
  results()
  if(reduce)return close()
  dialog.classList.add('winnerExit')
  timer=setTimeout(close,500)
 }
 dialog.oncancel=e=>{e.preventDefault();leave()}
 dialog.onclick=leave
 return close
}
