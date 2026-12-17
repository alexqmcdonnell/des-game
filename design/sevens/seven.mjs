// Run node seven.mjs. No recycling. Cards already played stay on the table.
let seed=1729
const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const pick=a=>a[Math.floor(rand()*a.length)]
const triples=[[1,2,4],[1,3,3],[2,2,3]]
function take(row,t) {
 const p=row.slice()
 for(const x of t)if(--p[x]<0)return null
 return p
}
function candidates(row){return triples.map(t=>take(row,t)).filter(Boolean)}
// Count sets possible with both played and held cards. Prefer playing into a pair.
function sets(p){
 let n=0
 for(const q of candidates(p))n=Math.max(n,1+sets(q))
 return n
}
function best(a,f){let high=-1,b
 for(const x of a){const score=f(x);if(score>high){high=score;b=x}}
 return b
}
function move(p,smart){
 if(!smart){
  let x=pick(p.hand);p.row[x]++
  return [x,pick(candidates(p.row))]
 }
 const total=p.row.slice()
 for(const x of p.hand)total[x]++
 const options=[]
 for(const x of new Set(p.hand)){
  const r=p.row.slice();r[x]++
  const choices=candidates(r)
  if(choices.length)for(const q of choices)options.push([x,q,r])
  else options.push([x,null,r])
 }
 const [x,q,r]=best(options,([x,q,r])=>{
  const all=q?total.map((v,k)=>v-r[k]+q[k]):total
  const next=q||r
  let pairs=0
  for(const t of triples){
   const need=next.slice()
   for(const z of t)need[z]--
   if(need.filter(y=>y<0).reduce((a,b)=>a+b,0)===-1)pairs++
  }
  return 100*(+!!q+sets(all))+20*!!q+5*pairs+rand()
 })
 p.row=r
 return [x,q]
}
function game(strategies){
 const deck=[16,24,24,8].flatMap((n,i)=>Array(n).fill(i+1))
 for(let i=71;i>0;i--){const j=Math.floor(rand()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const players=strategies.map(()=>({bank:0,row:[0,0,0,0,0],hand:deck.splice(0,5)}))
 for(let t=0;t<72;t++){
  const i=t%4,p=players[i]
  const [x,q]=move(p,strategies[i])
  p.hand.splice(p.hand.indexOf(x),1)
  if(deck.length)p.hand.push(deck.pop())
  if(q){p.row=q;if(++p.bank===3)return [i,1+Math.floor(t/4)]}
 }
 return [-1,18]
}
const N=12000
for(const lineup of [[1,1,1,1],[0,0,0,0],[1,0,1,0]]){
 let wins=[0,0,0,0],smart=0,hist={},sum=0
 for(let k=0;k<N;k++){
  const a=lineup.map((_,i)=>lineup[(i+k)%4])
  const [j,r]=game(a)
  if(j>=0){wins[j]++;smart+=a[j]}
  sum+=r;hist[r]=(hist[r]||0)+1
 }
 console.log({lineup,wins,smart,hist,rounds:sum/N})
}
