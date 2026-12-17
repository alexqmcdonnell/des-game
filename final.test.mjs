import test from 'node:test'
import assert from 'node:assert/strict'
import {finalTable} from './final.mjs'
import {getCard,pancakeId,score} from './lineup-cards.mjs?v=31.4'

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

test('a tie keeps both trophies and features the highest local score with exact math',t=>{
 globalThis.window={}
 t.after(()=>{delete globalThis.window})
 const slots=[4,6,15,8,14,pancakeId(3)].map(getCard)
 const player={slots,bonuses:[0,6,2,3,0,4]}
 const v={players:[player,player],winners:[0,1],log:[]}
 const html=finalTable(v,i=>i?'Ruby':'You',()=>'',row=>score(row.map(c=>c.id)))
 assert.equal(html.match(/class="finalCup"/g).length,2)
 assert.equal(html.match(/class="finalRank">1</g).length,2)
 assert.match(html,/Your top scorer/)
 assert.match(html,/Jockey Des/)
 assert.match(html,/\(0 \+ 3\) × 2 = 6 ★/)
})

test('a winning stack explains its layers and the Captain multiplier',t=>{
 globalThis.window={}
 t.after(()=>{delete globalThis.window})
 const slots=[pancakeId(3),0,4,14,1,2].map(getCard)
 const player={slots,bonuses:[10,0,0,0,0,0]}
 const v={players:[player],winners:[0],log:[]}
 const html=finalTable(v,()=>'You',()=>'',row=>score(row.map(c=>c.id)))
 assert.match(html,/3 Chefs/)
 assert.match(html,/\(2 \+ 4\) × 2 = 12 ★/)
 assert.match(html,/2 extra Chefs · Captain doubles it/)
 assert.equal(html.match(/class="finalCup"/g).length,1)
})
