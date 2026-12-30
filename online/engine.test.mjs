import {test} from 'node:test'
import assert from 'node:assert/strict'
import {table} from './engine.mjs'
import {RULES,placePrompt,scoringFor} from '../lineup.mjs'

const names=['Rose','DJ','Kai','Des']
const open=(seed,first=2)=>table({seed,first,names,peaceful:false,rules:8})
const wire=(t,me)=>JSON.parse(JSON.stringify(t.snapshot(me)))
const pick=(t,type,pred=()=>true)=>{
 assert.equal(t.q.type,type)
 const index=t.q.options.findIndex(pred)
 assert.notEqual(index,-1)
 t.advance(index)
}
const play=(t,id)=>{
 pick(t,'play',o=>o.id===id)
 pick(t,'place')
}

test('new deals give every seat a peaceful opening round and preserve DJ’s rearrangement',()=>{
 const t=table({seed:23,names})
 for(const i of t.g.seats)assert.equal(wire(t,i).v.peaceful,true)
 play(t,7) // Contractor cannot inspect a hand.
 assert.equal(t.q.i,1)
 play(t,1) // A rival now has a teammate to target.
 pick(t,'remix')
 assert.equal(t.q.type,'play')
 assert.equal(t.q.i,2)
 assert.equal(t.g.round,1)
 assert.equal(t.g.rows[0][0],7)
 const audit=table({seed:4,names,first:2})
 play(audit,12)
 assert.equal(audit.q.type,'play')
 assert.equal(audit.q.i,3)
})

test('unversioned saves keep their original first-round attack, including before the first move',()=>{
 const config={seed:18,names,moves:[]}
 const legacy=table(config)
 assert.equal(wire(legacy,0).v.peaceful,false)
 play(legacy,7)
 assert.equal(legacy.q.type,'rival')
 const replay=table({...config,moves:[0,0]})
 for(const seat of legacy.g.seats)assert.deepEqual(wire(replay,seat),wire(legacy,seat))
 const fresh=table({...config,peaceful:true,moves:[0,0]})
 assert.equal(fresh.q.type,'play')
 assert.equal(fresh.q.i,1)
})

test('Reject invalid seats and choices and never mutate caller history',()=>{
 const moves=[]
 const t=table({seed:0,names,first:2,moves})
 for(const me of [-1,4,'0',2.5,null])assert.throws(()=>t.snapshot(me),RangeError)
 for(const index of [-1,-2,t.q.options.length,'0',null,0.5])assert.throws(()=>t.advance(index),RangeError)
 for(const roster of [['a'],['a','A'],['Des','<img>'],['DJ','You']])
  assert.throws(()=>table({seed:0,names:roster}),RangeError)
 const prev=wire(t,2)
 t.advance(0)
 t.advance(-1)
 assert.deepEqual(wire(t,2),prev)
 assert.deepEqual(moves,[])
})

test('A private selection never appears in another player’s wire snapshot',()=>{
 const a=open(0),b=open(0)
 a.advance(0)
 b.advance(1)
 assert.notDeepEqual(wire(a,2).v.played,wire(b,2).v.played)
 assert.deepEqual(a.publicView(),b.publicView())
 for(const seat of [0,1,3]){
  const view=wire(a,seat)
  assert.deepEqual(view,wire(b,seat))
  assert.equal(view.v.played,null)
  assert.equal(view.v.question,null)
  assert.equal(view.watch,null)
  assert.equal(view.v.openCount,4)
  assert.doesNotMatch(JSON.stringify(view),/"(seed|deck|hands|moves|options|pending|handIndex)"|@\d@/)
 }
})

