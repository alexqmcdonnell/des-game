// Run with node seven-test.mjs [games per tournament, ideally a multiple of 24].
import {create,play,seats} from './seven-engine.mjs'
import {cards} from './roles.mjs'
import {choose,talk} from './seven-ai.mjs'
import assert from 'node:assert/strict'

const N=Number(process.argv[2]||2400)
assert(Number.isInteger(N)&&N>0)
let seed=1729
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const permute=a=>a.length?a.flatMap(i=>permute(a.filter(x=>x!==i)).map(t=>[i,...t])):[[]]
const arrangements=permute(seats)
const sig=set=>set.map(id=>cards[id].value).sort().join('')
const expected=cards.map(x=>x.count)
function check(g) {
  const counts=cards.map(()=>0)
  for(const pile of [g.deck,g.tray,g.tricks,g.trickDeck,g.trickTrash,g.trash,...g.rows,...g.hands,...g.bank.flat()]){
    for(const id of pile)counts[id]++
  }
  if(g.using!=null)counts[g.using]++
  assert.deepEqual(counts,expected)
  for(const pile of g.bank){
    const signatures=pile.map(sig)
    assert(signatures.every(s=>['124','133','223'].includes(s)))
    assert.equal(new Set(signatures).size,pile.length)
  }
}
for(const lineup of [['balance','race','attack','guard'],['balance','balance','balance','random']]){
  const wins=seats.map(()=>0),positions=seats.map(()=>0),questions={},plays=cards.map(()=>0)
  let rounds=0,ties=0,stalled=0,blocks=0,guesses=0,right=0
  for(let k=0;k<N;k++){
    const order=arrangements[k%24],g=create(random),run=play(g)
    assert(g.hands.every(h=>h.length===3&&h.every(id=>cards[id].value>0)))
    let step=run.next(),prompts=0
    while(!step.done){
      const q=step.value,i=q.i
      assert(++prompts<2000&&q.options.length>0)
      // No callers can see other hands, their sizes, or future draws here.
      const visible={rows:g.rows,trash:g.trash,tray:g.tray,turn:g.turn,round:g.round,
        bank:g.bank,hands:{[i]:g.hands[i]},tricks:g.tricks,rand:random,log:g.log}
      const a=choose(visible,q,lineup[order[i]])
      if(q.type==='guess'){
        assert.equal(a.length,q.rivals.length)
        assert(a.every(n=>Number.isInteger(n)&&n>=0))
        guesses+=a.length
        right+=a.filter((n,k)=>n===g.hands[q.rivals[k]].length).length
      }else assert(q.options.includes(a),'illegal '+q.type+' choice '+JSON.stringify(a))
      questions[q.type]=(questions[q.type]||0)+1
      if(q.type==='block'&&a!=='pass')blocks++
      if(k<60){check(g);assert(talk(visible,q,a))}
      step=run.next(a)
    }
    check(g)
    for(const e of g.log)if(e.msg.startsWith('played '))plays[e.c]++
    assert(g.winners.length>0&&g.round<=15)
    for(const i of g.winners){
      if(!g.stalled)assert.equal(g.bank[i].length,3)
      positions[i]+=1/g.winners.length
      wins[order[i]]+=1/g.winners.length
    }
    rounds+=g.round;ties+=+(g.winners.length>1);stalled+=+g.stalled
  }
  const pct=x=>(100*x/N).toFixed(2)
  console.log({lineup,games:N,winShare:wins.map(pct),seatShare:positions.map(pct),
    meanRound:(rounds/N).toFixed(2),ties,stalled,blocks,right,guesses,questions,plays})
}
