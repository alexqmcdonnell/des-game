import test from 'node:test'
import assert from 'node:assert/strict'
import {finalTable} from './final.mjs'
import {getCard,pancakeId,score} from './lineup-cards.mjs?v=29'

test('final standings distinguish hand changes, swaps and keeping the team',()=>{
 const slots=[4,8,0,1,3,9].map(getCard) // Ref doubles Pickle.
 const total=row=>score(row.map(c=>c.id))
 const change=event=>{
  const v={players:[{slots}],winners:[],log:[{i:0,...event}]}
  const html=finalTable(v,()=> 'You',()=>total(slots),total)
  return html.match(/class="swapDelta">([^<]+)/)[1]
 }
 assert.equal(change({final:true,old:0,slot:0,hand:0}),'+3 ★')
 assert.equal(change({final:true,old:pancakeId(3),slot:2,hand:0}),'-5 ★')
 assert.equal(change({final:true,old:2,slot:2,hand:1}),'0 ★')
 assert.equal(change({swap:[0,5]}),'+3 ★')
 assert.equal(change({old:0,slot:0,hand:0}),'Kept')
 assert.deepEqual(slots.map(c=>c.id),[4,8,0,1,3,9])
})
