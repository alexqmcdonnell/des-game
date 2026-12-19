import {countSteps,scoreFormula,scoreReason} from './score-count.mjs?v=55'
import {scoringFor,vertical} from './lineup-cards.mjs?v=60'
import {dreamArt,dreamFace} from './dream-face.mjs?v=83'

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
   const shift=el.animate([initial,rest],{id:'team-settle',duration:500,easing:'ease-in-out',fill:'backwards'})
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
// Each shared edge has one anchor, including when both neighbors earn
// points. The pointer faces the receiving card, never the source.
export function scoreEdges(steps,slots,rules){
 const {gain}=scoringFor(rules)
 const edges=new Map()
 function mark(from,to,value){
  const start=Math.min(from,to),vertical=Math.abs(from-to)===3
  const key=start+(vertical?'v':'h')
  if(!edges.has(key))edges.set(key,{start,vertical,marks:[]})
  const direction=vertical?(to>from?'down':'up'):(to>from?'right':'left')
  const {marks}=edges.get(key)
  const reciprocal=marks.find(m=>m.value===value&&m.direction!==direction)
  if(reciprocal)reciprocal.direction='both'
  else marks.push({direction,value})
 }
 for(const {slot,sources,boosters,echo} of steps){
  for(const source of sources)mark(source,slot,'+'+gain(slots[slot].id,slots[source].id,vertical(slots,slot,source)))
  // Several teammates can qualify, but a subtotal only doubles once.
  // Prefer an unoccupied edge. Legacy Concert doubles appear on the card.
  if(!echo&&boosters.length)mark(boosters.find(k=>!sources.includes(k))??boosters[0],slot,'×2')
 }
 return [...edges.values()].map(({start,vertical,marks})=>
  `<span aria-hidden="true" class="scoreEdge ${vertical?'acrossRows':'acrossColumns'}" style="grid-area:${1+Math.floor(start/3)} / ${1+start%3} / span 1 / span 1">${marks.map(({direction,value})=>
    `<span class="scoreMark ${direction}">${value}</span>`).join('')}</span>`
 ).join('')
}

