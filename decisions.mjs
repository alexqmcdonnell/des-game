// The game owns the choices. These controls send the same option indices as
// the ordinary action buttons and the existing Audit form.
const symbols = {
  Rock: 'M4 7.5 10 3l7 1 5 9-4 7-11 1-5-6Z M4 7.5l5 5 8-1 5 1.5M9 12.5 7 21m10-9.5 1 8.5M10 3l7 8.5',
  Paper: 'M5 4a2 2 0 0 1 2-2h7l6 6v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2Zm9-2v6h6M9 12h7m-7 4h5',
  Scissors: 'M9 6a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm0 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM8 8.5 21 20M8 15.5 21 4',
  less: 'M5 12h14', more: 'M5 12h14M12 5v14',
  cards: 'M6 18H3L1.5 5l11-2 .5 3M9 7h12v15H9zM13 12h4m-4 4h2'
}
const glyph = key => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75"><path d="'+symbols[key]+'"/></svg>'
const beats = {Rock:'scissors',Paper:'rock',Scissors:'paper'}
const escapeText = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

function rally(p,who){
  const points=(name,n)=>'<span>'+name+'<span class="winDots" role="img" aria-label="'+n+' of 2 wins">'+
    [0,1].map(k=>'<i class="'+(k<n?'won':'')+'"></i>').join('')+'</span></span>'
  return `<div class="rallyChoice" role="group" aria-label="Choose a throw">
    <div class="rallyPoints">${points('You',p.wins[0])}<small>Choose in secret</small>${points(escapeText(who(p.j)),p.wins[1])}</div>
    <div class="rallyThrows">${p.options.map((o,k)=>
      `<button type="button" data-action="${k}">${glyph(o.throw)}<span><b>${o.throw}</b><small>Beats ${beats[o.throw]}</small></span></button>`).join('')}
    </div>
  </div>`
}

function audit(p,who){
  const target=escapeText(who(p.target))
  const step=Array.from({length:p.rivals+1},(_,i)=>i).filter(i=>i!==p.i).indexOf(p.target)+1
  return `<form id="guessForm" class="auditChoice">
    <div class="auditProgress">${glyph('cards')}<span><b>Guess ${step} of ${p.rivals}</b><small>Each correct guess lets you steal from that rival.</small></span></div>
    <div class="auditControls">
      <div class="auditNumber">
        <button type="button" data-adjust="-1" aria-label="One fewer card">${glyph('less')}</button>
        <input aria-label="Cards in ${target}’s hand" type="number" inputmode="numeric" required min="0" max="${p.options.length-1}" step="1" value="3">
        <button type="button" data-adjust="1" aria-label="One more card">${glyph('more')}</button>
      </div>
      <button type="submit" class="action">Guess for ${target}</button>
    </div>
  </form>`
}

// Forms are replaced after each guess. The native number field still handles
// keyboard entry, numeric bounds and submission through the table's onsubmit.
if (typeof document !== 'undefined') document.addEventListener('click',e=>{
  const adjust=e.target.closest('#guessForm.auditChoice button[data-adjust]')
  if (!adjust) return
  const field=adjust.form.querySelector('input')
  if(adjust.dataset.adjust==='1')field.stepUp()
  else field.stepDown()
})

export function specialDecision(p,who){
  if(p?.type==='rps')return rally(p,who)
  if(p?.type==='guess')return audit(p,who)
  return ''
}
