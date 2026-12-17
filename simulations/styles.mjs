// node simulations/styles.mjs 6 2160 > /tmp/styles-6.json
// Every run uses an isolated v26 module tree so the AI cannot share cached
// layout scores with a different printing of the same numbered cards.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import * as current from '../lineup.mjs'

const n=Number(process.argv[2]),games=Number(process.argv[3]||2160)
const styles=['balanced','rush','attack','engine'],orders=[]
assert([2,4,6].includes(n))
function enumerate(order=[]){
 if(order.length===n){
  if(n===2||new Set(order).size===4)orders.push(order)
  return
 }
 for(const id of styles)if(order.filter(x=>x===id).length<(n===6?2:1))enumerate([...order,id])
}
enumerate()
assert.equal(orders.length,({2:12,4:24,6:1080})[n])
assert(Number.isSafeInteger(games)&&games>0&&games%orders.length===0)
// A complete block gives every style exactly the same exposure to
// opening, closing and every position in between, including duplicate seats.
for(let i=0;i<n;i++)for(const style of styles)
 assert.equal(orders.filter(x=>x[i]===style).length,orders.length/styles.length)
const dir=mkdtempSync(join(tmpdir(),'des-styles-'))
try{
 for(const file of ['lineup.mjs','lineup-ai.mjs','lineup-cards.mjs']){
  const cwd=fileURLToPath(new URL('../',import.meta.url))
  writeFileSync(join(dir,file),execFileSync('git',['show','0cd6a9d:'+file],{cwd}))
 }
 const old=await import(pathToFileURL(join(dir,'lineup.mjs')))
 const rows=[]
 for(let k=0;k<games;k++){
  const order=orders[k%orders.length]
  const pair=[run(old,k,order),run(current,k,order)]
  // The two policies and decks should reach exactly the same final boards
  // and hands, even if the extra choice changes what happens next.
  for(let i=0;i<n;i++){
   const before=pair[0].table[i],after=pair[1].table[i]
   assert.equal(before.state,after.state)
   assert.equal(before.stars,after.bestSwap)
   assert(after.stars>=before.stars)
   assert.equal(after.stars>before.stars,!!after.replace)
  }
  rows.push(pair)
 }
 console.log(JSON.stringify(report(rows),null,2))
}finally{rmSync(dir,{recursive:true,force:true})}

