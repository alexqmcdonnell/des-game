import test from 'node:test'
import assert from 'node:assert/strict'
import * as game from './lineup.mjs'
import {newGame} from './checkpoint.mjs'
import {table} from './online/engine.mjs'

const {reviewFinal,score,scoringFor,pancakeId,stillId,lawnId}=game
const review=(row,hand=[])=>reviewFinal({row,hand,actual:score(row)})

test('Final review treats every top-scoring choice as perfect and keeps Yoga only when passing',()=>{
 assert.equal(reviewFinal(null),null)
 const row=[1,2,3,11,13,18]
 const {move,best}=review(row)
 assert.equal(move.pass,true)
 assert.equal(move.row[5],stillId)
 assert.equal(best,score(row)+3)
 // Two different swaps give both Ref bonuses. Either deserves the same praise.
 const before=[4,1,2,10,8,13]
 const actual=score([4,8,2,10,1,13])
 const result=reviewFinal({row:before,hand:[],actual})
 assert.equal(result.best,16)
 assert.equal(result.perfect,true)
 assert.equal(score(result.move.row),actual)
})

test('Rules 25 allowed a final Chef stack, a replacement can trigger adjacency, and only a stationary lawn or meal keeps its bonus',()=>{
 const team=[1,13,3,11,14,1]
 const stack=reviewFinal({row:team,hand:[5,13,13],actual:score(team)},25)
 assert.equal(stack.move.stack,true)
 assert.equal(stack.move.hand,1)
 assert.equal(stack.move.row[1],pancakeId(2))
 assert.equal(stack.best-stack.actual,4)
 const replace=review([4,1,2,10,8,13],[8])
 assert.equal(replace.move.slot,1)
 assert.equal(replace.move.id,8)
 assert.equal(replace.best,17)
 for(const id of [lawnId(4),-6]){
  // Moving the stack itself above Captain would discard the whole bonus.
  const {move,best}=review([id,1,3,11,14,1])
  assert.deepEqual([move.a,move.b],[3,4])
  assert.equal(move.row[0],id)
  assert.equal(best,score([id,1,3,14,11,1]))
 }
})

test('Local review remembers a used hand card without changing outcomes or consuming the bot RNG',()=>{
 const s=newGame(game,{players:2,seed:2})
 let before
 for(let n=0;s.q&&n<300;n++){
  const {q,g}=s
  let pick=q.i===0?0:s.pending
  if(!q.i&&q.type==='finalSwap'){
   before={row:g.rows[0].slice(),hand:g.hands[0].slice()}
   pick=q.options.findIndex(o=>o.hand===0)
   assert(pick>=0)
  }
  s.advance(pick)
 }
 assert.equal(s.q,null)
 const position=game.view(s.g,0).finalPosition
 assert.deepEqual(position,{...before,actual:score(s.g.rows[0])})
 assert.deepEqual(s.g.hands[0],before.hand.slice(1))
 s.g.rand=()=>assert.fail('Review must never sample game randomness')
 const frozen=JSON.stringify(s.g)
 assert.deepEqual(reviewFinal(position),reviewFinal(position))
 assert.equal(JSON.stringify(s.g),frozen)
})

test('Each seat sees only its own pre-move position after scoring, including a reconstructed online room',()=>{
 for(const [players,rules] of [[2,1],[3,13],[4,14],[5,15],[6,game.RULES]]){
  const config={seed:2,first:1,names:['A','B','C','D','E','F'].slice(0,players),rules,peaceful:true}
  const t=table(config),moves=[],positions=[],options=[]
  const {score}=scoringFor(rules)
  while(t.q&&moves.length<500){
   const {q,g}=t
   let pick=q.type==='rps'&&q.i!==g.turn?1:0
   if(q.type==='finalSwap'){
    for(const me of g.seats)assert.equal(t.snapshot(me).v.finalPosition,undefined)
    positions[q.i]={row:g.rows[q.i].slice(),hand:g.hands[q.i].slice()}
    options[q.i]=q.options
    pick=q.options.length-1
   }
   moves.push(pick)
   t.advance(pick)
  }
  assert.equal(t.q,null)
  const replay=table({...config,moves})
  for(const me of t.g.seats){
   const {v,frames,highlight}=JSON.parse(JSON.stringify(replay.snapshot(me)))
   assert.deepEqual(v.finalPosition,{...positions[me],actual:score(t.g.rows[me])})
   assert.deepEqual(v.finalPosition,t.snapshot(me).v.finalPosition)
   assert.doesNotMatch(JSON.stringify([frames,highlight,v.log,v.players]),/finalPosition|"hand":\[/)
   const result=reviewFinal(v.finalPosition,v.rules)
   assert.equal(result.best,Math.max(...options[me].map(o=>score(o.row))))
   assert(options[me].some(o=>JSON.stringify(o)===JSON.stringify(result.move)))
   assert.equal(result.perfect,result.actual===result.best)
  }
 }
})

test('Coach Des never recommends adding to a stack under the new final rules',()=>{
 const row=[1,13,3,11,14,1]
 const current=review(row,[5,13,13])
 assert(!current.move.stack)
 assert(current.best<reviewFinal({row,hand:[5,13,13],actual:score(row)},25).best)
})
