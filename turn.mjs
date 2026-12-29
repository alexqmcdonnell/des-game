import {spectator} from './spectator.mjs?v=83'
import {signs,throwGlyph} from './decisions.mjs?v=84'
import {lastPlay} from './narration.mjs?v=83'
import {playerIcon} from './faces.mjs'
import {bolt} from './dream-face.mjs?v=83'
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

// The game call and chat share one clipped line and move together.
export function rollTicker(from,to){
 const opts={duration:205,easing:'cubic-bezier(.22,.72,.25,1)'}
 from.getAnimations().forEach(a=>a.cancel())
 to.animate({transform:['translateY(100%)','translateY(0)']},opts)
 return from.animate({transform:['translateY(0)','translateY(-100%)']},opts)
}

// The table keeps playing during chat. Only buffer public events, never
// stale instructions, and always return to the most recent decision.
const activeCalls=new WeakMap(),holds=new WeakMap()
function displayRow(ticker,row,from){
 ticker.replaceChildren(row)
 if(!from||from===row||from.textContent===row.textContent||!row.animate||
    matchMedia('(prefers-reduced-motion: reduce)').matches)return
 from.setAttribute('aria-hidden','true')
 ticker.prepend(from)
 rollTicker(from,row).onfinish=()=>from.remove()
}
export function holdTicker(ticker){
 const hold=holds.get(ticker)||{ticker,queue:[],live:ticker.lastElementChild}
 clearTimeout(hold.timer)
 if(hold.playing)hold.queue.unshift(hold.playing)
 else if(hold.live?.matches('small,:has(.revealPoint)'))hold.queue.push(hold.live.cloneNode(true))
 hold.playing=null
 holds.set(ticker,hold)
 function next(){
  const {ticker,live,playing}=hold
  if(!ticker.isConnected||!live)return
  const row=hold.queue.shift()
  if(!row){
   holds.delete(ticker)
   displayRow(ticker,live,playing)
   return
  }
  hold.playing=row
  displayRow(ticker,row,playing)
  hold.timer=setTimeout(next,hold.queue.length?850:1100)
 }
 return next
}
export function updateTicker(board,old,events,who,faces,state,onTurn,prompt,milestone){
 const calculating=prompt?.type==='guess'
 const ticker=board.querySelector('.ticker')
 const cue=board.querySelector('.cue')
 const prior=old?.lastElementChild
 const running=activeCalls.get(old)
 clearTimeout(running?.timer)
 running?.observer?.disconnect()
 if(!ticker||board.classList.contains('pickingTeam')||board.dataset.phase==='finished')return
 const hold=holds.get(old)
 if(hold){
  holds.delete(old)
  hold.ticker=ticker
  holds.set(ticker,hold)
 }
 const q=state.question
 const thinker=state.responder??state.active
 const thinking=!state.question&&(thinker>0||state.spectating&&thinker===0)&&!state.winners?.length
 const title=cue.querySelector('.turnTag')?.textContent||cue.querySelector('h2')?.textContent||'Waiting'
 ticker.dataset.signal=cue.dataset.signal

 function show(row,from,fresh=events.length){
  const hold=holds.get(ticker)
  if(hold){
   hold.live=row
   if(fresh&&row.matches('small,:has(.revealPoint)'))hold.queue.push(row.cloneNode(true))
   ticker.replaceChildren(hold.playing||row)
  }else displayRow(ticker,row,from)
  if(row.classList.contains('yourTurn'))onTurn?.()
 }
 function specialAttack(line){
  line.insertAdjacentHTML('afterbegin','<i role="img" aria-label="Due Diligence" class="specialCall">'+bolt+'</i>')
 }
 function decision(){
  const row=document.createElement('strong'),line=document.createElement('span')
  if(board.dataset.phase==='countReady'){
   line.append(title)
  }else if(calculating){
   line.className='thinking'
   specialAttack(line)
   line.append(playerTag(thinker,who(thinker),faces),thinker||state.spectating?' is calculating…':' are calculating…')
  }else if(thinking){
   line.className='thinking'
   if(state.log[0]?.audit&&state.log[0].i===thinker&&state.log[0].eligible)specialAttack(line)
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
   line.append(playerTag(0,'You',faces),q.riffPrize?' won the Riff Off!':' won the Rally!')
  }else if(q?.type==='trim'){
   line.append('Hand limit reached')
  }else{
   if(cue.dataset.signal==='turn')row.className='yourTurn'
   if(cue.dataset.signal==='move')line.innerHTML=playerIcon(faces?.[0]??0)
   line.append(title)
  }
  // Keep the sweep in phase through card selection and room refreshes.
  if(thinking||calculating||row.classList.contains('yourTurn')){
   const now=performance.now()
   line.style.setProperty('--clock',-(now%1600)+'ms')
   line.style.setProperty('--ponder-delay',-(now%4800)+'ms')
  }
  row.append(line)
  return row
 }
 const rally=spectator(prompt,state)
 if(rally){
  const row=document.createElement('strong'),line=document.createElement('span')
  const {seats,wins,throws,winner}=rally
  const [left,right]=seats.map(i=>playerTag(i,who(i),faces))
  line.className='rallyWatch'
  line.classList.toggle('revealPoint',events.some(e=>e.point))
  const score=document.createElement('span')
  score.className='watchScore'
  score.textContent=throws?wins.join(' – '):' challenges '
  if(throws){
   const [a,b]=throws
   const point=a===b?null:(a-b+3)%3===1?0:1
   const hands=throws.map((n,k)=>{
    const hand=document.createElement('i')
    hand.className='watchSign'+(point===k?' point':'')
    hand.innerHTML=throwGlyph(signs[n])
    return hand
   })
   const result=winner!=null?who(winner)+' wins the Rally':point==null?'Tie':who(seats[point])+' wins the point'
   row.setAttribute('role','img')
   row.setAttribute('aria-label',who(seats[0])+' threw '+signs[a]+', '+who(seats[1])+' threw '+signs[b]+'. '+result+'. '+wins.join(' to '))
   if(winner!=null){
    const tag=winner===seats[0]?left:right
    tag.className='point'
    tag.lastElementChild.insertAdjacentHTML('beforebegin','<svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="currentColor" class="rallyCrown"><path d="M3 14 1 5l5 3 4-6 4 6 5-3-2 9Zm0 2h14v2H3Z"/></svg>')
   }
   line.append(left,hands[0],score,hands[1],right)
  }else line.append(left,score,right)
  row.append(line)
  return show(row,prior)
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
 // A final steal may already have passed the turn to the next player.
 const special=calculating||events.some((e,i)=>e.audit||e.target!=null&&e.delta>0&&state.log[i+1]?.audit)
 const call=detail.length||milestone?{detail,events,key,special,milestone,until:now+(milestone?900:beat)}:
  running?.key===key&&running.until>now?running:null
 if(!call)return show(decision(),prior)

 // A round boundary follows the last move. Both calls respect chat priority.
 function settle(from){
  if(!ticker.isConnected)return
  if(call.milestone){
   const note=document.createElement('small')
   note.className='milestone'
   note.append(document.createElement('span'))
   note.firstChild.textContent=call.milestone
   show(note,from,!call.end)
   call.detail=[]
   call.end??=performance.now()+1700
   call.until=call.end
   call.timer=setTimeout(()=>finish(note),call.until-performance.now())
  }else finish(from)
 }
 function finish(from){
  activeCalls.delete(ticker)
  if(ticker.isConnected)show(decision(),from)
 }
 activeCalls.set(ticker,call)
 if(!call.detail.length)return settle(prior)
 const row=document.createElement('small'),line=document.createElement('span')
 function write(parts){
  line.replaceChildren()
  if(call.special)specialAttack(line)
  parts.forEach((part,k)=>{
   if(typeof part!=='number')return line.append(part)
   const label=part||state.spectating?who(part):!k?'You':parts[k+1]?.startsWith(' ')?'your':'you'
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
  settle(row)
 },call.until-now)
}
