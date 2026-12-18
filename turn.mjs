import {lastPlay} from './narration.mjs?v=83'
import {playerIcon} from './faces.mjs'
import {getCard,SANTA} from './lineup-cards.mjs?v=83'

// Called after the Dream Team board renders. A prompt can belong to someone
// other than the current turn owner (a rally, its prize, or a defense).
let previous
export function updateTurn(state) {
  const board = document.querySelector('#board.lineup')
  const cue = board?.querySelector('.cue')
  if (!cue || cue.dataset.signal) return

  const q = state.question
  const phase = q?.type ?? state.phase
  const over = state.winners?.length > 0
  const response = phase === 'block' || phase === 'rps' ||
    (state.turn != null && state.active !== state.turn)
  const signal = over ? 'final' : !q ? 'bot' : response ? 'move' : 'turn'
  const mine = signal === 'turn' || signal === 'move'
  const title = cue.querySelector('h2')
  cue.dataset.signal = signal
  cue.setAttribute('role','status')
  cue.setAttribute('aria-atomic','true')

  if (mine) {
    const tag = document.createElement('strong')
    tag.className = 'turnTag'
    tag.textContent = q.type==='block' ? 'Defend' : response ? 'Your move' : 'Your turn!'
    cue.prepend(tag)
  } else if (response && title) {
    title.textContent = title.textContent.replace(/’s turn$/, '’s move')
  }

  // The same question may render repeatedly while the player rearranges
  // slots or changes pace. Pulse only when control passes to the player.
  if (mine && (previous?.signal !== signal || previous.round !== state.round || phase==='finalSwap'&&previous.phase!==phase)) {
    cue.classList.add('turnArrival')
  }
  previous = {signal, phase, round: state.round}

  if (!mine) return
  const focus = {
    play: '.handarea', gift: '.handarea',
    tradeOut: '.handarea', recoverTo: '.pitch, .options', offer: '.handarea', place: '.pitch', block: '.pitch, .handarea', remix: '.pitch', finalSwap: '.pitch',
    target: '.seat:has([data-pick])'
  }[phase] ?? '.options'
  for (const el of board.querySelectorAll(focus)) el.classList.add('turnFocus')
}

function playerTag(index,name,faces){
 const tag=document.createElement('b')
 tag.innerHTML=playerIcon(faces?.[index]??index)
 const label=document.createElement('span')
 label.textContent=name
 tag.append(label)
 return tag
}

