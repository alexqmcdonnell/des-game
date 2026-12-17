// One process per variant so DJ's memoized scores never cross rule sets.
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
const {create,play,bot,cards,getCard,pancakeId,stackSize,around,doubled,tally,score}=await snapshot('v26')
const [variant='v26',count='1152']=process.argv.slice(2),games=Number(count)
assert(['v25','v26-piles','v26'].includes(variant)&&Number.isInteger(games)&&games>0)
const current=variant!=='v25'
const counts=current?[4,4,4,5,4,7,5,4,5,4,4,3,2,9,4,4]:[4,4,4,4,4,5,5,4,5,4,4,5,3,9,4,4]
cards.forEach((card,i)=>card.count=counts[i])
cards[3].stars=current?2:1
cards[6].stars=current?0:1
for(let height=1;height<=9; height++)getCard(pancakeId(height)).stars=current?2:1
const styles=['balanced','attack','rush','engine']
const pct=(n,d)=>+(100*n/d).toFixed(2)
const leaders=rows=>{
 const scores=rows.map(score)
 return scores.flatMap((s,i)=>s===Math.max(...scores)?[i]:[])
}
// Undo the clockwise deal to recover the initial shuffle, then replay the
// legacy starter selection and second shuffle, preserving the old RNG stream.
function deal(rand,first,n){
 const g=create(rand,first,n)
 if(variant==='v26')return g
 for(let i=3*n-1;i>=0;i--)g.deck.push(g.hands[(first+i)%n].pop())
 const piles=[[2,5,0],[4,6,13],[14,15]]
 g.hands=g.seats.map(()=>piles.map(ids=>{
  const index=g.deck.findIndex(id=>ids.includes(id))
  assert(index>=0)
  return g.deck.splice(index,1)[0]
 }))
 for(let i=g.deck.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1))
  ;[g.deck[i],g.deck[j]]=[g.deck[j],g.deck[i]]
 }
 return g
}
for(const n of [2,4,6]){
 const groups={},examples={}
 let changed=0,flipped=0,needed=0,stillTie=0,swaps=0,ties=0
 for(let k=0;k<games;k++){
  let seed=Math.imul(0x85ebca6b,k+10529)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=deal(rand,k%n,n),it=play(g)
  let before
  for(let st=it.next();!st.done;){
   const q=st.value,i=q.i
   const {seats,rows,log,trash,round,closing}=g
   const view={rand,seats,rows,log,trash,round,closing,hands:{[i]:g.hands[i]}}
   const idx=bot(view,q,styles[(Math.floor(k/n)+i)%4])
   if(q.type==='finalSwap'){
    before??=leaders(rows)
    if(!q.options[idx].pass)swaps++
   }
   st=it.next(idx)
  }
  const after=g.winners
  assert.deepEqual(after,leaders(g.rows))
  changed+=Number(before.join()!==after.join())
  flipped+=Number(!before.some(i=>after.includes(i)))
  ties+=Number(after.length>1)
  const scores=g.rows.map(score)
  for(const [i,row] of g.rows.entries()){
   const share=after.includes(i)?1/after.length:0
   const {boost,base,addition}=tally(row)
   assert.equal(base+addition+boost,scores[i])
   const rival=Math.max(...scores.filter((_,j)=>i!==j))
   if(boost&&base+addition<rival)needed+=share
   if(boost&&base+addition===rival)stillTie+=share
   const J=row.includes(6),H=row.includes(15),pair=J&&H
   const adjacent=row.some((c,s)=>c===6&&around(row,s).some(t=>row[t]===15))
   const stack=row.some(c=>stackSize(c)>1)
   const active=c=>row.some((id,s)=>c(id)&&doubled(row,s))
   const doubledStack=active(id=>stackSize(id)>1)
   const flags={double:boost>0,noDouble:!boost,pair,adjacent,stack,doubledStack,
    noDoublePair:!boost&&pair,noDoubleStack:!boost&&stack,neither:!J&&!H,
    noCore:!J&&!H&&!stack,withoutAny:!boost&&!J&&!H&&!stack,
    captain:row.includes(14),ref:row.includes(4),jockey:J,hiker:H,
    doubledJ:active(id=>id===6),doubledH:active(id=>id===15)}
   // Disjoint categories. Separate the four possible ways to win without a double.
   const group=(boost?'boost':'plain')+(pair?'Pair':stack?'Stack':J||H?'Solo':'Other')
   flags[group]=true
   for(const [key,present] of Object.entries(flags)){
    if(!present)continue
    const group=groups[key]??={teams:0,wins:0}
    group.teams++;group.wins+=share
   }
   if(share===1){
    const label=row.map(id=>getCard(id).name.split(' ')[0]+(stackSize(id)>1?'×'+stackSize(id):''))
    const sample={k,i,label,stars:scores[i],rival,boost}
    const pool=examples[group]??=[]
    pool.push(sample)
   }
  }
 }
 const stats=Object.fromEntries(Object.entries(groups).map(([key,{teams,wins}])=>
  [key,{teams,winnerShare:pct(wins,games),winRate:pct(wins,teams)}]))
 const median=Object.fromEntries(Object.entries(examples).map(([key,pool])=>
  [key,pool.sort((a,b)=>a.stars-b.stars)[Math.floor(pool.length/2)]]))
 console.log(JSON.stringify({variant,n,games,changed,flipped,swaps,ties,needed:pct(needed,games),
  stillTie:pct(stillTie,games),stats,median}))
}
