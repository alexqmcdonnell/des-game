// node --test table-motion.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {drawGroups} from './table-motion.mjs'

const draw=(i,delta)=>({i,delta,msg:'drew '+delta+' card'+(delta===1?'':'s')+'.'})

test('Costco draws two and the next player draws one separately',()=>{
 assert.deepEqual(drawGroups([
  {i:1,msg:'played Costco Des.',delta:-1},draw(1,2),draw(2,1)
 ]),[{i:1,count:2},{i:2,count:1}])
})

test('a short deck gives only the cards actually drawn',()=>{
 const empty={i:0,msg:'could not draw. The deck is empty.',delta:0}
 assert.deepEqual(drawGroups([draw(0,2),empty]),[{i:0,count:2}])
 assert.deepEqual(drawGroups([empty]),[])
 assert.deepEqual(drawGroups([]),[])
})

test('hand gains from recovery, theft and transfers are not draws',()=>{
 assert.deepEqual(drawGroups([
  {i:0,msg:'recovered Chef Des into your hand.',delta:1},
  {i:2,msg:'stole a stack of 3 Chefs from your team into Miles’s hand.',delta:3},
  {i:1,msg:'received a card to fill an empty spot.',delta:1},
  {i:1,msg:'Ruby drew 1 card.',delta:1},
  draw(0,1)
 ]),[{i:0,count:1}])
})

test('first draw determines order across interleaved recipients, including seat zero',()=>{
 assert.deepEqual(drawGroups([
  {i:0,msg:'recovered Ref Des into your hand.',delta:1},
  draw(5,1),draw(0,2),draw(1,1),draw(5,3),draw(0,1)
 ]),[{i:5,count:4},{i:0,count:3},{i:1,count:1}])
})

test('only positive integer deltas count, even when the message says drew',()=>{
 const invalid=[0,-1,1.5,NaN,Infinity,'2',null,undefined]
 const events=invalid.map(delta=>({...draw(1,2),delta}))
 assert.deepEqual(drawGroups([...events,draw(0,1)]),[{i:0,count:1}])
})
