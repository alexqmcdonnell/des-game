// Each log entry stands on its own, including when the mobile feed shows
// only the newest event. CSS joins consecutive entries from the same seat.
export function feedLine(e,who,txt,card){
 const player=who(e.i)
 const name=txt(player)
 const spoken=!!e.quote
 const quiet=!spoken&&!e.card&&/^(drew |gave up |lost a hand card|could not draw)/.test(e.msg)
 const style=spoken?'feedQuote':quiet?'feedNote':'feedAction'
 const action=spoken?'“'+txt(e.msg)+'”':actionText(e,txt)
 return `<div class="line feedEntry seatFeed${e.i} ${style}">
  <span class="feedMark" aria-hidden="true">${txt(player[0])}</span>
  <div class="feedCopy"><b class="feedBy">${name}</b> <span class="feedText">${action}</span></div>
  ${e.card?card(e.card):''}
 </div>`
}

function actionText(e,txt){
 const text=txt(e.msg)
 const name=e.card&&txt(e.card.name)
 const action=name?text.replace(name,()=>'<strong>'+name+'</strong>'):text
 // A signed star change comes from the public play log. Never substitute
 // the hand-size delta or a card's printed value for the actual score change.
 return action.replace(/\(([+−-]?\d+\s*★)\)\.$/,(_,points)=>
  '<span class="feedPoints'+(/^[−-]/.test(points)?' negative':'')+'">'+points+'</span>')
}
