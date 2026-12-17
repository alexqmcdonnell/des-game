import {countSteps,scoreFormula,scoreReason} from './score-count.mjs?v=32'
import {getCard} from './lineup-cards.mjs?v=32.2'
import {dreamArt} from './dream-face.mjs?v=32'
const escapeName=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
// The results panel summarizes committed cards only. Bonuses include any
// multiplier, so the featured card and the full score sheet always agree.
export function finalTable(v,who,scoreButton,total){
 const rows=v.players.map((player,i)=>{
  const team=total(player.slots)
  // Reconstruct the whole team so neighboring bonuses change with the move.
  const move=v.log.find(e=>e.i===i&&(e.swap||e.final))
  if(!move)return {i,points:team,change:'Kept'}
  const before=player.slots.slice()
  if(move.final)before[move.slot]=getCard(move.old)
  else{
   const [a,b]=move.swap
   ;[before[a],before[b]]=[before[b],before[a]]
  }
  const delta=team-total(before)
  return {i,points:team,change:(delta>0?'+':'')+delta+' ★'}
 }).sort((a,b)=>b.points-a.points)

 let rank=0
 const standings=rows.map(({i,points,change},index)=>{
  if(index===0||rows[index-1].points!==points)rank=index+1
  const won=v.winners.includes(i)
  // Resolve from the bottom up. Equal ranks arrive together, including shared wins.
  const delay=(rows.length-rank)*55
  return `<tr style="--rank-delay:${delay}ms"${won?' class="victor"':''}>
   <td role="rowheader"><span class="finalRank">${rank}</span> ${escapeName(who(i))}${won?'<svg class="finalCup" role="img" aria-label="Winner" viewBox="0 0 20 20"><path d="M5 3h10v4c0 4-2 6-5 6s-5-2-5-6zm0 2H2c0 4 2 5 4 5m9-5h3c0 4-2 5-4 5m-4 3v4m-4 0h8"/></svg>':''}</td>
   <td class="swapDelta">${change}</td>
   <td>${scoreButton(i)}</td>
  </tr>`
 }).join('')

 // On shared wins, feature the strongest individual card across the leaders.
 const best=v.winners.flatMap(i=>v.players[i].slots.flatMap((card,s)=>{
  if(!card)return []
  const bonus=v.players[i].bonuses[s]
  return [{i,s,card,bonus,stars:card.stars+bonus}]
 })).sort((a,b)=>b.stars-a.stars||b.bonus-a.bonus)[0]

 return `<section class="matchFinal" aria-label="Final standings">
  <table class="results" aria-label="Final scores">
   <caption class="accessibleLabel">Choose a total for the card-by-card breakdown. Final move shows how much each last swap changed the score.</caption>
   <thead><tr><th scope="col">Standings</th><th scope="col">Final move</th><th scope="col">Total</th></tr></thead>
   <tbody>${standings}</tbody>
  </table>
  ${best?highlight(best,who,v.players[best.i].slots):''}
  <button type="button" id="matchReplay">Match replay <span>Explore every turn →</span></button>
 </section>`
}

function highlight({i,s,card,stars},who,slots){
 const label=card.height>1?card.height+' Chefs':card.name
 const steps=countSteps(slots),step=steps[s]
 const explanation=scoreReason(step,steps,slots)
 const image=dreamArt(card.id)
 return `<div class="finalHighlight">
  <img src="${image}" alt="" draggable="false">
  <div><small>${i?escapeName(who(i))+'’s':'Your'} top scorer</small>
   <h3>${label}</h3>
   <strong>${stars} ★</strong>
   ${step.add||step.double?'<span>'+scoreFormula(step)+'</span>':''}
   ${explanation==='Printed stars'?'':'<span class="scoreReason">'+explanation+'</span>'}
  </div>
 </div>`
}
