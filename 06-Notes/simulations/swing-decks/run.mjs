// One Node process, no workers, all individual results held in memory only.
// Usage and exact samples are in README.md.
import assert from 'node:assert/strict'
import {trial,revision,recipe,names} from './trial.mjs'

const [phase,mode,amount,list,sizes='2,4,6']=process.argv.slice(2)
const N=Number(amount)
assert(N>1&&Number.isSafeInteger(N)&&['balanced','mixed'].includes(mode)&&phase)
const screen=[
 'Costco-DJ','Costco-Bartender','Costco-Skipper','Costco-Hiker','Costco-Captain','Costco-Ref',
 'Contractor-DJ','Contractor-Bartender','Contractor-Skipper','Contractor-Hiker',
 'Dinner-DJ','Dinner-Bartender','Dinner-Hiker',
 'Defender-DJ','Defender-Bartender','Defender-Captain','Defender-Hiker',
 'Pickle-DJ','Pickle-Bartender','Pickle-Skipper','Pickle-Hiker',
 'Skipper-DJ','Skipper-Bartender','Disney-DJ','Disney-Bartender',
 'Jockey-DJ','Jockey-Bartender','Ref-DJ','Ref-Hiker',
 'Costco-DJ+Contractor-Bartender','Costco-DJ+Pickle-Skipper',
 'Costco-Skipper+Pickle-DJ','Costco-Bartender+Pickle-DJ',
 'Costco-Skipper+Defender-DJ','Costco-Bartender+Defender-DJ',
 'Costco-Hiker+Contractor-DJ','Costco-Ref+Pickle-DJ','Costco-Captain+Pickle-Bartender',
 'Pickle-DJ+Defender-Bartender','Pickle-Bartender+Defender-DJ'
]
const decks=['stock',...(list==='screen'?screen:list?list.split(','):[])]
const splits={
 // Ratio of sums, never the mean of individual game rates.
 contactPct:['contact','turns'],hardPct:['hardHits','turns'],deadPct:['dead','turns'],
 tacticalPct:['tactical','live'],perChoice:['premium','live',1],
 switchPct:['switches','comparisons'],clearPct:['switches','clear'],
 oustPct:['ousts','late'],heavyPct:['heavyHits','late']
}
const raw=new Set(['turns','late','hits','comparisons','clear','switches','ousts','heavyHits',
 'via1','via8','via10','via11','remix','rally','combo'])
const skip=new Set(['contact','hardHits','dead','tactical','premium','live'])
function summarize(games,control,full){
 const keys=[...Object.keys(control[0]).filter(key=>!skip.has(key)),...Object.keys(splits)]
 const result={}
 for(const key of keys){
  const [x,y,scale=100]=splits[key]??[key,null,raw.has(key)?1:100]
  const sum=(runs,k)=>k==null?N:runs.reduce((s,r)=>s+r[k],0)
  const d=sum(games,y),bd=sum(control,y)
  const ratio=sum(games,x)/d,bRatio=sum(control,x)/bd
  const diff=ratio-bRatio
  let ss=0
  for(let i=0;i<N;i++){
   const a=games[i],b=control[i]
   ss+=((a[x]-ratio*(a[y]??1))/d-(b[x]-bRatio*(b[y]??1))/bd)**2
  }
  const margin=1.96*Math.sqrt(ss*N/(N-1))
  assert(Number.isFinite(margin),key)
  const round=z=>+(scale*z).toFixed(4)
  result[key]=full&&games!==control?[round(ratio),round(diff),round(margin)]:round(ratio)
 }
 return result
}

for(const n of sizes.split(',').map(Number)){
 assert([2,4,6].includes(n))
 let control
 for(const name of decks){
  const start=performance.now()
  const deck=recipe(name==='stock'?[]:name.split('+').map(pair=>pair.split('-').map(role=>names.indexOf(role))))
  const runs=Array.from({length:N},(_,i)=>trial(deck,n,i,phase,mode))
  control??=runs
  const results=summarize(runs,control,phase!=='screen')
  const output={revision,phase,mode,n,N,name,results}
  if(!phase.startsWith('screen')){
   const turns=runs.map(r=>r.turns).sort((a,b)=>a-b)
   output.turns=Object.fromEntries([50,90,95,99].map(p=>[p,turns[Math.ceil(N*p/100)-1]]))
  }
  console.log(JSON.stringify(output))
  console.error(n,name,((performance.now()-start)/1000).toFixed(1)+'s')
 }
}
