import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scoringFor,LAWN,LAWN_CAP,DINER} from './lineup-cards.mjs'

// The article describes the original 90-card game.
const {cards}=scoringFor(28)
// Count arrangements of six labelled spots. For a board fixed by a row
// flip we choose three spots instead, using two copies of every layer.
function layouts(stacks,copies){
 const spots=6/copies,chefs=cards[13].count
 const choose=(n,k)=>k===0?1:n*choose(n-1,k-1)/k
 let ways=new Map([[0,1]])
 for(const {id,count} of cards){
  // Each list entry is a distinct state, valued by the Chefs it uses.
  // A meal of two needs no Chef. Larger meals need a stack of n-1 plus another card.
  const costs=id===13?Array.from({length:stacks?chefs:1},(_,i)=>i+1):
   stacks&&id===DINER?Array.from({length:chefs+2},(_,n)=>n>2?n-1:0):
   stacks&&id===LAWN?Array(LAWN_CAP+1).fill(0):[0]
  const next=new Map()
  for(const [key,n] of ways){
   const filled=Math.floor(key/10)
   function place(extra,used){
    if(used>chefs)return
    const state=(filled+extra)*10+used
    next.set(state,(next.get(state)||0)+n*choose(spots-filled,extra))
    if(filled+extra<spots&&(extra+1)*copies<=count)
     for(const cost of costs)place(extra+1,used+cost*copies)
   }
   place(0,key%10)
  }
  ways=next
 }
 return [...ways].reduce((n,[key,count])=>n+(Math.floor(key/10)===spots?count:0),0)
}
test('About counts the original deck, respecting shared Chefs and row symmetry',()=>{
 const text=readFileSync(new URL('./about.mjs',import.meta.url),'utf8')
 for(const stacks of [false,true]){
  const unique=(layouts(stacks,1)+layouts(stacks,2))/2
  assert.ok(text.includes(unique.toLocaleString('en-US')),String(unique))
 }
})

test('The same six cards run through four preserved Dream Team scorers',async()=>{
 const revisions=await Promise.all(['54797a7','d052212','d78d2a2','b14c4a0'].map(id=>import('./archive/'+id+'.mjs')))
 assert.deepEqual(revisions.map(m=>m.score([2,5,0,4,6,8])),[19,21,25,15])
 const icons=revisions[3]
 assert.equal(icons.cards.length,17)
 assert.equal(icons.score([2,6,4,8,null,6]),18)
 assert.equal(icons.score([2,null,4,8,15,6]),17)
})
