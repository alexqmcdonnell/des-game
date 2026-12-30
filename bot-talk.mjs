// One local commentator per deal. Reconstruct messages on replay, without
// adding moves, consuming random numbers, or reading a single hidden card.
import {baseId,cards,isProtected,localScore} from './lineup.mjs'

const reactions={
 attack:['You’re next, ','I owe you one, '],
 engine:['I’ll remember that, ','You had options, '],
 rush:['Really, ','Of all people, '],
 balanced:['Ouch, ','I saw that, ']
}

export function botTalk(bots,styles){
 let warnedAt=-1,lastReaction=-1,serial=0
 const warned=new Set(),reacted=new Set()
 return ({log,rows,closing,turnNumber,round,rules},before,final)=>{
  if(!bots.length||!(rules>=54)||before>=log.length||final||closing)return
  const events=log.slice(0,log.length-before)
  // Speak before either pick. No hidden choice or game RNG is consulted.
  const challenge=events.find(e=>e.riffChallenge!=null)
  if(challenge){
   const {i:a,riffChallenge:b}=challenge
   const speaker=bots.includes(b)?b:bots.includes(a)?a:null
   if(speaker!=null){
    const pitches={rush:'Let’s both take the free move, ',attack:'You trust me, ',engine:'One move each, ',balanced:'Harmonize with me, '}
    const style=styles[speaker]??'balanced'
    challenge.talk={speaker,target:speaker===a?b:a,prefix:pitches[style]??pitches.balanced,suffix:style==='rush'?'.':'?'}
   }
   return
  }
  for(const event of events){
   const hit=event.grudge
   if(!hit||!bots.includes(hit.victim)||reacted.has(hit.victim)||reacted.size>=2||turnNumber-lastReaction<3)continue
   const speaker=hit.victim,style=styles[speaker]??'balanced'
   const lines=reactions[style]??reactions.balanced
   event.talk={speaker,target:hit.attacker,prefix:lines[(turnNumber+speaker+serial++)%lines.length],suffix:style==='rush'?'?':'.'}
   reacted.add(speaker)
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
  const style=styles[speaker]
  const prefix=style==='attack'?'Go after ':style==='engine'?'Watch ':style==='rush'?'Stop ':'Look at '
  event.talk={speaker,target:event.i,prefix,suffix:'’s '+role+'!'}
  warned.add(event.i)
  warnedAt=round
 }
}
