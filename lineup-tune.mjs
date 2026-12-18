// Compare with: node lineup-tune.mjs v21 2048 6 4
//               node lineup-tune.mjs v21 2048 unlimited 6
// Same seeds, clockwise rotating lead, 2–6 Balanced bots.
// Older allocations use current rules, including stacks.
// Counts and printed stars are in card id order. All changes live in this process.
// Run one allocation per process to keep the DJ arrangement cache independent.
import {create,play,score,localScore,bot,cards,baseId} from './lineup.mjs?v=43'
import assert from 'node:assert/strict'
const baseline=[[5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5],[1,1,0,1,0,0,2,1,3,2,3,1,0,1,2,2]]
const mix=[5,6,4,5,6,5,5,5,5,5,5,6,3,4,5,6]
const v19=[mix,[1,2,1,1,1,0,1,1,3,3,2,2,1,1,2,2]]
const plans={
 v20:[[4,5,4,4,5,5,5,4,5,4,4,5,3,5,5,5],v19[1]],
 v21:[cards.map(c=>c.count),cards.map(c=>c.stars)],
 v19,
 baseline,
 plus:v19,
 only:[mix,[1,2,1,1,1,0,1,1,3,3,2,2,0,1,2,2]],
 remix:[mix,[1,2,0,1,1,0,1,1,3,3,2,1,0,1,2,2]],
 action:[mix,[1,2,0,1,1,0,1,1,3,3,2,2,0,1,2,2]],
 compact:[mix,[1,1,0,1,1,0,1,1,3,3,2,1,0,1,2,2]],
 variety:[[5,6,4,5,6,6,4,5,4,6,4,5,4,5,5,6],[1,2,0,1,1,0,1,1,3,3,3,1,0,1,2,2]],
 mild:[[5,6,4,5,6,6,4,5,4,6,4,5,4,5,5,6],[1,1,0,1,1,0,1,1,3,3,3,1,0,1,2,2]],
 lively:[[5,5,4,5,5,4,6,5,5,5,5,5,4,6,5,6],[1,1,0,1,1,0,1,1,3,3,3,1,0,1,2,2]]
}
const [plan='v21',n='2048',limit='6',players='4']=process.argv.slice(2),N=+n,P=+players
assert(Number.isInteger(P)&&P>=2&&P<=6)
assert(Object.hasOwn(plans,plan),'Choose one of '+Object.keys(plans).join(', '))
assert(Number.isSafeInteger(N)&&N>0,'Expected a positive whole number of games')
const [counts,stars]=plans[plan]
assert(['6','unlimited'].includes(limit),'Choose 6 or unlimited')
const size=counts.reduce((a,b)=>a+b)
assert.equal(size,['v20','v21'].includes(plan)?72:80)
const stats=cards.map((c,id)=>{
 Object.assign(c,{count:counts[id],stars:stars[id],badge:'★'+stars[id]})
 return {name:c.name.slice(0,-4),count:c.count,stars:c.stars,start:0,sw:0,opening:0,seen:0,win:0,offers:0,picks:0,ends:0,ew:0,points:0}
})
let exhausted=0,closing=0,remaining=0,distinctStarters=0,distinctOpens=0
const attackByRole=new Map()
let moves=0,attacks=0,trims=0,blocks=0,team=0,champion=0
for(let k=0;k<N;k++){
 let seed=Math.imul(0x9e3779b1,k+800813)>>>0
 const g=create(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),k%P,P)
 const {seats}=g
 if(limit==='6')g.handLimit=6
 assert.equal(g.deck.length,size-3*P)
 const firstPlays=new Set()
 distinctStarters+=new Set(g.hands.flat()).size
 const start=g.hands.map(h=>h.slice()),seen=seats.map(()=>new Set())
 const it=play(g)
 for(let s=it.next();!s.done;){
  const q=s.value,i=q.i,{rows,trash,round,turn,first,rand,log,closing,handLimit}=g
  const pick=bot({rows,trash,round,turn,first,rand,log,closing,handLimit,hands:g.hands.map((h,j)=>i===j?h:null)},q)
  if(q.type==='play'){
   if(!q.extra)moves++
   if(!q.extra&&g.round===1){
    const id=q.options[pick].id
    stats[id].opening++
    firstPlays.add(id)
   }
   for(const id of new Set(g.hands[i])){
    seen[i].add(id)
    stats[id].offers++
   }
   if(!q.options[pick].pass)stats[q.options[pick].id].picks++
  }
  if(q.type==='target'){
   attacks++
   attackByRole.set(q.c,(attackByRole.get(q.c)??0)+1)
  }
  if(q.type==='trim')trims++
  if(q.type==='block'&&q.options[pick].block==='place')blocks++
  s=it.next(pick)
 }
 distinctOpens+=firstPlays.size
 // Running out during the final regular turn does not require the closing phase.
 if(g.closing||!g.deck.length)exhausted++
 if(g.closing)closing++
 else remaining+=g.deck.length
 for(const i of seats){
  const credit=g.winners.includes(i)?1/g.winners.length:0
  for(const id of start[i]){stats[id].start++;stats[id].sw+=credit}
  for(const id of seen[i]){stats[id].seen++;stats[id].win+=credit}
  g.rows[i].forEach((id,j)=>{
   id=baseId(id)
   stats[id].ends++;stats[id].ew+=credit;stats[id].points+=localScore(g.rows[i],j)
  })
  team+=score(g.rows[i])/P
  champion+=score(g.rows[i])*credit
 }
}
const r=x=>+x.toFixed(2)
console.log({plan,N,players:P,size,limit,distinctStarterRoles:r(distinctStarters/N),distinctFirstPlays:r(distinctOpens/N),
 exhausted,closing,meanCardsLeft:r(remaining/N),
 attacksPerGameByRole:Object.fromEntries([...attackByRole].map(([id,n])=>[stats[id].name,r(n/N)])),
 turns:r(moves/N),attacks:r(attacks/N),blocks:r(blocks/N),trims:r(trims/N),team:r(team/N),winner:r(champion/N)})
// Ties split the win. firstPick and starterWin condition on being dealt the role.
// seenWin counts each seat once per role seen at a play prompt. pickPct is the
// fraction of play prompts offering a role that led to playing it, including extras.
// endWin weights each final spot separately. value is the local score per such
// spot, excluding benefits to neighbors. These associations cannot prove causality.
const pct=(count,opportunities)=>opportunities?r(100*count/opportunities):'-'
console.table(stats.map(a=>({
 role:a.name,n:a.count,star:a.stars,
 openShare:pct(a.opening,P*N),firstPick:pct(a.opening,a.start),starterWin:pct(a.sw,a.start),seenWin:pct(a.win,a.seen),
 pickPct:pct(a.picks,a.offers),plays:r(a.picks/N),
 endWin:pct(a.ew,a.ends),value:a.ends?r(a.points/a.ends):'-'
})))
