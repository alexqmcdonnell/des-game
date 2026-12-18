// Render from a real bystander's public snapshot, never from the actor's prompt.
import test from 'node:test'
import assert from 'node:assert/strict'
import {table} from './online/engine.mjs'
import {spectator} from './spectator.mjs'

function open(seed,id){
 const game=table({seed,names:['Rose','DJ','Kai','Des'],first:2,peaceful:false,rules:8})
 game.advance(game.q.options.findIndex(o=>o.id===id))
 game.advance(0)
 return game
}
function watch(game,seat){
 const {watch,v}=game.snapshot(seat)
 return spectator(watch,v)
}

test('online bystanders see paired throws with the challenger on the left',()=>{
 for(const first of [0,1,2]){
  const game=open(8,8)
  game.advance(game.q.options.findIndex(o=>o.target===0))
  const before=watch(game,3)
  assert.deepEqual(before,{seats:[3,1],wins:[0,0],throws:undefined,winner:null})
  assert.equal(watch(game,0),null)
  game.advance(first)
  assert.deepEqual(watch(game,3),before)
  assert.equal(watch(game,2),null)
  game.advance(2)
  const after=watch(game,3)
  assert.deepEqual(after,{...before,wins:[+(first===0),+(first===1)],throws:[first,2]})
  game.advance(1)
  assert.deepEqual(watch(game,3),after)
 }
})

test('winning point stays with the same seats when the challenged player claims the prize',()=>{
 const game=open(8,8)
 game.advance(game.q.options.findIndex(o=>o.target===0))
 for(const play of [0,1,2,0])game.advance(play)
 assert.equal(game.q.type,'target')
 assert.deepEqual(watch(game,3),{seats:[3,1],wins:[0,2],throws:[2,0],winner:1})
 assert.equal(watch(game,2),null)
 assert.equal(watch(game,0),null)
})

test('only the current Rally can contribute signs, including a draw',()=>{
 const q={type:'rps',c:8,i:3,j:2}
 const point={i:3,point:{opponent:2,throws:[1,1],wins:[0,0]}}
 assert.equal(spectator(q,{turn:3,log:[{i:3,placed:8},point]}).throws,undefined)
 const tied={turn:3,log:[point]}
 assert.deepEqual(spectator(q,tied).throws,[1,1])
 assert.deepEqual(spectator({...q,pending:2},tied),spectator({...q,pending:1},tied))
})

test('Due Diligence gives spectators a public ticker state without a separate panel',()=>{
 const game=open(1,12)
 for(const target of [3,0,1]){
  const snapshot=game.snapshot(0)
  assert.deepEqual(snapshot.watch,{type:'guess',i:2,c:12,target})
  assert.equal(snapshot.v.question,null)
  assert.equal(watch(game,0),null)
  game.advance(4)
 }
})
