import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../lineup.mjs'
import {botView,newGame,resumeGame,verifiedFinish} from '../checkpoint.mjs'
const blank=Array(6).fill(null)
const styles=['rush','attack','balanced','engine']
function pick(row,hand,style,seed=1,rules=52){
 const g=M.create(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),0,2,undefined,rules)
 g.hands[0]=hand
 g.rows[0].splice(0,6,...row)
 g.round=3
 const q=M.placePrompt(g.rows[0],hand[0],false,false,0,rules)
 q.i=0
 return q.options[M.bot(botView(g,0),q,style,3)].slot
}
test('Engineer saves both sides for Floor Plan, across styles and either row',()=>{
 for(const style of styles){
  const seen=new Set()
  for(let i=1;i<=32;i++){
   const k=pick(blank,[21,2,8],style,i)
   assert([1,4].includes(k))
   seen.add(k)
   assert.equal(pick([null,null,null,16,17,11],[21,8,6],style,i),1)
   assert.equal(pick([2,null,8,null,null,null],[21,4,1],style,i),1)
   assert.equal(pick([2,21,null,null,null,null],[8,6,4],style,i),2)
  }
  assert.equal(seen.size,2)
 }
})
test('Preserve the path for a Parking in hand and let other positional cards plan',()=>{
 for(const style of styles){
  assert.equal(pick(blank,[21,6,20],style),1)
  assert.equal(pick(blank,[20,21,6],style),2)
  assert([1,4].includes(pick(blank,[17,10,1],style)))
  assert([1,4].includes(pick(blank,[15,2,4],style)))
  assert([0,3].includes(pick(blank,[6,17,11],style)))
 }
})
test('v51 and v52 pending decisions survive reload, and v52 finishes verify',()=>{
 const store=new Map()
 globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k)}
 for(const rules of [51,52]){
  for(let players=2;players<=6;players++){
   store.clear()
   const session=newGame({...M,RULES:rules},{players,mixed:true,seed:players*113,first:1})
   session.saveDeal()
   let steps=0
   while(session.q){
    assert(++steps<750)
    if(steps===12||steps===35){
     const resumed=resumeGame(M,{players})
     assert.equal(resumed.g.rules,rules)
     assert.equal(resumed.pending,session.pending)
     assert.deepEqual(resumed.g.rows,session.g.rows)
    }
    session.advance(session.pending??0)
   }
   if(rules===52)assert.deepEqual(verifiedFinish(M,session.finish()).rows,session.g.rows)
  }
 }
})