test('Contractor sees only the chosen hand, with no public acquisition identity',()=>{
 const t=open(1)
 play(t,7)
 const choice=wire(t,2).v.question.options.find(o=>o.target===2)
 assert.equal(choice.label,'Rose')
 pick(t,'rival',o=>o.target===0)
 const inspect=wire(t,2).v.question
 assert.equal(inspect.j,2)
 assert.equal(inspect.title,'Rose’s hand')
 assert.deepEqual(inspect.options.map(o=>o.id),t.g.hands[0])
 for(const seat of [0,1,3])assert.equal(wire(t,seat).v.question,null)
 const bystander=wire(t,3)
 const watching=t.publicView()
 assert.equal(watching.v.question,null)
 assert.deepEqual(watching.v.hand,[])
 assert.deepEqual(watching.names,names)
 t.g.hands[0].reverse()
 assert.deepEqual(t.publicView(),watching)
 assert.deepEqual(wire(t,3),bystander)
 t.g.hands[0].reverse()
 const taken=t.g.hands[0][1]
 pick(t,'inspect',o=>o.k===1)
 const outcome=wire(t,0).v.log.find(e=>e.msg.startsWith('inspected '))
 assert.equal(outcome.msg,'inspected your hand and took a card into Kai’s hand.')
 assert.deepEqual(Object.keys(outcome).sort(),['delta','i','msg'])
 assert.equal(wire(t,2).v.hand.at(-1).id,taken)
 assert.equal(wire(t,3).v.closingCount,4)
})

test('Defender names the responder without moving the turn or publishing their options or pass',()=>{
 const t=open(29,0)
 play(t,7)
 pick(t,'rival',o=>o.target===3)
 const q=wire(t,3).v.question
 assert.equal(q.type,'block')
 assert.equal(q.attacker,1)
 assert.equal(q.i,0)
 assert.equal(q.j,0)
 assert.equal(q.hint,'Rose wants to inspect your hand and take a card.')
 const passive=wire(t,1)
 assert.equal(passive.v.active,3)
 assert.equal(passive.v.question,null)
 assert.equal(passive.watch,null)
 assert.equal(passive.v.responder,2)
 assert.equal(wire(t,0).v.responder,3)
 assert.equal(wire(t,0).v.turn,0)
 pick(t,'block',o=>o.block==='pass')
 delete passive.v.responder
 assert.deepEqual(wire(t,1),passive)
 assert.equal(wire(t,0).v.question.type,'inspect')
})

test('Rally first throws stay secret even to the other thrower',()=>{
 const rounds=[0,1,2].map(index=>{
  const t=open(8)
  play(t,8)
  pick(t,'rival',o=>o.target===0)
  t.advance(index)
  return t
 })
 for(const t of rounds){
  assert.deepEqual(t.publicView(),rounds[0].publicView())
  for(const seat of [0,1,3])assert.deepEqual(wire(t,seat),wire(rounds[0],seat))
 }
 const t=rounds[0]
 assert.equal(wire(t,0).v.question.j,2)
 assert.deepEqual(wire(t,3).watch,{type:'rps',i:1,j:3,c:8,wins:[0,0]})
 t.advance(2)
 assert.match(wire(t,0).v.log[0].msg,/against your Scissors.*Kai won the point. 0–1\./)
 assert.match(wire(t,1).v.log[0].msg,/against Rose’s Scissors.*Kai won the point. 1–0\./)
})

test('Due Diligence publishes only the current result before the next clockwise guess on empty teams',()=>{
 const t=open(1)
 play(t,12)
 for(let k=0;k<3;k++){
  assert.equal(wire(t,2).v.question.target,k+1)
  const n=k===1?4:3
  t.advance(n)
  for(const seat of [0,1,2,3]){
   const reports=wire(t,seat).v.log.filter(e=>e.audit)
   assert.equal(reports.length,k+1)
   assert.deepEqual(reports[0].audit,{rivals:[(3+k-seat+4)%4],actual:[3],guess:[n]})
   assert.equal(reports[0].eligible,0)
  }
 }
})

