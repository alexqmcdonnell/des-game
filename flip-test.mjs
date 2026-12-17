import {create,play,bot,view} from './flip.mjs'
import assert from 'node:assert/strict'
const n=+(process.argv[2]||5000)
function simulate(styles){
 let seed=13579
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const zero=()=>[0,0,0,0]
 const wins=zero(),seats=zero(),points=zero(),rates={};let bust=0,locks=0,turns=0,tied=0
 for(let m=0;m<n;m++){
  const g=create(rand),it=play(g)
  const order=[0,1,2,3]
  for(let j=3;j>0;j--){const k=Math.floor(rand()*(j+1));[order[k],order[j]]=[order[j],order[k]]}
  let s=it.next(),count=0
  while(!s.done){
   assert(++count<200)
   const q=s.value,i=q.i
   if(m<40){
    const v=view(g,i)
    assert(!/[<>]/.test(JSON.stringify([v,q])))
    const pile=[...g.deck,...g.hands.flat(),...g.rows.flat(),...g.exposed]
    assert.equal(pile.length,72)
    for(const r of g.rows)assert.equal(new Set(r).size,r.length)
    if(!g.revealed)assert(v.players.every(p=>p.cards.length===0))
    else assert.equal(g.left.reduce((n,x)=>n+x,0),g.deck.length)
   }
   const k=bot(g,q,styles[order[i]])
   assert(q.options[k])
   if(q.options[0].hand!=null){
    const c=q.options[k].card.name
    rates[c]=(rates[c]||0)+1
   }
   turns++
   s=it.next(k)
  }
  if(g.winners.length>1)tied++
  for(const i of g.winners){wins[order[i]]+=1/g.winners.length;seats[i]+=1/g.winners.length}
  for(let i=0;i<4;i++)points[order[i]]+=g.scores[i]
  for(const l of g.log){if(l.msg.includes('busted'))bust++;if(l.msg.includes('hit six'))locks++}
 }
 const pct=(x,d=n)=>+(100*x/d).toFixed(2)
 console.log({styles,wins:wins.map(x=>pct(x)),seats:seats.map(x=>pct(x)),points:points.map(x=>+(x/n).toFixed(2)),bust:pct(bust,n*16),jackpot:pct(locks,n*16),turns:turns/n/4,ties:pct(tied),rates})
}
simulate(['balance','safe','bold','three'])
simulate(['balance','random','always','three'])
simulate(['balance','balance','balance','balance'])
