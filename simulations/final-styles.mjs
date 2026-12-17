// node simulations/final-styles.mjs 4 2160
// v28 mixed tables. Every arrangement starts equally often.
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
const {cards,create,play,bot,baseId,localScore,score,tally,put,isProtected}=await snapshot('release28')
const n=Number(process.argv[2]),games=Number(process.argv[3]||2160)
assert([2,4,6].includes(n))
assert.deepEqual(cards.map(c=>c.count),[3,4,3,5,4,7,5,5,6,4,5,4,1,8,4,4])
assert.equal(isProtected([5,3,null,null,null,null],1),true)
const styles=['balanced','rush','attack','engine'],orders=[]
function enumerate(order=[]){
 if(order.length===n){
  if(n===2||new Set(order).size===4)orders.push(order)
  return
 }
 for(const id of styles)if(order.filter(x=>x===id).length<(n===6?2:1))enumerate([...order,id])
}
enumerate()
assert.equal(orders.length,({2:12,4:24,6:1080})[n])
assert(Number.isInteger(games)&&games>0&&games%orders.length===0)
const roles=cards.map(({name})=>({name,spots:0,local:0,loss:0,teams:0,wins:0}))
const tables=[]
let turns=0,closing=0,ties=0,different=0,overturned=0,blocks=0,attacks=0
for(let k=0;k<games;k++){
 let seed=Math.imul(0x9e3779b1,k+328017+n*52000)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const order=orders[k%orders.length],first=k%n
 const g=create(rand,first,n),it=play(g)
 const table=order.map(style=>({style}))
 const at=i=>table[(i-first+n)%n]
 for(let step=it.next();!step.done;){
  const q=step.value,i=q.i
  const index=bot({...g,hands:{[i]:g.hands[i]}},q,at(i).style),o=q.options[index]
  assert(o)
  if(q.type==='play'&&!q.extra)turns++
  if(q.type==='target'){
   assert(!isProtected(g.rows[o.target],o.slot))
   if(q.c!==8)attacks++
  }
  if(q.type==='rival')attacks++
  if(q.type==='block'&&o.block==='place')blocks++
  if(q.type==='finalSwap')at(i).replace=+(o.hand!=null)
  step=it.next(index)
 }
 assert(g.winners.length)
 closing+=+g.closing
 ties+=+(g.winners.length>1)
 for(const i of g.seats){
  const row=g.rows[i],seat=at(i)
  assert(!row.includes(null))
  const {base,boost,addition}=tally(row)
  const stars=score(row)
  assert.equal(stars,base+boost+addition)
  const win=g.winners.includes(i)?1/g.winners.length:0
  Object.assign(seat,{win,stars,boost,plain:base+addition})
  const seen=new Set()
  for(const [slot,id] of row.entries()){
   const role=roles[baseId(id)]
   role.spots++
   role.local+=localScore(row,slot)
   // Removing a source also removes any scoring benefits it supplies.
   role.loss+=stars-score(put(row,slot,null))
   if(!seen.has(role)){role.teams++;role.wins+=win;seen.add(role)}
  }
 }
 const high=Math.max(...table.map(a=>a.plain))
 different+=+table.some(a=>!!a.win!==(a.plain===high))
 overturned+=+!table.some(a=>a.win&&a.plain===high)
 tables.push(table)
}
const sum=xs=>xs.reduce((a,b)=>a+b,0),r=x=>+x.toFixed(2),pct=(a,b)=>r(100*a/b)
const all=tables.flat()
assert.equal(sum(roles.map(o=>o.spots)),6*n*games)
assert.equal(sum(roles.map(o=>o.local)),sum(all.map(a=>a.stars)))
function stats(select){
 const groups=tables.map(t=>t.filter(select)),seats=groups.flat()
 const count=seats.length,win=sum(seats.map(a=>a.win))/count
 // Cluster the confidence interval by table because seats share results.
 const variance=sum(groups.map(g=>(sum(g.map(a=>a.win))-win*g.length)**2))
 const h=1.96*Math.sqrt(variance*games/(games-1))/count
 return {count,win:r(100*win),ci:[r(100*(win-h)),r(100*(win+h))],
  mean:r(sum(seats.map(s=>s.stars))/count),replace:pct(sum(seats.map(a=>a.replace)),count),
  bonus:r(sum(seats.map(a=>a.boost))/count),winnersBoosted:pct(sum(seats.map(a=>a.boost?a.win:0)),win*count)}
}
const gap=tables.map(t=>t[0].win-t[n-1].win),mean=sum(gap)/games
const width=1.96*Math.sqrt(sum(gap.map(x=>(x-mean)**2))/(games*(games-1)))
console.log(JSON.stringify({n,games,orders:orders.length,meanTurns:r(turns/games),closing:pct(closing,games),ties:pct(ties,games),
 attacks:r(attacks/games),blocks:r(blocks/games),styles:Object.fromEntries(styles.map(s=>[s,stats(a=>a.style===s)])),
 clockwise:tables[0].map((_,i)=>stats((a,j)=>i===j).win),gap:[mean,mean-width,mean+width].map(x=>r(100*x)),
 all:stats(()=>true),teamsBoosted:pct(all.filter(a=>a.boost).length,all.length),
 boostShare:pct(sum(all.map(a=>a.boost)),sum(all.map(a=>a.stars))),
 winnersChanged:pct(different,games),noCommonWinner:pct(overturned,games),
 roles:roles.map(a=>({name:a.name,spots:a.spots,mean:r(a.local/a.spots),loss:r(a.loss/a.spots),
  onTeams:pct(a.teams,all.length),winnerShare:pct(a.wins,games)}))},null,2))
