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
 ['balanced','rush','stars','random'],
 ['balanced','balanced','balanced','balanced']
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
 for(const group of [g.deck,g.trash,g.tray,...g.hands,...g.rows]){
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
  const near=[opposite,...(middle?[strip[0],strip[2]]:[strip[1]])].filter(c=>c!=null)
  if(id===1&&near.filter(c=>c!==1&&cards[c].suit==='Nightlife').length>=2)return 2
  if(id===2&&across?.suit==='Crew')return cards[id].stars
  if(id===4&&!middle)return 2
  if(id===5&&near.some(c=>cards[c].suit!=='Crew'))return 2
  if(id===9&&near.includes(11))return 2
  if(id===10&&near.some(c=>cards[c].suit==='Sports'))return 2
  if(id===11&&middle&&strip[0]!=null&&strip[2]!=null)return 2
  if(id===0&&middle&&strip[0]!=null&&strip[2]!=null&&cards[strip[0]].suit!==cards[strip[2]].suit)return cards[id].stars
  if(id===3&&!middle&&across&&strip[1]!=null&&strip[1]!==opposite)return 2
  if(id===6&&!strip.includes(null)&&new Set(strip).size===3)return cards[id].stars
  if(id===7&&across&&across.suit!==cards[id].suit)return 2
  if(id===8&&across?.suit==='Sports')return 2
  return 0
 })
 return {stars,pairs,extra,total:stars+pairs*2+sum(extra)}
}
function masked(g,i){
 const {rows,trash,round,turn,first,rand}=g
 return {rows,trash,round,turn,first,rand,hands:seats.map(j=>i===j?g.hands[j]:null)}
}
function decide(g,q,style){
 // A comparison bot always leads with its highest printed value, but
 // uses the balanced policy for placement, defense and other actions.
 if(style==='stars'&&q.type==='play'){
  const values=q.options.map(o=>cards[o.id].stars)
  return values.indexOf(Math.max(...values))
 }
 return bot(g,q,style==='stars'?'balanced':style)
}
// Previewing, cancelling and then playing must leave the same game as playing directly.
{
 const g=create(seedFor(0)),it=play(g)
 const prompt=it.next().value
 const before=JSON.stringify(g)
 assert.equal(it.next(0).value.type,'place')
 assert.deepEqual(it.next(-1).value,prompt)
 assert.equal(JSON.stringify(g),before)
}
function tournament(styles){
 const wins=zeros(),position=zeros(),scores=zeros(),links=zeros(),full=zeros(),locations=zeros()
 const pos=zeros(),movesUsed=zeros(),swapGain=zeros(),onTeam=cards.map(()=>0),triggered=cards.map(()=>0)
 let winnerChange=0
 const events={},plays=cards.map(()=>0),damages=zeros(),returns=zeros(),exchanges=zeros()
 let ties=0,maxMoves=0,checks=0
 const blocks={hand:0,board:0,pass:0},attacks=zeros(),finish=zeros(),finishingScores=zeros()
 const landings={4:0,10:0},duration={}
 for(let k=0;k<n;k++){
  const first=Math.floor(k/orders.length)%4,order=orders[k%orders.length]
  const g=create(seedFor(k),first),it=play(g),initial=count(g)
  assert.deepEqual(initial,Array(12).fill(5))
  const check=k<24||k%100===0
  for(const h of g.hands){
   assert.equal(h.length,3)
   assert.equal(new Set(h.map(id=>cards[id].suit)).size,3)
   assert(h.every(id=>[0,3,5,6,7,8,9].includes(id)))
  }
  let step=it.next(),moves=0,raid=null
  const turns=zeros()
  while(!step.done){
   const q=step.value,i=q.i
   assert(seats.includes(i)&&q.options.length&&++moves<1000)
   if(g.round===1)assert(['play','place'].includes(q.type))
   const state=masked(g,i)
   const j=decide(state,q,styles[order[i]])
   const o=q.options[j]
   assert(Number.isInteger(j)&&o,'Illegal '+q.type+' in deal '+k)
   events[q.type]=(events[q.type]||0)+1
   if(q.type==='play'){
    assert.equal(g.hands[i].length,3)
    assert.equal(g.hands[i][o.hand],o.id)
    plays[o.id]++
    turns[i]++
    assert.equal(g.round,turns[i])
   }
   if(q.type==='target'){
    assert.notEqual(o.target,i)
    assert.notEqual(g.rows[o.target][o.slot],null)
    attacks[order[i]]++
    raid={i,id:o.id,c:q.c,j:o.target,slot:o.slot,score:score(g.rows[o.target])}

   }
   let swapped,shared
   if(q.type==='swap'){
    assert.equal(q.c,1)
    assert(q.options.some(a=>a.pass))
    if(!o.pass){
     const r=g.rows[i].slice()
     ;[r[o.a],r[o.b]]=[r[o.b],r[o.a]]
     swapped=r
     movesUsed[order[i]]++
     swapGain[order[i]]+=score(r)-score(g.rows[i])
    }
   }
   if(q.type==='block')blocks[o.block]=(blocks[o.block]||0)+1
   if(q.type==='give'){
    assert.notEqual(o.target,i)
    shared=g.hands[i].concat(g.hands[o.target]).sort()
    exchanges[order[i]]++
   }
   if(q.type==='keep')assert(g.tray.includes(o.id))
   if(check){
    checks++
    assert.deepEqual(count(g),initial)
    const ui=view(g,i)
    assert.deepEqual(ui.hand.map(c=>c.id),g.hands[i])
    assert.deepEqual(ui.players.map(p=>p.slots.map(c=>c?.id??null)),g.rows)
    assert.equal(g.tray.length,q.type==='keep'?2:0)

    const words=speech(state,q,j)
    assert(typeof words==='string'&&words.length&&!words.includes('undefined'))
    assert(!/[<>]/.test(JSON.stringify([q,words])))
    for(const r of g.rows){
     assert.equal(r.length,6)
     const independent=tally(r)
     assert.equal(score(r),independent.total)
     assert.deepEqual(bonuses(r),independent.extra)
    }
   }
   const picked=q.type==='keep'?o.id:null
   const recover=q.type==='place'&&o.id===9?(g.rows[i][o.slot]??g.trash.at(-1)):null
   step=it.next(j)
   if(picked!=null)assert(g.hands[i].includes(picked))
   if(recover!=null)assert(g.hands[i].includes(recover))
   if(swapped)assert.deepEqual(g.rows[i],swapped)
   if(shared){
    const current=g.hands[i].concat(g.hands[o.target])
    for(const id of shared){
     assert(current.includes(id))
     current.splice(current.indexOf(id),1)
    }
   }
   if(raid&&step.value?.type!=='block'){
    const {i:attacker,id,c,j:victim,slot,score:before}=raid
    const blocked=q.type==='block'&&o.block!=='pass'
    if(blocked){
     if(o.block==='hand'||o.slot!==slot)assert.equal(g.rows[victim][slot],id)
     if(o.block==='board')assert.equal(g.rows[victim][o.slot],null)
    }else{
     assert.equal(g.rows[victim][slot],null)
     if(c===10)assert(g.hands[attacker].includes(id))
     landings[c]++
    }
    const loss=before-score(g.rows[victim])
    damages[order[attacker]]+=loss
    returns[order[victim]]+=loss
    raid=null
   }
  }
  assert.deepEqual(count(g),initial)
  assert(g.round<=rounds&&g.round>=6)
  duration[g.round]=(duration[g.round]||0)+1
  if(g.round<rounds)assert(g.rows.every(r=>!r.includes(null)))
  assert.deepEqual(turns,Array(4).fill(g.round))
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
 console.log(JSON.stringify({n,styles,duration,wins:pct(wins),mean:mean(scores),links:mean(links),bonus:mean(pos),swaps:mean(movesUsed),gain:mean(swapGain),change:fmt(winnerChange,100),full:pct(full),position:pct(position),seatScore:mean(locations),tiePct:fmt(ties,100),damage:mean(damages),lost:mean(returns),exchanges:mean(exchanges),landings,attacks:mean(attacks),finalOrder:pct(finish),finalScore:mean(finishingScores),blocks,events,maxMoves,checks}))
 assert.equal(events.target||0,landings[4]+landings[10]+blocks.hand+blocks.board)
 if(styles.every(s=>s==='balanced')){
  console.table(cards.map(({name},id)=>({name,onTeam:onTeam[id],triggered:triggered[id],plays:plays[id]})))
 }
}
for(const group of groups)tournament(group)
