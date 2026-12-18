import {getCard} from './lineup-cards.mjs?v=55'
import {dreamArt,sword} from './dream-face.mjs?v=55'
// The game owns the choices. These controls send the same option indices as
// the ordinary action buttons and the Investor form.
const symbols = {
  Rock: 'M4 7.5 10 3l7 1 5 9-4 7-11 1-5-6Z M4 7.5l5 5 8-1 5 1.5M9 12.5 7 21m10-9.5 1 8.5M10 3l7 8.5',
  Paper: 'M5 4a2 2 0 0 1 2-2h7l6 6v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Zm9-2v6h6M9 12h7m-7 4h5',
  Scissors: 'M9 6a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm0 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM8 8.5 21 20M8 15.5 21 4',
  less: 'M5 12h14', more: 'M5 12h14M12 5v14',
  swap:'M3 7h17l-4-4m5 14H4l4 4M20 7l-4 4M4 17l4-4',
}
const glyph = key => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="'+symbols[key]+'"/></svg>'
export function throwGlyph(name){return glyph(name)}
export const signs=['Rock','Paper','Scissors']
export function rallyThrows(shortcuts=false){
  return `<div class="rallyThrows" role="group" aria-label="Rock, paper, scissors">${signs.map((name,k)=>
    `<button type="button" data-action="${k}" aria-label="${name}"${shortcuts?' aria-keyshortcuts="'+(k+1)+'"':''}>${throwGlyph(name)}</button>`).join('')}</div>`
}
const escapeText = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const portrait = id => '<img class="movePortrait" alt="" draggable="false" src="'+dreamArt(id)+'">'

function audit(p,who,state){
  const target=escapeText(who(p.target))
  const step=Array.from({length:p.rivals+1},(_,i)=>i).filter(i=>i!==p.i).indexOf(p.target)+1
  const empty=state?.players[p.target].slots.every(c=>!c)
  const outcome=empty?'Empty team.':''
  const progress=Array.from({length:p.rivals},(_,i)=>'<i class="'+(i<step-1?'done':i===step-1?'now':'')+'"></i>').join('')
  return `<form id="guessForm" class="auditChoice">
    <div class="auditProgress"><b>Guess ${step} of ${p.rivals} <span aria-hidden="true">${progress}</span></b>${outcome?'<small>'+outcome+'</small>':''}</div>
    <div class="auditControls">
      <div class="auditNumber">
        <button type="button" data-adjust="-1" aria-label="One fewer card">${glyph('less')}</button>
        <input aria-label="Cards in ${target}’s hand" type="number" inputmode="numeric" required min="0" max="${p.options.length-1}" step="1" value="3">
        <button type="button" data-adjust="1" aria-label="One more card">${glyph('more')}</button>
      </div>
      <button type="submit" class="action" aria-label="Lock guess for ${target}">Confirm</button>
    </div>
  </form>`
}

function defend(p,who,state){
  const pass=p.options.findIndex(o=>o.block==='pass')
  const name=who(p.attacker),victim=state.players[p.i].slots[p.slot]
  const lost=victim?.height>1?victim.height+' Chefs':victim?.name
  const gift=p.gift!=null?getCard(p.gift):null
  let action='Allow attack',result=p.options[pass].desc
  if(p.c===1||p.c===11){
    action=p.c===1?'Allow swap':'Allow gift'
    result=lost+' → '+(p.c===1?name+'’s hand':'discard pile')+'. '+gift.name+' → your team.'
    if(gift.timing==='guard')result+=' Adjacent cards gain protection.'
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
    <button class="ui-secondary" type="button" data-action="${pass}" aria-label="${action}. ${escapeText(result)}" title="${escapeText(result)}">${action}</button>
  </div>`
}

function trade(p){
  const selecting=p.type==='tradeOut'
  const step=selecting?'Pick a card from hand':'Choose a rival teammate'
  const result=selecting?'Your card takes their spot.':'Their Des goes into your hand.'
  const control=selecting?'class="skipAction" data-skip="'+p.options.findIndex(o=>o.pass)+'"':'id="changeOffer"'
  return `<div class="tradeChoice">
    <div>${selecting?glyph('swap'):portrait(p.gift)}<span><b>${step}</b><small>${result}</small></span></div>
    <button type="button" ${control}>${selecting?'Skip swap':'Change card'}</button>
  </div>`
}

// Forms are replaced after each guess. Read bounds from the current field,
// including the six-card trial. Typed values retain native validation.
export function bindGuess(form,submit){
  const input=form.querySelector('input')
  function bounds(input){
    const buttons=input.parentElement.querySelectorAll('button[data-adjust]')
    buttons[0].disabled=input.valueAsNumber<=+input.min
    buttons[1].disabled=input.valueAsNumber>=+input.max
  }
  form.onclick=e=>{
    const adjust=e.target.closest('button[data-adjust]')
    if(!adjust)return
    if(adjust.dataset.adjust==='1')input.stepUp()
    else input.stepDown()
    bounds(input)
  }
  input.oninput=()=>bounds(input)
  form.onsubmit=e=>{e.preventDefault();submit(input.valueAsNumber)}
  bounds(input)
}

export function specialDecision(p,who,state){
  if(p?.type==='rps')return '<button type="button" class="openRally">Open Rally</button>'
  if(p?.type==='guess')return audit(p,who,state)
  if(p?.type==='block'&&state)return defend(p,who,state)
  if(p?.type==='tradeOut'||(p?.type==='target'&&p.trade))return trade(p)
  return ''
}
