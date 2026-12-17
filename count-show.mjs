import {countSteps} from './score-count.mjs?v=28'
import {dreamArt} from './dream-face.mjs?v=28'
import {baseId} from './lineup-cards.mjs?v=28'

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
   <button class="countSpeed"></button><button class="countSkip">Skip to results ›</button>
  </div>
  <div class="countHead"><h2></h2><div><strong>0</strong> ★</div></div>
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
 speed.onclick=()=>{fast=!fast;pace()}
 const wait=ms=>new Promise(resolve=>{
  resolveWait=resolve
  timer=setTimeout(resolve,ms/(fast?2:1))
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
   el('.countHead h2').textContent=i?who(i)+'’s team':'Your team'
   seats[seat].className='countNow'
   mat.innerHTML=slots.map(c=>`<div class="countTile"><img alt="${c.name}" src="${dreamArt(c.id)}">
    <span>${c.height>1?c.height+' Chefs':c.name.slice(0,-4)}</span><b>${c.stars} ★</b></div>`).join('')
   say('Six spots locked in','Printed stars first')
   await wait(520)
   if(ended)return
   const tiles=[...mat.children]
   const lights=ids=>tiles.forEach((t,k)=>t.classList.toggle('countLink',ids.includes(k)))
   for(const {slot,base,add,double,sources,boosters,points} of steps){
    const card=slots[slot],tile=tiles[slot],badge=tile.querySelector('b')
    tile.classList.add('countActive')
    let math=String(base)
    say(card.name,math+' ★')
    sound?.countCard(baseId(card.id))
    sound?.play('count'+slot)
    await wait(add||double?385:460)
    if(ended)return
    if(add){
     lights(sources)
     math+=' + '+add
     badge.textContent=(base+add)+' ★'
     pulse(badge)
     const why=card.height>1?(card.height-1)+' extra Chef'+(card.height>2?'s':''):sources.length+' matching neighbor'+(sources.length===1?'':'s')
     say(card.name+' · '+why,math+' = <em>'+(base+add)+' ★</em>')
     sound?.play('countBonus')
     await wait(510)
     if(ended)return
    }
    if(double){
     lights(boosters)
     const names=[...new Set(boosters.map(s=>slots[s].name.slice(0,-4)))].join(' + ')
     badge.textContent=points+' ★'
     tile.classList.add('countX')
     pulse(badge,1.4)
     say(card.name+' · '+names,(add?'('+math+')':math)+' <em>× 2</em> = '+points+' ★')
     sound?.play('countDouble')
     await wait(660)
     if(ended)return
    }
    sum+=points
    bank(tile,sum,points)
    seats[seat].querySelector('b').textContent=sum
    await wait(350)
    if(ended)return
    lights([])
    tile.className='countTile counted'
   }
   seats[seat].className='countDone'
   sound?.play('countBank')
   say(i?who(i)+'’s total':'Your total',steps.map(s=>s.points).join(' + ')+' = <em>'+sum+' ★</em>')
   pulse(el('.countHead div'))
   await wait(1060)
   if(ended)return
  }
  finish()
 }
 play().catch(error=>{console.error(error);finish()})
}
