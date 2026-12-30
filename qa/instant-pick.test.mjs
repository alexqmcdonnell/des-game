import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../lineup.mjs'

function pick(id,team=[],rules=M.RULES){
 const g=M.create(()=>.3,0,2,undefined,rules)
 g.rows[0].splice(0,team.length,...team)
 g.hands=[[23,4],[6]]
 g.deck=[id,2,3,4,8,7]
 const it=M.play(g)
 let q=it.next().value
 function choose(type,fn=()=>true){
  assert.equal(q.type,type)
  const index=q.options.findIndex(fn)
  assert(index>=0)
  q=it.next(index).value
 }
 choose('play')
 choose('place')
 choose('search',x=>x.id===id)
 return {g,choose,get q(){return q}}
}
test('Deck choice is revealed before placement, and the incoming power resolves exactly once',()=>{
 const s=pick(2)
 assert.equal(s.q.type,'recoverTo')
 assert(s.g.log[0].revealed)
 assert.equal(s.g.log[0].delta,0)
 assert(!s.g.hands[0].includes(2))
 s.choose('recoverTo',o=>o.slot===2)
 assert.equal(s.g.rows[0][2],2)
 assert.equal(s.g.hands[0].length,4)
})
test('On a full team a GM pick replaces and discards or goes into hand',()=>{
 for(const keep of [true,false]){
  const s=pick(6,[4,3,8,7,1])
  s.choose('recoverTo',o=>keep?o.hand:o.slot===0)
  assert.equal(s.g.hands[0].includes(6),keep)
  assert.equal(s.g.rows[0][0],keep?4:6)
  assert.equal(s.g.trash.includes(4),!keep)
 }
})
test('A second Captain and a blocked Pull Through are hand only',()=>{
 for(const id of [14,20]){
  const s=pick(id,[14,8,2],56)
  assert.equal(s.q.options.length,1)
  s.choose('recoverTo',o=>o.hand)
  assert.equal(s.g.hands[0].at(-1),id)
 }
})
test('Prior hand-only deals replay without an extra decision',()=>{
 const s=pick(6,[],54)
 assert.notEqual(s.q.type,'recoverTo')
 assert(s.g.hands[0].includes(6))
})

test('Save a public pick for the final swap without triggering its power',()=>{
 const s=pick(2,[14,1,3,6,7])
 s.g.rows[1]=[1,2,3,4,6,7]
 s.choose('recoverTo',o=>o.hand)
 assert.equal(s.q.type,'finalSwap')
 const left=s.g.deck.length
 for(let seat=0;seat<2;seat++){
  const me=s.q.i===0
  s.choose("finalSwap",o=>me?o.id===2 && o.slot===1:o.pass)
 }
 assert.equal(s.g.rows[0][1],2)
 assert.equal(s.g.deck.length,left)
})

test('Perfect Spot is playable from Gamemaster even with the entire top row occupied',()=>{
 const s=pick(20,[14,8,2])
 s.choose('recoverTo',o=>o.slot===5)
 assert.equal(s.g.rows[0][5],20)
})
test('Perfect Spot scores by location and leaves old Pull Through deals intact',()=>{
 const blank=Array(6).fill(null)
 assert.equal(M.cards[20].power,'Perfect Spot')
 assert.equal(M.cards[20].stars,1)
 assert.deepEqual(M.places(blank,20).map(o=>o.slot),[0,1,2,3,4,5])
 for(let k=0;k<6;k++){
  assert.equal(M.localScore(blank.with(k,20),k),k===2?4:1)
  assert.equal(M.scoringFor(56).localScore(blank.with(k,20),k),3)
 }
 assert.equal(M.localScore([20,21,8,null,null,null],1),6)
 assert.equal(M.localScore([6,21,20,null,null,null],1),2)
})
test('Gamemaster can also play a chosen Chef onto an existing stack',()=>{
 const s=pick(13,[M.pancakeId(2),4,3,8,7])
 s.choose('recoverTo',o=>o.slot===0)
 assert.equal(s.g.rows[0][0],M.pancakeId(3))
 assert.deepEqual(s.g.trash,[])
})
