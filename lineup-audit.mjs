// Score alternative guesses on exactly the same Audits, without influencing play.
import assert from 'node:assert/strict'
import {collectGuesses} from './simulations/investor.mjs'
import {create,play,bot,cards} from './lineup.mjs?v=43'

// Optional arguments are game count followed by player count.
const players=Number(process.argv[3]??4)
assert(Number.isInteger(players)&&players>=2&&players<=6)
const seats=Array.from({length:players},(_,k)=>k)
const games=Number(process.argv[2]??960)
assert(Number.isSafeInteger(games)&&games>0)
function sample(){
 return {audits:0,sizes:{},alwaysThree:Array(players).fill(0),balanced:Array(players).fill(0),fullMemory:Array(players).fill(0)}
}
const groups={all:sample(),'1–3':sample(),'4–6':sample(),'7+':sample()}
for(let k=0;k<games;k++){
 let seed=Math.imul(0x9e3779b1,k+800813)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const g=create(rand,Math.floor(k/(players===2?2:players===3?6:24))%players,players),it=play(g)
 const phases=new Map()
 let step=it.next()
 while(!step.done){
  const q=step.value,{rows,trash,round,turn,first,log}=g
  const hands=seats.map(j=>q.i===j?g.hands[j]:null)
  const index=bot({rows,trash,round,turn,first,log,hands,rand,closing:g.closing},q)
  const previous=log[0]
  step=it.next(index)
  if(q.type==='guess'&&log[0]!==previous){
   const event=log.find(e=>e.audit)
   phases.set(event,round)
  }
 }
 const collect=collectGuesses(players)
 const counts=seats.map(()=>3)
 for(const e of g.log.slice().reverse()){
  const audit=collect(e)
  if(audit){
   const {actual,guess,rivals}=audit
   const hits=actual.filter((n,j)=>guess[j]===n).length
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
}
console.log({games,players,deckSize:cards.reduce((n,c)=>n+c.count,0)})
for(const [rounds,s] of Object.entries(groups)){
 // Histograms count correct rivals. unlockPct retains its historical
 // meaning of a perfect Audit. A correct guess can hit an empty team.
 const pct=x=>s.audits?+(100*x/s.audits).toFixed(2):null
 const policies=[s.alwaysThree,s.balanced,s.fullMemory]
 for(const hist of policies)assert.equal(hist.reduce((a,b)=>a+b,0),s.audits)
 const perfectPct=policies.map(hist=>pct(hist[players-1]))
 const anyCorrectPct=policies.map(hist=>pct(s.audits-hist[0]))
 const correctPct=policies.map(hist=>pct(hist.reduce((total,n,k)=>total+n*k,0)/(players-1)))
 console.log(JSON.stringify({rounds,...s,unlockPct:perfectPct,perfectPct,anyCorrectPct,correctPct}))
}
