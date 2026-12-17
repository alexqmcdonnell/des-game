// Measure the effect of target choice on the same deals. See README.md.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'

const revision='45c0aab7e5ff4c913a6e4b2eda9e2ec4bd8497bc'
const read=f=>execFileSync('git',['show',revision+':'+f],{cwd:new URL('../../',import.meta.url),encoding:'utf8'})
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const cardsURL=url(read('lineup-cards.mjs'))
const link=s=>s.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+cardsURL+"'")
const aiURL=url(link(read('lineup-ai.mjs')))
const {create,play,bot,score,getCard}=await import(url(link(read('lineup.mjs')).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+aiURL+"'")))
// Use the app's own public-information whitelist, without the browser storage code.
const checkpoint=read('checkpoint.mjs')
const {botView}=await import(url('export '+checkpoint.slice(checkpoint.indexOf('function botView('),checkpoint.indexOf('function plan('))))
const N=Number(process.argv[2]||14400)
assert(Number.isSafeInteger(N)&&N>0&&N%12===0)
function rng(key){
 let x=createHash('sha256').update('tactic/'+key).digest().readUInt32LE()
 return ()=>{x=(x+0x6d2b79f5)>>>0;let t=Math.imul(x^(x>>>15),x|1)
 t^=t+Math.imul(t^(t>>>7),t|61)
 return ((t^(t>>>14))>>>0)/4294967296}
}
const policies=['balanced','random','printed','damage']
const avg=v=>v.reduce((a,b)=>a+b)/v.length
const readout=v=>{
 const mean=avg(v)
 return {mean,margin:1.96*Math.sqrt(avg(v.map(x=>(x-mean)**2))/(v.length-1))}
}
function match(n,k,style){
 const key=n+'/'+k
 const g=create(rng(key),k%n,n),it=play(g)
 const pick=rng('pick/'+key)
 // Same player, same rival when a choice is open, only the spot changes.
 let choices=0,changed=0,opportunities=0,waste=0,count=0
 for(let st=it.next();!st.done;){
  assert(++count<1600)
  const q=st.value
  let idx=bot(botView(g,q.i),q)
  if(q.type==='target'&&q.i===0){
   const j=q.options[idx].target
   const opts=q.options.flatMap((o,i)=>o.target===j?[i]:[])
   const trial=g.rows[j].slice()
   if(opts.length>1){
    choices++
    const random=pick()
    const drops=opts.map(i=>{
     const {slot}=q.options[i]
     const copy=trial.slice()
     copy[slot]=q.gift??null
     return score(trial)-score(copy)
    })
    const printed=opts.map(i=>getCard(trial[q.options[i].slot]).stars)
    const range=Math.max(...drops)-Math.min(...drops)
    if(range>=3)opportunities++
    const target=style==='damage'?drops:style==='printed'?printed:null
    const pool=target?opts.filter((_,l)=>target[l]===Math.max(...target)):opts
    const chosen=style==='balanced'?idx:pool[Math.floor(random*pool.length)]
    assert(Number.isInteger(chosen))
    if(chosen!==idx)changed++
    idx=chosen
    waste+=Math.max(...drops)-drops[opts.indexOf(idx)]
   }
  }
  st=it.next(idx)
 }
 assert(g.winners.length)
 return {win:g.winners.includes(0)?1/g.winners.length:0,choices,changed,opportunities,waste,score:score(g.rows[0]),winner:g.winners.join('/')}
}
for(const n of [2,4,6]){
 const pairs=[]
 for(let k=0;k<N;k++){
  pairs.push(policies.map(style=>match(n,k,style)))
  if((k+1)%2400===0)console.error(n,k+1,new Date().toISOString())
 }
 const out={n,N,policies:{}}
 for(const [i,name] of policies.entries()){
  const metrics={}
  for(const key of ['win','choices','changed','opportunities','waste','score']){
   const value=pairs.map(p=>p[i][key])
   metrics[key]={...readout(value),vsControl:readout(value.map((v,index)=>v-pairs[index][0][key]))}
  }
  metrics.gamesChanged=avg(pairs.map(p=>+(p[i].changed>0)))
  metrics.winnersDiffer=avg(pairs.map(p=>+(p[i].winner!==p[0].winner)))
  out.policies[name]=metrics
 }
 console.log(JSON.stringify(out))
}
