// One local commentator per deal. Reconstruct messages on replay, without
// adding moves, consuming random numbers, or reading a single hidden card.
import {baseId,cards,isProtected,localScore} from './lineup.mjs'

// Each line addresses a player (@). A warning also names the visible card (#).
const pitches={
 rush:['@ free move each','@ let’s keep this moving','quick duet @','@ i need that move','both go green @','@ free move please…'],
 attack:['@ do you trust me','@ don’t make me regret this','your call @…','@ tempted to solo','@ feeling brave','@ i can behave for one turn'],
 engine:['@ one move each','@ we can both use a move','@ think of the free move','easy deal @','@ green makes sense here','@ let’s make this work'],
 balanced:['pick harmony with me @','@ duet','@ we good','@ sing with me!!','@ promise you’ll go green','@ i’ll trust you this time…']
}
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
 const warned=new Set(),reacted=new Set(),paid=new Set()
 return ({log,rows,closing,turnNumber,round,rules},before,final)=>{
  if(!bots.length||!(rules>=54)||before>=log.length||final||closing)return
  const events=log.slice(0,log.length-before)
  // Speak before either pick. No hidden choice or game RNG is consulted.
  const challenge=events.find(e=>e.riffChallenge!=null)
  if(challenge){
   const {i:a,riffChallenge:b}=challenge
   const speaker=bots.includes(b)?b:bots.includes(a)?a:null
   if(speaker!=null){
    challenge.talk=say(pitches,speaker,speaker===a?b:a)
   }
   return
  }
  // Payback gets the line over a second complaint from the other bot.
  const reply=events.find(e=>e.payback!=null&&bots.includes(e.i)&&!paid.has(e.payback))
  if(reply){
   paid.add(reply.payback)
   reply.talk=say(paybacks,reply.i,reply.target)
   lastReaction=turnNumber
   return
  }
  for(const event of events){
   const hit=event.grudge
   if(!hit||!bots.includes(hit.victim)||reacted.has(hit.victim)||reacted.size>=2||turnNumber-lastReaction<3)continue
   event.talk=say(reactions,hit.victim,hit.attacker)
   reacted.add(hit.victim)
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
  const slot=row.findIndex((id,i)=>id!=null&&baseId(id)!==23&&!isProtected(row,i)&&localScore(row,i)>=6)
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
