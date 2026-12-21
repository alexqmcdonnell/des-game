import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from './lineup.mjs'
import {newGame} from './checkpoint.mjs'
import {recap} from './recap.mjs'
const make=(entries,drawn)=>recap(entries,i=>M.names[i],M.getCard,drawn)
test('a Due Diligence hit stays ahead of later plays, silent passes and draws',()=>{
 const later={i:5,count:1,placed:3,card:M.getCard(3)}
 const hit={i:1,slot:1,target:0,delta:1,card:M.getCard(15)}
 const audit={i:1,count:1,placed:12,card:M.getCard(12)}
 const got=make([later,hit,{i:1,msg:'let the attack through.'},audit],M.getCard(13))
 assert.equal(got.headline,'Ruby took your Hiker with Due Diligence.')
 assert.equal(got.draw,'You drew Chef.')
 assert.equal(make([later],[M.getCard(13),M.getCard(15)]).draw,'You drew Chef and Hiker.')
 assert.equal(got.rows.length,3)
})
test('a gift with role zero and a multi-Chef trade retain their directions',()=>{
 const trade={i:2,slot:0,target:0,trade:true,gift:0,removed:M.pancakeId(2)}
 assert.equal(make([trade]).headline,'Miles swapped Doctor for your Chef (stack of 2).')
 assert.equal(make([{...trade,trade:false}]).headline,'Miles replaced your Chef (stack of 2) with Doctor.')
})
test('no points, private quotes or missing names in real handoffs at all supported sizes',()=>{
 let receipts=0
 for(let n=2;n<=6;n++){
  for(let seed=0;seed<24;seed++){
   const s=newGame(M,{players:n,first:seed%n,seed})
   for(let count=0;s.q;count++){
    assert.ok(count<1200)
    const {q,g}=s
    if(!q.i&&(q.type==='play'&&!q.extra||q.type==='finalSwap')){
     const got=make(g.log.slice(0,g.log.length-s.lastStart))
     if(got){
      receipts++
      assert.doesNotMatch(JSON.stringify(got),/undefined|null|★|let the attack through|I’ll/)
     }
    }
    s.advance(q.i?s.pending:M.bot(g,q))
   }
  }
 }
 assert.ok(receipts>500)
})