// The results panel summarizes committed cards only. Bonuses include any
// multiplier, so the featured card and the full score sheet always agree.
export function finalTable(v,who,scoreButton,total,cardButton=null,avatar=()=>'',playButton=''){
 const {getCard}=scoringFor(v.rules)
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
 }).sort((a,b)=>b.points-a.points||Number(v.winners.includes(b.i))-Number(v.winners.includes(a.i)))

 // Start on the strongest scoring spot among the winning teams.
 const teams=rows.map(({i,points})=>{
  const {slots,bonuses=slots.map(()=>0)}=v.players[i]
  const best=slots.flatMap((card,s)=>card?[{i,s,card,bonus:bonuses[s],stars:card.stars+bonuses[s]}]:[])
   .sort((a,b)=>b.stars-a.stars||b.bonus-a.bonus)[0]
  return {i,points,slots,best}
 })
 const selected=teams.filter(t=>v.winners.includes(t.i)).sort((a,b)=>(b.best?.stars??0)-(a.best?.stars??0))[0]?.i??rows[0].i
 const hidden=i=>i===selected?'':' hidden'
 const owner=i=>i?escapeName(who(i))+'’s':'Your'
 let rank=0
 const standings=rows.map(({i,points,change},index)=>{
  if(index===0||rows[index-1].points!==points||v.winners.includes(i)!==v.winners.includes(rows[index-1].i))rank=index+1
  return `<tr data-standing="${i}" class="${v.winners.includes(i)?'victor':''}">
   <td><button type="button" class="teamSelect" data-team="${i}" aria-pressed="${i===selected}" aria-controls="lineup-${i}">
    <span class="finalRank">${rank}</span><span>${avatar(i)}${escapeName(who(i))}</span>${v.winners.includes(i)?'<svg class="finalCup" role="img" aria-label="Winner" viewBox="0 0 20 20"><path d="M5 3h10v4c0 4-2 6-5 6s-5-2-5-6zm0 2H2c0 4 2 5 4 5m9-5h3c0 4-2 5-4 5m-4 3v4m-4 0h8"/></svg>':''}
   </button></td>
   <td class="swapDelta">${change}</td>
   <td>${scoreButton(i)}</td>
  </tr>`
 }).join('')
 const lineups=teams.map(({i,points,slots,best})=>{
  const steps=countSteps(slots,v.rules)
  const cells=slots.map((c,s)=>{
   // An exhausted deck can leave an empty spot. Never collapse it and
   // shift the other five cards away from their scoring neighbors.
   if(!c)return '<div class="finalSlot emptyScore" aria-label="Empty spot"></div>'
   if(!cardButton)return ''
   const step=steps[s]
   const {points,add,double,boosters,sources,echo}=step
   const intrinsic=echo?'×2':add&&!sources.length?'+'+add:''
   const reason=scoreReason(step,steps,slots)
   const badge=intrinsic?`<span class="scoreOwn" aria-hidden="true">${intrinsic}</span>`:''
   const overlay=`<span class="scoreStamp" id="result-${i}-${s}"><b>${points} ★</b><span class="accessibleLabel">${escapeName(reason)}</span></span>${badge}`
   const linked=steps.filter(t=>sources.includes(t.slot)||boosters.includes(t.slot)||
    (echo&&s!==t.slot&&t.echo)||t.sources.includes(s)||t.boosters.includes(s)).map(t=>t.slot)
   return `<div class="finalSlot" data-links="${linked.join(' ')}" style="--order:${s}">${cardButton(c,c.stars,!!(add||double),'result-'+i+'-'+s)}${overlay}</div>`
  }).join('')
  return `<section id="lineup-${i}" data-show-team="${i}"${hidden(i)}>
    <div class="lineupTitle"><h3>${owner(i)} lineup</h3><strong>${points} ★</strong></div>
    <div class="finalTeam" aria-label="${owner(i).replaceAll('"','&quot;')} final team">${cells}${cardButton?scoreEdges(steps,slots,v.rules):''}</div>
   </section>`
 }).join('')
 return `<section class="matchFinal results" aria-label="Final standings">
  <div class="scoreColumn">
   <div class="standingsHead"><h3>Standings</h3><span>${v.players.length} players</span></div>
   <table aria-label="Final scores">
    <thead><tr><th scope="col">Player</th><th scope="col">Final move</th><th scope="col">Total</th></tr></thead>
    <tbody>${standings}</tbody>
   </table>
   ${playButton}
   ${teams.map(({i,best,slots})=>best?`<div data-show-team="${i}"${hidden(i)}>${highlight(best,who,slots,v.rules)}</div>`:'').join('')}
   <div class="resultActions">
    <button type="button" id="matchReplay" class="ui-secondary">Match replay</button>
    <button type="button" id="replayCount" class="ui-secondary">Replay count</button>
   </div>
  </div>
  <div class="lineupColumn" aria-live="polite">${lineups}</div>
 </section>`
}

export function selectFinalTeam(root,index){
 for(const button of root.querySelectorAll('[data-team]'))button.setAttribute('aria-pressed',String(button.dataset.team===index))
 for(const panel of root.querySelectorAll('[data-show-team]'))panel.hidden=panel.dataset.showTeam!==index
}

