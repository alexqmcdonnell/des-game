import assert from 'node:assert/strict'
import {create,play,places,reviewFinal,scoringFor,RULES} from '../lineup.mjs'
import {exploreMove} from '../explore.mjs'
const row=[14,8,3,6,2,null]
assert(RULES>=49)
assert.equal(places(row,14).length,0)
assert.equal(places(row,14,false,48).length,1)
assert.equal(exploreMove(row,'draw',5,14),row)
assert(!scoringFor(48).getCard(14).condition.includes('Only 1'))
const full=[14,8,3,6,2,8]
assert.deepEqual(places(full,14).map(o=>o.slot),[0])
assert(reviewFinal({row:full,hand:[14],actual:0}).move.row.filter(id=>id===14).length===1)
function setup(hand,team=row,deck=[8,2,4]){
 const g=create(()=>.3,0,2)
 g.peaceful=false
 g.hands=[hand,[2]]
 g.deck=deck
 g.trash=[14]
 g.rows[0].splice(0,6,...team)
 g.rows[1].splice(0,6,14,8,6,null,null,null)
 const it=play(g)
 return {g,next:(i=0)=>it.next(i).value}
}
for(const id of [1,11]){
 for(const only of [true,false]){
  const {next,g}=setup([id,14],row,[7,only?14:4])
  assert(!next().options.some(o=>o.id===14))
  assert.equal(next().type,'place')
  let p=next()
  if(id===1)p=next()
  assert.equal(p.type,'target')
  if(only)assert.deepEqual(p.options.filter(o=>!o.pass).map(o=>o.slot),[0])
  const offer=next(only?0:1)
  assert.equal(offer.type,id===1?'tradeOut':'gift')
  assert.deepEqual(offer.options.map(o=>o.hand),only?[0,1]:[1])
  next()
  assert.equal(g.rows[1][only?0:1],only?14:4)
 }
}
{
 const {next}=setup([0],[14,8,3,null,null,null])
 next();next();assert.equal(next().type,'recover')
 const p=next()
 assert.equal(p.type,'recoverTo')
 assert.deepEqual(p.options.map(o=>o.hand),[true])
}
{
 const {next}=setup([14],row,[2,14])
 assert.equal(next().i,1)
}
{
 const {next,g}=setup([14],row,[2,14])
 g.closing=true
 assert.deepEqual(next().options.map(o=>o.id),[2])
}
{
 const {next,g}=setup([8,14])
 g.rows[1][3]=g.rows[1][4]=g.rows[1][5]=6
 g.peaceful=true
 g.hands[0][0]=6
 next();next()
 let p=next()
 if(p.i===1)p=next()
 assert.equal(p.type,'finalSwap')
 assert(p.options.every(o=>o.row.filter(c=>c===14).length<=1))
 assert(p.options.some(o=>o.a===0))
}
console.log('PASS Captain placements, forced trades, Doctor, pass, exhaustion, final moves, Coach, Explore and legacy rules')
