// Compare Chef frequencies against the v21 rules. The remix memo uses a
// deck-dependent radix. Run each copy count in a fresh Node process.
import {cards,create,play,bot,score,stackSize,unwrap,localScore} from './lineup.mjs?v=22'
import assert from 'node:assert/strict'
const copies=Number(process.argv[2]??9),games=Number(process.argv[3]??1200)
assert([5,8,9].includes(copies),'Run node lineup-chef.mjs <5|8|9> [games per player count]')
assert(Number.isSafeInteger(games)&&games>0)
const stock=[4,5,4,4,5,5,5,4,5,4,4,5,3,5,5,5]
// Add the first three Chefs in place of one Hiker, Captain and DJ. The
// ninth Chef replaces one Ref. Keep total size and initial pile types.
for(const role of [15,14,1,4].slice(0,copies-5))stock[role]--
stock[13]=copies
cards.forEach((card,id)=>card.count=stock[id])
assert.equal(stock.reduce((a,b)=>a+b),72)
function randomFor(k){
 let seed=Math.imul(0x9e3779b1,k+800813)>>>0
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const round=x=>Number(x.toFixed(2))
const percent=(a,b)=>b?round(100*a/b):null
for(const players of [2,4,6]){
 let stackedGames=0,eligible=0,builders=0,wins=0,remaining=0,stackPoints=0
 let turns=0,closed=0,stackEnds=0,won=0,points=0,opening=0,openingWins=0
 const heights=Array(copies+1).fill(0)
 for(let k=0;k<games;k++){
  const g=create(randomFor(k),k%players,players),it=play(g)
  const started=g.hands.map(h=>h.includes(13))
  const access=new Set(),built=new Set()
  let high=0
  for(let step=it.next();!step.done;){
   const q=step.value,i=q.i,h=g.hands[i]
   const visible={rows:g.rows,seats:g.seats,log:g.log,rand:g.rand,round:g.round,
    closing:g.closing,hands:{[i]:h}}
   const index=bot(visible,q,'balanced'),o=q.options[index]
   assert(o)
   if(q.type==='play'){
    if(!q.extra)turns++
    const held=h.filter(c=>c===13).length
    if(!g.closing&&(held>1||held&&g.rows[i].some(stackSize)))access.add(i)
   }
   // Non-branching layer additions and free bundles are distinct decisions.
   const height=q.type==='stack'?o.count:q.type==='place'&&q.c===13?stackSize(g.rows[i][o.slot])+1:0
   if(height>1){
    high=Math.max(high,height)
    built.add(i)
   }
   step=it.next(index)
  }
  const counts=cards.map(()=>0)
  for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(unwrap)])counts[id]++
  assert.deepEqual(counts,stock)
  assert(g.rows.every(row=>!row.includes(null)))
  heights[high]++
  stackedGames+=Number(high>0)
  eligible+=access.size
  builders+=built.size
  closed+=Number(g.closing)
  let finalPile=false
  for(const i of g.seats){
   const credit=g.winners.includes(i)?1/g.winners.length:0
   if(built.has(i))wins+=credit
   if(started[i]){opening++;openingWins+=credit}
   points+=score(g.rows[i]);won+=credit*score(g.rows[i])
   g.rows[i].forEach((id,j)=>{
    if(stackSize(id)<2)return
    finalPile=true
    remaining++
    stackPoints+=localScore(g.rows[i],j)
   })
  }
  if(finalPile)stackEnds++
 }
 console.log(JSON.stringify({copies,players,games,stackedGames,stackGamesPct:percent(stackedGames,games),
  finalStackGamesPct:percent(stackEnds,games),accessPct:percent(eligible,games*players),builders,
  builderPct:percent(builders,games*players),builderWinPct:percent(wins,builders),
  openingChefWinPct:percent(openingWins,opening),meanStack:remaining?round(stackPoints/remaining):null,
  meanTeam:round(points/(players*games)),winner:round(won/games),turns:round(turns/games),closed,heights}))
}