test('rules 7 rooms keep all guesses before the first target',()=>{
 const old=()=>table({seed:1,first:2,names,peaceful:false,rules:7})
 const a=old(),b=old()
 for(const t of [a,b])play(t,12)
 for(let n=1;n<=3;n++){
  const q=wire(a,2).v.question
  assert.equal(q.target,n)
  assert.equal(q.title,'Due Diligence · '+names[(2+n)%4])
  a.advance(3)
  b.advance(4)
  if(n<3)for(const seat of [0,1,2,3])assert.deepEqual(wire(a,seat),wire(b,seat))
 }
 assert.deepEqual(wire(a,0).v.log.find(e=>e.audit).audit,
  {rivals:[3,0,1],actual:[3,3,3],guess:[3,3,3]})
})

test('Each seat can finish and replay the same match from its own perspective',()=>{
 const phases=new Set()
 for(const rules of [0,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,RULES])for(const n of [2,3,4,5,6]){
  const moves=[]
  const roster=['J','Des','Ana','Pat','Jo','Ji'].slice(0,n)
  const config={seed:187+n,names:roster,first:n-1,moves,peaceful:true,rules}
  const t=table(config)
  let events=0
  while(t.q){
   assert(moves.length<500)
   const {q,g}=t,me=q.i
   const {v,names,frames,highlight}=wire(t,me)
   assert.equal(highlight,null)
   assert.equal(v.peaceful,true)
   if(g.round<=2)assert(!['target','guess','tradeOut','rps','block','inspect'].includes(q.type)&&(q.type!=='rival'||q.c===16))
   assert.equal(v.question.i,0)
   assert.equal(v.active,0)
   assert.equal(v.question.options.length,q.options.length)
   assert.equal(v.log.length>=events,true)
   events=v.log.length
   assert.equal(names[0],'You')
   assert.equal(names[1],roster[(me+1)%n])
   if(!v.closing&&q.type!=='finalSwap'){
    // A Harmonize guest can act during the challenger's turn without advancing the clock.
    const expected=(v.round-1)*n+v.countOrder.indexOf(v.turn)+1
    if(v.turnNumber!==expected&&rules>=55){
     assert(g.log.some(e=>e.riff==='moves'&&e.duet===g.turn))
     assert.equal(v.round,Math.ceil(v.turnNumber/n))
    }else assert.equal(v.turnNumber,expected)
   }
   assert.equal(v.openCount,g.hands[g.turn].length)
   assert.deepEqual(v.hand.map(c=>c.id),g.hands[me])
   assert.deepEqual(frames,[])
   for(const i of g.seats){
    assert.deepEqual(v.players[i].slots.map(c=>c?.id??null),g.rows[(i+me)%n].slice())
   }
   if(q.type==='place'){
    const {c,closing,extra,hand}=v.question
    const row=v.players[0].slots.map(c=>c?.id??null)
    assert.deepEqual(placePrompt(row,c,closing,extra,hand,rules),v.question)
   }
   phases.add(q.type)
   // Choose options as seen in the browser. Rally players choose different signs.
   const k=q.type==='rps'&&q.i!==g.turn?1:0
   moves.push(k)
   t.advance(k)
   if(moves.length%11===0)assert.deepEqual(wire(table(config),me),wire(t,me))
  }
  assert.throws(()=>t.advance(0),RangeError)
  const replay=table(config)
  for(const me of t.g.seats){
   const result=wire(t,me)
   assert.deepEqual(wire(replay,me),result)
   const {v,frames}=result
   assert.equal(v.question,null)
   assert.equal(v.active,null)
   assert.equal(v.openCount,0)
   assert.equal(frames.filter(f=>f.final).length,n)
   assert.deepEqual(frames.at(-1).rows.map(scoringFor(v.rules).score),v.players.map(p=>parseInt(p.score)))
   assert.deepEqual(v.winners,t.g.winners.map(i=>(i-me+n)%n))
   assert.doesNotMatch(JSON.stringify(frames),/let the attack through|"hand":|@\d@/)
   assert(v.log.filter(e=>e.i!==0).every(e=>e.hand==null))
  }
 }
 for(const name of ['play','place','rival','target','finalSwap'])assert(phases.has(name))
})

