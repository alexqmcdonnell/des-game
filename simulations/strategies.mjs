// Matched seats. Rotate policies independently of the deal and starting seat.
import assert from 'node:assert/strict'
import {RULES,create,play,bot,score,names} from '../lineup.mjs'
import {botView} from '../checkpoint.mjs'
assert.equal(RULES,18)
const policies=['balanced','rush','engine','attack']
const sizes=[2,3,4,5,6]
const limit=Number(process.argv[2]||600)
assert(Number.isInteger(limit)&&limit>1)
function rng(seed){
 return ()=>{
  seed=(seed+0x6d2b79f5)>>>0
  let x=Math.imul(seed^(seed>>>15),seed|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
 }
}
const groups=Object.fromEntries([...sizes,'all'].map(n=>[n,policies.map(policy=>({policy,seats:0,wins:0,total:0,expected:0,final:0,records:[]}))]))
for(let k=0;k<limit;k++)for(const n of sizes){
 const seed=Math.imul(k+41001,0x95d741eb)^Math.imul(n,0x4a39b70d)
 const rotate=rng(seed^0xcf05503),order=[0,1,2,3]
 for(let i=3;i>0;i--){
  const j=Math.floor(rotate()*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 const won=[0,0,0,0]
 let first
 for(let run=0;run<4;run++){
  const rand=rng(seed),g=create(rand,Math.floor(rand()*n),n)
  g.rules=16 // Reproduce the published sample with the original deal version.
  const start=JSON.stringify([g.hands,g.first,g.deck])
  if(!run)first=start
  assert.equal(start,first)
  const at=i=>order[(i+run)%4]
  const it=play(g,names.slice()),roll=rng(seed^0x384932)
  let prev
  for(let x=it.next();!x.done;){
   const q=x.value,v=botView(g,q.i)
   if(q.type==='finalSwap'&&!prev)prev=g.rows.map(score)
   v.rand=roll
   x=it.next(bot(v,q,policies[at(q.i)],2))
  }
  for(const i of g.seats){
   const w=g.winners.includes(i)?1/g.winners.length:0,s=score(g.rows[i])
   won[at(i)]+=w
   for(const stats of [groups[n][at(i)],groups.all[at(i)]]){
    stats.seats++
    stats.wins+=w
    stats.total+=s
    stats.expected+=1/n
    stats.final+=s-prev[i]
   }
  }
 }
 for(const [s,w] of won.entries())for(const key of [n,'all'])groups[key][s].records.push([w-1,n])
 if(n===6&&k%50===49)console.error(k+1)
}
for(const [key,rows] of Object.entries(groups)){
 groups[key]=rows.map(({policy,seats,wins,total,expected,final,records})=>{
  const lift=(wins-expected)/seats
  const ci=196*Math.sqrt(records.reduce((sum,[diff,n])=>sum+(diff-lift*n)**2,0))/seats
  return {policy,seats,win:100*wins/seats,fair:100*expected/seats,lift:100*lift,ci,score:total/seats,foGain:final/seats}
 })
}
console.log(JSON.stringify(groups,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v))
