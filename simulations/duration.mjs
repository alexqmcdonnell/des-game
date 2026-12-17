// node simulations/duration.mjs current 576 2,3,4,5,6
// Use the same draws, policies, seeds and recycle timing as supply.mjs.
// Load the historical engine directly from Git. Never edit the checkout.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const [variant='current',count='576',sizes='2,3,4,5,6']=process.argv.slice(2)
const N=Number(count)
const gate={normal:'true',once:'true',full:'rows[i].includes(null)',full2:'rows[i].includes(null)||hands[i].length<2'}
const fastPass=variant==='current'||variant==='final'||variant==='reserve'
assert((fastPass||Object.hasOwn(gate,variant))&&Number.isSafeInteger(N)&&N>0)
const rev=variant==='current'?'c05f2d1':fastPass?'dad2589':'880f637'
const read=file=>execFileSync('git',['show',rev+':'+file],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
const moduleURL=text=>'data:text/javascript;base64,'+Buffer.from(text).toString('base64')
const cardURL=moduleURL(read('lineup-cards.mjs'))
const withCards=s=>s.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+cardURL+"'")
const ai=withCards(read('lineup-ai.mjs'))
let src=withCards(read('lineup.mjs')).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+moduleURL(ai)+"'")
assert(src.includes("'tradeOut'")&&src.includes("'offer'")&&ai.includes("'tradeOut'"))
function patch(from,to){
 assert(src.includes(from),from)
 src=src.replace(from,to)
}
if(fastPass)assert(src.includes('if(extra)draw(i,1)')&&src.includes(gate.full2))
else patch('if(!g.closing||!hands[i].length)draw(i,1)',`
  if(!hands[i].length||(!g.closing&&(${gate[variant]})))draw(i,1)
`)
// Recycle only to satisfy a pending draw or to continue an unfinished game.
// Once in closing, leave the normal emergency draw for empty hands alone.
if(variant==='once'||variant==='reserve'){
patch('function draw(i,count){',`
 function refill(){
  if(g.closing||deck.length||g.refilled||!trash.length)return
  g.refilled=trash.length
  deck.push(...shuffle(trash.splice(0),g.rand))
 }
 function draw(i,count){`)
patch('if(!deck.length)break','refill(); if(!deck.length)break')
patch('if(!g.closing&&!deck.length){','refill(); if(!g.closing&&!deck.length){')
}
patch('hands[i].push(deck.pop())',`hands[i].push(deck.pop())
   g.drawn=(g.drawn||0)+1`)
const {create,play,bot,cards,unwrap}=await import(moduleURL(src))
const styles=['balanced','rush','attack','engine']
function assign(n,k){
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
// Seconds for a familiar, deliberate table. The two private RPS prompts
// represent one simultaneous throw, so each accounts for half its duration.
const seconds={play:14,place:8,tradeOut:8,target:8,remix:18,block:5,rival:5,
 request:6,offer:6,inspect:10,recover:10,guess:4,gift:7,rps:2,finalSwap:23}
function simulate(n,k){
 let seed=Math.imul(0x9e3779b1,6242000+n*100000+k)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const g=create(rand,k%n,n),policy=assign(n,k),it=play(g)
 const t={turns:0,active:0,offTurn:0,participants:0,prompts:0,passes:0,extra:0,
  dj:0,trade:0,rally:0,dinner:0,blocks:0,requests:0,offers:0,throws:0,remixes:0,
  audits:0,tradePrompts:0,decisions:0,powers:0,final:0,setup:45+4*n,scoring:20*n}
 const events={}
 let participants=new Set(),rallyOpponent=null
 function finish(){
  if(!participants.size)return
  t.participants+=participants.size
  if(participants.size>1)t.active++
  participants=new Set()
 }
 for(let st=it.next();!st.done;){
  const q=st.value,{i,type,c}=q
  const {rows,log,trash,round,first,closing,seats}=g
  const idx=bot({rand,rows,log,trash,round,first,turn:g.turn,seats,closing,
   hands:g.hands.map((h,j)=>i===j?h:null)},q,policy[i])
  const o=q.options[idx]
  assert(o&&type in seconds)
  if(type==='play'&&!q.extra){
   finish()
   t.turns++
   assert(t.turns<500)
   t.decisions+=3
   if(o.pass)t.passes++
  }
  t.prompts++
  events[type]=(events[type]||0)+1
  if(type==='finalSwap'){
   finish()
   t.final+=seconds[type]
  }else{
   participants.add(i)
   if(i!==g.turn)t.offTurn++
   if(type==='play'||type==='place')t.decisions+=closing?(type==='play'?6:5):seconds[type]
   else t.powers+=seconds[type]
  }
  if(type==='place'){
   if(q.extra)t.extra++
   if(!closing&&c===1)t.dj++
   if(!closing&&c===9)t.dinner++
   if(!closing&&c===12)t.audits++
  }
  if(type==='tradeOut')t.tradePrompts++
  if(type==='target'&&c===1)t.trade++
  if(type==='remix')t.remixes++
  if(type==='request')t.requests++
  if(type==='offer')t.offers++
  if(type==='block'&&o.block==='place')t.blocks++
  if(type==='rival'&&c===8)rallyOpponent=o.target
  if(type==='rps'){
   if(rallyOpponent!=null){
    t.rally++
    rallyOpponent=null
   }
   t.throws+=.5
  }
  st=it.next(idx)
 }
 assert.equal(t.dj,t.remixes)
 assert.equal(events.finalSwap,n)
 assert(Number.isInteger(t.throws)&&g.winners.length)
 const inventory=cards.map(()=>0)
 for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(unwrap)])inventory[id]++
 assert.deepEqual(inventory,cards.map(c=>c.count))
 t.rounds=g.round
 t.closing=Number(g.closing)
 t.recycle=Number(!!g.refilled)
 t.handling=(g.drawn||0)*2+t.recycle*15
 const fixed=t.setup+t.handling+t.scoring
 const choices=t.decisions+t.powers+t.final
 t.minutes=(fixed+choices)/60
 t.quick=(fixed+.7*choices)/60
 t.deliberate=(fixed+1.4*choices)/60
 return {t,events}
}
const round=x=>+x.toFixed(3)
for(const n of sizes.split(',').map(Number)){
 assert(Number.isSafeInteger(n)&&n>=2&&n<=6)
 const data=Array.from({length:N},(_,k)=>simulate(n,k))
 const avg=a=>round(a.reduce((x,y)=>x+y,0)/N)
 const mean={},quantiles={},prompts={}
 for(const key in data[0].t){
  const a=data.map(d=>d.t[key]).sort((x,y)=>x-y)
  mean[key]=avg(a)
  quantiles[key]=[.1,.5,.9].map(q=>round(a[Math.ceil(N*q)-1]))
 }
 for(const key in seconds)prompts[key]=avg(data.map(d=>d.events[key]||0))
 console.log(JSON.stringify({variant,n,N,mean,quantiles,prompts}))
}
