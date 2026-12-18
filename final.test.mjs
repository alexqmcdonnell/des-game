import test from 'node:test'
import assert from 'node:assert/strict'
import {finalTable,teamSources,teamOrigins,slideTeam} from './final.mjs'
import {getCard,pancakeId,score} from './lineup-cards.mjs?v=43'

test('Remix matches a full team, moves a stack once, and leaves holes and fresh cards alone',()=>{
 const chef=pancakeId(3)
 const before=[chef,0,4,14,1,2].map(getCard)
 assert.deepEqual(teamSources(before,[0,4,14,1,2,chef].map(getCard)),[1,2,3,4,5,0])
 assert.deepEqual(teamSources([null,getCard(1),null],[getCard(1),null,getCard(2)]),[1,null,null])
})

test('only explicit swaps exchange identical copies',()=>{
 const before=[0,0,4,4,2,1].map(getCard)
 assert.deepEqual(teamSources(before,before,[0,1]),[1,0,2,3,4,5])
 assert.deepEqual(teamSources(before,[0,4,4,2,0,1].map(getCard)),[0,3,2,4,1,5])
})

test('reduced motion skips the whole swap, including layout reads',t=>{
 globalThis.document={hidden:false}
 globalThis.matchMedia=()=>({matches:true})
 t.after(()=>{delete globalThis.document;delete globalThis.matchMedia})
 const row=[0,1].map(getCard)
 const start=teamOrigins(null,0,row)
 assert.deepEqual(slideTeam(null,start,row.reverse(),'Fast',[0,1]),[])
})

test('a diagonal final swap lifts both cards along opposite paths with one start time',()=>{
 const boxes=[{left:0,top:0,width:80,height:112},{left:90,top:125,width:80,height:112}]
 const row=[getCard(4),getCard(1)]
 const animate=(frames,timing)=>({frames,timing})
 const root={querySelector:selector=>({
  animate,parentElement:{animate},
  getBoundingClientRect:()=>boxes[selector.includes('data-slot="0"')?0:1]
 })}
 const [a,b]=slideTeam(root,{i:1,row,boxes},row.slice().reverse(),'Step',[0,1])
 assert.equal(a.startTime,b.startTime)
 assert.match(a.frames[0].transform,/translate\(90px,125px\)/)
 assert.match(b.frames[0].transform,/translate\(-90px,-125px\)/)
 assert.match(a.frames[1].transform,/rotate\(6deg\)/)
 assert.match(b.frames[1].transform,/rotate\(-6deg\)/)
 assert.equal(a.frames.at(-1).transform,'none')
 assert.equal(b.frames.at(-1).transform,'none')
})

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

test('lineup overlays identify contributing edges and count a double only once',t=>{
 globalThis.window={}
 t.after(()=>{delete globalThis.window})
 const slots=[4,6,4,17,14,17].map(getCard)
 const v={players:[{slots,bonuses:[0,6,0,2,0,2]}],winners:[0],log:[]}
 const html=finalTable(v,()=>'You',()=>'',row=>score(row.map(c=>c.id)),()=>'<button></button>')
 assert.equal(html.match(/class="scoreStamp"/g).length,6)
 assert.match(html,/\+1 ← → ↓ · ×2 ← → ↓<\/span><b>6 ★/)
 assert.equal(html.match(/×2 Concert<\/span><b>4 ★/g).length,2)
})
