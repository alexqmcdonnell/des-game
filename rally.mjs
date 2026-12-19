import {throwGlyph,signs,rallyThrows,rallySide,rallyHold,rallyResult} from './decisions.mjs?v=84'

// Keep both throws on one surface through board redraws and room snapshots.
export function rallyTable(who,sound,avatar){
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
  panel.innerHTML=`<div class="rallyHeading"><div>
   <b id="rallyTitle">Rally</b><span id="rallyGoal" role="status" aria-atomic="true"></span></div>
   <button class="rallyClose" aria-label="Return to game"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div>
   <div class="duelRow">${rallySide}<strong></strong>${rallySide}</div>
   ${rallyThrows(true)}
   <div class="rallyStep"></div>`
  panel.querySelectorAll('.duelSide b').forEach((el,k)=>{
   el.innerHTML=avatar(k?other:0)
   el.append(k?who(other):'You')
  })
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
   const back=document.querySelector('#board .openRally')
   if(e.target.isConnected&&!e.target.open&&back){
    back.hidden=false
    back.focus({preventScroll:true})
   }
  })
  document.body.append(panel)
 }
 function show(){
  const back=document.querySelector('#board .openRally')
  if(back)back.hidden=true
  if(!panel.open)panel.showModal()
 }
 function score(wins){
  panel.querySelector('.duelRow strong').textContent=wins.join('–')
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
   const locked=i===0&&choice!=null&&!name
   sign.innerHTML=name?throwGlyph(name):locked?'✓':'?'
   sign.setAttribute('aria-label',name||(locked?'Locked in':'Choosing'))
  })
 }
 function stage(mode,status){
  panel.dataset.stage=mode
  panel.querySelector('#rallyGoal').textContent=status
  panel.querySelectorAll('.rallyThrows button').forEach((b,i)=>{
   b.disabled=mode!=='choose'
   b.setAttribute('aria-pressed',String(i===choice))
  })
 }
 function lock(index){
  if(!panel)return
  choice=index
  faces([])
  stage('waiting','Throw locked in')
  sound?.play('pickup')
 }
 function clearSteps(){
  stepControls?.remove()
  stepControls=null
 }
 function sync(q,steps){
  if(q?.type!=='rps'||(q.i!==0&&q.j!==0)){close();return}
  const mine=q.i===0
  const other=mine?q.j:q.i
  mount(other)
  const goal='First to two wins'
  score(mine?q.wins:[...q.wins].reverse())
  if(mine){
   choice=null
   faces([])
   stage('choose',goal)
  }else{
   faces([])
   stage('waiting',choice==null?'Waiting for '+who(other)+'…':'Throw locked in')
   if(steps){
    stepControls=steps
    panel.querySelector('.rallyStep').append(steps)
   }
  }
  const reopen=document.querySelector('#board .openRally')
  function open(){
   show()
   if(mine)panel.querySelector('.rallyThrows button').focus({preventScroll:true})
   else steps?.querySelector('button')?.focus({preventScroll:true})
  }
  if(reopen)reopen.onclick=open
  open()
 }
 function reveal(event,pace,done){
  const p=event.point,left=Number(event.i!==0),right=1-left
  const a=p.throws[left],b=p.throws[right],wins=[p.wins[left],p.wins[right]]
  const won=(a-b+3)%3===1,tie=a===b,final=wins.includes(2)
  mount(left?event.i:p.opponent)
  const title=rallyResult(tie?null:won?0:1,wins,[0,opponent],who)
  if(stepControls)for(const b of stepControls.querySelectorAll('button'))b.disabled=true
  choice=a
  faces([a,b],tie?-1:won?0:1)
  score(wins)
  stage('result',title)
  show()
  sound?.play('rally')
  const timer=setTimeout(()=>{
   choice=null
   done()
  },pace==='Fast'?(final?1190:790):rallyHold(wins))
  return ()=>clearTimeout(timer)
 }
 return {sync,reveal,lock,clearSteps,close}
}
