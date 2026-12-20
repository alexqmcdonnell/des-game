// Matched shuffle seeds, separate bot randomness. Track actual reshuffles
// separately from running out of cards on the very last regular play.
import {create,play,bot} from '../lineup.mjs'
import {botView} from '../checkpoint.mjs'
import assert from 'node:assert/strict'
function random(seed){
 return ()=>{
  seed=(seed+0x6d2b79f5)>>>0
  let x=Math.imul(seed^(seed>>>15),seed|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
 }
}
const games=Number(process.argv[2]||1000)
for(const size of (process.argv[3]||'6,4,2').split(',').map(Number)){
 for(const rules of [21,22]){
  let turns=0,empty=0,refills=0,closing=0,swaps=0,fullTurns=0
  for(let seed=1;seed<=games;seed++){
   const g=create(random(seed),seed%size,size,undefined,rules)
   const stream=play(g),rng=random(seed+1000000)
   let step=stream.next(),count=0
   while(!step.done){
    assert(++count<3000)
    const q=step.value,v=botView(g,q.i)
    v.rand=rng
    const idx=bot(v,q,['balanced','rush','engine','attack'][(seed+q.i)%4])
    if(q.type==='play'&&!q.extra&&!g.rows[q.i].includes(null)&&q.options[idx].mow==null){
     fullTurns++
     if(q.options[idx].a!=null)swaps++
    }
    step=stream.next(idx)
   }
   assert(g.rows.every(row=>!row.includes(null)))
   turns+=g.turnNumber
   if(g.refilled||!g.deck.length||g.closing)empty++
   if(g.refilled)refills++
   if(g.closing)closing++
  }
  console.log({size,rules,games,meanTurns:turns/games,empty,refills,closing,swaps,fullTurns})
 }
}