test('six-seat highlights preserve public lineups and target order in every perspective',()=>{
 for(const [seed,kind,actor,round,card,slot,hits] of [
  [1,'attack',2,19,12,3,[[3,0],[4,0],[5,0],[0,0],[1,0]]],
  [26,'counter',0,8,8,undefined,[[3,1]]],
  [400,'blocked',5,4,10,4,[[0,0]]]
 ]){
  const t=table({seed,names:['A','B','C','D','E','F'],rules:16,peaceful:true})
  let before
  while(t.q){
   const {q,g}=t
   // The challenger has already played Pickle when the rival wins the steal.
   const start=kind==='counter'?q.type==='target'&&q.c===8:q.type==='place'&&q.c===card
   if(start&&q.i===actor&&g.round===round)before=g.rows.map(row=>row.slice())
   const choice=q.type==='guess'?q.options.findIndex(o=>o.n===g.hands[q.target].length):
    q.type==='rps'&&q.i!==g.turn?1:0
   t.advance(choice)
  }
  assert.ok(before)
  for(const me of t.g.seats){
   const h=wire(t,me).highlight
   const seat=i=>(i+6-me)%6
   assert.equal(h.kind,kind)
   assert.equal(h.actor,seat(actor))
   assert.equal(h.card,card)
   assert.equal(h.slot,slot)
   assert.deepEqual(h.table,before.slice(me).concat(before.slice(0,me)))
   assert.deepEqual(h.targets,hits.map(([i,slot])=>({i:seat(i),slot})))
   for(const s of h.stages)assert.deepEqual(s.old,h.table[s.i])
   assert.doesNotMatch(JSON.stringify(h),/hand|picks|throws|guess|log|options/)
  }
 }
})

test('every seat sees the final count in the same table order',()=>{
 const t=table({seed:42,first:1,names:['Ann','Bo','Cy','Di']})
 const orders=t.g.seats.map(i=>{
  const {v,names}=t.snapshot(i)
  return v.countOrder.map(k=>k===0?['Ann','Bo','Cy','Di'][i]:names[k])
 })
 for(const order of orders)assert.deepEqual(order,['Bo','Cy','Di','Ann'])
})

test('Only the active player sees mowing options. Reconnect and replay keep the sacrificed card hidden.',()=>{
 const config={seed:6,first:0,names:['A','B'],peaceful:true,rules:4}
 const t=table(config)
 pick(t,'play',o=>o.id===19)
 pick(t,'place')
 assert.equal(t.q.type,'endTurn')
 assert.equal(wire(t,1).v.question,null)
 const k=t.q.options.findIndex(o=>o.reserve===0)
 assert(k>0)
 t.advance(k)
 const replay=table({...config,moves:[3,0,k]})
 assert.deepEqual(wire(t,1),wire(replay,1))
 assert.deepEqual(wire(t,1).trash,[])
 const event=wire(t,1).v.log.find(e=>e.msg.startsWith('tucked'))
 assert.equal(event.card,undefined)
 assert.equal(event.hand,undefined)
 assert.equal(event.mow,true)
 assert.equal(event.mowed,undefined)
 assert.equal(event.from,undefined)
 const privateEvent=wire(t,0).v.log.find(e=>e.msg.startsWith('tucked'))
 assert.equal(privateEvent.mow,true)
 assert.equal(privateEvent.mowed,0)
 assert.equal(privateEvent.hand,0)
 assert.equal(privateEvent.from,undefined)
 assert(!event.msg.includes('Skipper'))
 assert.equal(wire(t,1).v.players[1].slots[0].growth,1)
})

test('Rule 5 replays of teammate mowing expose the source only to its owner',()=>{
 const t=table({seed:6,names:['A','B'],rules:5})
 assert.equal(t.g.rules,5)
 play(t,19)
 pick(t,'endTurn',o=>o.pass)
 play(t,0)
 play(t,10)
 pick(t,'endTurn',o=>o.from===1&&o.mow===0)
 const event=seat=>wire(t,seat).v.log.find(e=>e.msg.startsWith('tucked'))
 assert.equal(event(0).from,1)
 assert.equal(event(0).mowed,0)
 assert.equal(event(0).hand,undefined)
 for(const field of ['from','mowed','hand','card'])assert.equal(event(1)[field],undefined)
})

