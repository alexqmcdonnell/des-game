// Offline balance experiment. Load an isolated scoring and move generator per variant.
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {botView} from '../checkpoint.mjs'
const variants={
 liveTest:['2',true,true],
 one:['1',true,true],
 open:['1',true,false],
 vulnerable:['1',false,false],
 sides:['C ? 0 : 1',true,false],
 noMultipliers:['1',true,false],
 none:['0',true,false],
 after:['0',true,false]
}
const [variant,count='750']=process.argv.slice(2)
const [bonus,protectedGM,finalEntry]=variants[variant]
let source=await readFile(new URL('../expansion.mjs',import.meta.url),'utf8')
function edit(from,to){
 assert.equal(source.split(from).length,2,from)
 source=source.replace(from,to)
}
edit('e === 46 && k === 23 ? 2 : 0','e === 46 && k === 23 ? ('+bonus+') : 0')
if(variant==='noMultipliers')edit('e.rules >= 45 ? te !== 23','e.rules >= 45 ? ![4,14,23].includes(te)')
if(!protectedGM)edit('(J !== 23 || (e.rules >= 46 && V === 12))','true')
if(!finalEntry)edit('if (f === 23 && n < 45) return;', 'if (i===23 || (f===23 && n<45)) return;')
if(variant==='after')edit('return (a(C).stars + q) * (1 << f(H));','return (a(C).stars + q) * (1 << f(H)) + (e>=46?Lt(m,k).filter(x=>m[x]===23).length:0);')
const M=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const {score,localScore}=M.scoringFor(46)
assert.equal(M.cards[23].stars,3)
assert.equal(localScore([23,8,4,null,null,null],1),variant==='after'?7:variant==='none'?6:variant==='liveTest'?10:8)
function rng(x){return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)}
for(let seed=0;seed<Number(count);seed++){
 const n=seed%5+2,r=rng(seed*941+319),g=M.create(rng(seed*7919+8),seed%n,n,undefined,46),it=M.play(g)
 const styles=g.seats.map(()=>['rush','engine','attack','balanced','balanced'][Math.floor(r()*5)])
 const initial=g.hands.flatMap((h,i)=>h.includes(23)?[i]:[])
 let q=it.next().value,leaders,steps=0,foCount=0,dead=0
 const plays=[]
 while(q){
  assert(++steps<900)
  if(q.type==='finalSwap'){
   if(!leaders){
    const scores=g.rows.map(score)
    leaders=g.seats.filter(i=>scores[i]===Math.max(...scores))
   }
   if(!finalEntry)assert(!q.options.some(o=>o.id===23))
   if(g.hands[q.i].includes(23))dead++
  }else if(q.type==='play'&&!q.extra&&!g.closing){
   for(const p of plays)if(p.i!==q.i&&g.rows[p.i].includes(23)&&g.round>=3)p.seen.add(q.i)
  }
  const best=M.bot({...botView(g,q.i),rand:r},q,styles[q.i])
  const idx=['place','play','finalSwap'].includes(q.type)&&r()<.065?Math.floor(r()*q.options.length):best
  const o=q.options[idx]
  if(q.type==='search')plays.push({i:q.i,seen:new Set(),pick:o.id})
  if(q.type==='finalSwap'&&o.id===23)foCount++
  if(q.type==='target'&&protectedGM&&q.c!==12)assert.notEqual(o.id,23)
  q=it.next(idx).value
 }
 const scores=g.rows.map(score),max=Math.max(...scores),win=i=>+g.winners.includes(i)/g.winners.length
 const holders=g.seats.flatMap(i=>g.rows[i].filter(c=>c===23).map(()=>i))
 const single=holders.length===1?holders[0]:null
 console.log(JSON.stringify({variant,seed,n,avg:scores.reduce((a,b)=>a+b)/n,max,round:g.round,change:+!leaders.some(i=>g.winners.includes(i)),initial:initial.length===1?win(initial[0]):null,foCount,dead,win:single===null?null:win(single),center:single===null?null:+[1,4].some(k=>g.rows[single][k]===23),plays:plays.map(p=>[p.i,p.seen.size,p.pick,win(p.i),+holders.includes(p.i)])}))
}
