// Exploratory replication with fresh seeds, to locate where either policy
// gains or loses points. Keep the same rotating placement intervention.
import assert from 'node:assert/strict'
import {revision,recipe,trial} from './trial.mjs'
const N=Number(process.argv[2]||5184)
assert(N>0&&N%144===0)
const metrics=['early','firstFour','targeted','hitCount','lost','pre','adjustment','points','preShare','share']
const avg=arr=>arr.reduce((x,y)=>x+y)/N
const round=x=>+x.toFixed(4)
for(const n of [2,4,6]){
 for(const [name,changes] of [['stock',[]],['Costco-Hiker+Contractor-Skipper',[[2,15],[7,10]]]]){
  const start=performance.now(),deck=recipe(changes)
  const pairs=Array.from({length:N},(_,k)=>{
   const args=[deck,n,k,'pressure','balanced']
   return [trial(...args,'policy'),trial(...args,'uniform')]
  })
  const results={}
  for(const f of metrics){
   const a=avg(pairs.map(([p])=>p[f])),b=avg(pairs.map(([,q])=>q[f]))
   const ss=pairs.reduce((s,[p,q])=>s+(p[f]-q[f]-(a-b))**2,0)
   results[f]=[a,b,a-b,1.96*Math.sqrt(ss/(N*(N-1)))].map(round)
  }
  console.log(JSON.stringify({revision,n,name,N,results}))
  console.error(n,name,((performance.now()-start)/1000).toFixed(1)+'s')
 }
}