// A single window on the action. A fresh public play gets one beat, then
// the live decision takes over. No queue to run behind a fast game.
const activeCalls=new WeakMap()
export function updateTicker(board,old,events,who,faces,state,onTurn){
 const ticker=board.querySelector('.ticker')
 const cue=board.querySelector('.cue')
 const prior=old?.lastElementChild
 const running=activeCalls.get(old)
 clearTimeout(running?.timer)
 running?.observer?.disconnect()
 if(!ticker||board.classList.contains('pickingTeam')||board.dataset.phase==='finished')return
 const q=state.question
 const thinker=state.responder??state.active
 const thinking=!state.question&&thinker>0&&!state.winners?.length
 const title=cue.querySelector('.turnTag')?.textContent||cue.querySelector('h2')?.textContent||'Waiting'
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 ticker.dataset.signal=cue.dataset.signal

 function show(row,from){
  ticker.replaceChildren(row)
  if(row.classList.contains('yourTurn'))onTurn?.()
  if(reduce.matches||!from||!row.animate||from.textContent===row.textContent)return
  const opts={duration:205,easing:'cubic-bezier(.22,.72,.25,1)'}
  // Keep the sky background attached to its moving label. An interrupted
  // entrance must not finish on top of the outgoing animation.
  from.getAnimations().forEach(a=>a.cancel())
  from.setAttribute('aria-hidden','true')
  ticker.prepend(from)
  from.animate({transform:['translateY(0)','translateY(-100%)']},opts).onfinish=()=>from.remove()
  row.animate({transform:['translateY(100%)','translateY(0)']},opts)
 }
 function decision(){
  const row=document.createElement('strong'),line=document.createElement('span')
  if(board.dataset.phase==='countReady'){
   line.append('Final Optimization complete')
  }else if(thinking){
   line.className='thinking'
   if(state.responder!=null){
    row.classList.add('defenseReply')
    line.innerHTML='<i role="img" aria-label="Considering defense"><svg width="17" height="19" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M10 1.5 18 5v5q0 6-8 10.5Q2 16 2 10V5Z"/><path d="M10 5v11" opacity=".5"/></svg></i>'
   }
   line.append(playerTag(thinker,who(thinker),faces),document.createTextNode(' is thinking...'))
  }else if(q?.type==='block'){
   const attack=getCard(q.c)
   const name=q.trade||q.c===8||q.c===10?attack.power:attack.name.replace(/ Des$/,'')
   line.className='incomingAttack'
   line.append(playerTag(q.attacker,who(q.attacker),faces),' attacks with '+name)
  }else if(q?.type==='offer'){
   const ask=q.c===SANTA?' played Santa':' asked for '+getCard(q.request).name.replace(/ Des$/,'')
   line.append(playerTag(q.j,who(q.j),faces),ask)
  }else if(q?.type==='rps'){
   const rival=playerTag(q.j,who(q.j),faces)
   if(state.turn===0)line.append('You challenged ',rival)
   else line.append(rival,' challenged you')
  }else if(q?.type==='target'&&q.c===8){
   line.append(playerTag(0,'You',faces),' won the Rally!')
  }else if(q?.type==='trim'){
   line.append('Hand limit reached')
  }else{
   if(cue.dataset.signal==='turn')row.className='yourTurn'
   if(cue.dataset.signal==='turn'||cue.dataset.signal==='move')line.innerHTML=playerIcon(faces?.[0]??0)
   line.append(title)
  }
  // Keep the sweep in phase through card selection and room refreshes.
  if(thinking||row.classList.contains('yourTurn')){
   const now=performance.now()
   line.style.setProperty('--clock',-(now%1600)+'ms')
   line.style.setProperty('--ponder-delay',-(now%4800)+'ms')
  }
  row.append(line)
  return row
 }
 // The responder needs the cause of the decision immediately. Nobody
 // else's snapshot contains the private question.
 if(q?.type==='block'||q?.type==='offer')return show(decision(),prior)
 const key=[state.active,state.turn,state.log.length].join('-')
 const now=performance.now()
 const detail=lastPlay(events)
 // Leave a longer beat for two-player calls without delaying input.
 const length=detail.reduce((n,p)=>n+(typeof p==='number'?who(p).length:p.length),0)
 const beat=state.pace==='Fast'?650:Math.min(1850,1050+length*19)+(state.pace==='Learn'?500:0)
 const call=detail.length?{detail,events,key,until:now+beat}:
  running?.key===key&&running.until>now?running:null
 if(!call)return show(decision(),prior)

 const row=document.createElement('small'),line=document.createElement('span')
 function write(parts){
  line.replaceChildren()
  parts.forEach((part,k)=>{
   if(typeof part!=='number')return line.append(part)
   const label=part?who(part):!k?'You':parts[k+1]?.startsWith(' ')?'your':'you'
   line.append(playerTag(part,label,faces))
  })
 }
 row.append(line)
 // Two long card titles can crowd out both players on a small phone.
 // Shorten the play before sacrificing a name or changing the type size.
 function fit(){
  write(call.detail)
  if(line.scrollWidth>line.clientWidth+1||[...line.querySelectorAll('b>span:last-child')].some(name=>name.clientWidth<Math.min(34,name.scrollWidth))){
   write(lastPlay(call.events,true))
  }
 }
 ticker.replaceChildren(row)
 fit()
 show(row,prior)
 if(window.ResizeObserver){
  let width=ticker.clientWidth
  call.observer=new ResizeObserver(()=>{
   if(width===ticker.clientWidth||!ticker.isConnected)return
   width=ticker.clientWidth
   fit()
  })
  call.observer.observe(ticker)
 }
 call.timer=setTimeout(()=>{
  call.observer?.disconnect()
  activeCalls.delete(ticker)
  if(ticker.isConnected)show(decision(),row)
 },call.until-now)
 activeCalls.set(ticker,call)
}
