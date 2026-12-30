import {chatViewport} from './table-chat.mjs'
import {cards} from './lineup-cards.mjs'
// Only the resolved log event carries choices. Never infer a rival's
// lock from a poll, the order of the prompts or a bot's pending move.
const labels=['Harmony','Solo']
const tone=i=>i?'solo':'harmony'
const paths=[
 'M8 17V5l13-3v13M8 9l13-3M8 17a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0M21 15a3 2.5 0 1 1-6 0 3 2.5 0 1 1 6 0',
 'M11 5a5 5 0 1 1 8 6 5 5 0 0 1-8-6ZM10.5 8 2 19l3 3 11-8.5M13 4l7 7']
const icon=i=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[i]}"/></svg>`
const bars='<span class="riffBars" aria-label="Hidden pick">'+Array.from({length:21},(_,k)=>
 '<i style="--beat:'+k+';--amp:'+Math.round(7+22*Math.sin(k*Math.PI/20)**2)+'px"></i>').join('')+'</span>'
const outcomes=cards[22].condition.split(/ (?=Both Harmony:|Both Solo:|One Solo:)/).slice(1)
const pairIcon=i=>'<i class="'+tone(i)+'">'+icon(i)+'</i>'
const guide=rules=>[[0,0],[1,1],[0,1]].map(([a,b],k)=>{
 const [label,copy]=(k===0&&rules<55?'Both Harmony: Each draws 1 card.':outcomes[k]).split(': ')
 return `<div><span aria-hidden="true">${pairIcon(a)}${pairIcon(b)}</span><div><b>${label}:</b> ${copy}</div></div>`
}).join('')
export function riffStage({who,avatar,sound,submit,art,mountChat}){
 let panel,stage,controls,mode,resize
 const {viewport,bounds}=chatViewport()
 const timers=[]
 function close(){
  timers.splice(0).forEach(clearTimeout)
  if(!panel)return
  window.removeEventListener('resize',resize)
  viewport?.removeEventListener('resize',resize)
  viewport?.removeEventListener('scroll',resize)
  mountChat(null)
  panel.close()
  panel.remove()
  panel=mode=null
 }
 function open(pair,v){
  if(panel)return
  panel=document.createElement('dialog')
  panel.className='riffPanel'
  panel.tabIndex=-1;panel.autofocus=true
  panel.setAttribute('aria-label','Riff Off')
  panel.innerHTML=`<div class="riffHero"><img src="${art}" alt=""><img src="${art}" alt=""><strong>Riff<br>Off</strong></div>
   <div class="riffStage">${pair.map(i=>`<div><b>${avatar(i)}<span></span></b><div class="riffPick">${bars}</div></div>`).join('<em>VS</em>')}</div>
   <div class="riffControls" aria-live="polite"></div>
   <div class="riffChat"></div>`
  stage=panel.querySelector('.riffStage')
  stage.querySelectorAll('b > span:last-child').forEach((el,k)=>el.textContent=who(pair[k]))
  controls=panel.querySelector('.riffControls')
  panel.oncancel=e=>e.preventDefault()
  panel.onkeydown=e=>e.stopPropagation()
  document.body.append(panel)
  if(!v.spectating)mountChat(panel.lastElementChild)
  resize=()=>{
   const {top,bottom}=bounds()
   const height=Math.max(0,bottom-top)
   panel.style.setProperty('--room',height+'px')
   panel.style.top=top+'px'
   panel.classList.toggle('compact',height<500)
   panel.classList.toggle('keyboardUp',height<innerHeight-90)
   if(panel.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')panel.scrollTop=panel.scrollHeight
  }
  panel.addEventListener('focusin',resize)
  window.addEventListener('resize',resize)
  viewport?.addEventListener('resize',resize)
  viewport?.addEventListener('scroll',resize)
  resize()
  panel.showModal()
  panel.focus({preventScroll:true})
 }
 function sync(q,v,skip){
  if(q?.type!=='riff'||skip){close();return}
  const pair=[v.turn,q.i===v.turn?q.j:q.i]
  open(pair,v)
  const next=v.question?.type==='riff'?'pick':pair.includes(0)&&!v.spectating?'locked':'watch'
  if(next===mode)return
  mode=next
  controls.innerHTML=(mode==='pick'?
   `<div class="riffActions" role="group" aria-label="Choose secretly">${labels.map((name,i)=>`<button class="${tone(i)}">${icon(i)}${name}</button>`).join('')}</div>`:
   `<strong>${mode==='locked'?'You’re locked in':'Choosing in secret…'}</strong>`)+
   `<div class="riffGuide">${guide(v.rules)}</div>`
  controls.querySelectorAll('button').forEach((el,i)=>el.onclick=()=>submit(i))
 }
 function reveal(e,v,done){
  open([e.i,e.duet],v)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const later=(ms,fn)=>timers.push(setTimeout(fn,ms))
  const clash=e.riff==='steal',both=e.riff==='discard'
  const winner=e.solo?e.i:e.duet
  const picks=[+e.solo,clash?+!e.solo:+e.solo]
  mode='reveal'
  panel.classList.add('revealing')
  // Two waves meet on the downbeat. Neither wave encodes a choice.
  if(!reduced){
   for(const side of [-1,1]){
    const wave=document.createElement('div')
    wave.className='voiceWave'
    wave.setAttribute('aria-hidden','true')
    wave.innerHTML='<i></i>'.repeat(19)
    stage.append(wave)
    wave.animate([{transform:'translateX('+side*100+'%)',opacity:0},{opacity:1,offset:.35},{transform:'translateX(0)',opacity:0}],{duration:1520,easing:'ease-in-out'})
   }
  }
  controls.innerHTML='<div class="riffResult"><strong>Locked in</strong></div>'
  if(!reduced)[0,310,540].forEach(ms=>later(ms,()=>sound?.play('rally')))
  stage.querySelectorAll('.riffPick').forEach((el,k)=>later(reduced?0:740+430*k,()=>{
   const i=picks[k]
   el.classList.add(tone(i))
   el.innerHTML=icon(i)+labels[i]
   if(!reduced)sound?.play('play')
  }))
  later(reduced?0:1580,()=>{
   if(!reduced){
    stage.querySelectorAll('.riffPick').forEach((pick,k)=>{
     const inward=k?-1:1
     const hit=clash?(picks[k]?inward*7:-inward*5):both?-inward*9:inward*5
     const color=picks[k]?'#ff4349':'#a5d9ff'
     pick.animate([{transform:'none'},{transform:'translateX('+hit+'%) rotate('+(both?inward*6:0)+'deg)',boxShadow:'0 0 20px '+color,offset:.32},{transform:'none'}],{duration:both?420:640,easing:'ease-out'})
    })
    const vs=stage.querySelector('em')
    vs.textContent=clash?(picks[0]?'←':'→'):both?'×':'+'
    vs.animate([{scale:'.5'},{scale:'1.4',color:'white'},{scale:'1'}],{duration:500})
   }
   const title=clash?'Betrayal!':both?'Double Solo!':'Perfect harmony!'
   const effect=clash?who(winner)+(winner===0&&!v.spectating?' steal':' steals')+' 1 teammate':e.riff==='moves'?'1 free move each · Challenger first':both?outcomes[1].split(': ')[1]:'Each draws 1 card.'
   controls.innerHTML='<div class="riffResult pop"><strong>'+title+'</strong><span></span></div>'
   controls.querySelector('span').textContent=effect
   sound?.play(clash?'steal':both?'guessMiss':'win')
  })
  later(reduced?2000:3670,()=>{close();done()})
  return close
 }
 return {close,sync,reveal}
}
