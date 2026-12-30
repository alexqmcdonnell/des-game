import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../lineup.mjs'
import {historyRecorder} from '../match-history.mjs'

function replay(opener,keep=false){
 const g=M.create(()=>.35,0,2)
 g.hands=[[opener,4],[2]]
 g.rows[1]=[8,2,6,2,null,null]
 g.trash=opener===0?[10]:[]
 g.deck=[10,2,4,7]
 const history=historyRecorder(),it=M.play(g)
 let q=it.next().value
 g.round=3
 history.step(g,0,3,false,q,false)
 function choose(type,pick=()=>true){
  assert.equal(q.type,type)
  const index=q.options.findIndex(pick)
  assert(index>=0)
  q=it.next(index).value
  history.step(g,0,3,false,q,false,type)
 }
 choose('play',x=>x.id===opener)
 choose('place',x=>x.slot===0)
 choose(opener===0?'recover':'search',x=>x.id===10)
 choose('recoverTo',x=>keep?x.hand:x.slot===4)
 if(!keep)choose("target")
 return history.highlight
}
for(const opener of [0,23]){
 test(M.cards[opener].name+' sets up Skipper and the hit launches from Skipper',()=>{
  const play=replay(opener)
  assert.equal(play.card,10)
  assert.equal(play.slot,4)
  assert.deepEqual(play.setup,[{card:opener,slot:0}])
  assert.deepEqual(play.targets,[{i:1,slot:0}])
  assert.equal(play.swing,M.cards[opener].stars+2+3)
 })
 test(M.cards[opener].name+' keeps the selection in hand without a second placement',()=>{
  const play=replay(opener,true)
  assert.equal(play.card,opener)
  assert.equal(play.setup,undefined)
  assert.equal(play.slot,0)
 })
}
