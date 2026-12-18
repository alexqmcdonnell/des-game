import {countSteps,scoreFormula,scoreReason} from './score-count.mjs?v=40'
import {getCard} from './lineup-cards.mjs?v=40'
import {dreamArt} from './dream-face.mjs?v=40'

// An explicit swap can even exchange two copies of the same Des. For a
// whole Remix only the final layout is public. Keep unchanged copies still
// and match each remaining card (including a Chef stack) exactly once.
export function teamSources(before,after,pair){
 const available=new Set(before.keys())
 const sources=after.map((card,to)=>{
  if(!card)return null
  const from=pair?.includes(to)?pair[1-pair.indexOf(to)]:to
  if(before[from]?.id!==card.id)return null
  available.delete(from)
  return from
 })
 return sources.map((source,to)=>{
  if(source!=null||!after[to])return source
  for(const from of available)if(before[from]?.id===after[to].id){
   available.delete(from)
   return from
  }
  return null
 })
}

const teamCard=(root,i,s)=>root.querySelector(`.formation[data-owner="${i}"] [data-slot="${s}"] .playing`)

// Measure before replacing the board. A drag starts from the lifted card,
// and a quick undo starts where the moving cards actually are on screen.
export function teamOrigins(root,i,row,held){
 if(document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return null
 const ghost=held!=null&&root.classList.contains('draggingCard')&&document.querySelector('.desDragGhost')
 const boxes=row.map((card,s)=>card&&(ghost&&held===s?ghost:teamCard(root,i,s))?.getBoundingClientRect())
 return {i,row:row.slice(),boxes,dragged:ghost?held:null}
}

// Opposing paths bend in opposite directions. Move the entire face so
// that layers of a stack and its count always land together.
export function slideTeam(root,origins,row,pace,pair){
 if(!origins)return []
 const {i,boxes,dragged}=origins
 const sources=teamSources(origins.row,row,pair)
 const flights=[]
 const cards=sources.map((from,to)=>{
  if(from==null||!boxes[from]?.width)return null
  const el=teamCard(root,i,to)
  if(!el)return null
  const a=boxes[from],b=el.getBoundingClientRect()
  if(!b.width)return null
  const x=a.left-b.left+(a.width-b.width)/2,y=a.top-b.top+(a.height-b.height)/2
  const distance=Math.hypot(x,y)
  if(distance<1&&Math.abs(a.width-b.width)<1)return null
  return {el,from,to,x,y,distance,width:b.width,scale:a.width/b.width}
 }).filter(Boolean)
 // A slow first decode can leave the current document frame well behind
 // the redraw. Give every path a shared, fresh start even on that frame.
 const startTime=performance.now()
 for(const {el,from,to,x,y,distance,width,scale} of cards){
  const initial={transform:`translate(${x}px,${y}px) scale(${scale})`}
  const rest={transform:'none'}
  if(from===to&&distance<width*.35){
   // A selection lifts a few pixels, or the whole grid shifts when the
   // controls change. Keep these cards low and moving in unison.
   const shift=el.animate([initial,rest],{id:'team-settle',duration:135,easing:'ease-out',fill:'backwards'})
   shift.startTime=startTime
   continue
  }
  const held=from===dragged,fast=pace==='Fast'&&i!==0
  const duration=held?190:fast?175:i?550:360
  const delay=cards.length>2&&!fast?flights.length*25:0
  const bend=Math.min(.36,width*.46/(distance||1))
  const tilt=Math.sign(x||y)*Math.min(6,distance/12)
  const zIndex=held?13:12-flights.length
  const layer=el.parentElement.animate([{zIndex},{zIndex}],{duration,delay,fill:'backwards'})
  const flight=el.animate([
   initial,
   {transform:`translate(${x*.5+y*bend}px,${y*.5-x*bend}px) rotate(${tilt}deg) scale(1.045)`,boxShadow:'0 10px 18px #03131560',offset:.5},
   {transform:'translateY(-2px) scale(1.02)',offset:.9},
   rest
  ],{id:'team-shift',duration,delay,fill:'backwards',easing:'cubic-bezier(.25,.56,.3,1)'})
  layer.startTime=flight.startTime=startTime
  flights.push(flight)
 }
 return flights
}

const escapeName=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
// The results panel summarizes committed cards only. Bonuses include any
// multiplier, so the featured card and the full score sheet always agree.
export function finalTable(v,who,scoreButton,total,cardButton=null){
 const rows=v.players.map((player,i)=>{
  const team=total(player.slots)
  // Reconstruct the whole team so neighboring bonuses change with the move.
  const move=v.log.find(e=>e.i===i&&(e.swap||e.final))
  if(!move)return {i,points:team,change:'Kept'}
  const before=player.slots.slice()
  if(move.final)before[move.slot]=getCard(move.stacked?move.prior:move.old)
  else{
   const [a,b]=move.swap
   ;[before[a],before[b]]=[before[b],before[a]]
  }
  const delta=team-total(before)
  return {i,points:team,change:(delta>0?'+':'')+delta+' ★'}
 }).sort((a,b)=>b.points-a.points)

 // Each standings row is followed by the six cards that earned the score,
 // laid out as they sat on the table so adjacency is easy to check.
 function team(i){
  const p=v.players[i]
  const cells=p.slots.map((c,s)=>c?'<div class="finalSlot">'+cardButton(c,c.stars+(p.bonuses[s]||0),!!p.bonuses[s])+'</div>':'<div class="finalSlot empty"></div>').join('')
  return `<tr class="finalTeamRow${v.winners.includes(i)?' victor':''}"><td colspan="3"><div class="finalTeam" aria-label="${escapeName(i?who(i)+'’s':'Your')} final team">${cells}</div></td></tr>`
 }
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
  </tr>${cardButton?team(i):''}`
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
