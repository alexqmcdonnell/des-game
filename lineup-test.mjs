// Usage: node lineup-test.mjs [games per lineup] [optional comma-separated styles]
import assert from 'node:assert/strict'
import {create,play,view} from './lineup.mjs'
import {cards,score,seats,rounds,bonuses} from './lineup-cards.mjs'
import {bot,speech} from './lineup-ai.mjs'

const n=Number(process.argv[2]||1152)
assert(Number.isSafeInteger(n)&&n>0)
const custom=process.argv[3]?.split(',')
if(custom)assert.equal(custom.length,4)
const groups=custom?[custom]:[
 ['balanced','rush','engine','attack'],
 ['balanced','rush','greedy','random'],
 ['balanced','balanced','balanced','balanced'],
 ['fixed','fixed','fixed','fixed']
]
function permutations(a){
 if(a.length===1)return [a]
 return a.flatMap(x=>permutations(a.filter(y=>y!==x)).map(p=>[x,...p]))
}
const orders=permutations(seats)
const seedFor=k=>{
 let seed=Math.imul(0x9e3779b1,k+800813)>>>0
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const sum=a=>a.reduce((x,y)=>x+y,0)
const zeros=()=>seats.map(()=>0)
const fmt=(x,factor=1)=>+(x*factor/n).toFixed(2)
const pct=a=>a.map(x=>fmt(x,100))
const mean=a=>a.map(x=>fmt(x))
function count(g){
 const a=cards.map(()=>0)
 for(const group of [g.market,g.supply,...g.hands,...g.rows,...g.trash,...g.deck]){
  for(const id of group)if(id!==null){assert(cards[id]);a[id]++}
 }
 return a
}
// Score separately from the rules code. Seven edges connect a 2×3 layout.
function tally(row){
 const stars=sum(row.map(id=>id===null?0:cards[id].stars))
 let pairs=0
 for(const [a,b] of [[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]]){
  const x=row[a],y=row[b]
  if(x!==null&&y!==null&&x!==y&&cards[x].suit===cards[y].suit)pairs++
 }
 const extra=row.map((id,slot)=>{
  const start=slot<3?0:3,strip=row.slice(start,start+3)
  const opposite=row[(slot+3)%6],across=cards[opposite],middle=slot%3===1
  if(id===0&&middle&&strip[0]!=null&&strip[2]!=null&&cards[strip[0]].suit!==cards[strip[2]].suit)return 2
  if(id===3&&!middle&&across&&strip[1]!=null&&strip[1]!==opposite)return 2
  if(id===6&&!strip.includes(null)&&new Set(strip).size===3)return 2
  if(id===7&&across&&across.suit!==cards[id].suit)return 2
  if(id===8&&across?.suit==='Sports')return 2
  return 0
 })
 return {stars,pairs,extra,total:stars+pairs*2+sum(extra)}
}
function masked(g,i){
 const only=a=>seats.map(j=>i===j?a[j]:null)
 const deck=only(g.deck)
 deck[i]=deck[i].slice().sort((x,y)=>x-y)
 const {cash,rows,market,round,turn,first,rand}=g
 return {cash,rows,market,round,turn,first,rand,hands:only(g.hands),trash:only(g.trash),deck}
}
function decide(g,q,style){
 if(style==='fixed'){
  // Compare against the same policy with voluntary non-DJ swaps suppressed.
  if(q.type==='swap'&&q.c!==1)return q.options.findIndex(o=>o.pass)
  style='balanced'
 }
 // The greedy buyer follows normal tactics except at the shop, where it
 // takes the most stars available and breaks ties by lower price.
 if(style==='greedy'&&q.type==='buy'){
  const values=q.options.map(o=>o.pass?-1:cards[o.id].stars*100-cards[o.id].price)
  return values.indexOf(Math.max(...values))
 }
 return bot(g,q,style==='greedy'?'balanced':style)
}
function tournament(styles){
 const wins=zeros(),position=zeros(),scores=zeros(),links=zeros(),full=zeros(),locations=zeros()
 const pos=zeros(),movesUsed=zeros(),swapGain=zeros(),onTeam=cards.map(()=>0),triggered=cards.map(()=>0)
 let winnerChange=0
 const events={},plays=cards.map(()=>0),buys=cards.map(()=>0),available=cards.map(()=>0)
 let ties=0,maxMoves=0,pass=0,checks=0
 const blocks={},recruits=zeros(),attacks=zeros(),finish=zeros(),finishingScores=zeros()
 const purchases=Array(rounds).fill(0)
 for(let k=0;k<n;k++){
  const first=Math.floor(k/orders.length)%4,order=orders[k%orders.length]
  const g=create(seedFor(k),first),it=play(g),initial=count(g)
  assert.equal(sum(initial),88)
  const check=k<24||k%100===0
  assert(g.hands.every(h=>h.length===3))
  let step=it.next(),moves=0
  while(!step.done){
   const q=step.value,i=q.i
   assert(seats.includes(i)&&q.options.length&&++moves<1000)
   const state=masked(g,i)
   const j=decide(state,q,styles[order[i]])
   const o=q.options[j]
   assert(Number.isInteger(j)&&o,'Illegal '+q.type+' in deal '+k)
   events[q.type]=(events[q.type]||0)+1
   if(q.type==='play'){
    assert.equal(g.hands[i][o.hand],o.id)
    plays[o.id]++
   }
   if(q.type==='target'){
    assert.notEqual(o.target,i)
    assert.notEqual(g.rows[o.target][o.slot],null)
    attacks[order[i]]++

   }
   if(q.type==='swap'){
    assert(g.round>=3||q.c===1)
    assert(q.options.some(a=>a.pass))
    if(!o.pass){
     const r=g.rows[i].slice()
     ;[r[o.a],r[o.b]]=[r[o.b],r[o.a]]
     movesUsed[order[i]]++
     swapGain[order[i]]+=score(r)-score(g.rows[i])
    }
   }
   if(q.type==='block')blocks[o.block]=(blocks[o.block]||0)+1
   if(q.type==='buy'){
    if(o.pass)pass++
    else {
     assert(g.cash[i]>=cards[o.id].price)
     assert.equal(g.market[o.market],o.id)
     buys[o.id]++
     purchases[g.round-1]++
     recruits[order[i]]++
    }
    for(const id of new Set(q.options.filter(a=>!a.pass).map(a=>a.id)))available[id]++
   }
   if(check){
    checks++
    assert.deepEqual(count(g),initial)
    const ui=view(g,i)
    assert.deepEqual(ui.hand.map(c=>c.id),g.hands[i])
    assert.deepEqual(ui.center.map(c=>c.id),g.market)
    assert(g.cash.every(c=>Number.isInteger(c)&&c>=0))
    assert(g.hands.every(h=>h.length<=3))
    if(q.type==='buy')assert(g.round<rounds)
    const words=speech(state,q,j)
    assert(typeof words==='string'&&words.length)
    assert(!/[<>]/.test(JSON.stringify([q,words])))
    for(const r of g.rows){
     assert.equal(r.length,6)
     const independent=tally(r)
     assert.equal(score(r),independent.total)
     assert.deepEqual(bonuses(r),independent.extra)
    }
   }
   step=it.next(j)
  }
  assert.deepEqual(count(g),initial)
  assert.equal(g.round,rounds)
  assert.equal(g.market.length,5)
  const result=g.rows.map(tally),high=Math.max(...result.map(r=>r.total))
  const top=seats.filter(i=>result[i].total===high)
  assert.deepEqual(g.winners.slice().sort(),top)
  const without=result.map(r=>r.total-sum(r.extra))
  winnerChange+=+seats.some(i=>top.includes(i)!==(without[i]===Math.max(...without)))
  ties+=+(top.length>1)
  maxMoves=Math.max(moves,maxMoves)
  for(const i of seats){
   const s=order[i],place=(4+i-first)%4,late=(3+i-g.turn)%4
   pos[s]+=sum(result[i].extra)
   g.rows[i].forEach((id,k)=>{
    if(id!==null){onTeam[id]++;triggered[id]+=+(result[i].extra[k]>0)}
   })
   scores[s]+=result[i].total
   links[s]+=result[i].pairs
   full[s]+=+g.rows[i].every(x=>x!==null)
   locations[place]+=result[i].total
   finishingScores[late]+=result[i].total
   if(top.includes(i)){wins[s]+=1/top.length;position[place]+=1/top.length;finish[late]+=1/top.length}
  }
 }
 console.log(JSON.stringify({n,styles,wins:pct(wins),mean:mean(scores),links:mean(links),bonus:mean(pos),swaps:mean(movesUsed),gain:mean(swapGain),change:fmt(winnerChange,100),full:pct(full),position:pct(position),seatScore:mean(locations),tiePct:fmt(ties,100),recruits:mean(recruits),purchases:mean(purchases),attacks:mean(attacks),finalOrder:pct(finish),finalScore:mean(finishingScores),blocks,events,pass,maxMoves,checks}))
 if(styles.every(s=>s==='balanced')){
  console.table(cards.map(({name},id)=>({name,onTeam:onTeam[id],triggered:triggered[id],plays:plays[id],buys:buys[id],offered:available[id],taken:available[id]?(100*buys[id]/available[id]).toFixed(1)+'%':'–'})))
 }
}
for(const group of groups)tournament(group)
