// node lineup-multipliers.mjs 2400
// Natural, randomized starter cards. Never condition on which cards survive.
import {create,play,bot,score,cards} from '../../lineup.mjs?v=24'
const games=Number(process.argv[2]||2400)
const pct=x=>+(100*x).toFixed(2)
for(const n of [2,4,6]){
 const history=[]
 for(let k=0;k<games;k++){
  let seed=Math.imul(0x9e3779b1,k+271923)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=create(rand,k%n,n)
  const dealt=g.hands.map(h=>[...h])
  const iter=play(g)
  for(let step=iter.next();!step.done;){
   const q=step.value
   step=iter.next(bot({...g,hands:g.hands.map((h,j)=>q.i===j?h:null)},q,'balanced'))
  }
  history.push(dealt.map((hand,i)=>({hand,win:g.winners.includes(i)?1/g.winners.length:0,total:score(g.rows[i])})))
 }
 const stats={}
 for(const role of [4,6,13,14,15,[4,14],[4,15],[6,14],[6,15],[13,14],[13,15]]){
  const ids=[role].flat(),label=ids.map(id=>cards[id].name.split(' ')[0]).join(' + ')
  const groups=history.map(game=>game.filter(({hand})=>ids.every(id=>hand.includes(id))))
  const seats=groups.flat(),mean=seats.reduce((v,p)=>v+p.win,0)/seats.length
  // Cluster by game because opponents at the same table share one win.
  const residuals=groups.map(group=>group.reduce((v,p)=>v+p.win-mean,0))
  const se=Math.sqrt(residuals.reduce((v,x)=>v+x*x,0))/seats.length
  stats[label]={seats:seats.length,win:pct(mean),margin95:pct(1.96*se),score:+(seats.reduce((v,p)=>v+p.total,0)/seats.length).toFixed(2)}
 }
 console.log(JSON.stringify({n,games,stats}))
}
