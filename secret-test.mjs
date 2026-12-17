import assert from 'node:assert/strict'
import {create,play,bot,view} from './secret.mjs'
let seed=1906
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
const n=Number(process.argv[2]||5000)
for(const lineup of [['detective','rush','peek','random'],['detective','detective','detective','detective']]){
 const wins=[0,0,0,0],order=wins.slice(),leads=Array(8).fill(0),success=leads.slice()
 let rounds=0,shared=0,limit=0,known=0,guesses=0
 for(let k=0;k<n;k++){
  const g=create(rand,k%4),game=play(g)
  const strategy=i=>(i+Math.floor(k/4))%4
  let step=game.next(),last
  while(!step.done){
   const q=step.value,i=q.i
   const choice=bot(g,q,lineup[strategy(i)])
   if(!q.options[choice])throw Error('Illegal bot response')
   if(k<100){
    assert.equal(g.secret.length+g.reserve.length,8)
    assert.equal(new Set([...g.secret,...g.reserve]).size,8)
    assert.equal(g.trash.length+g.deck.length+g.hands.flat().length,35)
    for(const row of g.notes)for(let j=0;j<4;j++)assert(row[j]&(1<<g.secret[j]))
    assert.equal(view(g,i).hand.length,q.type==='lead'?3:2)
    assert(!/[<>]/.test(JSON.stringify(q)))
   }
   if(q.type==='lead'){last=g.hands[i][choice];leads[last]++}
   if(q.type==='guess'){guesses++;known+=+(q.options.length===1)}
   const before=g.score[i]
   step=game.next(choice)
   if(g.score[i]>before)success[last]++
  }
  assert(g.winners.length)
  for(const i of g.winners){wins[strategy(i)]+=1/g.winners.length;order[(i+4-g.first)%4]+=1/g.winners.length}
  rounds+=g.round;shared+=+(g.winners.length>1);limit+=+(g.round===12)
 }
 const pct=a=>a.map(x=>+(100*x/n).toFixed(2))
 console.log({lineup,n,wins:pct(wins),order:pct(order),mean:rounds/n,shared:shared/n,limit:limit/n,known:known/guesses,leads,hitRate:success.map((s,k)=>Math.round(100*s/leads[k]))})
}
