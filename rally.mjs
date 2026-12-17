import {throwGlyph} from './decisions.mjs?v=39.1'
import {dreamArt} from './dream-face.mjs?v=35'

const signs=['Rock','Paper','Scissors']
// This dialog lives outside the board. Room snapshots and bot turns replace
// the board, but must never replace the players' controls during a Rally.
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
   <div class="duelSign"></div><span class="duelName"></span></div>`
  panel.innerHTML=`<div class="rallyHeading"><img alt="" src="${dreamArt(8)}"><div>
   <b id="rallyTitle">Rally</b><span id="rallyGoal"></span></div>
   <button class="rallyClose" aria-label="Return to table">×</button></div>
   <div class="duelRow">${side()}<strong></strong>${side()}</div>
   <div class="rallyPoints" role="status" aria-atomic="true"><b></b><small></small></div>
   <div class="rallyThrows" role="group" aria-label="Choose your throw">${signs.map((name,k)=>
    `<button type="button" data-action="${k}">${throwGlyph(name)}<b>${name}</b><small>Beats ${signs[(k+2)%3].toLowerCase()}</small></button>`).join('')}</div>
   <div class="rallyStep"></div>`
  panel.querySelectorAll('.duelSide b').forEach((el,k)=>el.textContent=k?who(other):'You')
  panel.querySelector('.rallyClose').onclick=()=>panel.close()
  panel.addEventListener('close',e=>{
   if(e.target.isConnected)document.querySelector('#board .openRally')?.focus({preventScroll:true})
  })
  document.body.append(panel)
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
   side.querySelector('.duelSign').innerHTML=name?throwGlyph(name):'?'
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
  stage('waiting','Throw locked in','Waiting for '+who(opponent)+'…')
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
   'First to two wins a steal.':'Win twice to protect your team.'
  score(mine?q.wins:[...q.wins].reverse())
  if(mine){
   choice=null
   faces([])
   stage('choose','Choose your throw','Both throws stay secret until the reveal.')
  }else{
   faces([choice])
   stage('waiting',choice==null?'Get ready':'Throw locked in','Waiting for '+who(other)+'…')
   if(steps){
    stepControls=steps
    panel.querySelector('.rallyStep').append(steps)
   }
  }
  const reopen=document.querySelector('#board .openRally')
  if(reopen)reopen.onclick=()=>panel.showModal()
  if(!panel.open)panel.showModal()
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
  if(!panel.open)panel.showModal()
  if(motion){
   panel.querySelectorAll('.duelSign').forEach((sign,i)=>{
    const d=i?-1:1
    sign.animate([
     {transform:'translateX('+(-d*12)+'px) scale(.72)',opacity:0},
     {transform:'translateX('+(d*12)+'px) rotate('+(d*9)+'deg) scale(1.13)',offset:.66},
     {transform:'none',opacity:1}],{duration:pace==='Fast'?240:390,easing:'ease-out'})
   })
   panel.querySelector('.duelRow strong').animate([{transform:'scale(.85)'},{transform:'scale(1.16)'},{transform:'scale(1)'}],{duration:320,delay:200})
  }
  sound?.play('rally')
  const timer=setTimeout(()=>{
   choice=null
   done()
  },(pace==='Fast'?790:1230)+(final?400:0))
  return ()=>clearTimeout(timer)
 }
 return {sync,reveal,lock,clearSteps,close}
}
