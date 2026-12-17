import {create,play,cards,seats} from './engine.mjs'
import {choose,talk} from './ai.mjs'
import assert from 'node:assert/strict'
const N=Number(process.argv[2]||12000)
assert(Number.isInteger(N)&&N>0)
let seed=1729
const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const permute=a=>a.length?a.flatMap(i=>permute(a.filter(x=>x!==i)).map(t=>[i,...t])):[[]]
const arrangements=permute(seats)
for(const lineup of [['balance','attack','guard','race'],['balance','balance','balance','random']]){
 const wins=[0,0,0,0],positions=[0,0,0,0],plays=cards.map(()=>0)
 let rounds=0,longest=0,served=0,pair=0,plus=0,guest=0,retained=0
 for(let k=0;k<N;k++){
  const g=create(rng),run=play(g),order=arrangements[k%24]
  assert(g.hands.every(h=>new Set(h.filter(c=>!cards[c].tier)).size>=2))
  let step=run.next(),checkDrink
  while(!step.done){
   const q=step.value,i=q.i
   assert(g.round<100,'possible game loop')
   const a=choose(g,q,lineup[order[i]])
   assert(q.options.includes(a))
   if(k<200&&q.type!=='discard')assert(talk(g,q,a))
   if(q.type==='play'||q.type==='bonus')plays[a]++
   if(q.type==='drink'){
    const left=g.tray.slice();left.splice(left.indexOf(a),1)
    const useful=j=>new Set(cards.map(c=>c.id).filter(c=>!g.rows[j].includes(c)&&!g.hands[j].includes(c)))
    const player=g.turn,needs=useful(player)
    served++;pair+=+left.some(c=>needs.has(c));guest+=+useful(i).has(a)
    checkDrink=()=>g.hands[player].some(c=>needs.has(c))
   }
   step=run.next(a)
   if(q.type==='drink')plus+=+checkDrink()
   if(checkDrink&&(step.done||step.value.type==='play')){
    // The previous player's hand, after the forced trim.
    retained+=+checkDrink()
    checkDrink=null
   }
   if(k<200){
    const counts=cards.map(()=>0)
    for(const c of [...g.deck,...g.rows.flat(),...g.hands.flat(),...g.trash,...g.tray||[]])counts[c]++
    assert.deepEqual(counts,cards.map(c=>c.count))
    for(const r of g.rows)assert.equal(new Set(r).size,r.length)
   }
  }
  rounds+=g.round;longest=Math.max(longest,g.round)
  assert.equal(g.winners.length,1)
  const j=g.winners[0]
  assert(g.rows[j].length>=6)
  positions[j]++;wins[order[j]]++
 }
 const pct=a=>a.map(x=>(x*100/N).toFixed(2))
 console.log({lineup,wins:pct(wins),positions:pct(positions),rounds:rounds/N,longest,served,pair:pair/served,plus:plus/served,retained:retained/served,guest:guest/served,plays})
}
