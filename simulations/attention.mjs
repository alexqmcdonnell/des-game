// node simulations/attention.mjs 576 2,4,6
// Four runs per deal. Rotate the trial player independently of the starting
// seat. Keep random target selection on a separate stream from the deal.
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
const {create,play,bot,score}=await snapshot('v29')
const count=Number(process.argv[2]||576)
const sizes=(process.argv[3]||'2,4,6').split(',').map(Number)
function random(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
const round=x=>+x.toFixed(3)
const modes=['normal','randomTargets','avoidConflict','ignoreHistory']
function trial(n,k,mode){
 const focus=k%n,start=Math.floor(k/n)%n
 const g=create(random(Math.imul(2654435761,k+900337+n*50000)),start,n)
 const other=random(Math.imul(k+72973,1597334677))
 const iter=play(g)
 let deviations=0,decisions=0,offensive=0,forced=0,audits=0,correct=0
 for(let step=iter.next();!step.done;){
  const q=step.value, i=q.i
  const view={...g,hands:g.hands.map((h,j)=>i===j?h:null),deck:undefined}
  const normal=bot(view,q,'balanced')
  let pick=normal
  if(i===focus){
   const opts=q.options
   // Preserve play and placement skills. Only change whom to challenge or
   // which occupied spot to hit. For a free choice, choose a player uniformly,
   // then one of that player's eligible targets uniformly.
   if(mode==='randomTargets'&&['target','rival'].includes(q.type)){
    const rivals=[...new Set(opts.map(o=>o.target))]
    const player=rivals[Math.floor(other()*rivals.length)]
    const choices=opts.filter(o=>o.target===player)
    pick=opts.indexOf(choices[Math.floor(other()*choices.length)])
   }
   if(mode==='avoidConflict'&&q.type==='play'&&!g.closing){
    const safe=opts.filter(o=>o.pass||o.id<7||o.id>12)
    if(!safe.length)forced++
    else if(!safe.includes(opts[normal])){
     // Re-evaluate non-attack options with the same bot, keeping the
     // baseline's RNG consumption. Powers cannot be declined if forced.
     pick=opts.indexOf(safe[bot({...view,rand:other},{...q,options:safe},'balanced')])
    }
   }
   if(mode==='avoidConflict'&&q.type==='tradeOut')pick=opts.findIndex(o=>o.pass)
   if(mode==='ignoreHistory'){
    if(q.type==='guess')pick=opts.findIndex(o=>o.n===3)
    if(q.type==='request'||(q.type==='rival'&&q.c!==8))
     pick=bot({...view,rand:other,log:[]},q,'balanced')
   }
   if(q.type==='play'&&!g.closing){
    decisions++
    if(opts[pick].id>=7&&opts[pick].id<=12)offensive++
   }
   if(q.type==='guess'){audits++;correct+=Number(opts[pick].n===g.hands[q.target].length)}
   deviations+=Number(pick!==normal)
  }
  assert(q.options[pick])
  step=iter.next(pick)
 }
 return {win:g.winners.includes(focus)?1/g.winners.length:0,points:score(g.rows[focus]),deviated:+!!deviations,decisions,offensive,forced,audits,correct}
}
for(const n of sizes){
 assert.equal(count%(n*n),0)
 const data=Array.from({length:count},(_,k)=>modes.map(m=>trial(n,k,m)))
 const stats=modes.map((mode,j)=>{
  const avg=key=>mean(data.map(x=>x[j][key]))
  const diffs=data.map(x=>100*(x[j].win-x[0].win)),delta=mean(diffs)
  const ci=1.96*Math.sqrt(mean(diffs.map(x=>(x-delta)**2))/(count-1))
  return {mode,win:round(100*avg('win')),delta:round(delta),ci:round(ci),points:round(avg('points')),changed:round(100*avg('deviated')),attacks:round(avg('offensive')),forced:round(avg('forced')),correct:round(100*avg('correct')/avg('audits'))}
 })
 console.log(JSON.stringify({n,count,stats}))
}
