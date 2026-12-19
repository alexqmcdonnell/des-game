import test from 'node:test'
import assert from 'node:assert/strict'
import {targetPrompt} from './prompts.mjs'

test('A team choice only focuses the board. Keep a way back until a card is chosen.',()=>{
 for(const [c,title] of [[1,'Choose a card to take'],[10,'Choose a Des to discard'],[11,'Choose a Des to replace']]){
  const q=Object.freeze({type:'target',c,trade:c===1})
  const start=targetPrompt(q)
  assert.equal(start.title,c===1?'Choose who to take from.':'Choose who to attack.')
  assert(start.overview&&!start.canChange)
  assert.deepEqual(targetPrompt(q,3),{rival:3,overview:false,title,canChange:true})
  assert.deepEqual(targetPrompt(q,null).title,start.title)
 }
})
test('A known team always takes priority over local focus. Hand inspection is separate.',()=>{
 for(const c of [8,12]){
  const view=targetPrompt({type:'target',c,j:4},2)
  assert.equal(view.rival,4)
  assert(!view.overview&&!view.canChange)
 }
 assert.equal(targetPrompt({type:'inspect',j:2}),null)
})
