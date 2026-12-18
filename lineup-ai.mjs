// Evaluate the fixed 3×2 team layout using the same geometry as the rules.
import {cards,score,localScore,bonuses,blockSpots,isProtected,around,vertical,doubles,builds,names,places,put,pile,stackSize,getCard,pancakeId,unwrap,growth,lawnId,disturbed,PEACE_ROUNDS} from './lineup-cards.mjs?v=60'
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
function cover(row){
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
// DJ rearranges all six positions. Since v6 a grown Lawn Care loses
// its bonus when moved, so the starting layout can change the best score.
const remixes=new Map()
function remixScore(row,rules){
 // Saved bot turns depend on the old fixed-width key. New games must
 // distinguish every stack from empty spaces, even above 31.
 const empty=rules>=5?-1:pancakeId(cards[13].count)+1
 const sorted=row.map(id=>id??empty).sort((a,b)=>a-b)
 const anchored=rules>=6&&row.some(growth)
 const key=anchored?'v6:'+row.join(','):rules>=5?sorted.join(','):sorted.reduce((n,id)=>n*(empty+1)+id,0)
 if(remixes.has(key))return remixes.get(key)
 const order=Array(6)
 let best=0
 function search(s,used){
  if(s===6){best=Math.max(best,score(anchored?disturbed(order,row):order));return}
  let last
  for(let k=0;k<6;k++){
   if((used&(1<<k))||sorted[k]===last)continue
   last=sorted[k];order[s]=last===empty?null:last
   search(s+1,used|(1<<k))
  }
 }
 search(0,0)
 remixes.set(key,best)
 return best
}
function nextGain(row,hand,closing=false){
 if(!hand.length)return 0
 const base=score(row),next=row.slice()
 let best=0
 for(const id of new Set(hand)){
  for(const {slot} of places(row,id,closing)){
   if(id===13&&stackSize(row[slot])===cards[13].count)continue
   next[slot]=pile(row,slot,id)
   best=Math.max(best,score(next)-base)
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
   return gain+weights[id]-(id!==13&&hand.filter(c=>c===id).length>1?2:0)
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
  if(c!==12&&isProtected(victim,s))return -Infinity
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
  for(const s of slots)if(row[s]==null)best=Math.max(best,recovery(row,id,s))
  return best
 }
 if(q.type==='recover')return pick(o=>bestRecovery(r,o.id))
 if(q.type==='recoverTo')return pick(o=>recovery(r,o.id,o.slot))
 if(q.type==='request'){
  const known=knownCard(g,q.j)
  return pick(o=>o.id===known?100:want(o.id)-2*hand.filter(id=>id===o.id).length)
 }
 if(q.type==='remix')return pick(o=>{
  const row=g.rules>=6?disturbed(o.row,r):o.row
  return score(row)+(remaining?cover(row):0)+(o.pass?.05:0)
 })
 const attacks=raid(q.c)||options.some(o=>raid(o.id))
 const exposure=c=>Math.max(0,...rivals.flatMap(j=>exposedSlots(g.rows[j]).map(s=>threat(j,s,null,c))))
 const exposed=attacks?exposure(10):0
 // Each correct count earns its own attempt. An Audit reveals rivals’
 // counts but never the auditor’s own, so confidence can differ by rival.
 let prize=0,noSteal=1
 if(!g.closing&&hand.includes(12)&&(q.c===12||options.some(o=>o.id===12))){
  // Allow for the public play event that precedes our first guess.
  const memory=(recall[style]??recall.balanced)-1
  const recent=g.log.slice(0,memory)
  for(const j of rivals){
   const targets=slots.filter(s=>g.rows[j][s]!=null)
   if(!targets.length)continue
   const fresh=g.log.length<=memory||recent.some(e=>e.audit?.rivals.includes(j))
   const hit=fresh?1:.42
   // Accurate counts bypass both the shield and the reaction.
   const values=targets.map(s=>threat(j,s,null,12))
   const best=Math.max(...values)
   prize+=hit*Math.max(0,best)
   noSteal*=1-hit
  }
 }
 let trade,djValue
 function place(id,{slot,point}){
  const row=put(r,slot,pile(r,slot,id),point)
  const rest=hand.slice()
  rest.splice(rest.indexOf(id),1)
  if(g.closing)return score(row)+(row.includes(null)?nextGain(row,rest,true):0)
  let val=id===1?remixScore(row,g.rules):score(row)
  // Keep an attacker for round two when another opening scores similarly.
  if(g.peaceful&&g.round<=PEACE_ROUNDS&&(cards[id].attack||id===12))
   return val+ahead*nextGain(row,rest)-.85
  const finishes=close&&!row.includes(null)
  // Estimate DJ's disruption once per play decision. Re-evaluate the
  // exact hand and board after Remix before offering any card.
  if(id===1&&rest.length){
   if(djValue==null){
    djValue=0
    const gifts=new Set(rest)
    for(const j of rivals)for(const s of exposedSlots(g.rows[j])){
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
  if(id===11&&rest.length&&rivals.some(j=>g.rows[j].some(x=>x!=null))){
   if(!trade){
    const ratings=rest.map(id=>{
     let best=-Infinity
     for(const j of rivals)for(const s of exposedSlots(g.rows[j]))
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
 if(q.type==='place')return pick(o=>place(o.id??q.c,o))
 if(q.type==='play'||q.type==='endTurn'){
  const start=options.findIndex(o=>o.mow!=null)
  if(start>=0){
   const before=score(r)+cover(r)
   const choices=options.slice(start)
   const best=maxIndex([...choices,{pass:true}],o=>{
    if(o.pass)return 0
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
   if(o.pass&&!q.extra)return score(r)+ahead*nextGain(r,hand)+(remaining?cover(r):0)+.05
   if(o.pass)return score(r)+(allFull?(total(i)>lead?100:total(i)===lead?35:-60):0)+.05
   if(!ratings.has(o.id))ratings.set(o.id,Math.max(...places(r,o.id,g.closing).map(s=>place(o.id,s))))
   // In a duel also remember our own last play. At a larger table
   // use only the last card played by anyone, then spread the targets.
   const repeat=o.id===8&&!g.closing&&(rivals.length===1?recentPickle(g.log,i):
    policy>=2&&g.log.find(e=>e.count===1&&e.placed!=null)?.placed===8)
   return ratings.get(o.id)-(repeat?(policy>=2?3.5:duelRepeatCost):0)
  })
 }
 return 0
}
const role=id=>id==null?'an empty spot':stackSize(id)>1?'Chef stack':getCard(id).name.replace(/ Des$/,'')
const rivalName=i=>i===0?'you':names[i]
const possessive=i=>i===0?'your':names[i]+(names[i].endsWith('s')?'’':'’s')
// Describe the actual shared edge. A vertical pair matters to Captain,
// and two multipliers never double the same teammate twice.
function pairing(row,s){
 const id=row[s],near=around(row,s)
 for(const k of near){
  const other=row[k],across=vertical(row,s,k)
  if(id===14&&other===14&&across)return 'These two Captains can double each other.'
  if(doubles(other,id,across)&&localScore(row,s)){
   const where=across?(s<k?' above ':' below '):' beside '
   return 'I’ll put '+role(id)+where+role(other)+' for the double.'
  }
  if(doubles(id,other,across)&&localScore(row,k)&&!alreadyDoubled(row,k,s)){
   const target=stackSize(other)>1?'my Chef stack':role(other)
   if(id===14)return 'Captain can double '+target+(k<s?' right above him.':' right below him.')
   return 'Ref can double '+target+' from here.'
  }
 }
 if(id===6&&near.length>1)return 'That gives Jockey '+near.length+' adjacent cards.'
 for(const k of near){
  const other=row[k]
  if(builds(id,other)||builds(other,id)){
   if(id===other)return 'These two '+role(id)+'s help each other.'
   const [earner,partner]=builds(id,other)?[id,other]:[other,id]
   return role(earner)+' gets a bonus next to '+role(partner)+'.'
  }
 }
}
function alreadyDoubled(row,s,except){
 return around(row,s).some(k=>k!==except&&doubles(row[k],row[s],vertical(row,s,k)))
}
export function speech(g,q,index){
 const o=q.options[index],r=g.rows[q.i],id=o.id??q.c
 if(q.type==='finalSwap'){
  if(o.pass)return 'I’ll keep my team as it is.'
  if(o.stack)return 'I’ll add my Chef to the stack for a stronger finish.'
  if(o.hand!=null)return 'I’ll replace '+role(o.old)+' with '+role(o.id)+' for a stronger finish.'
  const before=bonuses(r),after=bonuses(o.row)
  const gains=after.map((bonus,s)=>bonus-before[s===o.a?o.b:s===o.b?o.a:s])
  const k=gains.indexOf(Math.max(...gains))
  return 'I’ll swap '+role(r[o.a])+' and '+role(r[o.b])+' to boost '+role(o.row[k])+'.'
 }
 if(q.type==='endTurn'&&o.pass)return 'I’ll end my turn.'
 if(o.mow!=null)return 'I’ll tuck a card under Lawn Care for one star.'
 if(q.type==='trim')return 'I’ll discard '+role(id)+' and keep my best fits.'
 if(q.type==='rps')return 'I’m locking in my throw. First to two!'
 if(q.type==='guess')return 'I count '+o.n+(o.n===1?' card':' cards')+' in '+possessive(q.target)+' hand.'
 if(q.type==='play'){
  if(o.pass)return q.extra?'I’ll skip the extra play.':r.includes(null)?'I’ll keep my Defender to block. I’ll pass.':'I’ll pass and keep my lineup.'
  if(g.peaceful&&g.round<=PEACE_ROUNDS&&(cards[id].attack||id===12))
   return id===1?(g.rules>=6?'I can rearrange my team. No attacks yet.':'I can remix now. Trading starts next round.'):'I’ll play '+role(id)+' for the stars. No attacks yet.'
  if(g.closing)return 'I’ll fill a gap with '+role(id)+' for the stars.'
  if(id===3&&g.hands[q.i].length<2)return 'No extra play this time.'
  const noTarget=g.rows.every((row,i)=>i===q.i||row.every(c=>c==null))
  if(id===1&&(g.hands[q.i].length===1||noTarget))return 'I’ll use DJ to rearrange my team.'
  if(id===11&&(g.hands[q.i].length===1||noTarget))return 'I’m playing Bartender for the stars.'
  if(id===10&&noTarget)return 'No targets yet. I’ll take Skipper’s stars.'
  if(id===8&&noTarget)return 'No prize for me yet. I’m playing Pickle for the stars.'
  if(id===12&&noTarget)return 'I can count hands now, but there’s no one to steal yet.'
  return [
   g.trash.length?'I’ll bring back a discard.':r.includes(null)?'No discards yet. Doctor can still score.':'I can recover the teammate I replace.',
   'I’ll rearrange my team.',
   'I want two more options in hand.',
   q.extra?'Another Disney! I can keep the chain going.':'I can play another Des and draw a card afterward.',
   'Ref can double Jockey, Pickle and Skipper.',
   'I’ll put Defender on the team to protect adjacent cards.',
   'I’ll surround Jockey to earn extra stars.',
   'I want to see what a rival is saving.',
   'I’m going for a steal in the Rally.',
   'I’ll ask for a card that fits my team.',
   'I want to break a rival’s best setup.',
   'I’ll try to replace a rival’s high scorer.',
   'Get a count right and even Defender can’t stop the steal.',
   r.some(stackSize)?'Another Chef gives me a chance to stack.':'I’ll start a stack with Chef.',
   'I want Captain above or below a big scorer.',
   'I want Hiker beside low-star teammates.'
  ][id]
 }
 if(q.type==='place'){
  if(id===13&&stackSize(r[o.slot]))return 'I’ll stack '+(stackSize(r[o.slot])+1)+' Chefs in one spot.'
  if(r[o.slot]===id){
   if(cards[id].timing==='play')return 'Same spot, new '+role(id)+'. I get to use '+cards[id].power+' again.'
   return 'Another '+role(id)+' keeps my team in place.'
  }
  const placed=put(r,o.slot,id,o.point)
  if(!g.closing&&id===5){
   const neighbor=around(placed,o.slot).find(s=>placed[s]!==5)
   if(neighbor!=null)return 'I’ll put Defender beside '+role(placed[neighbor])+' for protection.'
  }
  const goal=pairing(placed,o.slot)
  if(goal)return goal
  if(r[o.slot]!=null)return 'I’ll swap out '+role(r[o.slot])+' for '+role(id)+'.'
  if(g.closing||cards[id].timing!=='play')return 'I’ll fill this gap with '+role(id)+'.'
  return 'I’ll use '+role(id)+'’s power here.'
 }
 if(q.type==='block'){
  const reason=({7:'keep my hand private',8:'stop the Rally',9:'stop the request'})[q.c]
  if(o.block==='pass'){
   if(q.c===9&&!g.hands[q.i].includes(q.request))return 'I get to choose the card, so I’ll let that through.'
   if(reason)return q.c===8?'I’ll take my chances in the Rally.':'I’ll let that through.'
   if(q.gift==null&&g.rows.every(row=>!row.includes(null)))return 'An open spot keeps the game going.'
   if(q.gift!=null)return 'I’ll take '+role(q.gift)+' and save Defender.'
   return 'I’ll save Defender and let that through.'
  }
  const purpose=reason??('save '+role(r[q.slot]))
  return 'I’ll play Defender to '+purpose+' and fill a gap.'
 }
 if(q.type==='offer')return 'I’ll give '+rivalName(q.j)+' '+role(o.id)+'.'
 if(q.type==='tradeOut')return o.pass?'I’ll skip the attack.':'I’ll give '+role(o.id)+'.'
 if(q.type==='remix'){
  if(o.pass)return 'I’ll keep these teammates together.'
  const row=g.rules>=6?disturbed(o.row,r):o.row
  for(const s of slots)if(row[s]!=null&&row[s]!==r[s]){
   const goal=pairing(row,s)
   if(goal)return goal
  }
  return 'I’ll use Remix to change the pairings.'
 }
 if(q.type==='target'){
  const victim=g.rows[o.target],after=put(victim,o.slot,q.gift??null)
  const spot=possessive(o.target)+' '+role(victim[o.slot])
  const before=bonuses(victim),now=bonuses(after)
  const broken=before.findIndex((n,s)=>s!==o.slot&&n>now[s])
  if(q.c===1)return 'I’ll swap '+role(q.gift)+' for '+spot+'.'
  if(q.c===11)return 'I’ll try to replace '+spot+'.'
  if(q.c===12)return 'I got that count right. I’ll take '+spot+(isProtected(victim,o.slot)?' through the shield.':'.')
  if(broken!==-1)return 'I’ll target '+spot+' to break up the pairing with '+role(victim[broken])+'.'
  return steals(q.c)?'I’ll try to steal '+spot+'.':'I want to knock out '+spot+'.'
 }
 if(q.type==='rival'){
  const who=rivalName(o.target)
  if(q.c===9)return 'I’ll ask '+who+' for a card. If I miss, '+(o.target?'they':'you')+' choose.'
  if(q.c===8)return g.rows[o.target].every(c=>c==null)?'I’m risking a teammate against '+who+'.':'I’ll challenge '+who+' for a chance to steal.'
  return 'I’ll see what '+who+(o.target?' has':' have')+' in hand.'
 }
 if(q.type==='request')return 'I’ll ask '+rivalName(q.j)+' for '+role(id)+'.'
 if(q.type==='inspect')return 'I’ll take the best fit for my lineup.'
 if(q.type==='recover')return 'I’ll bring back '+role(id)+' from the discards.'
 if(q.type==='recoverTo'){
  if(o.hand)return 'I’ll save '+role(id)+' in my hand.'
  return pairing(put(r,o.slot,id),o.slot)||'I’ll fill a gap with '+role(id)+' for the stars.'
 }
 if(q.type==='gift'){
  const team=g.rows[q.j],after=put(team,q.slot,id)
  const before=bonuses(team),now=bonuses(after)
  const broken=before.findIndex((n,s)=>s!==q.slot&&n>now[s])
  const who=rivalName(q.j)
  if(broken!==-1)return 'I’ll give '+who+' '+role(id)+' to weaken '+possessive(q.j)+' '+role(team[broken])+'.'
  if(id===13)return 'I’ll give '+who+' one Chef without a stack.'
  if([4,6,14,15].includes(id))return 'I’ll give away '+role(id)+' where adjacent cards help least.'
  if(id===5)return 'I’ll give '+who+' Defender. He can protect adjacent cards, but starts at zero stars.'
  return 'I can give '+who+' '+role(id)+' without triggering '+cards[id].power+'.'
 }
 return 'I’ll look for a stronger lineup.'
}
