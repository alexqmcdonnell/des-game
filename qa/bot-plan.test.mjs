import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../lineup.mjs'
import {botView,newGame,resumeGame,verifiedFinish} from '../checkpoint.mjs'
const blank=Array(6).fill(null)
const styles=['rush','attack','balanced','engine']
function pick(row,hand,style,seed=1,rules=55){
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
test('v51–57 pending decisions survive reload and current finishes verify',()=>{
 const store=new Map()
 globalThis.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)??null,removeItem:k=>store.delete(k)}
 for(const rules of [51,52,53,54,55,56,57]){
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
   if(rules===M.RULES)assert.deepEqual(verifiedFinish(M,session.finish()).rows,session.g.rows)
  }
 }
})

function give(hand,style,{round=1,rules=55,players=4,full=false}={}){
 const g=M.create(()=>.23,0,players,undefined,rules)
 g.round=round
 g.rows[0][0]=16
 g.hands[1]=hand
 if(full){
  g.rows[0]=[16,2,10,10,3,3]
  g.rows[1]=[5,10,3,3,10,2]
 }
 const q={type:'offer',c:16,i:1,j:0,options:hand.map((id,hand)=>({id,hand}))}
 return hand[M.bot(botView(g,1),q,style,3)]
}
test('Santa keeps Investor for future attacks instead of valuing only 1★',()=>{
 assert.equal(give([12,3,6],'balanced',{rules:52}),12)
 for(const style of styles)for(const players of [2,4,6])for(const round of [1,2,4]){
  for(const hand of [[12,3,6],[5,12,13],[17,22,12],[12,15,18]]){
   assert.notEqual(give(hand,style,{round,players}),12)
  }
 }
})
test('Santa still gives a forced Investor, and can let go when powers are over',()=>{
 for(const style of styles){
  assert.equal(give([12],style),12)
  assert.equal(give([12,12],style),12)
  assert.equal(give([12,8],style,{players:2,round:8,full:true}),12)
 }
})
test('First-turn Santa: all distinct Investor + 2 other card-type pairs',()=>{
 // Santa opened in the top-left slot. Giver has yet to play or draw.
 const others=M.cards.filter(card=>card.id!==12)
 let pairs=0,previous=0
 for(const a of others)for(const b of others){
  if(a.id>b.id||(a.id===b.id&&a.count<2))continue
  const hand=[12,a.id,b.id]
  pairs++
  if(give(hand,'balanced',{rules:52})===12)previous++
  assert.notEqual(give(hand,'balanced'),12,hand.join(','))
 }
 assert.deepEqual([pairs,previous],[275,113])
})

test('Riff Off can go either way, with public stakes and own hand affecting the odds',()=>{
 const g=M.create(()=>.5,0,3,undefined,55)
 const q={i:0,j:1,type:'riff',options:[{},{}]}
 g.rows[0][0]=22
 g.rows[1][0]=8
 function solo(style,roll){
  g.rand=()=>roll
  return M.bot(botView(g,0),q,style,3)
 }
 assert.equal(solo('rush',.5),0)
 assert.equal(solo('attack',.5),1)
 assert.equal(solo('balanced',.45),1)
 g.hands[0]=[2]
 assert.equal(solo('balanced',.45),0)
 g.rows[1][0]=M.pancakeId(3)
 assert.equal(solo('balanced',.45),1)
 for(const style of styles){
  assert.equal(solo(style,0),1)
  assert.equal(solo(style,.99),0)
 }
})
test('Do not mow the missing third card in a Floor Plan or a valuable power',()=>{
 for(const style of styles)for(const id of [8,12,23]){
  const g=M.create(()=>.3,0,4,undefined,55)
  g.round=3
  g.hands[0]=[id]
  g.rows[0]=[19,21,null,null,null,null]
  const q={i:0,type:'endTurn',options:[{pass:true},{mow:0,reserve:0,id}]}
  assert.equal(M.bot(botView(g,0),q,style,3),0)
 }
})