test('A fifth tuck survives multiplayer replay while a saved four-tuck deal keeps its choices',()=>{
 // Two real seats, four rounds. Seat A tucked once in each round.
 const moves=[3,0,1,1,0, 3,0,0,3,0,0, 2,0,0,0,0,6,0,0,0,0,1, 2,0,0,0,0,0]
 const deal={seed:6,names:['A','B'],peaceful:true,moves}
 const old=table({...deal,rules:4})
 assert.equal(wire(old,0).v.players[0].slots[0].growth,4)
 assert(!old.q.options.some(o=>o.mow===0))
 const current=table({...deal,rules:5})
 const choice=current.q.options.findIndex(o=>o.mow===0&&o.reserve===0)
 assert(choice>=0)
 current.advance(choice)
 const restored=table({...deal,rules:5,moves:[...moves,choice]})
 for(const me of [0,1]){
  assert.deepEqual(wire(restored,me),wire(current,me))
  assert.equal(wire(restored,me).v.players[me].slots[0].growth,5)
 }
})

test('Weekly Mowing offers only hand cards in a new online game',()=>{
 const t=table({seed:779,names:['A','B']})
 assert.equal(t.g.rules,RULES)
 play(t,19)
 pick(t,'endTurn',o=>o.pass)
 play(t,0)
 play(t,10)
 const choices=t.q.options.filter(o=>o.mow===0)
 assert(choices.length)
 assert(choices.every(o=>Number.isInteger(o.reserve)&&o.from===undefined))
 pick(t,'endTurn',o=>o.reserve===0&&o.mow===0)
 assert.equal(t.g.rows[0][1],10)
 assert.equal(t.g.tucked[0][0].length,1)
})

test('Rules 15 reject a fifth mow on the wire, while saved rules 14 deals replay the same choice',()=>{
 const deal={seed:43,names:['A','B'],peaceful:true,moves:[0,0,1,0,0,3,1,0,1,0,2,0,0,1,0,1,1,0]}
 const fresh=table({...deal,rules:15}),old=table({...deal,rules:14})
 const state=wire(fresh,0)
 assert.equal(state.v.players[0].slots[0].growth,4)
 assert.deepEqual(state.v.hand.map(c=>c.id),[7])
 assert.deepEqual(state.v.question.options.map(o=>o.hand),[0])
 const fifth=old.q.options.findIndex(o=>o.mow===0)
 assert.notEqual(fifth,-1)
 assert.throws(()=>fresh.advance(fifth),RangeError)
 assert.deepEqual(wire(fresh,0),state)
 old.advance(fifth)
 const replay=table({...deal,rules:14,moves:[...deal.moves,fifth]})
 for(const seat of [0,1]){
  const snapshot=wire(replay,seat)
  assert.deepEqual(snapshot,wire(old,seat))
  assert.equal(snapshot.v.players[seat].slots[0].growth,5)
 }
})

test('A public block credits the right attacker and defender from every seat',()=>{
 const t=open(29,0)
 play(t,7)
 pick(t,'rival',o=>o.target===3)
 pick(t,'block',o=>o.block==='place')
 const {v}=t.publicView()
 const event=v.log.find(e=>e.blocked===7)
 assert.equal(event.i,3)
 assert.equal(event.attacker,0)
 assert.equal(event.hand,undefined)
 for(const me of t.g.seats){
  const {v,names}=wire(t,me)
  const e=v.log.find(e=>e.blocked===7)
  assert.equal(names[e.i],me===3?'You':'Des')
  assert.equal(names[e.attacker],me===0?'You':'Rose')
 }
})

