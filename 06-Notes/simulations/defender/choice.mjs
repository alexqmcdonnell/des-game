// Open a terminal at the root of the family-v32 release.
// node simulations/defender/choice.mjs 36864 1 > simulations/defender/first.jsonl
// node simulations/defender/choice.mjs 36864 5 > simulations/defender/late.jsonl
// 1 means the first legal reaction in the game. 5 starts looking in round five.
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const load=file=>import(pathToFileURL(resolve(file)))
const {botView}=await load('checkpoint.mjs')
const {bot,create,play,score,cards}=await load('lineup.mjs')
const count=Number(process.argv[2]??36864)
const start=Number(process.argv[3]??1)
assert(Number.isSafeInteger(count)&&count>0&&count%12===0)
assert([1,5].includes(start))
function random(n,k) {
 let state=createHash('sha256').update(['first-guard-v32',start,n,k].join('/')).digest().readUInt32LE()
 return ()=>{
  let z=state=(state+0x6d2b79f5)>>>0
  z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61)
  return ((z^(z>>>14))>>>0)/4294967296
 }
}
function deal(n,k,block){
 const g=create(random(n,k),k%n,n),it=play(g)
 let exposure=null
 for(let st=it.next();!st.done;){
  const q=st.value,view=botView(g,q.i)
  let decision
  if(!exposure&&g.round>=start&&q.type==='block'){
   const pass=q.options.findIndex(o=>o.block==='pass')
   assert(pass>0&&pass===q.options.length-1)
   // Use the same tie-breaks for the place options in both forks.
   const tie=q.options.map(()=>view.rand())
   const choose=options=>{
    let j=0
    return bot({...view,rand:()=>tie[j++]},{...q,options})
   }
   const wanted=choose(q.options),spot=choose(q.options.slice(0,pass))
   assert(wanted===pass||wanted===spot)
   exposure={seat:q.i,round:g.round,turn:g.turn,source:q.c,defends:wanted!==pass,spot,free:g.rows[q.i].filter(x=>x==null).length}
   decision=block?spot:pass
  }else decision=bot(view,q)
  st=it.next(decision)
 }
 if(!exposure)return null
 const i=exposure.seat
 return {exposure,win:g.winners.includes(i)?1/g.winners.length:0,stars:score(g.rows[i])}
}
for(const n of [2,4,6]){
 const groups={}
 function record(key,a,b){
  const s=groups[key]??={games:0,guard:0,allow:0,default:0,delta2:0,stars:0,defaultGuard:0}
  s.games++
  s.guard+=a.win
  s.allow+=b.win
  s.default+=a.exposure.defends?a.win:b.win
  s.defaultGuard+=Number(a.exposure.defends)
  s.delta2+=(a.win-b.win)**2
  s.stars+=a.stars-b.stars
 }
 for(let k=0;k<count;k++){
  if(k%3072===0)console.error(start,n,k,new Date().toISOString())
  const a=deal(n,k,true)
  if(!a)continue
  const b=deal(n,k,false)
  assert.deepEqual(a.exposure,b.exposure)
  const {source,free,round,defends}=a.exposure
  for(const label of ['all',cards[source].name,free===1?'last gap':'several gaps',round<=4?'early':'late',defends?'bot blocks':'bot allows'])record(label,a,b)
 }
 const rows={}
 for(const [label,s] of Object.entries(groups)){
  const m=s.games,d=(s.guard-s.allow)/m
  rows[label]={m,blockPct:s.guard*100/m,passPct:s.allow*100/m,defaultPct:s.default*100/m,blockFrequency:s.defaultGuard*100/m,
   difference:d*100,margin95:196*Math.sqrt(Math.max(0,s.delta2/m-d*d)/(m-1)),extraStars:s.stars/m}
 }
 console.log(JSON.stringify({n,count,start,rows}))
}
