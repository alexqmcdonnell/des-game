import {create,play,bot,view} from './draft.mjs'
import assert from 'node:assert/strict'
const N=Number(process.argv[2]||6000)
let seed=7102026
const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const perm=a=>a.length?a.flatMap(x=>perm(a.filter(y=>x!==y)).map(b=>[x,...b])):[[]]
const orders=perm([0,1,2,3])
for(const styles of [['balance','party','crew','sports'],['balance','balance','balance','random']]){
 const wins=[0,0,0,0],scores=[0,0,0,0],seats=[0,0,0,0],families=[0,0,0]
 let tied=0,encores=0
 for(let n=0;n<N;n++){
  const g=create(rng,n%4),step=play(g)
  const original=g.deck.slice().sort()
  let k=0,s=step.next()
  while(!s.done){
   const q=s.value,i=q.i
   const policy=orders[n%24][i]
   const idx=bot(g,q,styles[policy])
   assert.equal(q.options.length,3)
   if(n<30){
    const v=view(g,i)
    assert.deepEqual(v.hand.map(c=>c.art),g.hands[i])
    assert(!/[<>]/.test(JSON.stringify([v,q,g.log])))
    assert(g.rows.every(row=>row.length===g.pick-1))
    assert(g.hands.every(h=>h.length===3))
   }
   families[['Party','Crew','Sports'].indexOf(q.options[idx].card.suit)]++
   s=step.next(idx);k++
  }
  assert.equal(k,48)
  assert.equal(g.deck.length,0)
  assert.deepEqual([...g.discarded,...g.rows.flat()].sort(),original)
  assert(g.winners.length>0)
  if(g.winners.length>1)tied++
  encores+=g.log.filter(x=>x.msg.includes('Encore!')).length
  for(const i of g.winners){
   wins[orders[n%24][i]]+=1/g.winners.length;seats[i]+=1/g.winners.length
  }
  g.score.forEach((x,i)=>scores[orders[n%24][i]]+=x)
 }
 const avg=(a,w=1)=>a.map(x=>+(x*w/N).toFixed(2))
 console.log({styles,N,wins:avg(wins,100),seats:avg(seats,100),scores:avg(scores),ties:avg([tied],100),encores:avg([encores]),picks:avg(families,1/4)})
}
