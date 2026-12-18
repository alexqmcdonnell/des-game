import {throwGlyph} from './decisions.mjs?v=55'
import {dreamArt} from './dream-face.mjs?v=55'

const signs=['Rock','Paper','Scissors']
const moving=()=>!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches
const ease='cubic-bezier(.2,.75,.24,1)'

// Move a face from its original spot without moving the controls under a tap.
function lift(from,to,angle){
 const a=from?.getBoundingClientRect(),b=to.getBoundingClientRect()
 if(!a?.width||!b.width)return
 const x=a.left+a.width/2-b.left-b.width/2,y=a.top+a.height/2-b.top-b.height/2
 const scale=Math.min(a.width/b.width,a.height/b.height)
 to.animate([
  {transform:'translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+scale+')'},
  {transform:'translate(0,-4px) rotate(-3deg) scale(1.06)',offset:.8},
  {}
 ],{duration:310,easing:ease})
}

// Keep both throws on one surface through board redraws and room snapshots.
export function rallyTable(who,sound){
 let panel,opponent,choice,stepControls
 function close(){
  panel?.close()
  panel?.remove()
  panel=choice=stepControls=null
 }
 function mount(other){
  if(panel&&opponent===other)return
  close()
  opponent=other
  panel=document.createElement('dialog')
  panel.className='rallyChoice'
  panel.setAttribute('aria-labelledby','rallyTitle')
  panel.setAttribute('aria-describedby','rallyGoal')
  const side=()=>`<div class="duelSide">
   <b></b><span class="winDots" role="img"><i></i><i></i></span>
   <div class="duelSign" aria-hidden="true"></div><span class="duelName"></span></div>`
  panel.innerHTML=`<div class="rallyHeading"><img alt="" src="${dreamArt(8)}"><div>
   <b id="rallyTitle">Rally</b><span id="rallyGoal"></span></div>
   <button class="rallyClose" aria-label="Return to game">×</button></div>
   <div class="duelRow">${side()}<strong></strong>${side()}</div>
   <div class="rallyPoints" role="status" aria-atomic="true"><b></b><small></small></div>
   <div class="rallyThrows" role="group" aria-label="Choose your throw">${signs.map((name,k)=>
    `<button type="button" data-action="${k}" aria-keyshortcuts="${k+1}">${throwGlyph(name)}<b>${name}</b><small>Beats ${signs[(k+2)%3].toLowerCase()}</small></button>`).join('')}</div>
   <div class="rallyStep"></div>`
  panel.querySelectorAll('.duelSide b').forEach((el,k)=>el.textContent=k?who(other):'You')
  panel.querySelector('.rallyClose').onclick=()=>panel.close()
  panel.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||panel.dataset.stage!=='choose')return
   const buttons=[...panel.querySelectorAll('.rallyThrows button')]
   if(/^[123]$/.test(e.key)){
    e.preventDefault()
    buttons[+e.key-1].click()
   }
   const i=buttons.indexOf(e.target)
   if(i>=0&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
    e.preventDefault()
    buttons[(i+(e.key==='ArrowRight'?1:2))%3].focus({preventScroll:true})
   }
  }
  panel.addEventListener('close',e=>{
   if(e.target.isConnected)document.querySelector('#board .openRally')?.focus({preventScroll:true})
  })
  document.body.append(panel)
 }
 function show(actor){
  if(panel.open)return
  panel.showModal()
  if(!moving())return
  const source=document.querySelector((actor?'.seat.p'+actor:'.pitch')+' .playing:has(.art8)')
  panel.animate([{opacity:0},{opacity:1}],{duration:165})
  lift(source,panel.querySelector('.rallyHeading img'),7)
  panel.querySelectorAll('.rallyThrows button').forEach((button,k)=>{
   button.animate([{transform:'translate('+(1-k)*65+'%,24px) scale(.88)',opacity:0},{}],
    {duration:245,delay:k*30,easing:ease,fill:'backwards'})
  })
 }
 function score(wins){
  panel.querySelector('.duelRow strong').textContent=wins.join(' – ')
  panel.querySelectorAll('.winDots').forEach((dots,i)=>{
   dots.setAttribute('aria-label',wins[i]+' of 2 wins')
   Array.from(dots.children).forEach((dot,j)=>dot.classList.toggle('won',j<wins[i]))
  })
 }
 function faces(values,winner=-1){
  panel.querySelectorAll('.duelSide').forEach((side,i)=>{
   const name=signs[values[i]]
   side.classList.toggle('tookPoint',winner===i)
   const sign=side.querySelector('.duelSign')
   // Keep the player's throw in flight through the waiting snapshot.
   if(sign.dataset.face!==(name||'')){
    sign.dataset.face=name||''
    sign.innerHTML=name?throwGlyph(name):'?'
   }
   side.querySelector('.duelName').textContent=name||'Hidden'
  })
 }
 function stage(mode,title,detail){
  panel.dataset.stage=mode
  panel.querySelector('.rallyPoints b').textContent=title
  panel.querySelector('.rallyPoints small').textContent=detail
  panel.querySelectorAll('.rallyThrows button').forEach((b,i)=>{
   b.disabled=mode!=='choose'
   b.setAttribute('aria-pressed',String(i===choice))
  })
 }
 function lock(index){
  if(!panel)return
  choice=index
  faces([index])
  stage('waiting','Locked in','Waiting for '+who(opponent)+'…')
  if(moving())lift(panel.querySelector('.rallyThrows [aria-pressed=true] svg'),panel.querySelector('.duelSign svg'),-9)
 }
 function clearSteps(){
  stepControls?.remove()
  stepControls=null
 }
 function sync(q,v,steps){
  if(q?.type!=='rps'||(q.i!==0&&q.j!==0)){close();return}
  const mine=q.i===0
  const other=mine?q.j:q.i
  mount(other)
  panel.querySelector('#rallyGoal').textContent=v.players[other].slots.some(Boolean)?
   'Win twice to steal a Des.':'Win twice to defend your team.'
  score(mine?q.wins:[...q.wins].reverse())
  if(mine){
   choice=null
   faces([])
   stage('choose','Choose your throw','Both players reveal at once.')
  }else{
   faces([choice])
   stage('waiting',choice==null?'Get ready':'Locked in','Waiting for '+who(other)+'…')
   if(steps){
    stepControls=steps
    panel.querySelector('.rallyStep').append(steps)
   }
  }
  const reopen=document.querySelector('#board .openRally')
  if(reopen)reopen.onclick=()=>show(v.turn)
  show(v.turn)
  if(mine)panel.querySelector('.rallyThrows button').focus({preventScroll:true})
  else steps?.querySelector('button')?.focus({preventScroll:true})
 }
 function reveal(event,motion,pace,done){
  const p=event.point,left=Number(event.i!==0),right=1-left
  const a=p.throws[left],b=p.throws[right],wins=[p.wins[left],p.wins[right]]
  const won=(a-b+3)%3===1,tie=a===b,final=wins.includes(2)
  mount(left?event.i:p.opponent)
  const rival=who(opponent)
  const detail=tie?'Both chose '+signs[a]:signs[won?a:b]+' beats '+signs[won?b:a].toLowerCase()
  const title=tie?'Tie · Throw again':final?(won?'You win the Rally':rival+' wins the Rally'):won?'Your point':rival+' scores'
  if(stepControls)for(const b of stepControls.querySelectorAll('button'))b.disabled=true
  choice=a
  faces([a,b],tie?-1:won?0:1)
  score(wins)
  stage('result',title,detail)
  show(event.i)
  const fast=pace==='Fast',duration=fast?250:395
  const hold=(fast?790:1230)+(final?400:0)
  const effects=[]
  if(motion&&moving()){
   panel.querySelectorAll('.duelSign').forEach((sign,i)=>{
    const d=i?-1:1
    effects.push(sign.animate([
     {transform:i?'rotateY(88deg)':'none'},
     {transform:'translateX('+(d*14)+'px) rotate('+(d*9)+'deg) scale(1.12)',offset:.62},
     {transform:'none'}],{duration,easing:'ease-out'}))
   })
   if(!tie){
    const dot=panel.querySelectorAll('.tookPoint .winDots i')[wins[won?0:1]-1]
    effects.push(dot.animate([{transform:'scale(.35)'},{transform:'scale(1.8)'},{transform:'none'}],
     {duration:260,delay:duration*.55,fill:'backwards'}))
    effects.push(panel.querySelector('.duelRow strong').animate([{transform:'scale(.88)'},{transform:'scale(1.14)'},{transform:'none'}],
     {duration:260,delay:duration*.55}))
   }
   if(final)effects.push(panel.animate([{opacity:1},{opacity:0}],{duration:155,delay:hold-155,fill:'forwards'}))
  }
  sound?.play('rally')
  const timer=setTimeout(()=>{
   choice=null
   effects.forEach(a=>a.cancel())
   done()
  },hold)
  return ()=>{clearTimeout(timer);effects.forEach(a=>a.cancel())}
 }
 return {sync,reveal,lock,clearSteps,close}
}
