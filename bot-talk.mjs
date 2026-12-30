// One local commentator per deal. Reconstruct messages on replay, without
// adding moves, consuming random numbers, or reading a single hidden card.
import {baseId,cards,isProtected,localScore,score,growth,stackSize} from './lineup.mjs'

// Each line addresses a player (@). A warning also names the visible card (#).
const reactions={
 rush:['@ i just got that','@ i was almost there!!','@ there goes my turn','@ that took forever','@ let me finish my team','@ so close…'],
 attack:['you’re next @','@ i’m coming for you','@ sleep with one eye open…','@ it’s on!!','@ just wait','@ hope you’ve got security'],
 engine:['@ i had plans for that','@ you broke my combo','@ there goes my plan…','@ that one hurt','@ i was saving that','@ you ruined my setup'],
 balanced:['really @','@ of all people','@ that was cold','@ i thought we were friends…','ouch @','@ not my favourite one!!']
}
const paybacks={
 rush:['got you back @','@ now we’re even','@ my turn this time','that’s for slowing me down @'],
 attack:['payback @!!','that’s payback @','@ how does that feel','@ that was for earlier'],
 engine:['@ i remembered','@ that’s for breaking my combo','@ fair trade for earlier','@ now we’re square'],
 balanced:['@ we’re even now','remember earlier @…','@ one hit each','couldn’t let that slide @']
}
const warnings={
 rush:['stop @’s #','@’s # has to go!!','get @’s # quick','go for @’s #','@’s # is getting away from us','skipper on @’s #'],
 attack:['go after @’s #','take out @’s #','@’s # is wide open','who wants @’s #','dibs on @’s #…','please steal @’s #'],
 engine:['watch @’s #','look what @ did with #','@’s # adds up fast','do the math on @’s #','@ has # set up nicely','keep an eye on @’s #'],
 balanced:['look at @’s #','@ that # is scary','are we letting @ keep #','uh oh @’s #…','@ nice #','did you see @’s #!!']
}
export function botTalk(bots,styles,seed=0){
 // Separate from gameplay randomness so replays agree without changing any moves.
 let state=seed
 const bags=new Map()
 function say(pool,speaker,target,role=''){
  const lines=pool[styles[speaker]]??pool.balanced
  let bag=bags.get(lines)
  if(!bag?.length){
   bag=lines.slice()
   bags.set(lines,bag)
  }
  state=(Math.imul(state,1664525)+1013904223)>>>0
  const [line]=bag.splice((state>>>8)%bag.length,1)
  const [prefix,suffix]=line.replace('#',role.toLowerCase()).split('@')
  return {speaker,target,prefix,suffix}
 }
 let warnedAt=-1,lastReaction=-1,serial=0
 const warned=new Set(),reacted=new Set(),memory=new Map()
 let choice=null
 // Observe only public results. Remember whether a rival was chosen freely
 // across prompts for a gift, a block or a Rally. Never feed this into the AI.
 return ({log,rows,closing,rules},before,q,turnNumber,round)=>{
  if(!bots.length||rules!==28||q.type==='finalSwap'||closing)return
  if(q.type==='rival'||q.type==='target'&&q.c!==8){
   const rivals=new Set(q.options.map(o=>o.target).filter(i=>i!=null))
   choice=rivals.size>1?{actor:q.i,turnNumber}:null
  }
  if(before>=log.length)return
  const events=log.slice(0,log.length-before)
  for(const event of events){
   const {i,slot,target,gift}=event
   if(target==null||slot==null)continue
   const lost=event.removed??event.card?.id
   if(lost==null)continue
   // Compare only the public slot change, including its neighboring bonuses.
   const prior=rows[target].slice()
   prior[slot]=lost
   const after=prior.slice()
   after[slot]=gift??null
   const cost=score(prior)-score(after)
   if(cost<=0)continue
   const debt=memory.get(i)
   if(debt?.attacker===target&&turnNumber<=debt.expires){
    event.talk=say(paybacks,i,target)
    memory.delete(i)
    lastReaction=turnNumber
    return
   }
   if(choice?.actor!==i||choice.turnNumber!==turnNumber||!bots.includes(target))continue
   const big=stackSize(lost)>=3||growth(lost)>=4||localScore(prior,slot)>=6
   if(cost<6&&!(cost>=3&&big))continue
   if(reacted.has(target)||reacted.size>=2||turnNumber-lastReaction<3)continue
   memory.set(target,{attacker:i,expires:turnNumber+2*rows.length})
   event.talk=say(reactions,target,i)
   reacted.add(target)
   lastReaction=turnNumber
   return
  }
  // No appeals for help in a duel. At most two different rivals get a
  // callout per game. A visible combination needs to be worth breaking up.
  if(rows.length<3||round<3||warned.size>=2||round-warnedAt<2||
    turnNumber-lastReaction<2||rows.every(row=>!row.includes(null)))return
  const event=events.find(e=>e.placed!=null&&!e.final)
  if(!event||warned.has(event.i))return
  const row=rows[event.i]
  const slot=row.findIndex((id,i)=>id!=null&&!isProtected(row,i)&&localScore(row,i)>=6)
  if(slot<0)return
  const others=bots.filter(i=>i!==event.i)
  if(!others.length)return
  const speaker=others[(turnNumber+event.i+serial++)%others.length]
  const role=cards[baseId(row[slot])].name.replace(' Des','')
  event.talk=say(warnings,speaker,event.i,role)
  warned.add(event.i)
  warnedAt=round
 }
}