function highlight({i,s,card,stars},who,slots,rules){
 const label=card.height>1?card.height+' Chefs':card.name
 const steps=countSteps(slots,rules),step=steps[s]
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

export function removalLoss(card){
 return card?.meal?'Dining loses '+(card.mealBonus??2*card.meal)+'★ when replaced.':lawnLoss(card?.growth)
}

export function lawnLoss(count){
 return count?'Lawn Care loses '+count+'★ if it moves.':''
}

// Reuse the instruction line as destinations change, including after Undo.
export function swapHint(cue,hint,warning){
 const detail=cue.querySelector(':scope > span')
 detail.textContent=warning||hint
 detail.classList.toggle('lawnWarning',!!warning)
 const button=cue.querySelector('#lockMix')
 if(warning){
  detail.id='lawnWarning'
  button?.setAttribute('aria-describedby',detail.id)
 }else{
  detail.removeAttribute('id')
  button?.removeAttribute('aria-describedby')
 }
}

// A final play stays local until confirmed. Preserve the outgoing face and
// the actual hand, so changing the destination or cancelling costs no move.
export function previewFinalPlay(root,option,k,origin,rules){
 const {getCard}=scoringFor(rules)
 const {slot,hand,id,old,stack,row}=option
 const source=root.querySelector('.hand [data-hand="'+hand+'"]')
 const dest=root.querySelector('.yours [data-slot="'+slot+'"]')
 const cue=root.querySelector('.personal .cue')
 const actions=cue.querySelector('.swapActions')
 previewPlacement(root,dest,source,stack?getCard(row[slot]):getCard(id),origin)
 for(const cell of root.querySelectorAll('.yours [data-pick]')){
  cell.querySelector('button').setAttribute('aria-pressed',String(cell===dest))
 }
 const incoming=getCard(id),outgoing=stack?null:getCard(old)
 const removed=outgoing?.height>1?outgoing.height+' Chefs':outgoing?.name
 cue.querySelector('h2').textContent=stack?'Stack '+getCard(row[slot]).height+' Chefs?':'Replace '+removed+'?'
 let confirm=actions.querySelector('#lockMix')
 if(!confirm){
  confirm=document.createElement('button')
  confirm.id='lockMix'
  actions.append(confirm)
 }
 confirm.textContent=stack?'Add to stack':'Replace'
 confirm.dataset.action=k
 swapHint(cue,stack?'':'Bring in '+incoming.name+'.',removalLoss(outgoing))
}

// Keep the real slot button as the hit target. Render the proposed face over
// it and hide the hand copy until the next state is drawn.
export function previewPlacement(root,dest,source,card,origin){
 // Doctor can replace a teammate directly from discard, with no hand source.
 const prior=root.querySelector('.finalPreview')
 const start=(origin||prior||source)?.getBoundingClientRect()
 prior?.remove()
 source?.classList.add('inPreview')
 const preview=document.createElement('span')
 preview.className='playing finalPreview'
 preview.setAttribute('aria-hidden','true')
 preview.innerHTML=dreamFace(card)
 dest.append(preview)
 const end=preview.getBoundingClientRect()
 if(start?.width&&end.width&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const dx=start.left-end.left+(start.width-end.width)/2
  const dy=start.top-end.top+(start.height-end.height)/2
  preview.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+start.width/end.width+') rotate(-5deg)'},{transform:'none'}],
   {duration:240,easing:'cubic-bezier(.2,.76,.24,1)'})
 }
}

// The last regular play lands first. Keep taps off the team until the
// announcement finishes, or let a tap dismiss it without choosing a card.
export function announceOptimization(sound,pace,finish){
 const intro=document.createElement('dialog')
 intro.className='optimizationIntro'
 intro.setAttribute('aria-label','Final Optimization')
 intro.innerHTML=`<button type="button" aria-label="Final Optimization. Continue">
  <span aria-hidden="true"><i></i><i></i><i></i></span>
  <b>Final<br>Optimization</b>
 </button>`
 let timer
 function present(){
  if(document.hidden)return
  document.removeEventListener('visibilitychange',present)
  document.body.append(intro)
  intro.showModal()
  sound?.play('optimization')
  const duration=pace==='Fast'?1500:2200
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)timer=setTimeout(dismiss,duration)
  else timer=setTimeout(()=>{
   intro.classList.add('retiring')
   timer=setTimeout(dismiss,500)
  },duration-500)
 }
 if(document.hidden)document.addEventListener('visibilitychange',present)
 else present()
 function remove(){
  document.removeEventListener('visibilitychange',present)
  clearTimeout(timer)
  intro.close()
  intro.remove()
 }
 function dismiss(){
  remove()
  finish()
 }
 intro.onclick=dismiss
 intro.oncancel=e=>{e.preventDefault();dismiss()}
 return remove
}
