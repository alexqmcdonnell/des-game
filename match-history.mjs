import {scoringFor,DINER,baseId,stillId,LAWN,YOGA} from './lineup-cards.mjs?v=55'

// One placement and the resolution of its power make one play. A FastPass
// follow-up, mowing, and a rival winning a Rally start separate actions.
// Keep only public card IDs and player indices, never a hand or an option.
function highlightCandidate(before,rows,events,owner,round,final,rules){
 const {getCard,score,localScore}=scoringFor(rules)
 let play=events.find(e=>e.count===1||e.final||e.swap||e.eat!=null||e.mowed!=null)
 const hits=events.filter(e=>e.target!=null)
 const block=events.find(e=>e.blocked!=null)
 const actor=hits[0]?.i??owner
 // A recovered or deck-selected attacker owns the hit. Keep the opening
 // placements for the film, but never include reveals or cards kept in hand.
 const setup=[]
 if(actor===owner&&(hits.length||block||events.some(e=>e.riffChallenge!=null||e.point))){
  const chain=events.filter(e=>e.i===actor&&e.placed!=null&&Number.isInteger(e.slot))
  const last=chain.at(-1)
  if((last?.recovered||last?.fromDeck)&&getCard(last.placed)?.attack){
   play=last
   for(const e of chain.slice(0,-1))setup.push({card:baseId(e.placed),slot:e.slot})
  }
 }
 const affected=[actor,...hits.map(e=>e.target)]
 if(block)affected.push(block.i)
 const stages=[]
 for(const i of new Set(affected)){
  const old=before[i],row=rows[i]
  if(row.every((id,k)=>id===old[k]))continue
  stages.push({i,old,row:row.slice(),from:score(old),to:score(row)})
 }
 if(!stages.length)return
 // A removal can break adjacent bonuses. Compare whole lineups rather
 // than treating the printed value on the removed card as the loss.
 const swing=stages.reduce((sum,s)=>sum+(s.i===actor?1:-1)*(s.to-s.from),0)
 if(swing<=0)return
 const swap=play?.swap
 let card=play?.card?.id
 if(swap){
  const [a,b]=swap
  const gain=k=>localScore(rows[actor],k)-localScore(before[actor],k)
  card=rows[actor][gain(a)>gain(b)?a:b]
 }else if(play?.eat!=null)card=DINER
 else if(play?.mowed!=null)card=LAWN
 else if(actor!==owner)card=8
 else if(final&&rows[owner].includes(stillId)&&card==null)card=YOGA
 if(card==null)return
 const kind=swap?'swap':play?.eat!=null?'eat':play?.mowed!=null?'mow':actor!==owner?'counter':
  final&&card===YOGA&&!play?'pose':block?'blocked':hits.length?'attack':'play'
 // Hand attacks can involve a rival without changing their team. Count
 // the interaction, but keep the identity of the taken card private.
 const involved=events.some(e=>e.i!==owner&&e.delta<0)
 const contested=hits.length||block||events.some(e=>e.point)||involved&&getCard(card)?.attack
 const priority=contested?2+Math.max(0,new Set(affected).size-2):involved?1:0
 // The pre-action rows are already copies. Keep unchanged seats for the
 // replay too. An intercepted board attack aimed at targetSlot, not the
 // slot where Defender landed. Hand attacks have no public target slot.
 const targets=[]
 for(const e of events){
  if(e.target!=null&&Number.isInteger(e.slot))targets.push({i:e.target,slot:e.slot})
  else if(e.blocked!=null&&Number.isInteger(e.targetSlot))targets.push({i:e.i,slot:e.targetSlot})
 }
 const placement=actor===owner&&(play?.count===1||play?.recovered||play?.final)&&Number.isInteger(play.slot)
 return {actor,round,final,card:baseId(card),kind,swing,stages,priority,
  table:before,...(setup.length?{setup}:{}),...(placement?{slot:play.slot}:{}),targets}
}

// Public, completed turns only. Reactions and FastPass stay with the turn
// that triggered them. Checkpoint replay rebuilds the same history in memory.
export function historyRecorder(){
 const frames=[]
 let start=0,marker=0,previous,highlight,frameOwner
 // A turn starts at its first prompt: Lawn Care upkeep, else the play.
 function step(g,owner,round,wasFinal,next,cancel,answered){
  if(!cancel&&(!next||['play','endTurn','trim','mow','finalSwap'].includes(next.type)||
    next.type==='target'&&next.c===8&&next.i!==owner)){
   const events=g.log.slice(0,g.log.length-marker).reverse()
   previous??=g.rows.map(()=>Array(6).fill(null))
   const play=highlightCandidate(previous,g.rows,events,owner,round,wasFinal,g.rules)
   // Biggest swing first. Prefer contested plays on ties, then the latest.
   if(play&&(!highlight||play.swing>highlight.swing||
     play.swing===highlight.swing&&play.priority>=highlight.priority))highlight=play
   previous=g.rows.map(row=>row.slice())
   marker=g.log.length
  }
  if(next?.type==='play'&&next.i===owner&&(next.ate||next.mowed||next.stacked||answered==='mow'))return
  if(cancel||next&&!(next.type==='play'&&!next.extra||next.type==='mow'||next.type==='finalSwap'))return
  const events=g.log.slice(0,g.log.length-start).reverse().flatMap(e=>{
   if(e.msg==='let the attack through.')return []
   // Whitelist the visible outcome. Never store option indices, hidden
   // hand contents, private passes, throw choices or in-progress guesses.
   if(e.count===1||e.blocked!=null||e.target!=null||e.recovered||e.swap||e.final||
      e.eat!=null||e.mowed!=null||/^(passed |kept the team|inspected |asked for |recovered |rearranged |won the Rally|skipped the mowing)/.test(e.msg))
    return [{i:e.i,msg:e.msg.replace(/ [(][+−-]?\d+ ★[)]\.$/,'.')}]
   return []
  })
  frames.push({owner:frameOwner??owner,round,final:wasFinal,events,rows:g.rows.map(row=>row.slice())})
  // A Harmonize move can return control to the challenger before we save the frame.
  frameOwner=next?.i
  start=g.log.length
 }
 return {frames,step,get highlight(){return highlight}}
}

export function analyze(frames,rules){
 const {score}=scoringFor(rules)
 if(!frames.length)return null
 const empty=frames[0].rows.map(()=>Array(6).fill(null))
 const moves=frames.map((f,k)=>{
  const old=frames[k-1]?.rows||empty
  const from=old.map(score),to=f.rows.map(score)
  const delta=to.map((v,i)=>v-from[i])
  const alone=a=>a.filter(v=>v===Math.max(...a)).length===1?a.indexOf(Math.max(...a)):null
  const prev=alone(from),next=alone(to)
  return {...f,k,from,to,delta,old,prev,next,changed:prev!=null&&next!=null&&prev!==next}
 })
 // Judge the net score of
 // the entire turn. Negative voluntary replacements alone are not hits.
 let hit=null,best=null
 for(const m of moves){
  m.delta.forEach((d,i)=>{
   if(i===0&&d>0&&(!best||d>best.d))best={k:m.k,i,d}
   if(i!==m.owner&&d<0&&(!hit||d<hit.d))hit={k:m.k,i,d}
  })
 }
 const finale=moves.findIndex(m=>m.final)
 const changes=moves.slice(0,finale<0?moves.length:finale).filter(m=>m.changed)
 return {moves,hit,best,finale,changes}
}