test('Only the owner gets Eat? and both seats see a replayed Buffet',()=>{
 const deal={seed:17,names:['Rose','Kai'],rules:12,peaceful:true}
 const t=table(deal),moves=[]
 function choose(type,predicate){
  const k=t.q.options.findIndex(predicate)
  moves.push(k)
  pick(t,type,predicate)
 }
 for(const id of [13,13,9]){
  choose('play',o=>o.id===id)
  choose('place',()=>true)
 }
 assert.equal(wire(t,1).v.question,null)
 assert.equal(wire(t,0).v.question.options.find(o=>o.eat===1).meal,1)
 choose('endTurn',o=>o.eat===1)
 const restored=table({...deal,moves})
 for(const i of [0,1]){
  assert.deepEqual(wire(restored,i),wire(t,i))
  const team=wire(restored,i).v.players[i]
  assert.equal(team.slots[0],null)
  assert.equal(team.slots[1].meal,1)
  assert.equal(team.score,'2 ★')
 }
})

test('Gluten-Free Menu resolves in the placement move for both seats and on replay',()=>{
 const deal={seed:17,names:['Rose','Kai'],rules:13,peaceful:true}
 const t=table(deal),moves=[]
 for(const id of [13,13,9]){
  moves.push(t.q.options.findIndex(o=>o.id===id),0)
  play(t,id)
 }
 assert.equal(t.q.i,1)
 assert.equal(t.q.type,'play')
 const restored=table({...deal,moves})
 for(const me of [0,1]){
  const snapshot=wire(t,me)
  assert.deepEqual(wire(restored,me),snapshot)
  const team=snapshot.v.players[me]
  assert.equal(team.slots[0],null)
  assert.equal(team.slots[1].power,'Gluten-Free Menu')
  assert.equal(team.slots[1].meal,1)
  assert.equal(team.score,'2 ★')
  assert.deepEqual(snapshot.v.log.filter(e=>e.eat!=null).map(e=>[e.i,e.eat,e.meal]),[[me,1,1]])
  assert.ok(!snapshot.v.question?.options.some(o=>o.eat!=null))
 }
})

for(const [seed,attack,opening,refill] of [
 [124,12,[14,6,9,6,15],17],
 [168,1,[4,18,9,17,13],4],
 [433,8,[4,17,9,17,13],6]
]){
 for(const rules of [13,14])test('Rules '+rules+' · Dining arrives empty after '+({12:'Due Diligence',1:'Remix',8:'Rally'})[attack]+' and eats again on a fresh play',()=>{
  const deal={seed,names:['Rose','Kai'],rules,peaceful:true}
  const t=table(deal),moves=[]
  function take(type,match){
   assert.equal(t.q.type,type)
   const index=t.q.options.findIndex(match)
   assert.ok(index>=0)
   moves.push(index)
   t.advance(index)
  }
  function place(id,slot){
   take('play',o=>o.id===id)
   take('place',o=>o.slot===slot)
  }
  // Rose ate the first card on turn two. Kai challenges in round three.
  const slots=[0,0,1,2,5,3]
  ;[...opening,attack].forEach((id,i)=>place(id,slots[i]))
  assert.deepEqual(t.g.tucked[0][1],[opening[0]])
  if(attack===12)take('guess',o=>o.n===3)
  if(attack===1)take('remix',o=>o.pass)
  if(attack===8){
   take('rival',o=>o.target===0)
   for(let k=0;k<2;k++){
    take('rps',o=>o.throw==='Paper')
    take('rps',o=>o.throw==='Rock')
   }
  }
  take('target',o=>o.target===0&&o.slot===1&&o.card.meal===1)
  if(attack===1)take('tradeOut',o=>o.hand===0)
  assert.deepEqual(t.g.trash,[opening[0]])
  assert.deepEqual(t.g.tucked[0][1],[])
  const hand=wire(t,1).v.hand.filter(c=>c.id===9)
  assert.equal(hand.length,1)
  assert.equal(hand[0].stars,rules===13?0:2)
  assert.equal(hand[0].meal,undefined)
  assert.deepEqual(wire(table({...deal,moves}),1),wire(t,1))
  place(refill,0)
  place(9,1)
  assert.deepEqual(t.g.tucked[1][1],[opening[1],opening[3]])
  for(const me of [0,1]){
   const after=wire(t,me)
   assert.equal(after.v.players[1-me].slots[1].meal,2)
   assert.equal(after.v.players[1-me].bonuses[1],rules===13?4:2)
   assert.deepEqual(wire(table({...deal,moves}),me),after)
  }
 })
}

