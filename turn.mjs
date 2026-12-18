import {playerIcon} from './faces.mjs'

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

  if (mine || over) {
    const tag = document.createElement('strong')
    tag.className = 'turnTag'
    tag.textContent = over ? 'Final' : response ? 'Your move' : 'Your turn'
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

// Numbers identify seats in the viewer's order. Never try to recover
// identities from prose (a player could be named Chef, DJ or Des).
export function lastPlay(log){
 const at=log.findIndex(e=>!/^(drew [0-9]|gave up |let the attack|played .* for the stars)/.test(e.msg))
 const e=log[at]
 if(!e)return []
 const {i,msg,target,attacker}=e
 const role=e.card?.name.replace(/ Des$/,'')
 if(e.blocked!=null&&attacker!=null)return [i,' blocked ',attacker,attacker?'’s attack!':' attack!']
 if(e.trade)return [i,' swapped with ',target]
 if(e.audit)return [i,' checked '+e.audit.rivals.length+' hand sizes']
 if(e.count===1&&role)return [i,' played '+role]
 if(e.swap)return [i,' swapped two teammates']
 if(e.final)return [i,e.stacked?' stacked Chef':' brought in '+role]
 if(target!=null&&e.slot!=null){
  if(e.gift!=null)return [i,' changed ',target,target?'’s team':' team']
  return [i,e.delta>0?' took ':' removed ',role,' from ',target]
 }
 if(msg.startsWith('tucked '))return [i,' grew Lawn Care']
 if(msg.startsWith('passed '))return [i,' passed']
 // A public hand transfer has a matching loss immediately before it.
 const loss=log[at+1]
 if(loss?.delta===-1&&/^(asked for |inspected |received |drew a Christmas)/.test(msg))
  return [i,' took '+(role||'a card')+' from ',loss.i]
 if(msg.startsWith('threw '))return ['Rally · '+msg.split(' ').at(-1).replace(/\.$/,'')]
 if(msg.startsWith('recovered '))return [i,' recovered '+role]
 if(msg.startsWith('rearranged '))return [i,' rearranged the team']
 return [i,' '+msg.split('.')[0].replace(/ Des\b/g,'')]
}

function playerTag(index,name,faces){
 const tag=document.createElement('b')
 tag.innerHTML=playerIcon(faces?.[index]??index)
 tag.append(name)
 return tag
}

// Roll only the changed line. Settings, taps and re-renders of the same
// decision leave both lines still. No timer holds up input or the next turn.
export function updateTicker(board,old,detail,who,faces){
 const ticker=board.querySelector('.ticker')
 const cue=board.querySelector('.cue')
 if(!ticker||board.classList.contains('pickingTeam')||board.dataset.phase==='finished')return
 const tag=cue.querySelector('.turnTag')
 const title=tag?.textContent||cue.querySelector('h2')?.textContent||'Waiting'
 ticker.dataset.signal=cue.dataset.signal
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 for(const [i,parts] of [[0,[title]],[1,detail]]){
  const row=ticker.children[i],prior=old?.children[i]?.lastElementChild
  if(!parts.length)continue
  const line=document.createElement('span')
  parts.forEach((part,k)=>{
   if(typeof part!=='number')return line.append(part)
   const label=part?who(part):!k?'You':parts[k+1]?.startsWith(' ')?'your':'you'
   line.append(playerTag(part,label,faces))
  })
  row.append(line)
  if(reduce||!old||!line.animate||line.textContent===prior?.textContent)continue
  const opts={duration:210,easing:'cubic-bezier(.2,.74,.26,1)'}
  if(prior){
   prior.setAttribute('aria-hidden','true')
   row.prepend(prior)
   prior.animate({transform:['translateY(0)','translateY(-105%)']},opts).onfinish=()=>prior.remove()
  }
  line.animate({transform:['translateY(105%)','translateY(0)']},opts)
 }
}
