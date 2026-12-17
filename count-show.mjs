import {countSteps,bonusReason,doubleReason} from './score-count.mjs?v=30.2'
import {dreamArt} from './dream-face.mjs?v=30.2'
import {baseId} from './lineup-cards.mjs?v=30.2'

// A read-only performance of a finished match. No decisions or power triggers.
export function showCount(v,who,sound,onFinish){
 if(document.querySelector('.scoreShow'))return
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const dialog=document.createElement('dialog')
 const group=v.players.map((_,i)=>(i+1)%v.players.length)
 dialog.className='scoreShow'
 dialog.autofocus=true
 dialog.setAttribute('aria-label','Final count')
 dialog.innerHTML=`
  <div class="countTools"><b>Final count</b>
   <button class="countPause" aria-label="Pause count"></button><button class="countSpeed"></button><button class="countSkip">Skip to results ›</button>
  </div>
  <div class="countHead"><div class="countTitle"><small></small><h2></h2></div><div class="countTotal"><strong>0</strong> ★</div></div>
  <div class="countMat"></div>
  <div class="countRead" role="status"><b></b><div></div></div>
  <div class="countTeams">${group.map(i=>'<div><span>'+who(i)+'</span><b>–</b></div>').join('')}</div>`
 const el=s=>dialog.querySelector(s),mat=el('.countMat'),number=el('.countHead strong')
 const seats=[...el('.countTeams').children],speed=el('.countSpeed')
 let fast=v.pace==='Fast',ended=false,timer,resolveWait
 const pace=()=>{speed.textContent=fast?'2×':'1×';speed.setAttribute('aria-label',fast?'Return to normal speed':'Double counting speed')}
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
 pace()
 speed.onclick=()=>{
  if(!paused){
   clearTimeout(timer)
   remaining=Math.max(0,remaining-(performance.now()-started)*(fast?2:1))
  }
  fast=!fast
  pace()
  if(!paused)schedule()
 }
 const pause=el('.countPause')
 let paused=false,remaining=0,started=0
 function schedule(){
  started=performance.now()
  timer=setTimeout(resolveWait,remaining/(fast?2:1))
 }
 function pauseLabel(){
  pause.title=paused?'Resume count':'Pause count'
  pause.setAttribute('aria-label',pause.title)
  pause.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="'+(paused?'M3 1L15 8 3 15Z':'M3 2H7V14H3ZM9 2H13V14H9Z')+'"/></svg>'
 }
 pauseLabel()
 pause.onclick=()=>{
  if(!paused){
   clearTimeout(timer)
   remaining=Math.max(0,remaining-(performance.now()-started)*(fast?2:1))
   sound?.stopCount()
  }else schedule()
  paused=!paused
  pauseLabel()
 }
 const wait=ms=>new Promise(resolve=>{
  resolveWait=resolve
  remaining=ms
  if(!paused)schedule()
 })
 function finish(){
  if(ended)return
  ended=true
  clearTimeout(timer)
  resolveWait?.()
  sound?.stopCount()
  dialog.close()
  dialog.remove()
  onFinish()
 }
 el('.countSkip').onclick=finish
 dialog.oncancel=e=>{e.preventDefault();finish()}
 document.body.append(dialog)
 dialog.showModal()
 const pulse=(node,scale=1.15)=>{
  if(!reduce)node.animate([{transform:'scale(1)'},{transform:'scale('+scale+')',offset:.35},{transform:'scale(1)'}],{duration:fast?155:270,easing:'ease-out'})
 }
 function say(title,math){
  el('.countRead b').textContent=title
  el('.countRead div').innerHTML=math
 }
 function bank(tile,total,points){
  number.textContent=total
  if(points===0||reduce)return
  pulse(number,points>=5?1.36:1.18)
  const a=tile.getBoundingClientRect(),b=number.getBoundingClientRect()
  const chip=document.createElement('span')
  chip.className='countFly'
  chip.textContent='+'+points
  const rect=dialog.getBoundingClientRect()
  chip.style.left=a.x+a.width/2-rect.x+'px'
  chip.style.top=a.y+a.height/2-rect.y+'px'
  dialog.append(chip)
  const x=b.x+b.width/2-a.x-a.width/2,y=b.y+b.height/2-a.y-a.height/2
  chip.animate([{transform:'scale(.7)'},{transform:'translateY(-12px) scale(1.1)',offset:.3},
   {transform:'translate('+x+'px,'+y+'px) scale(.65)',opacity:0}],{duration:fast?200:365,easing:'ease-in'}).onfinish=()=>chip.remove()
 }
 async function play(){
  for(const [seat,i] of group.entries()){
   const slots=v.players[i].slots
   const steps=countSteps(slots)
   let sum=0
   number.textContent=0
   el('.countTitle small').textContent='Team '+(seat+1)+' of '+group.length
   dialog.classList.remove('teamTallied')
   el('.countHead h2').textContent=i?who(i)+'’s team':'Your team'
   seats[seat].className='countNow'
   mat.innerHTML=slots.map(c=>`<div class="countTile"><img alt="${c.name}" src="${dreamArt(c.id)}">
    <span>${c.height>1?c.height+' Chefs':c.name.slice(0,-4)}</span><b>${c.stars} ★</b></div>`).join('')
   say('Six cards · One team','Count the stars')
   await wait(520)
   if(ended)return
   const tiles=[...mat.children]
   const lights=(ids,chip='')=>tiles.forEach((t,k)=>{
    t.classList.toggle('countLink',ids.includes(k))
    if(ids.includes(k)&&chip)t.dataset.plus=chip
    else delete t.dataset.plus
   })
   for(const step of steps){
    const {slot,base,add,double,sources,boosters,points}=step
    const card=slots[slot],tile=tiles[slot],badge=tile.querySelector('b')
    tile.classList.add('countActive')
    let math=String(base)
    say(card.name,math+' ★')
    if(!fast)sound?.countCard(baseId(card.id))
    sound?.play('count'+slot)
    await wait(add||double?385:460)
    if(ended)return
    if(add){
     lights(sources,sources.length?'+'+(add/sources.length):'')
     math+=' + '+add
     badge.textContent=(base+add)+' ★'
     pulse(badge)
     const why=bonusReason(step)
     say(card.name+' · '+why,math+' = <em>'+(base+add)+' ★</em>')
     sound?.play('countBonus')
     await wait(900)
     if(ended)return
    }
    if(double){
     lights(boosters)
     const why=doubleReason(step,slots)
     badge.textContent=points+' ★'
     tile.classList.add('countX')
     pulse(badge,1.4)
     say(card.name+' · '+why,(add?'('+math+')':math)+' <em>× 2</em> = '+points+' ★')
     sound?.play('countDouble')
     await wait(960)
     if(ended)return
    }
    sum+=points
    bank(tile,sum,points)
    seats[seat].querySelector('b').textContent=sum
    await wait(290)
    if(ended)return
    lights([])
    tile.className='countTile counted'
   }
   seats[seat].className='countDone'
   dialog.classList.add('teamTallied')
   sound?.play('countBank')
   say(i?who(i)+'’s total':'Your total',steps.map(s=>s.points).join(' + ')+' = <em>'+sum+' ★</em>')
   pulse(el('.countTotal'))
   await wait(1060)
   if(ended)return
  }
  finish()
 }
 play().catch(error=>{console.error(error);finish()})
}