test('the choice of two Dining neighbors stays private and all seats replay the same pair',()=>{
 const deal={seed:17,names:['Rose','Kai'],rules:14,peaceful:true}
 const t=table(deal),moves=[]
 function select(type,predicate){
  assert.equal(t.q.type,type)
  const k=t.q.options.findIndex(predicate)
  assert.notEqual(k,-1)
  moves.push(k)
  t.advance(k)
 }
 for(const [id,slot] of [[13,0],[4,0],[5,2],[4,1],[5,4],[13,2]]){
  select('play',o=>o.id===id)
  select('place',o=>o.slot===slot)
 }
 const before=wire(t,1)
 select('play',o=>o.id===9)
 const choices=wire(t,0).v.question.options.filter(o=>o.slot===1)
 assert.deepEqual(choices.map(o=>o.spare).sort(),[0,2,4])
 const waiting=wire(t,1)
 assert.equal(waiting.v.question,null)
 assert.deepEqual(waiting.v.players,before.v.players)
 assert.deepEqual(waiting.v.log,before.v.log)
 assert.deepEqual(wire(table({...deal,moves}),0),wire(t,0))
 const invalid=t.q.options.length
 assert.throws(()=>t.advance(invalid),RangeError)
 assert.deepEqual(wire(t,1),waiting)
 for(const {spare} of choices){
  const k=t.q.options.findIndex(o=>o.slot===1&&o.spare===spare)
  const copy=table({...deal,moves})
  copy.advance(k)
  const replay=table({...deal,moves:[...moves,k]})
  const food=[0,2,4].filter(s=>s!==spare)
  for(const seat of [0,1]){
   const state=wire(copy,seat)
   assert.deepEqual(wire(replay,seat),state)
   const team=state.v.players[seat]
   assert.equal(team.slots[1].stars,2)
   assert.equal(team.slots[1].meal,2)
   assert.equal(team.slots[1].mealBonus,2)
   assert.equal(team.slots[spare].id,spare===0?13:5)
   assert.ok(food.every(s=>!team.slots[s]))
   const event=state.v.log.find(e=>e.eat===1)
   assert.deepEqual(event.food.slice().sort(),food)
   assert.equal(event.mealBonus,2)
  }
 }
})

test('deck revisions change one copy each and old seeds keep their original deal',()=>{
 const deal=rules=>{
  const {g}=table({seed:2026,names:['Alex','Sam'],rules})
  return [...g.deck,...g.hands.flat()]
 }
 const old=deal(19),fresh=deal(20),current=deal(28),expanded=deal()
 assert.equal(expanded.length,100)
 assert.deepEqual([20,21,22,23].map(id=>expanded.filter(card=>card===id).length),[3,3,3,1])
 assert.equal(current.length,90)
 assert.deepEqual(current.filter((id,i)=>id!==fresh[i]),[10])
 assert.deepEqual(fresh.filter((id,i)=>id!==current[i]),[9])
 assert.equal(current.filter(id=>id===9).length,4)
 assert.equal(current.filter(id=>id===10).length,6)
 assert.equal(fresh.length,90)
 assert.deepEqual(fresh.filter((id,i)=>id!==old[i]),[2])
 assert.deepEqual(old.filter((id,i)=>id!==fresh[i]),[3])
 assert.equal(fresh.filter(id=>id===2).length,4)
 assert.equal(fresh.filter(id=>id===3).length,3)
})
