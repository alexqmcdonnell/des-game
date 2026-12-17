// Re-score each shuffled v26 finish three ways. Only the final swap can change.
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
const {create,play,bot,baseId,tally,score,cards}=await snapshot('v26')
const games=Number(process.argv[2]??1152)
assert(Number.isInteger(games)&&games>0)
assert.deepEqual(cards.map(c=>c.count),[4,4,4,5,4,7,5,4,5,4,4,3,2,9,4,4])
assert.deepEqual([3,6,13].map(id=>cards[id].stars),[2,0,2])
const styles=['balanced','attack','rush','engine']
const pct=(n,d)=>+(100*n/d).toFixed(2)

function alternatives(options,idx){
 const row=options[idx].row
 assert(!row.includes(null))
 const eligible=new Set(row.map(baseId)).size===6
 const choices=options.map(({row})=>{
  const {base,addition,boost}=tally(row)
  const plain=base+addition
  assert.equal(plain+boost,score(row))
  return {plain,boost,total:plain+boost}
 })
 const normal=choices[idx]
 assert.equal(normal.total,Math.max(...choices.map(o=>o.total)))
 // All 15 swaps and passing are legal. Prefer the original swap on a tie.
 const bestPlain=choices.reduce((best,o)=>o.plain>best.plain?o:best,normal)
 return {normal,bestPlain,eligible,hasMultiplier:row.includes(14)||row.includes(4)}
}

for(const n of [2,4,6]){
 const stats=[0,3,4].map(bonus=>({bonus,eligible:0,opted:0,reswapped:0,
  changed:0,displaced:0,ties:0,double:0,needed:0,neededFixed:0,
  optedFromDouble:0,optedFromPlain:0,plain:0,noMultiplier:0,eligibleWins:0}))
 for(let k=0;k<games;k++){
  // Match builds.mjs seeds, seat rotation and policies.
  let seed=Math.imul(0x85ebca6b,k+10529)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=create(rand,k%n,n),it=play(g),teams=[]
  assert.equal(g.deck.length,72-3*n)
  assert(g.hands.every(h=>h.length===3))
  for(let st=it.next();!st.done;){
   const q=st.value,i=q.i
   const {seats,rows,log,trash,round,closing}=g
   const view={rand,seats,rows,log,trash,round,closing,hands:{[i]:g.hands[i]}}
   const idx=bot(view,q,styles[(Math.floor(k/n)+i)%4])
   if(q.type==='finalSwap')teams[i]=alternatives(q.options,idx)
   st=it.next(idx)
  }
  assert.equal(teams.filter(Boolean).length,n)
  for(const s of stats){
   const scores=teams.map(({normal,bestPlain,eligible})=>{
    const plain=bestPlain.plain+(eligible?s.bonus:0)
    s.eligible+=Number(eligible)
    if(plain>normal.total){
     s.opted++
     s.reswapped+=Number(bestPlain!==normal)
    }
    return Math.max(normal.total,plain)
   })
   const winners=g.seats.filter(i=>scores[i]===Math.max(...scores))
   if(!s.bonus)assert.deepEqual(winners,g.winners)
   s.changed+=Number(winners.join()!==g.winners.join())
   s.displaced+=Number(!winners.some(i=>g.winners.includes(i)))
   s.ties+=Number(winners.length>1)
   for(const i of winners){
    const {normal,bestPlain,eligible,hasMultiplier}=teams[i],share=1/winners.length
    const rival=Math.max(...scores.filter((_,j)=>j!==i))
    const bonus=eligible?s.bonus:0
    if(eligible)s.eligibleWins+=share
    if(!hasMultiplier)s.noMultiplier+=share
    if(scores[i]>normal.total){
     s[normal.boost?'optedFromDouble':'optedFromPlain']+=share
    }else if(normal.boost){
     s.double+=share
     if(normal.plain+bonus<rival)s.neededFixed+=share
     if(bestPlain.plain+bonus<rival)s.needed+=share
    }else s.plain+=share
   }
  }
 }
 for(const s of stats){
  assert(Math.abs(s.double+s.plain+s.optedFromDouble+s.optedFromPlain-games)<1e-6)
  const rates=Object.fromEntries(Object.entries(s).filter(([k])=>k!=='bonus')
   .map(([k,v])=>[k,pct(v,['eligible','opted','reswapped'].includes(k)?games*n:games)]))
  console.log(JSON.stringify({n,games,bonus:s.bonus,rates,counts:s}))
 }
}
