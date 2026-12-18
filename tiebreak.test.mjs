import test from 'node:test'
import assert from 'node:assert/strict'
import {startTie,throwTie,tieView} from './tiebreak.mjs'

test('every pair of signs, including draws, follows the ordinary rally rules',()=>{
 assert.equal(startTie([0],[0,1]),null)
 for(let a=0;a<3;a++)for(let b=0;b<3;b++){
  const tie=startTie([0,2],[2,0,1])
  assert(!throwTie(tie,1,a))
  assert(!throwTie(tie,0,3))
  assert(throwTie(tie,2,a))
  assert(!throwTie(tie,2,b))
  assert(throwTie(tie,0,b))
  const winner=a===b?null:(a-b+3)%3===1?0:1
  assert.equal(tie.last.winner,winner)
  assert.deepEqual(tie.wins,[+(winner===0),+(winner===1)])
  assert.deepEqual(tieView(tie,2,3).last.pair,[0,1])
 }
})

test('every leader gets a match and only a second win advances a seat',()=>{
 for(let n=2;n<=6;n++){
  const order=Array.from({length:n},(_,k)=>(1+k)%n)
  const tie=startTie(order.toReversed(),order)
  const played=new Set()
  for(let i=0;i<n-1;i++){
   const [a,b]=tie.queue
   played.add(a);played.add(b)
   for(const [x,y] of [[1,0],[0,0],[2,0],[0,2]]){
    assert.equal(tie.queue.length,n-i)
    assert(throwTie(tie,a,x))
    assert(throwTie(tie,b,y))
   }
   assert.deepEqual(tie.last.wins,[2,1])
  }
  assert.equal(played.size,n)
  assert.equal(tie.queue.length,1)
  assert.equal(tieView(tie,tie.queue[0],n).champion,0)
  assert(!throwTie(tie,tie.queue[0],0))
 }
})
