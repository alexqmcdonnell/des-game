// Score alternative guesses on exactly the same Audits, without influencing play.
import assert from 'node:assert/strict'
import {create,play,bot,seats} from './lineup.mjs'

const games=Number(process.argv[2]??960)
assert(Number.isSafeInteger(games)&&games>0)
function sample(){
 return {audits:0,sizes:{},alwaysThree:[0,0,0,0],balanced:[0,0,0,0],fullMemory:[0,0,0,0]}
}
const groups={all:sample(),'1–3':sample(),'4–6':sample(),'7+':sample()}
for(let k=0;k<games;k++){
 let seed=Math.imul(0x9e3779b1,k+800813)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const g=create(rand,Math.floor(k/24)%4),it=play(g)
 const phases=new Map()
 let step=it.next()
 while(!step.done){
  const q=step.value,{rows,trash,round,turn,first,log,audit}=g
  const hands=seats.map(j=>q.i===j?g.hands[j]:null)
  const index=bot({rows,trash,round,turn,first,log,audit,hands,rand,closing:g.closing},q)
  const previous=log[0]
  step=it.next(index)
  if(q.type==='guess'&&log[0]!==previous){
   const event=log.find(e=>e.audit)
   phases.set(event,round)
  }
 }
 const total=seats.map(()=>0),counts=seats.map(()=>3)
 for(const e of g.log.slice().reverse()){
  if(e.audit){
   const {actual,guess,rivals}=e.audit
   const hits=actual.filter((n,j)=>guess[j]===n).length
   total[e.i]+=2*hits
   const round=phases.get(e)
   assert(round>=1)
   const phase=round<=3?'1–3':round<=6?'4–6':'7+'
   for(const s of [groups.all,groups[phase]]){
    s.audits++
    for(const n of actual)s.sizes[n]=(s.sizes[n]??0)+1
    s.alwaysThree[actual.filter(n=>n===3).length]++
    s.balanced[hits]++
    s.fullMemory[actual.filter((n,j)=>n===counts[rivals[j]]).length]++
   }
  }
  if(e.delta)counts[e.i]+=e.delta
 }
 assert.deepEqual(total,g.audit)
}
console.log({games})
for(const [rounds,s] of Object.entries(groups)){
 const meanStars=h=>+(h.reduce((v,n,i)=>v+n*i*2,0)/s.audits).toFixed(3)
 console.log(JSON.stringify({rounds,...s,stars:[s.alwaysThree,s.balanced,s.fullMemory].map(meanStars)}))
}
