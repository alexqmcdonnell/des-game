// node simulations/mult-bias.mjs 6 432
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const n=Number(process.argv[2]),pairs=Number(process.argv[3]??432)
assert([2,4,6].includes(n)&&Number.isInteger(pairs)&&pairs>1&&pairs%(n*n)===0)
const root=fileURLToPath(new URL('../',import.meta.url))
const dir=mkdtempSync(join(tmpdir(),'des-bias-'))
const multiplier=id=>id===4||id===14
try{
 for(const file of ['lineup.mjs','lineup-ai.mjs','lineup-cards.mjs']){
  let source=execFileSync('git',['show','c05f2d1:'+file],{cwd:root,encoding:'utf8'})
  if(file==='lineup-ai.mjs'){
   const key='return ratings.get(o.id)'
   assert.equal(source.split(key).length,2)
   source=source.replace(key,key+' + (g.favor && (o.id===4 || o.id===14) ? 2 : 0)')
  }
  writeFileSync(join(dir,file),source)
 }
 const M=await import(pathToFileURL(join(dir,'lineup.mjs')))
 const outcomes=[]
 for(let k=0;k<pairs;k++){
  const control=run(k,false),trial=run(k,true)
  assert.equal(control.deal,trial.deal)
  if(!control.offered)assert.deepEqual(control,trial)
  outcomes.push([control,trial])
 }
 const summaries=Object.fromEntries(['win','played','count','kept','ref','captain','score'].map(key=>{
  const scale=['count','score'].includes(key)?1:100
  const mean=arr=>arr.reduce((a,b)=>a+b,0)/pairs
  const diff=outcomes.map(([a,b])=>scale*(b[key]-a[key])),lift=mean(diff)
  const width=1.96*Math.sqrt(mean(diff.map(x=>(x-lift)**2))/(pairs-1))
  return [key,{means:[0,1].map(i=>scale*mean(outcomes.map(p=>p[i][key]))),lift,ci:[lift-width,lift+width]}]
 }))
 console.log(JSON.stringify({n,pairs,changedWins:outcomes.filter(([a,b])=>a.win!==b.win).length,summaries},(_,v)=>typeof v==='number'?+v.toFixed(3):v,2))
 function run(k,bias){
  let seed=Math.imul(k+553111+n*19071,0x9e3779b1)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const first=Math.floor(k/n)%n,seat=(first+k%n)%n
  const g=M.create(rand,first,n),it=M.play(g)
  const deal=JSON.stringify([g.hands,g.deck])
  let count=0,offered=false
  for(let step=it.next();!step.done;){
   const q=step.value,i=q.i
   const move=M.bot({...g,hands:{[i]:g.hands[i]},favor:bias&&seat===i},q,'balanced')
   assert(q.options[move])
   if(i===seat&&q.type==='play'){
    offered ||= q.options.some(o=>multiplier(o.id))
    if(multiplier(q.options[move].id))count++
   }
   step=it.next(move)
  }
  const row=g.rows[seat]
  assert(g.winners.length&&!row.includes(null))
  return {deal,offered,win:g.winners.includes(seat)?1/g.winners.length:0,
   played:+(count>0),count,kept:+row.some(multiplier),ref:+row.includes(4),captain:+row.includes(14),score:M.score(row)}
 }
}finally{rmSync(dir,{recursive:true,force:true})}
