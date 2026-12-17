import {create,play,bot,view,speech} from './boom.mjs'
import assert from 'node:assert/strict'
let seed=700103
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const n=+(process.argv[2]||6000)
const counts=g=>{
 const a=Array(15).fill(0)
 for(const c of [...g.deck,...g.trash,...g.hands.flat()])a[c]++
 return a
}
for(const lineup of [['bot','bot','bot','bot'],['bot','random','push','bank']]){
 const stats={wins:[0,0,0,0],seats:[0,0,0,0],rounds:0,max:0,ties:0,crash:0,blocked:0,play:[],empty:0}
 for(let k=0;k<n;k++){
  const game=create(rng,k%4),run=play(game),copies=counts(game)
  assert(game.hands.every(h=>h.length===3&&h.includes(5)&&!h.includes(14)))
  let step=run.next()
  while(!step.done){
   const q=step.value,i=q.i
   assert(game.round<120)
   const style=lineup[i]
   const j=style==='random'?Math.floor(rng()*q.options.length):style==='push'&&q.type==='press'?1:style==='bank'&&q.type==='press'?0:bot(game,q)
   assert(q.options[j])
   if(q.type==='play'){
    const id=q.options[j].card?.art??15
    stats.play[id]=(stats.play[id]||0)+1
    stats.empty+=+!game.hands[i].length
   }
   if(k<60){
    assert.deepEqual(counts(game),copies)
    assert.equal(view(game,i).hand.length,game.hands[i].length)
    assert(speech(game,q,j))
    assert(!/[<>]/.test(JSON.stringify([q,view(game,i)])))
   }
   step=run.next(j)
  }
  assert.deepEqual(counts(game),copies)
  assert(game.winners.length&&game.winners.every(i=>game.points[i]>=8))
  for(const i of game.winners){
   stats.wins[i]+=1/game.winners.length
   stats.seats[(4+i-game.first)%4]+=1/game.winners.length
  }
  stats.ties+=+(game.winners.length>1);stats.rounds+=game.round;stats.max=Math.max(stats.max,game.round)
  for(const {msg} of game.log){stats.crash+=+msg.startsWith('crashed');stats.blocked+=+msg.startsWith('blocked')}
 }
 console.log(lineup,n,stats)
}
