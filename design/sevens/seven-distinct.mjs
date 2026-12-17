// Run node seven-distinct.mjs. No recycling. One of each trio needed.
let seed=1729
const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const pick=a=>a[Math.floor(rand()*a.length)]
const triples=[[1,2,4],[1,3,3],[2,2,3]]
function take(row,t) {
 const p=row.slice()
 for(const x of t)if(--p[x]<0)return null
 return p
}
function move(p,smart){
 const options=[]
 const cards=smart?[...new Set(p.hand)]:[pick(p.hand)]
 for(const x of cards){
  const r=p.row.slice();r[x]++
  let found=false
  for(const t of p.need){
   const q=take(r,t)
   if(q){options.push([x,q,t]);found=true}
  }
  if(!found)options.push([x,r,null])
 }
 if(!smart)return pick(options)
 let high=-1,choice
 for(const o of options){
  const [x,r,t]=o
  const need=[0,0,0,0,0]
  let pairs=0
  for(const tr of p.need)if(tr!==t){
   const b=r.slice()
   for(const v of tr){need[v]++;b[v]--}
   if(b.filter(y=>y<0).reduce((a,b)=>a+b,0)===-1)pairs++
  }
  const useful=r.reduce((sum,n,k)=>sum+Math.min(n,need[k]),0)
  const score=100*!!t+10*useful+pairs+rand()
  if(score>high){high=score;choice=o}
 }
 return choice
}
function game(strategies){
 const deck=[16,24,24,8].flatMap((n,i)=>Array(n).fill(i+1))
 for(let i=71;i>0;i--){const j=Math.floor(rand()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const players=strategies.map(()=>({need:triples.slice(),row:[0,0,0,0,0],hand:deck.splice(0,5)}))
 for(let round=1;round<=18;round++){
  const wins=[]
  for(let i=0;i<4;i++){
   const p=players[i]
   const [x,q,t]=move(p,strategies[i])
   p.hand.splice(p.hand.indexOf(x),1)
   if(deck.length)p.hand.push(deck.pop())
   p.row=q
   if(t)p.need.splice(p.need.indexOf(t),1)
   if(!p.need.length)wins.push(i)
  }
  if(wins.length)return [wins,round]
 }
 return [[],18]
}
const N=12000
for(const lineup of [[1,1,1,1],[1,0,1,0]]){
 let wins=[0,0,0,0],smart=0,hist={},sum=0,counts=[0,0,0,0,0]
 for(let k=0;k<N;k++){
  const a=lineup.map((_,i)=>lineup[(i+k)%4])
  const [win,r]=game(a)
  counts[win.length]++
  for(const j of win){wins[j]+=1/win.length;smart+=a[j]/win.length}
  if(win.length){sum+=r;hist[r]=(hist[r]||0)+1}
 }
 console.log({lineup,wins,smart,hist,counts,rounds:sum/(N-counts[0]),smartShare:smart/(N-counts[0]),tieRate:1-counts[1]/(N-counts[0])})
}
