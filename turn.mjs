import {lastPlay} from './narration.mjs?v=65'
import {playerIcon} from './faces.mjs'
import {getCard} from './lineup-cards.mjs?v=60'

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
    tag.textContent = q.type==='block' ? 'Defend' : response ? 'Your move' : 'Your turn'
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
export function updateTicker(board,old,events,who,faces,state){
 const ticker=board.querySelector('.ticker')
 const cue=board.querySelector('.cue')
 const prior=old?.lastElementChild
 const running=activeCalls.get(old)
 clearTimeout(running?.timer)
 if(!ticker||board.classList.contains('pickingTeam')||board.dataset.phase==='finished')return
 const thinking=!state.question&&state.active>0&&!state.winners?.length
 const title=cue.querySelector('.turnTag')?.textContent||cue.querySelector('h2')?.textContent||'Waiting'
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 ticker.dataset.signal=cue.dataset.signal

 function show(row,from){
  ticker.replaceChildren(row)
  if(reduce.matches||!from||!row.animate||from.textContent===row.textContent)return
  const opts={duration:205,easing:'cubic-bezier(.22,.72,.25,1)'}
  from.setAttribute('aria-hidden','true')
  ticker.prepend(from)
  from.animate({transform:['translateY(0)','translateY(-105%)']},opts).onfinish=()=>from.remove()
  row.animate({transform:['translateY(105%)','translateY(0)']},opts)
 }
 function decision(){
  const row=document.createElement('strong'),line=document.createElement('span')
  if(thinking){
   // Use only the public actor. Concealed reactions stay anonymous.
   line.className='thinking'
   line.append(playerTag(state.active,who(state.active),faces),document.createTextNode(' is thinking...'))
   line.style.setProperty('--clock',-(performance.now()%4800)+'ms')
  }else{
   if(cue.dataset.signal==='turn'||cue.dataset.signal==='move')line.innerHTML=playerIcon(faces?.[0]??0)
   line.append(title)
  }
  row.append(line)
  return row
 }
 // Only the threatened seat gets this question. Keep the attack in view
 // until the player answers, even if another event just rolled through.
 const q=state.question
 if(q?.type==='block'){
  const row=document.createElement('strong'),line=document.createElement('span')
  const attack=getCard(q.c)
  const name=q.trade||q.c===8||q.c===10?attack.power:attack.name.replace(/ Des$/,'')
  line.className='incomingAttack'
  line.append(playerTag(q.attacker,who(q.attacker),faces),' attacks with '+name)
  row.append(line)
  return show(row,prior)
 }
 const key=[state.active,state.turn,state.phase,state.log.length].join('-')
 const now=performance.now()
 const detail=lastPlay(events)
 const call=detail.length?{detail,events,key,until:now+(state.pace==='Fast'?530:state.pace==='Learn'?1800:1150)}:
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
 write(call.detail)
 row.append(line)
 show(row,prior)
 // Two long card titles can crowd out both players on a small phone.
 // Shorten the play before sacrificing a name or changing the type size.
 if([...line.querySelectorAll('b>span:last-child')].some(name=>name.clientWidth<Math.min(34,name.scrollWidth))){
  write(lastPlay(call.events,true))
 }
 call.timer=setTimeout(()=>{
  activeCalls.delete(ticker)
  if(ticker.isConnected)show(decision(),row)
 },call.until-now)
 activeCalls.set(ticker,call)
}
