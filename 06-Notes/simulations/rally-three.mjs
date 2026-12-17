// node simulations/rally-three.mjs
// Fixed three-seat replication plan in RALLY-COOLDOWN.md. One process.
// Use the app's policy switch, seeded RNG and information boundary directly.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import * as M from '../lineup.mjs'

const files=['lineup.mjs','lineup-ai.mjs','lineup-cards.mjs','checkpoint.mjs']
const source=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
const fingerprints=Object.fromEntries(files.map(f=>[f,createHash('sha256').update(source(f)).digest('hex')]))
// Only import the two private helpers needed for simulation. This avoids
// loading the browser's history recorder, an unrelated app dependency.
const helpers=['botView','random'].map(name=>{
 const file=source('checkpoint.mjs'),start=file.indexOf('function '+name+'(')
 const end=file.indexOf('\n}',start)
 assert(start>=0&&end>start)
 return 'export '+file.slice(start,end+2)
})
const js=helpers.join('\n')
const {botView,random}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const N=55296
const hash=s=>createHash('sha256').update(s).digest().readUInt32LE(0)
const seen=new Set()
for(let j=0;j<2250;j++)seen.add(hash('rally-cooldown-v31/holdout/3/'+j))
const seeds=[]
for(let j=0;seeds.length<N;j++){
 const seed=hash('third-seat-check-2026-12-17-v1/'+j)
 if(seen.has(seed))continue
 seen.add(seed)
 seeds.push(seed)
}
function run(k,fan,policy){
 const guest=Math.floor(k/3)%3
 const g=M.create(random(seeds[k]),k%3,3)
 const game=M.play(g),last=new Map()
 let state=game.next(),turn=0,start=null,quick=0,big=0,firstThrow=false
 while(!state.done){
  const q=state.value,{i,type,c,options}=q
  if((type==='play'&&!q.extra)||type==='finalSwap'){
   if(start){
    const end=g.rows.map(r=>M.score(r)),who=end.indexOf(Math.max(...end))
    if(end.lastIndexOf(end[who])===who&&Math.max(...start)-start[who]>=3)big++
   }
   start=null
   if(type==='play'&&!g.closing){
    assert(++turn<500)
    start=g.rows.map(r=>M.score(r))
   }
  }
  if(type==='rival'&&c===8)firstThrow=true
  if(type==='rps'&&firstThrow){
   firstThrow=false
   const pair=Math.min(i,q.j)*10+Math.max(i,q.j)
   if(last.has(pair)&&turn-last.get(pair)<=3)quick=1
   last.set(pair,turn)
  }
  let pick=M.bot(botView(g,i),q,'balanced',i===guest?1:policy)
  if(i===guest&&fan&&!g.closing&&(type==='play'||(type==='target'&&c===8))){
   const p=options.findIndex(o=>o.id===8)
   if(p>=0&&options[pick].id!==8)pick=p
  }
  assert(options[pick])
  state=game.next(pick)
 }
 assert(g.winners.length>0)
 const inventory=M.cards.map(()=>0)
 for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(M.unwrap)])inventory[id]++
 assert.deepEqual(inventory,M.cards.map(c=>c.count))
 return {win:+g.winners.includes(guest)/g.winners.length,quick,big}
}
function summarize(a,b){
 let old=0,live=0,sq=0
 for(let k=0;k<N;k++){
  old+=a[k];live+=b[k];sq+=(b[k]-a[k])**2
 }
 const effect=(live-old)/N
 const se=Math.sqrt(Math.max(0,sq-N*effect**2)/(N*(N-1)))
 return {old:old/N,live:live/N,effect,low:effect-1.96*se,high:effect+1.96*se}
}
const report={N,games:4*N,fingerprints}
for(const fan of [false,true]){
 const draws=[1,2].map(policy=>seeds.map((_,k)=>{
  const sample=run(k,fan,policy)
  if((k+1)%4608===0)console.error('Completed',fan?'fan':'Balanced',policy,k+1,'of',N)
  return sample
 }))
 const result=report[fan?'fan':'balanced']={}
 for(const key of ['win','quick','big'])result[key]=summarize(...draws.map(list=>list.map(row=>row[key])))
}
console.log(JSON.stringify(report,null,2))
