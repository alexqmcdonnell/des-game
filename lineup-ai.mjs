// Evaluate the fixed 3×2 team layout using the same geometry as the rules.
import {swapped,baseId,buffet,consumed,DINER,recoverySlots,attackableTeam,cards,scoringFor,blockSpots,isProtected,places,put,pile,stackSize,pancakeId,unwrap,growth,lawnId,disturbed,PEACE_ROUNDS} from './lineup-cards.mjs?v=104'
const slots=[0,1,2,3,4,5]
// Duel Rally preferences, measured in bot rating points only (RALLY.md).
// A stronger tactical play can still win, and printed scores never change.
const duelRepeatCost=1.5,duelPrizeCost=1
// At larger tables, favor fresh opponents after an actual Rally. A blocked
// challenge never starts the clock. These preferences never limit legal moves.
function replaying(g,i,j){
 const n=g.seats?.length||g.rows.length
 const now=(g.round-1)*n+(g.turn-g.first+n)%n
 return g.log.some(({rally})=>rally&&now-rally.at<=n&&rally.pair.includes(i)&&rally.pair.includes(j))
}
function recentPickle(log,i){
 const played=e=>e.count===1&&e.placed!=null
 return log.find(played)?.placed===8||log.find(e=>e.i===i&&played(e))?.placed===8
}
const exposedSlots=row=>slots.filter(s=>row[s]!=null&&!isProtected(row,s))
// A small positional preference, never an actual scoring bonus. Once play
// ends only the printed stars and position bonuses matter.
function protectedValue(row,localScore){
 if(!row.includes(5))return 0
 let protectedStars=0
 for(const s of slots)if(row[s]!=null&&isProtected(row,s))protectedStars+=localScore(row,s)
 return Math.min(.8,protectedStars*.1)
}
function maxIndex(options,rate,rand){
 let best=-Infinity,index=0
 options.forEach((o,k)=>{
  const value=rate(o)+rand()*.025
  if(value>best){best=value;index=k}
 })
 return index
}
// DJ rearranges all six positions. Moving Lawn Care (v6) or Dining (v14)
// discards its tucks, so the starting layout can change the best score.
// Keep separate caches for saved games with earlier Concert, Dining or Jockey rules.
const stackedRemixes=new Map(),railRemixes=new Map(),diningRemixes=new Map(),remixes=new Map(),legacyRemixes=new Map(),concertRemixes=new Map()
function remixScore(row,rules,score){
 // Saved bot turns depend on the old fixed-width key. New games must
 // distinguish every stack from empty spaces, even above 31.
 const empty=rules>=5?-1:pancakeId(cards[13].count)+1
 const sorted=row.map(id=>id??empty).sort((a,b)=>a-b)
 const anchored=(rules>=6&&row.some(growth))||(rules>=14&&row.some(consumed))
 const cache=rules<11?legacyRemixes:rules<12?concertRemixes:rules<14?remixes:rules<16?diningRemixes:rules<23?railRemixes:stackedRemixes
 const key=anchored?'v6:'+row.join(','):rules>=5?sorted.join(','):sorted.reduce((n,id)=>n*(empty+1)+id,0)
 if(cache.has(key))return cache.get(key)
 const order=Array(6)
 let best=0
 function search(s,used){
  if(s===6){best=Math.max(best,score(anchored?disturbed(order,row,rules):order));return}
  let last
  for(let k=0;k<6;k++){
   if((used&(1<<k))||sorted[k]===last)continue
   last=sorted[k];order[s]=last===empty?null:last
   search(s+1,used|(1<<k))
  }
 }
 search(0,0)
 cache.set(key,best)
 return best
}
function bestGain(row,hand,closing,score,rules,activate){
 if(!hand.length)return 0
 const base=score(row),next=row.slice()
 let best=0
 for(const id of new Set(hand)){
  for(const {slot,spare} of places(row,id,closing,rules)){
   if(id===13&&stackSize(row[slot])===cards[13].count)continue
   next[slot]=pile(row,slot,id)
   const result=activate&&id===DINER?buffet(next,slot,spare,rules)?.row??next:next
   best=Math.max(best,score(result)-base)
   next[slot]=row[slot]
  }
 }
 return best
}
// Recall only a short window of public table events for an Audit. If a
// previous reveal is outside that window, assume three cards at its start.
// This misses old steals and extra draws without looking up the true count.
const recall={rush:9,attack:16,balanced:20,engine:26}
function estimate(g,j,limit=g.log.length){
 let delta=0
 for(let index=0;index<Math.min(limit,g.log.length);index++){
  const e=g.log[index]
  const k=e.audit?.rivals.indexOf(j)??-1
  if(k>=0)return Math.max(0,e.audit.actual[k]+delta)
  if(e.i===j)delta+=e.delta??0
 }
 return Math.max(0,3+delta)
}
function knownCard(g,j){
 for(const e of g.log){
  if(e.i!==j)continue
  if(e.delta<0)break
  if(e.obtained!=null)return e.obtained
 }
}
function power(id){
 if([3,6].includes(id))return 4
 if([5,10,12,13,15,17,18,19].includes(id))return 2
 if(id===16)return 1
 return 0
}
const raid=id=>id===10||id===11||id===12
const steals=id=>id===8||id===12
export function bot(g,q,style='balanced',policy=2){
 const {cards,score,localScore}=scoringFor(g.rules)
 const cover=row=>protectedValue(row,localScore)
 const {i,options}=q
 if(options.length<2)return 0
 if(q.type==='finalSwap'){
  // Pass comes first, so only a strict improvement moves a teammate.
  const scores=options.map(o=>score(o.row))
  return scores.indexOf(Math.max(...scores))
 }
 // A fresh independent uniform draw, even if our opponent already chose.
 if(q.type==='rps'||style==='random')return Math.floor(g.rand()*options.length)
 const r=g.rows[i],hand=g.hands[i]
 const rivals=(g.seats??g.rows.map((_,j)=>j)).filter(j=>j!==i)
 const total=j=>score(g.rows[j])
 const lead=Math.max(...rivals.map(total))
 const close=rivals.every(j=>!g.rows[j].includes(null))
 // All teams must still be full after the chain of powers. Know when
 // a block would hand a rival the win and when an attack buys another turn.
 const allFull=close&&!r.includes(null)
 const remaining=!allFull&&!g.closing
 const nextGain=(row,hand,closing=false)=>bestGain(row,hand,closing,score,g.rules,g.rules>=13&&remaining&&!closing)
 const pressure=style==='attack'?1.25:style==='rush'?.35:.74
 const ahead=remaining?(style==='engine'?.64:style==='rush'?0:.43):0
 const pick=rate=>maxIndex(options,rate,g.rand)
 if(q.type==='guess'){
  const n=Math.min(g.handLimit??Infinity,estimate(g,q.target,recall[style]??recall.balanced))
  return Math.max(0,options.findIndex(o=>o.n===n))
 }
 if(q.type==='trim'){
  // Prefer immediate scoring fits, useful powers and one copy of each role.
  const weights=[1,1,0,4,1,4,0,2,1,0,2,1,2,0,1,0,1,2,2,1]
  const worth=options.map(({id})=>{
   const gain=nextGain(r,[id])
   return gain+weights[baseId(id)]-(id!==13&&hand.filter(c=>c===id).length>1?2:0)
  })
  return worth.indexOf(Math.min(...worth))
 }
 function want(id){
  return nextGain(r,unwrap(id))+power(id)+(id===5&&!hand.includes(5)?3:0)
 }
 // Gifts do not fire play powers. A gifted Defender still protects
 // neighbors, and removing a Defender can open a later attack.
 function damage(j,s,gift){
  const row=g.rows[j],after=put(row,s,gift??null)
  return score(row)-score(after)+(remaining?cover(row)-cover(after):0)
 }
 function blockChance(j,spots){
  if(!spots.length)return 0
  return knownCard(g,j)===5?1:.23
 }
 function threat(j,s,gift,c=q.c){
  const victim=g.rows[j]
  if(cards[c]?.blockable&&isProtected(victim,s))return -Infinity
  const cost=damage(j,s,gift)
  // Only public geometry and a previously revealed card affect our
  // estimate of a block. A Defender already on the team cannot react.
  const spots=c===8||c===12?[]:blockSpots(victim,s)
  const chance=blockChance(j,spots)
  let blocked=cost
  for(const k of spots)blocked=Math.min(blocked,damage(j,k,5))
  const steal=steals(c)&&remaining?want(victim[s])*.3:0
  return (1-chance)*(cost+steal)+chance*blocked-Math.min(10,lead-total(j))*(remaining?.42:1)
 }
 // A Diner miss gives the other player the choice. Keep cards we
 // need and avoid supplying a strong fit on the requester's public board.
 function offerCost(id,j){
  const duplicate=hand.filter(x=>x===id).length>1
  return want(id)+(id===5&&!duplicate?3:0)+.65*nextGain(g.rows[j],[id])-(duplicate&&id!==13?1:0)
 }
 if(q.type==='offer')return pick(o=>-offerCost(o.id,q.j))
 // DJ has already rearranged the team. Exchange a hand card only if
 // the expected improvement in our hand or damage to a rival is worth it.
 function tradeRating(gift,j,s){
  const victim=g.rows[j],incoming=victim[s]
  if(gift===incoming)return 0
  const loss=damage(j,s,gift)
  const risk=blockChance(j,blockSpots(victim,s))
  const weight=allFull?1:pressure
  const swing=loss*Math.max(.2,1-(lead-total(j))*.1)
  const gain=allFull?nextGain(r,unwrap(incoming))-nextGain(r,[gift]):
   want(incoming)-want(gift)+.7*(stackSize(incoming)-1)
  return (1-risk)*(weight*swing+(allFull?.65:.36)*gain)
 }
 if(q.type==='tradeOut'||(q.type==='target'&&q.c===1)){
  function rate(o){
   if(o.pass)return .05
   if(q.targetFirst){
    if(q.type==='tradeOut')return tradeRating(o.id,q.target,q.slot)
    return Math.max(...hand.map(id=>tradeRating(id,o.target,o.slot)))
   }
   if(q.type==='target')return tradeRating(q.gift,o.target,o.slot)
   let best=-Infinity
   for(const j of rivals)for(const s of exposedSlots(g.rows[j]))
    best=Math.max(best,tradeRating(o.id,j,s))
   return best
  }
  const values=options.map(rate)
  return values.indexOf(Math.max(...values))
 }
 // Compare complete Bartender moves before choosing the target. Once
 // locked in, rate replacements only against that teammate.
 const giftCosts=new Map()
 function giftRating(id,j,s){
  if(!giftCosts.has(id))giftCosts.set(id,remaining?.3*want(id):0)
  return threat(j,s,id,11)-giftCosts.get(id)
 }
 if(q.type==='target'){
  // In a duel, prefer another comparable Rally prize to passing Pickle back.
  if(q.c===8&&rivals.length===1)return pick(o=>threat(o.target,o.slot)-
   (g.rows[o.target][o.slot]===8?duelPrizeCost:0))
  if(q.c!==11)return pick(o=>threat(o.target,o.slot))
  const gifts=[...new Set(hand)]
  return pick(o=>Math.max(...gifts.map(id=>giftRating(id,o.target,o.slot))))
 }
 if(q.type==='gift')return pick(o=>giftRating(o.id,q.j,q.slot))
 if(q.type==='block'){
  const rally=q.c===8,inspection=q.c===7,diner=q.c===9
  const targeted=!rally&&!inspection&&!diner
  // The challenge is optional for a Defender holder. Compare the best
  // public targets on each team, assuming even odds on the throws.
  const risk=j=>Math.max(0,...exposedSlots(g.rows[j]).map(k=>damage(j,k)))
  const rallyLoss=rally?(risk(i)-risk(q.attacker))*.5:0
  let dinerCard
  if(diner)dinerCard=hand.includes(q.request)?q.request:
   hand.reduce((a,b)=>offerCost(a,q.attacker)<=offerCost(b,q.attacker)?a:b)
  return pick(o=>{
   const pass=o.block==='pass'
   const after=!pass?put(r,o.slot,5):targeted?put(r,q.slot,q.gift??null):r
   const stars=score(after)
   // A Rally reopens a full board regardless of who wins.
   if(close&&!after.includes(null)&&!(pass&&rally)){
    return stars+(stars>lead?100:stars===lead?35:-60)
   }
   const rest=hand.slice()
   if(!pass)rest.splice(rest.indexOf(5),1)
   else if(diner)rest.splice(rest.indexOf(dinerCard),1)
   else if(inspection){
    // Contractor will probably take one of our best options.
    const value=rest.map(want)
    rest.splice(value.indexOf(Math.max(...value)),1)
   }
   const future=stars+nextGain(after,rest)+cover(after)
   if(!pass)return future
   if(q.c===1)return future-.35*(nextGain(g.rows[q.attacker],unwrap(r[q.slot]))-nextGain(g.rows[q.attacker],[q.gift]))
   if(rally)return future-rallyLoss+.35
   if(inspection||diner)return future-1
   return future+(steals(q.c)?-1:.45)
  })
 }
 if(q.type==='rival')return pick(o=>{
  const j=o.target
  if(q.c===8){
   const prizes=exposedSlots(g.rows[j]).map(s=>threat(j,s))
   const rematch=policy>=2&&rivals.length>1&&replaying(g,i,j)
   return prizes.length?Math.max(...prizes)-(rematch?3.5:0):-100
  }
  const known=knownCard(g,j)
  return estimate(g,j)+total(j)*.15+(known!=null?want(known):0)
 })
 if(q.type==='inspect')return pick(o=>want(o.id))
 // Older deals still use a separate mowing prompt.
 if(q.type==='mow'){
  const grown=g.rules<4&&r.some(id=>growth(id))
  return pick(o=>o.pass?0:1+(grown?1:0)+(remaining?.6:0)-.55*want(o.id)-(hand.length<2?3:0))
 }
 // Doctor can fill an empty spot without spending another turn.
 // Scoring is immediate, but a recovered action needs a future hand play.
 function recovery(row,id,s){
  if(s==null)return .43*nextGain(row,[id])+.34*power(id)
  const after=put(row,s,id),stars=score(after)
  const gain=stars-score(row)
  if(close&&!after.includes(null))return gain+(stars>lead?100:stars===lead?35:-60)
  return gain+.7+cover(after)-cover(row)
 }
 function bestRecovery(row,id){
  let best=recovery(row,id,null)
  for(const s of recoverySlots(row,g.rules))best=Math.max(best,recovery(row,id,s))
  return best
 }
 if(q.type==='recover')return pick(o=>bestRecovery(r,o.id))
 if(q.type==='recoverTo')return pick(o=>recovery(r,o.id,o.slot))
 if(q.type==='request'){
  const known=knownCard(g,q.j)
  return pick(o=>o.id===known?100:want(o.id)-2*hand.filter(id=>id===o.id).length)
 }
 if(q.type==='remix')return pick(o=>{
  const row=g.rules>=6?disturbed(o.row,r,g.rules):o.row
  return score(row)+(remaining?cover(row):0)+(o.pass?.05:0)
 })
 const attacks=raid(q.c)||options.some(o=>raid(o.id))
 const targets=rivals.filter(j=>attackableTeam(g.rows[j],g.rules))
 const exposure=c=>Math.max(0,...targets.flatMap(j=>exposedSlots(g.rows[j]).map(s=>threat(j,s,null,c))))
 const exposed=attacks?exposure(10):0
 // Each correct count earns its own attempt. An Audit reveals rivals’
 // counts but never the auditor’s own, so confidence can differ by rival.
 let prize=0,noSteal=1
 if(!g.closing&&hand.includes(12)&&(q.c===12||options.some(o=>o.id===12))){
  // Allow for the public play event that precedes our first guess.
  const memory=(recall[style]??recall.balanced)-1
  const recent=g.log.slice(0,memory)
  for(const j of targets){
   const occupied=slots.filter(s=>g.rows[j][s]!=null)
   if(!occupied.length)continue
   const fresh=g.log.length<=memory||recent.some(e=>e.audit?.rivals.includes(j))
   const hit=fresh?1:.42
   // Accurate counts bypass both the shield and the reaction.
   const values=occupied.map(s=>threat(j,s,null,12))
   const best=Math.max(...values)
   prize+=hit*Math.max(0,best)
   noSteal*=1-hit
  }
 }
 let trade,djValue
 function place(id,{slot,point,spare}){
  let row=put(r,slot,pile(r,slot,id),point)
  const rest=hand.slice()
  rest.splice(rest.indexOf(id),1)
  if(g.closing)return score(row)+(row.includes(null)?nextGain(row,rest,true):0)
  // Gluten-Free Menu is mandatory. Judge the board after consumption, including
  // newly open spots, lost position bonuses and the next possible play.
  if(id===DINER&&g.rules>=13)row=buffet(row,slot,spare,g.rules)?.row??row
  let val=id===1?remixScore(row,g.rules,score):score(row)
  if(id===3&&g.rules===24&&r[slot]==null&&!row.includes(null)){
   // The sixth spot earns a swap, even with no hand left.
   for(let a=0;a<5;a++)for(let b=a+1;b<6;b++)val=Math.max(val,score(swapped(row,a,b,g.rules)))
   if(!close)return val+.3
   return val+(val>lead?100:val===lead?35:-30)
  }
  if(id===DINER&&g.rules===12){
   const meal=buffet(row,slot,spare,g.rules)
   if(meal)val=Math.max(val,score(meal.row)+meal.food.length)
  }
  // Keep an attacker for round three when another opening scores similarly.
  if(cards[baseId(id)].attack&&(g.peaceful&&g.round<=PEACE_ROUNDS||!targets.length))
   return val+ahead*nextGain(row,rest)-.85
  const finishes=close&&!row.includes(null)
  // Estimate DJ's disruption once per play decision. Re-evaluate the
  // exact hand and board after Remix before offering any card.
  if(id===1&&rest.length){
   if(djValue==null){
    djValue=0
    const gifts=new Set(rest)
    for(const j of targets)for(const s of exposedSlots(g.rows[j])){
     const chance=1-blockChance(j,blockSpots(g.rows[j],s))
     for(const gift of gifts)djValue=Math.max(djValue,damage(j,s,gift)*chance)
    }
   }
   val+=Math.min(3,pressure*djValue*.55)
  }
  if(finishes&&!raid(id)&&id!==8){
   // Disney may pass if the extra play would cost us the lead.
   const margin=val-lead
   if(margin>=0)return val+(margin>0?100:35)
   if(id===3&&rest.length)return val+nextGain(row,rest)
   return val-30
  }
  if(id===11&&rest.length&&targets.some(j=>g.rows[j].some(x=>x!=null))){
   if(!trade){
    const ratings=rest.map(id=>{
     let best=-Infinity
     for(const j of targets)for(const s of exposedSlots(g.rows[j]))
      best=Math.max(best,giftRating(id,j,s))
     return best
    })
    const value=Math.max(...ratings)
    trade={index:ratings.indexOf(value),value}
   }
   rest.splice(trade.index,1)
   val+=pressure*trade.value*(remaining?.55:.88)
  }
  if(id===3&&rest.length){
   // Each completed extra play earns a draw, even within a chain.
   val+=nextGain(row,rest)+.3
   if(rest.includes(3)&&rest.length>1)val+=1
  }else if(ahead)val+=ahead*nextGain(row,rest)
  if(id===12){
   // One correct count is enough to reopen a board.
   if(finishes&&val<lead)val-=30*noSteal
   val+=pressure*prize
  }
  if(remaining&&!finishes)val+=cover(row)
  if(id===5&&!rest.includes(5))val-=1.2
  if(id===10&&g.round>1)val+=pressure*exposed*(remaining?.55:.88)
  if(remaining&&id===7)val+=.85
  if(id===0){
   const pool=new Set(g.trash)
   if(r[slot]!=null)for(const old of unwrap(r[slot]))pool.add(old)
   if(pool.size)val+=Math.max(...Array.from(pool,c=>bestRecovery(row,c)))
  }
  if(remaining&&id===2)val+=.57
  return val
 }
 if(g.rules>=26&&r.some(stackSize)){
  // Stack first so the next decision sees the new board and remaining hand.
  if(q.type==='play'||q.type==='endTurn'){
   const chef=options.findIndex(o=>o.id===13&&o.hand!=null)
   if(chef>=0)return chef
  }
  if(q.type==='place'&&q.c===13&&!g.closing)
   return pick(o=>stackSize(r[o.slot])?score(put(r,o.slot,pile(r,o.slot,13))):-Infinity)
 }
 if(q.type==='place')return pick(o=>place(o.id??q.c,o))
 if(q.type==='play'||q.type==='endTurn'){
  const start=options.findIndex(o=>o.mow!=null||o.eat!=null||o.mergeFrom!=null)
  if(start>=0){
   const before=score(r)+cover(r)
   const choices=options.slice(start)
   const best=maxIndex([...choices,{pass:true}],o=>{
    if(o.pass)return 0
    // Only open a spot when the new arrangement already improves the team.
    if(o.mergeFrom!=null)return score(o.row)+cover(o.row)-before-.1
    if(o.eat!=null){
     // Wait for a larger meal if there is room and time to build.
     if(o.meal===1&&r.includes(null)&&remaining)return -1
     return score(o.row)+cover(o.row)-before+o.food.length
    }
    if(o.from==null&&hand.length<2&&q.type==='play')return -1
    const next=put(r,o.mow,lawnId(growth(r[o.mow])+1))
    if(o.from!=null)next[o.from]=o.left
    const gain=score(next)+cover(next)-before
    return gain+(o.from==null?(remaining?.6:0)-.55*want(o.id):0)
   },g.rand)
   if(best<choices.length)return start+best
   if(q.type==='endTurn')return 0
   return bot(g,{...q,options:options.slice(0,start)},style,policy)
  }
  const ratings=new Map()
  return pick(o=>{
   if(o.a!=null)return score(o.row)+ahead*nextGain(o.row,hand)+(remaining?cover(o.row):0)
   if(o.pass&&(!q.extra||q.optimize))return score(r)+ahead*nextGain(r,hand)+(remaining?cover(r):0)+.05
   if(o.pass)return score(r)+(allFull?(total(i)>lead?100:total(i)===lead?35:-60):0)+.05
   if(!ratings.has(o.id))ratings.set(o.id,Math.max(...places(r,o.id,g.closing,g.rules).map(s=>place(o.id,s))))
   // In a duel also remember our own last play. At a larger table
   // use only the last card played by anyone, then spread the targets.
   const repeat=o.id===8&&!g.closing&&(rivals.length===1?recentPickle(g.log,i):
    policy>=2&&g.log.find(e=>e.count===1&&e.placed!=null)?.placed===8)
   return ratings.get(o.id)-(repeat?(policy>=2?3.5:duelRepeatCost):0)
  })
 }
 return 0
}
