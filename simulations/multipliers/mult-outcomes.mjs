// Run: for i in 2 4 6; do node mult-outcomes.mjs $i 1200 > mult-outcomes-$i.json & done; wait
import {create,play,bot,score} from '../../lineup.mjs?v=24'
import {cards,baseId,tally} from '../../lineup-cards.mjs?v=24'
import assert from 'node:assert/strict'
const n=+process.argv[2],games=+(process.argv[3]||1200),start=3073110+10000*n
const teams=n*games,group={},count={},role={},starter={},pairs={},rows=[]
for(let k=0;k<games;k++){
 let seed=Math.imul(0x9e3779b1,k+start)>>>0
 const g=create(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),k%n,n)
 const initial=g.hands.map(h=>h.slice()),it=play(g)
 for(let step=it.next();!step.done;){
  const q=step.value,{rows,trash,round,turn,first,rand,log,closing}=g
  const choice=bot({rows,trash,round,turn,first,rand,log,closing,hands:g.seats.map(i=>q.i===i?g.hands[i]:null)},q,'balanced')
  assert(q.options[choice])
  step=it.next(choice)
 }
 assert(g.winners.length)
 for(const [i,row] of g.rows.entries()){
  const ids=row.map(baseId),r=ids.includes(4),c=ids.includes(14),m=ids.filter(x=>x===4||x===14).length
  const points=score(row),win=g.winners.includes(i)?1/g.winners.length:0,boost=tally(row).boost
  const record=(tab,key)=>{
   const a=tab[key]??={teams:0,wins:0,points:0,boost:0}
   a.teams++;a.wins+=win;a.points+=points;a.boost+=boost
  }
  record(group,c?(r?'both':'Captain'):(r?'Ref':'neither'))
  record(count,m>=3?'3+':String(m))
  for(const id of new Set(ids))record(role,cards[id].name.split(' ')[0])
  for(const id of initial[i])record(starter,cards[id].name.split(' ')[0])
  for(const id of [6,15])if(ids.includes(id))record(pairs,cards[id].name+' '+(m?'with':'without')+' multiplier')
  rows.push({k,i,initial:initial[i],row,points,boost,win})
 }
}
const f=x=>+x.toFixed(2)
for(const tab of [group,count,role,starter,pairs])for(const a of Object.values(tab)){
 a.share=f(100*a.teams/teams);a.rate=f(100*a.wins/a.teams);a.winShare=f(100*a.wins/games);a.avg=f(a.points/a.teams);a.avgBoost=f(a.boost/a.teams)
}
console.log(JSON.stringify({n,games,teams,start,group,count,role,starter,pairs,rows}))
