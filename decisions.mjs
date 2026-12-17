import {getCard} from './lineup-cards.mjs?v=32.2'
import {dreamArt,sword} from './dream-face.mjs?v=35'
// The game owns the choices. These controls send the same option indices as
// the ordinary action buttons and the existing Audit form.
const symbols = {
  Rock: 'M4 7.5 10 3l7 1 5 9-4 7-11 1-5-6Z M4 7.5l5 5 8-1 5 1.5M9 12.5 7 21m10-9.5 1 8.5M10 3l7 8.5',
  Paper: 'M5 4a2 2 0 0 1 2-2h7l6 6v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Zm9-2v6h6M9 12h7m-7 4h5',
  Scissors: 'M9 6a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm0 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM8 8.5 21 20M8 15.5 21 4',
  less: 'M5 12h14', more: 'M5 12h14M12 5v14',
  swap:'M3 7h17l-4-4m5 14H4l4 4M20 7l-4 4M4 17l4-4',
}
const glyph = key => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="'+symbols[key]+'"/></svg>'
export function throwGlyph(name){return glyph(name)}
const beats = {Rock:'scissors',Paper:'rock',Scissors:'paper'}
const escapeText = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const portrait = id => '<img class="movePortrait" alt="" draggable="false" src="'+dreamArt(id)+'">'

// Only the last public throw is visible. Never inspect pending bot actions.
function lastPoint(p,state,opponent){
  const event=state?.log?.find(e=>!e.quote)
  // Older checkpoints have only the human-readable result.
  const throws=event?.point?.throws.map(k=>p.options[k].throw) ??
    event?.msg?.match(/^threw (Rock|Paper|Scissors) against .+ (Rock|Paper|Scissors)\./)?.slice(1)
  if(!throws)return 'Choose in secret'
  const [mine,theirs]=event.i===p.i?throws:[throws[1],throws[0]]
  if(mine===theirs)return 'Both chose '+mine+' · Tie'
  const won=beats[mine]===theirs.toLowerCase()
  return (won?'You':opponent)+' won · '+(won?mine:theirs)+' beats '+(won?theirs:mine).toLowerCase()
}

function rally(p,who,state){
  const points=(name,n)=>'<span><b>'+name+'</b><span class="winDots" role="img" aria-label="'+n+' of 2 wins">'+
    [0,1].map(k=>'<i class="'+(k<n?'won':'')+'"></i>').join('')+'</span></span>'
  const opponent=escapeText(who(p.j))
  const goal=state?.players[p.j].slots.every(c=>!c)?'Win twice to keep your team safe.':
    state?.players[p.i].slots.every(c=>!c)?'Win twice to steal a Des. You have none to lose.':
    'Win twice to steal a Des.'
  return `<button type="button" class="openRally">Choose a throw</button>
  <dialog class="rallyChoice" aria-labelledby="rallyTitle" aria-describedby="rallyGoal">
    <div class="rallyBanner">${portrait(8)}<div><b id="rallyTitle">Rally</b>
    <span id="rallyGoal">${goal}</span></div></div>
    <div class="rallyPoints">${points('You',p.wins[0])}<small role="status">${lastPoint(p,state,opponent)}</small>${points(opponent,p.wins[1])}</div>
    <div class="rallyThrows" role="group" aria-label="Choose your throw">${p.options.map((o,k)=>
      `<button type="button" data-action="${k}">${glyph(o.throw)}<span><b>${o.throw}</b><small>Beats ${beats[o.throw]}</small></span></button>`).join('')}
    </div>
    <form method="dialog"><button class="rallyClose" aria-label="Return to the table without throwing">×</button></form>
  </dialog>`
}

function audit(p,who,state){
  const target=escapeText(who(p.target))
  const step=Array.from({length:p.rivals+1},(_,i)=>i).filter(i=>i!==p.i).indexOf(p.target)+1
  const empty=state?.players[p.target].slots.every(c=>!c)
  const outcome=empty?'Empty team. No Des to take.':'Each hit lets you take a Des.'
  const progress=Array.from({length:p.rivals},(_,i)=>'<i class="'+(i<step-1?'done':i===step-1?'now':'')+'"></i>').join('')
  return `<form id="guessForm" class="auditChoice">
    <div class="auditProgress"><b>Guess ${step} of ${p.rivals} <span aria-hidden="true">${progress}</span></b><small>${outcome}</small></div>
    <div class="auditControls">
      <div class="auditNumber">
        <button type="button" data-adjust="-1" aria-label="One fewer card">${glyph('less')}</button>
        <input aria-label="Cards in ${target}’s hand" type="number" inputmode="numeric" required min="0" max="${p.options.length-1}" step="1" value="3">
        <button type="button" data-adjust="1" aria-label="One more card">${glyph('more')}</button>
      </div>
      <button type="submit" class="action" aria-label="Lock guess for ${target}">Lock guess</button>
    </div>
  </form>`
}

