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
 const {watch,v,names}=game.snapshot(seat)
 return spectator({...watch,online:true,players:names.length,turn:v.turn,
  lastEvent:v.log[0],lastThrow:v.log.find(e=>e.msg.startsWith('threw '))},i=>names[i])
}

test('online Rally keeps the same sides and reveals completed throws together',()=>{
 for(const first of [0,1,2]){
  const game=open(8,8)
  game.advance(game.q.options.findIndex(o=>o.target===0))
  const before=watch(game,3)
  assert.match(before,/Kai.*Rose/s)
  assert.doesNotMatch(before,/Rock|Paper|Scissors/)
  game.advance(first)
  assert.equal(watch(game,3),before)
  game.advance(2)
  const after=watch(game,3)
  assert.match(after,new RegExp('Kai.*'+['Rock','Paper','Scissors'][first]+'.*Rose.*Scissors','s'))
  game.advance(1)
  assert.equal(watch(game,3),after)
 }
})

test('Due Diligence gives spectators a public ticker state without a separate panel',()=>{
 const game=open(1,12)
 for(const target of [3,0,1]){
  const snapshot=game.snapshot(0)
  assert.deepEqual(snapshot.watch,{type:'guess',i:2,c:12,target})
  assert.equal(snapshot.v.question,null)
  assert.equal(watch(game,0),'')
  game.advance(4)
 }
})
