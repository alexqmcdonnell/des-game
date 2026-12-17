import {create,play,bot,view,meta,speech} from './deal.mjs'
import assert from 'node:assert/strict'
const n=Number(process.argv[2]||5000)
let seed=7321
const rng=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
for(const styles of [['balanced','raid','guard','sprint'],['balanced','balanced','balanced','random']]){
 const wins=[0,0,0,0],position=[0,0,0,0],events={}
 let rounds=0,ties=0,cap=0,max=0
 for(let k=0;k<n;k++){
  const g=create(rng,k%4),it=play(g)
  assert(g.hands.every(h=>h.length===3))
  let step=it.next(),moves=0
  while(!step.done){
   const q=step.value,style=styles[(q.i+Math.floor(k/4))%4]
   assert(q.options.length&&++moves<2000)
   events[q.type]=(events[q.type]||0)+1
   const a=style==='random'?Math.floor(rng()*(q.options.length-(q.type==='move'&&q.options.length>1?1:0))):bot({...g,hands:g.hands.map((h,i)=>q.i===i?h:null)},q,style)
   assert(q.options[a])
   if(k<50){
    assert(speech(g,q,a))
    assert(view(g,q.i).hand.length===g.hands[q.i].length)
   }
   step=it.next(a)
   if(k<50){
    const counts=meta.guide.map(()=>0)
    for(const c of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat(),...g.bank.flat()])counts[c]++
    if(g.using!==null)counts[g.using]++
    assert.deepEqual(counts,meta.guide.map(c=>c.count))
   }
  }
  assert(g.winners.length)
  rounds+=g.round;max=Math.max(max,g.round);ties+=+(g.winners.length>1);cap+=+(g.round===20)
  for(const j of g.winners){wins[(j+Math.floor(k/4))%4]+=1/g.winners.length;position[(j-g.first+4)%4]+=1/g.winners.length}
 }
 const pct=a=>a.map(x=>(x*100/n).toFixed(2))
 console.log({n,styles,wins:pct(wins),position:pct(position),rounds:rounds/n,ties,cap,max,events})
}
