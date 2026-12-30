import {botTalk} from '../bot-talk.mjs'
// The room stores the shuffle seed and accepted option indices server-side.
// Only viewer-safe projections cross the network. No game state is global.
import {create,play,view,RULES,canCancel,eventFor,scoringFor} from '../lineup.mjs'
import {historyRecorder} from '../match-history.mjs'

// Same reproducible shuffle as local games, without any bot random calls.
function random(seed){
 return ()=>{
  seed=(seed+0x6d2b79f5)>>>0
  let x=Math.imul(seed^(seed>>>15),seed|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
 }
}

// Seat labels are tokens until a viewer is known. Never substitute real
// names in prose: a guest may be called "DJ", "Chef", or "Des".
const token=i=>'@'+i+'@'
function perspective(names,me){
 const offset=me??0
 const seat=i=>(i-offset+names.length)%names.length
 const rotate=a=>a.slice(offset).concat(a.slice(0,offset))
 function text(s){
  return s.replace(/@(\d)@(’s)?/g,(_,id,possessive)=>
   +id===me?(possessive?'your':'you'):names[id]+(possessive||''))
 }
 function prompt(p){
  const local={...p}
  for(const field of ['i','j','attacker','target']){
   if(p[field]!=null)local[field]=seat(p[field])
  }
  for(const field of ['title','hint','label','desc']){
   if(p[field])local[field]=text(p[field])
  }
  if(p.options)local.options=p.options.map(prompt)
  return local
 }
 function event(raw){
  const e=eventFor(raw,me)
  const entry={i:seat(e.i),msg:text(e.msg)}
  if(me===null){
   // The proposed Bartender replacement remains in hand if denied.
   // Its public identity belongs only in a completed exchange.
   if(entry.msg.startsWith('targeted '))entry.msg=entry.msg.replace(/ with .+\.$/,'.')
   entry.msg=entry.msg.replace(/ \([+-]?\d+ ★\)\.$/,'.')
  }
  if(e.msg.startsWith('threw ')&&entry.msg.includes(' against your ')){
   entry.msg=entry.msg.replace(/ (\d)–(\d)\.$/,' $2–$1.')
  }
  for(const k of ['delta','card','old','slot','targetSlot','blocked','count','placed','trade',
    'revealed','removed','gift','swap','optimize','final','recovered','offer','eligible','prior','stacked','eat','meal','food','mealBonus']){
   if(e[k]!==undefined)entry[k]=e[k]
  }
  if(e.talk)entry.talk={...e.talk,speaker:seat(e.talk.speaker),target:seat(e.talk.target)}
  if(e.target!=null)entry.target=seat(e.target)
  if(e.attacker!=null)entry.attacker=seat(e.attacker)
  // The mower is audible to everyone. Keep both slot indices private.
  if(e.mowed!=null)entry.mow=true
  // Only the owner needs a departure slot for animating their face-up cards.
  if(e.i===me){
   if(e.hand!=null)entry.hand=e.hand
   if(e.mowed!=null){
    entry.mowed=e.mowed
    if(e.from!=null)entry.from=e.from
   }
  }
  if(e.riffChallenge!=null)entry.riffChallenge=seat(e.riffChallenge)
  if(e.riff)Object.assign(entry,{riff:e.riff,duet:seat(e.duet),solo:e.solo})
  if(e.audit)entry.audit={...e.audit,rivals:e.audit.rivals.map(seat)}
  if(e.point)entry.point={...e.point,opponent:seat(e.point.opponent)}
  if(e.rally)entry.rally={...e.rally,pair:e.rally.pair.map(seat)}
  return entry
 }
 return {seat,rotate,prompt,event}
}

// A fresh engine starts with a peaceful opener. A saved decision stream
// without the rule flag predates it, even if nobody has made a move yet.
export function table({seed,first=0,names,keys=[],moves,peaceful=moves===undefined,rules=moves===undefined?RULES:0}){
 if(moves===undefined)moves=[]
 if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Array.isArray(moves))throw new RangeError('Invalid deal')
 if(!Array.isArray(names)||names.length<2||names.length>6||
    names.some(n=>typeof n!=='string'||!/^[\p{L}\p{N}]{1,10}$/u.test(n)||/^(you|host)$/i.test(n))||
    new Set(names.map(n=>n.toLowerCase())).size!==names.length)throw new RangeError('Invalid players')
 const g=create(random(seed),first,names.length,undefined,Number.isInteger(rules)?rules:0)
 g.peaceful=peaceful===true
 const react=botTalk(g.seats.filter(i=>keys[i]===null),g.seats.map(i=>['balanced','rush','engine','attack'][i%4]),seed)
 const stream=play(g,g.seats.map(token))
 const history=historyRecorder()
 let q=stream.next().value,closingCount=null

 function advance(index){
  if(!q||!Number.isInteger(index))throw new RangeError('Invalid move')
  const cancel=index===-1&&canCancel(q)
  if(!cancel&&(index<0||index>=q.options.length))throw new RangeError('Invalid move')
  const {turn,round}=g
  const before=g.log.length
  const next=stream.next(index)
  react(g,before,q.type==='finalSwap')
  history.step(g,turn,round,q.type==='finalSwap',next.value,cancel,q.type)
  q=next.done?null:next.value
  closingCount=turn!==g.turn?g.hands[turn].length:null
 }
 for(const index of moves)advance(index)

 function snapshot(me,simultaneous=false,lockedSeat=null){
  if(!g.seats.includes(me))throw new RangeError('Invalid seat')
  // Rotate the same three options for the defender. The private pick is
  // never part of a prompt. A locked player watches the other side choose.
  let current=q
  if(simultaneous&&['rps','riff'].includes(q?.type)&&(me===q.i||me===q.j)){
   const actor=lockedSeat===me?(me===q.i?q.j:q.i):me
   if(actor===q.j){
    const wins=q.wins?.slice().reverse()
    current={...q,i:q.j,j:q.i,...(wins?{wins,title:'Rally · '+wins.join('–')}:{})}
   }
  }
  return project(me,view(g,me),true,current)
 }

 // A spectator has no seat. Build only the public board rather than
 // copying any seat's hand, pending choice, discard pile or final position.
 function publicView(settled=false){
  const {getCard,bonuses}=scoringFor(g.rules)
  const reveal=settled&&!q
  const players=g.rows.map((row,i)=>({
   cards:[],slots:row.map(getCard),
   ...(reveal?{score:g.finalPositions[i].actual+' ★',bonuses:bonuses(row)}:{})
  }))
  return project(null,{
   peaceful:!!g.peaceful,rules:g.rules,round:g.round,turnNumber:g.turnNumber,
   closing:g.closing,players,hand:[],center:[]
  },reveal,q)
 }

 function project(me,v,reveal,q){
  const {seat,rotate,prompt,event}=perspective(names,me)
  const mine=me!==null&&q?.i===me
  // A pending choice can include the selected Des, a Contractor peek, an
  // unconfirmed DJ offer or an entire hand. Send it only to its decision maker.
  v.players=rotate(v.players)
  v.played=mine?v.played:null
  v.question=mine?prompt(q):null
  v.turn=seat(g.turn)
  // The responder's name is public. The turn stays with the attacker and
  // the possible placements and chosen response remain private.
  if(!mine&&q?.type==='block')v.responder=seat(q.i)
  v.active=q?seat(!mine&&q.type==='block'?g.turn:q.i):null
  v.finalIndex=q?.finalIndex??null
  v.phase=!q?'finished':mine||q.type==='finalSwap'?q.type:'waiting'
  v.winners=reveal?g.winners.map(seat):[]
  v.log=g.log.filter(e=>e.msg!=='let the attack through.').map(event)
  v.openCount=q?g.hands[g.turn].length:0
  v.closingCount=q?closingCount:null
  // Every screen counts the teams in the same table order, from the first
  // player clockwise, so everyone watches the same showdown.
  v.countOrder=g.seats.map(k=>seat((g.first+k)%g.seats.length))

  // A first Rally sign stays private. Only resolved guesses publish a hand count.
  let watch=null
  if(q&&!mine){
   if(q.type==='riff')watch={type:'riff',i:seat(q.i),j:seat(q.j),c:22}
   else if(q.type==='guess')watch={type:q.type,i:v.active,c:12,target:seat(q.target)}
   else if(q.type==='rps'||q.type==='target'&&q.c===8)
    watch={type:q.type,i:v.active,j:seat(q.j),c:8,...(q.wins?{wins:q.wins}:{})}
  }
  if(me===null)return {v,names:names.slice(),highlight:null,trash:[],watch,frames:[]}
  const frames=q?[]:history.frames.map(f=>({
   ...f,owner:seat(f.owner),rows:rotate(f.rows),events:f.events.map(event)
  }))
  const labels=rotate(names)
  labels[0]='You'
  // Select once in table order, then rotate the same play for each viewer.
  const best=!q&&history.highlight
  const highlight=best?{...best,actor:seat(best.actor),table:rotate(best.table),
   stages:best.stages.map(s=>({...s,i:seat(s.i)})),
   targets:best.targets.map(t=>({...t,i:seat(t.i)}))}:null
  return {v,names:labels,highlight,trash:mine&&q.type==='recover'?g.trash.slice():[],watch,frames}
 }
 return {g,get q(){return q},advance,snapshot,publicView}
}