function run(M,k,order){
 let seed=Math.imul(0x9e3779b1,k+908727+n*52000)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const first=k%n,g=M.create(rand,first,n),it=M.play(g)
 const table=order.map(style=>({style,turns:0,plays:0,offered:0,raid:0,disney:0,early:0,checks:0,hits:0,choices:0,different:0}))
 const at=i=>table[(i-first+n)%n]
 for(let step=it.next();!step.done;){
  const q=step.value,i=q.i,a=at(i)
  const view={...g,hands:{[i]:g.hands[i]}}
  const prior=seed,index=M.bot(view,q,a.style),opt=q.options[index]
  assert(opt,'Missing move for '+a.style+' at '+q.type)
  if(q.type==='finalSwap'){
   a.state=JSON.stringify([g.rows[i],g.hands[i]])
   a.held=g.hands[i].length
   a.bestSwap=Math.max(...q.options.slice(0,16).map(o=>M.score(o.row)))
   a.replace=+(index>=16)
   a.keep=+!!opt.pass
   a.gain=M.score(opt.row)-a.bestSwap
  }
  if(q.type==='play'&&!q.extra){
   a.turns++
   if(g.round===3)a.early=M.score(g.rows[i])
  }
  if(q.type==='play'&&!g.closing){
   const raid=o=>o.id===10||o.id===11||o.id===12
   a.plays+=+!opt.pass
   a.offered+=+q.options.some(raid)
   a.raid+=+raid(opt)
   a.disney+=+(opt.id===3)
   // Compare a balanced recommendation at this exact prompt, without
   // consuming any randomness from the actual game. Ignore duplicate copies.
   if(!q.extra&&new Set(q.options.map(x=>x.id)).size>=2){
    a.choices++
    if(a.style!=='balanced'){
     const after=seed
     seed=prior
     const alternative=M.bot(view,q,'balanced')
     seed=after
     a.different+=+(q.options[alternative].id!==opt.id)
    }
   }
  }
  step=it.next(index)
 }
 for(const e of g.log)if(e.audit){
  const {guess,actual}=e.audit
  at(e.i).checks+=actual.length
  at(e.i).hits+=guess.filter((x,j)=>x===actual[j]).length
 }
 assert(g.winners.length>0)
 for(const i of g.seats){
  const a=at(i)
  a.stars=M.score(g.rows[i])
  a.win=g.winners.includes(i)?1/g.winners.length:0
 }
 return {table,closing:+g.closing,tie:+(g.winners.length>1)}
}
function report(rows){
 const sum=xs=>xs.reduce((a,b)=>a+b,0),r=x=>+x.toFixed(2)
 // Per-game influence values for a ratio of totals. At six players, two
 // copies of a style are dependent observations. Use games as clusters.
 function estimate(select){
  const values=rows.map(pair=>pair.map(({table})=>{
   const seats=select(table)
   return [sum(seats.map(a=>a.win)),seats.length]
  }))
  const denominators=[0,1].map(j=>sum(values.map(v=>v[j][1])))
  const avg=denominators.map((d,j)=>sum(values.map(v=>v[j][0]))/d)
  const errors=values.map(pair=>pair.map(([w,c],j)=>(w-c*avg[j])/denominators[j]))
  function interval(v,residual){
   const width=1.96*Math.sqrt(games/(games-1)*sum(residual.map(x=>x*x)))
   return [v,v-width,v+width].map(x=>r(x*100))
  }
  return {seats:denominators[0],v26:interval(avg[0],errors.map(e=>e[0])),v27:interval(avg[1],errors.map(e=>e[1])),
   change:interval(avg[1]-avg[0],errors.map(e=>e[1]-e[0]))}
 }
 function behavior(s,j){
  const group=rows.flatMap(pair=>pair[j].table.filter(a=>a.style===s))
  const total=key=>sum(group.map(a=>a[key]))
  const pct=(x,y)=>total(y)?r(100*total(x)/total(y)):null
  return {replacePct:r(100*total('replace')/group.length),passPct:r(100*total('keep')/group.length),
   gain:r(total('gain')/group.length),hand:r(total('held')/group.length),
   raidWhenOffered:pct('raid','offered'),raidsPerSeat:r(total('raid')/group.length),
   auditAccuracy:pct('hits','checks'),auditGuesses:total('checks'),changedChoice:pct('different','choices'),
   fastPassPct:pct('disney','plays'),earlyScore:r(total('early')/group.length),stars:r(total('stars')/group.length)}
 }
 const result={n,games,orders:orders.length,style:{},position:[],pairs:{}}
 for(const s of styles){
  result.style[s]={...estimate(t=>t.filter(a=>a.style===s)),before:behavior(s,0),after:behavior(s,1)}
  if(n===2)for(const z of styles.slice(styles.indexOf(s)+1))
   result.pairs[s+' vs '+z]=estimate(t=>t.some(a=>a.style===z)?t.filter(a=>a.style===s):[])
 }
 for(let i=0;i<n;i++)result.position.push(estimate(t=>[t[i]]))
 // The first-minus-last interval uses the within-game contrast so that
 // the negative dependence between their win shares is accounted for.
 result.firstMinusLast=estimate(t=>[{win:t[0].win-t[n-1].win}])
 result.table=[0,1].map(j=>({meanTurns:r(sum(rows.map(pair=>sum(pair[j].table.map(a=>a.turns))))/games),
  closingPct:r(100*sum(rows.map(p=>p[j].closing))/games),tiePct:r(100*sum(rows.map(p=>p[j].tie))/games)}))
 const freq=f=>r(100*rows.filter(([a,b])=>f(a.table,b.table)).length/games)
 result.finale={
  anyReplacementPct:freq((a,b)=>b.some(s=>s.replace)),
  winnersChangedPct:freq((a,b)=>b.some((s,i)=>s.win!==a[i].win)),
  allWinnersNewPct:freq((a,b)=>!b.some((s,i)=>s.win&&a[i].win)),
  replacePct:r(100*sum(rows.map(([a,b])=>sum(b.table.map(s=>s.replace))))/(games*n))
 }
 result.printing=current.cards.map(c=>[c.stars,c.count])
 return result
}
