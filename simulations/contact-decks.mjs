// v27 and v28 deal, style rotation and contact definitions from interaction.mjs.
// Each trial uses the same shuffle indices, leader and styles for all five decks.
// node simulations/contact-decks.mjs 576 [2,4,6]
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
const {create,play,bot,cards,pancakeId,unwrap}=await snapshot('v28')

const N=Number(process.argv[2]||576)
assert(Number.isSafeInteger(N)&&N>0)
const sizes=(process.argv[3]||'2,4,6').split(',').map(Number)
const stock=[4,4,4,5,4,7,5,4,5,4,4,3,2,9,4,4]
const variants={
 baseline:{},
 defenders:{5:-2,7:1,10:1},
 chefs:{13:-2,7:1,10:1},
 pickle:{13:-1,8:1},
 four:{0:-1,1:-1,2:-1,13:-1,7:1,8:1,10:1,11:1}
}
const styles=['balanced','rush','attack','engine']
function assign(n,k){
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
function deal(rand,first,n,counts){
 // Change the shuffled population only. Keep the full nine-layer Chef
 // encoding available to the AI's hypothetical positions throughout play.
 cards.forEach((c,i)=>c.count=counts[i])
 try{return create(rand,first,n)}
 finally{cards.forEach((c,i)=>c.count=stock[i])}
}
assert.equal(pancakeId(9),23)
function trial(n,k,counts){
 let seed=Math.imul(0x9e3779b1,6242000+n*100000+k)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const g=deal(rand,k%n,n,counts),policy=assign(n,k),it=play(g)
 const unplayed=new Set(g.seats),early=new Set(),turns=[]
 let pending,blocks=0,contacts=0
 for(let step=it.next();!step.done;){
  const q=step.value,{i,type,c}=q
  const {rows,log,trash,round,first,closing}=g
  const idx=bot({rand,rows,log,trash,round,first,turn:g.turn,closing,hands:g.hands.map((h,j)=>i===j?h:null)},q,policy[i])
  const o=q.options[idx]
  assert(o)
  if(type==='play'&&!q.extra){
   assert(!pending)
   turns.push(false)
   unplayed.delete(i)
  }
  if(type==='rival'||type==='target'&&c!==8){
   assert(!pending&&i!==o.target&&!closing)
   pending={role:c,victim:o.target}
  }
  const before=log.length
  step=it.next(idx)
  if(!pending)continue
  const events=log.slice(0,log.length-before),{role,victim}=pending
  const blocked=events.some(e=>e.blocked===role)
  const moved=events.some(e=>e.target!=null&&e.slot!=null)
  const taken=(role===7||role===9)&&events.some(e=>e.i===victim&&e.delta===-1)
  if(!blocked&&!moved&&!taken&&['request','inspect','block','rps','gift','target'].includes(step.value?.type))continue
  if(blocked)blocks++
  else if(taken&&unplayed.has(victim))early.add(victim)
  if(!blocked&&!moved&&!taken)assert(role===8||role===9)
  if(blocked||moved||taken||role===8){
   turns[turns.length-1]=true
   contacts++
  }
  pending=null
 }
 assert(!pending&&g.winners.length)
 const inventory=Array(16).fill(0)
 for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(unwrap)])inventory[id]++
 assert.deepEqual(inventory,counts)
 let longest=0,run=0
 for(const active of turns){run=active?0:run+1;longest=Math.max(longest,run)}
 return {turns:turns.length,active:turns.filter(Boolean).length,contacts,blocks,
  quietStart:+!turns.slice(0,n).some(Boolean),quiet6:+(longest>=6),longest,
  early:early.size,earlyGame:+!!early.size,empty:+(g.closing||!g.deck.length),closing:+g.closing,
  wins:g.seats.map(pos=>g.winners.includes((g.first+pos)%n)?1/g.winners.length:0)}
}
const fmt=x=>+x.toFixed(2)
function summarize(n,name,r,b){
 const sum=f=>r.reduce((a,g)=>a+f(g),0),pct=f=>fmt(sum(f)*100/N)
 const t=sum(g=>g.turns),a=sum(g=>g.active),ratio=a/t
 const bt=b.reduce((a,g)=>a+g.turns,0),base=b.reduce((a,g)=>a+g.active,0)/bt
 // Paired delta-method SE for the difference between two ratios of sums.
 const se=Math.sqrt(r.reduce((v,g,k)=>v+((g.active-ratio*g.turns)/t-(b[k].active-base*b[k].turns)/bt)**2,0)*N/(N-1))
 const lengths=r.map(g=>g.longest).sort((a,b)=>a-b)
 const seats=r[0].wins.map((_,i)=>pct(g=>g.wins[i]))
 return {name,n,N,t,a,contactPct:fmt(100*ratio),delta:fmt(100*(ratio-base)),margin95:fmt(196*se),
  turns:fmt(t/N),contacts:fmt(sum(g=>g.contacts)/N),blocks:fmt(sum(g=>g.blocks)/N),
  exhausted:pct(g=>g.empty),closing:pct(g=>g.closing),earlyGame:pct(g=>g.earlyGame),earlySeat:fmt(100*sum(g=>g.early)/(N*n)),
  quietStart:pct(g=>g.quietStart),quiet6:pct(g=>g.quiet6),median:lengths[Math.ceil(N*.5)-1],p90:lengths[Math.ceil(N*.9)-1],
  seats,spread:fmt(Math.max(...seats)-Math.min(...seats))}
}
for(const n of sizes){
 let baseline
 for(const [name,changes] of Object.entries(variants)){
  const counts=stock.map((v,i)=>v+(changes[i]||0))
  assert.equal(counts.reduce((a,b)=>a+b),72)
  const results=Array.from({length:N},(_,k)=>trial(n,k,counts))
  baseline??=results
  console.log(JSON.stringify(summarize(n,name,results,baseline)))
 }
}
