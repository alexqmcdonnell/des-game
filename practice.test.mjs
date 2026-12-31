import test from 'node:test'
import assert from 'node:assert/strict'
import {dealPractice,checkPractice,restorePuzzle,recordMove} from './practice-puzzles.mjs'
import {cards,baseId,score,stackSize,growth} from './lineup.mjs'

test('Practice deals fit the deck and have exactly one best move across swaps, plays and holds',()=>{
 let seed=811
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
 const seen=new Set(),types=new Set()
 const wins={swap:0,replace:0,keep:0,chef:0,lawn:0}
 for(let i=0;i<1000;i++){
  const puzzle=dealPractice(random),{row,hand,moves}=puzzle
  assert.ok(restorePuzzle({row,hand}))
  assert.equal(moves[0].pass,true)
  assert.equal(row.length,6)
  assert.equal(hand.length,3)
  for(const id of hand)assert.doesNotMatch(cards[id].name,/^(Yoga|Security) Des$/)
  const left=cards.map(c=>c.count)
  for(const id of row.concat(hand)){
   types.add(baseId(id))
   left[baseId(id)]-=stackSize(id)||1
   assert.ok(left[baseId(id)]>=0)
  }
  if(row.some(growth))wins.lawn++
  if(row.some(id=>stackSize(id)>1))wins.chef++
  assert.ok(left.reduce((a,b)=>a+b)>=row.reduce((a,id)=>a+growth(id),0))
  assert.ok(row.filter(id=>id===14).length<=1)
  seen.add(row.join()+':'+hand.join())
  const scores=moves.map(m=>score(m.row)),max=Math.max(...scores)
  const best=moves.filter((_,j)=>scores[j]===max)
  assert.equal(best.length,1)
  const chosen=best[0]
  wins[chosen.pass?'keep':chosen.a!=null?'swap':'replace']++
  const correct=checkPractice(puzzle,chosen,random)
  assert.ok(correct.perfect)
  assert.equal(correct.move,chosen)
  assert.equal(correct.best,max)
  assert.doesNotMatch(correct.reason,/undefined|NaN/)
  const miss=checkPractice(puzzle,moves[scores.indexOf(Math.min(...scores))],random)
  assert.equal(miss.perfect,false)
  assert.equal(score(miss.move.row),max)
 }
 assert.equal(types.size,cards.length)
 assert.equal(seen.size,1000)
 console.log(wins)
 for(const count of Object.values(wins))assert.ok(count>30)
})

test('Tied saves are replaced and even the fallback has a unique winner',()=>{
 assert.equal(restorePuzzle({row:[17,16,14,9,25,11],hand:[10,6,15]}),undefined)
 for(const id of [5,18])assert.equal(restorePuzzle({row:[0,2,8,9,16,21],hand:[id,14,13]}),undefined)
 const puzzle=dealPractice(()=>0)
 assert.equal(puzzle.moves.filter(m=>score(m.row)===puzzle.best).length,1)
})

test('Invalid saves are discarded and mistakes reset only the active streak',()=>{
 for(const row of [[14,14,1,2,3,4],[23,23,1,2,3,4],[1,2,3,4,5,999],[1,2,3]])
  assert.equal(restorePuzzle({row,hand:[6,7,8]}),undefined)
 let record={streak:0,best:0}
 for(const win of [true,true,true,false,true])record=recordMove(record,win)
 assert.deepEqual(record,{streak:1,best:3})
})