function rivals(p,who,state){
  const noPrize=p.c===8&&p.options.every(({target})=>state.players[target].slots.every(c=>!c))
  const title=p.c===8?(noPrize?'Empty rival teams. Only you can lose a card.':'Win twice to steal a Des.'):
    p.c===7?'See their hand and take one card.':'If they don’t have your pick, they choose what to give.'
  return `<div class="rivalChoice" role="group" aria-label="Choose a rival">
   <strong><span class="moveAttack">${sword} Attack</span> ${title}</strong>
   <div>${p.options.map(({target},k)=>{
     const name=escapeText(who(target)),row=state.players[target].slots
     // Only describe the public board. Never signal whether Defender is held.
     const note=p.c===8&&row.every(c=>!c)?'No prize':row.every(Boolean)?'Can’t block':'May block'
     return `<button class="p${target}" type="button" data-action="${k}"><b><i aria-hidden="true">${Array.from(name)[0]}</i><span>${name}</span></b><small>${note}</small></button>`
   }).join('')}</div>
  </div>`
}

function defend(p,who,state){
  const pass=p.options.findIndex(o=>o.block==='pass')
  const name=who(p.attacker),victim=state.players[p.i].slots[p.slot]
  const lost=victim?.height>1?victim.height+' Chefs':victim?.name
  const gift=p.gift!=null?getCard(p.gift):null
  let action='Allow attack',result=p.options[pass].desc
  if(p.c===1||p.c===11){
    action=p.c===1?'Allow trade':'Allow gift'
    result=lost+' → '+(p.c===1?name+'’s hand':'discard pile')+'. '+gift.name+' → your team.'
    if(gift.timing==='guard')result+=' Neighbors gain protection.'
    if(gift.timing==='play')result+=' No play power.'
  }else if(p.c===7){
    action='Allow inspection'
    result=name+' sees your hand and takes a card.'
  }else if(p.c===8){
    action='Play the Rally'
    result=state.players[p.i].slots.some(Boolean)?'Win twice to steal a Des.':'You have no Des to lose.'
  }else if(p.c===9){
    const has=state.hand.some(c=>c.id===p.request)
    action='Allow request'
    result=has?'Give '+getCard(p.request).name+' to '+name+'.':'Choose a different card to give '+name+'.'
  }else if(p.c===10){
    action='Allow discard'
    result='Discard '+lost+' and leave the spot empty.'
  }
  return `<div class="defendChoice">
    <div>${portrait(5)}<span><b>Play Defender</b><small>Tap an empty spot to block.</small></span></div>
    <span>or</span>
    <button type="button" data-action="${pass}"><b>${action}</b><small>${escapeText(result)}</small></button>
  </div>`
}

function trade(p){
  const selecting=p.type==='tradeOut'
  const step=selecting?'Offer a card from hand':'Choose a rival teammate'
  const result=selecting?'Your offer joins their team.':'Their Des goes into your hand.'
  const control=selecting?'data-action="'+p.options.findIndex(o=>o.pass)+'"':'id="changeOffer"'
  return `<div class="tradeChoice">
    <div>${selecting?glyph('swap'):portrait(p.gift)}<span><b>${step}</b><small>${result}</small></span></div>
    <button type="button" ${control}>${selecting?'Skip trade':'Change offer'}</button>
  </div>`
}

// Forms are replaced after each guess. Read bounds from the current field,
// including the six-card trial. Typed values retain native validation.
if(typeof document!=='undefined'){
  // Escape returns to the board to inspect teams or the room.
  document.addEventListener('click',e=>{
    const reopen=e.target.closest('.openRally')
    if(reopen)reopen.nextElementSibling.showModal()
  })
  function bounds(input){
    const buttons=input.parentElement.querySelectorAll('button[data-adjust]')
    buttons[0].disabled=input.valueAsNumber<=+input.min
    buttons[1].disabled=input.valueAsNumber>=+input.max
  }
  document.addEventListener('click',e=>{
    const adjust=e.target.closest('#guessForm.auditChoice button[data-adjust]')
    if(!adjust)return
    const input=adjust.form.querySelector('input')
    if(adjust.dataset.adjust==='1')input.stepUp()
    else input.stepDown()
    bounds(input)
  })
  document.addEventListener('input',e=>{
    if(e.target.matches('#guessForm.auditChoice input'))bounds(e.target)
  })
}

export function specialDecision(p,who,state){
  if(p?.type==='rps')return rally(p,who,state)
  if(p?.type==='guess')return audit(p,who,state)
  if(p?.type==='rival'&&state)return rivals(p,who,state)
  if(p?.type==='block'&&state)return defend(p,who,state)
  if(p?.type==='tradeOut'||(p?.type==='target'&&p.trade))return trade(p)
  return ''
}
