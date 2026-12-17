// A holdout independent of both the screen and leadership comparisons.
// Each treatment and control receive exactly the same initially shuffled deck.
import assert from 'node:assert/strict'
import {trial,revision,recipe,names} from './trial.mjs'
const [amount,list,sizes='2,4,6']=process.argv.slice(2)
const N=Number(amount)
assert(N>=144&&N%144===0)
const mean=a=>a.reduce((s,x)=>s+x,0)/N
const round=x=>+x.toFixed(4)
function estimates(runs){
 const fields=['policyWin','uniformWin','winGap','policyScore','uniformScore','scoreGap','options','changed',
  'distinct','allSix','stack','double','Hiker','Jockey','Captain','Ref','Skipper','Contractor','Costco','Dinner','Bartender']
 const out={}
 for(const f of fields){
  const a=runs.map(v=>v[f]),value=mean(a)
  out[f]={value,change:a.map(x=>x-value)}
 }
 for(const f of ['builds','roles']){
  const p=names.map((_,i)=>mean(runs.map(g=>g[f][i])))
  assert(Math.abs(p.reduce((a,b)=>a+b)-1)<1e-8)
  const value=1/p.reduce((s,x)=>s+x*x,0)
  // Linear influence for the inverse Simpson index, so uncertainty for
  // A vs stock accounts for both having played the exact same deals.
  const change=runs.map(g=>-2*value**2*p.reduce((s,x,i)=>s+x*(g[f][i]-x),0))
  out[f]={value,change}
 }
 return out
}
function report(stats,baseline){
 const out={}
 for(const [field,{value,change}] of Object.entries(stats)){
  const b=baseline?.[field]
  const halfWidth=1.96*Math.sqrt(change.reduce((s,x,i)=>s+(x-(b?.change[i]??0))**2,0)/(N*(N-1)))
  out[field]=[round(value),round(value-(b?.value??0)),round(halfWidth)]
 }
 return out
}
for(const n of sizes.split(',').map(Number)){
 let baseline
 for(const name of ['stock',...list.split(',')]){
  const t=performance.now()
  const deck=recipe(name==='stock'?[]:name.split('+').map(pair=>pair.split('-').map(role=>names.indexOf(role))))
  const runs=Array.from({length:N},(_,k)=>{
   const args=[deck,n,k,'skill','balanced']
   const a=trial(...args,'policy'),b=trial(...args,'uniform')
   const result={policyWin:100*a.win,uniformWin:100*b.win,winGap:100*(a.win-b.win),
    policyScore:a.points,uniformScore:b.points,scoreGap:a.points-b.points,
    options:b.opportunities,changed:b.changed,builds:Array(16).fill(0),roles:Array(16).fill(0),
    distinct:0,allSix:0,double:0,stack:0}
   const w=1/a.teams.length
   for(const {roles,signature} of a.teams){
    result.builds[signature]+=w
    result.distinct+=new Set(roles).size*w
    if(new Set(roles).size===6)result.allSix+=100*w
    if(signature&4)result.stack+=100*w
    if(signature&8)result.double+=100*w
    for(const id of roles)result.roles[id]+=w/6
    names.forEach((s,j)=>result[s]=(result[s]??0)+100*w*roles.includes(j))
   }
   return result
  })
  const stats=estimates(runs)
  const halfWidths=Object.fromEntries(Object.entries(report(stats)).map(([f,entry])=>[f,entry[2]]))
  const results=report(stats,baseline)
  if(!baseline)for(const f of Object.keys(results))results[f]=results[f][0]
  console.log(JSON.stringify({revision,name,n,N,results,halfWidths}))
  console.error(n,name,((performance.now()-t)/1000).toFixed(1)+'s')
  baseline??=stats
 }
}
