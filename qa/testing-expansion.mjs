import * as M from '../lineup.mjs'
import {table} from '../online/engine.mjs'
import {botView} from '../checkpoint.mjs'
import {countSteps} from '../score-count.mjs'
import assert from 'node:assert/strict'
let counts={},names=['Alex','Des','Jo','Rob','Lex','Hank']
assert.equal(M.cards.reduce((s,c)=>s+c.count,0),100)
for(const rules of [48,49,50,51,52,53,54,55,56,57]){
 const game=M.create(()=>.2,0,4,undefined,rules)
 const deck=[...game.deck,...game.hands.flat()]
 assert.equal(deck.length,rules>=50?100:101)
 assert.equal(deck.filter(id=>id===23).length,rules>=50?1:2)
 assert.equal(M.scoringFor(rules).getCard(23).count,rules>=50?1:2)
}
assert.equal(M.localScore([6,21,8,3,0,12],1),6)
assert.equal(M.localScore([6,21,2,3,0,12],1),2)
assert.equal(M.scoringFor(50).localScore([6,21,20,3,0,14],2),8)
assert.equal(M.scoringFor(56).localScore([6,21,20,3,0,14],2),6)
assert.equal(M.localScore([6,21,20,3,0,14],2),8)
for(let seed=0;seed<130;seed++){
let n=seed%5+2,opts={seed,names:names.slice(0,n),rules:M.RULES,peaceful:true},t=table(opts),moves=[],locked=[]
while(t.q){
 let q=t.q
 assert(moves.length<600)
 const me=t.snapshot(q.i).v,other=t.snapshot((q.i+1)%n).v
 assert(!other.question)
 counts[q.type]=(counts[q.type]||0)+1
 if(q.type==='search'){
  const eligible=[...new Set(t.g.deck)].sort((a,b)=>a-b)
  assert.deepEqual(q.options.map(o=>o.id),eligible)
 }
 let idx=M.bot({...botView(t.g,q.i),rand:Math.random},q),choice=q.options[idx]
 assert(choice,q.type)
 const prev=t.g.hands[q.i].length
 t.advance(idx);moves.push(idx)
 if(q.type==='search'){
 assert.equal(t.q.type,'recoverTo')
 assert.equal(t.q.id,choice.id)
 assert.equal(t.g.hands[q.i].length,prev)
 for(const v of [...t.g.seats.map(i=>t.snapshot(i).v),t.publicView().v])
  assert.equal(v.log.find(x=>x.revealed)?.card.id,choice.id)
 }
 if(q.type==='finalSwap'){
  for(const [j,k] of locked)if(j===q.i){
   assert(q.options.some(o=>o.a===k||o.b===k))
   if(t.g.hands[j].some(id=>M.canJoinTeam(t.g.rows[j],id,k)))assert(q.options.some(o=>o.slot===k))
  }
 }
 if(q.type==='target'&&q.c!==12)assert(!q.options.some(o=>o.id===23))
 locked=t.g.rows.flatMap((r,j)=>r.flatMap((id,k)=>id===23?[[j,k]]:[]))
 for(let e of t.g.log.slice(0,3))if(e.giftFrom!=null)assert(!M.eventFor(e,null).card)
}
let replay=table({...opts,moves})
assert.deepEqual(replay.g.rows,t.g.rows)
for(let i of t.g.seats){
 let v=t.snapshot(i).v
 assert.equal(countSteps(v.players[0].slots,M.RULES).reduce((a,c)=>a+c.points,0),t.g.finalPositions[i].actual)
 M.reviewFinal(v.finalPosition,M.RULES)
}
}
console.log(counts)
