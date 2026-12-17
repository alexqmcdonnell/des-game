// Run once per variant in a fresh Node process to isolate the AI's score cache.
// for v in original counts both disney; do node simulations/deck-pass.mjs "$v" 576; done
import assert from 'node:assert/strict'
import {create, play, bot, cards, getCard, pancakeId, score} from '../lineup.mjs'
const [variant='original', games='576']=process.argv.slice(2)
const N=Number(games)
assert(['original','counts','both','disney'].includes(variant)&&Number.isInteger(N)&&N>0)
const counts=variant==='original'?[4,4,4,4,4,5,5,4,5,4,4,5,3,9,4,4]:[4,4,4,5,4,7,5,4,5,4,4,3,2,9,4,4]
assert.equal(counts.reduce((a,b)=>a+b),72)
cards.forEach((c,i)=>c.count=counts[i])
const revised=['both','disney'].includes(variant)
cards[6].stars=revised?0:1
cards[3].stars=variant==='disney'?2:1
// Encoded stacks are separate card objects. Hiker reads their printed stars too.
for(let h=1;h<=9;h++)getCard(pancakeId(h)).stars=revised?2:1
const styles=['balanced','rush','engine','attack']
for(const n of [2,4,6]){
 let turns=0,fills=0,forced=0,closing=0,late=0,attacks=0,stars=0,first=0
 const played=cards.map(()=>({uses:0,wins:0}))
 let extra=0
 for(let k=0;k<N;k++){
  let seed=Math.imul(0x9e3779b1,k+800813)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=create(rand,k%n,n),it=play(g)
  const hits=[],last=Array(n).fill(0),uses=[]
  let hit,oneChoice=false,turn=0
  for(let st=it.next();!st.done;){
   const q=st.value,i=q.i
   const {seats,rows,log,trash,round,closing:fill}=g
   const view={rand,seats,rows,log,trash,round,closing:fill,hands:{[i]:g.hands[i]}}
   const idx=bot(view,q,styles[(Math.floor(k/n)+i)%4]),o=q.options[idx]
   if(q.type==='play'&&!q.extra){
    last[i]=++turn
    if(fill){
     fills++
     if(new Set(g.hands[i]).size===1)oneChoice=true
    }
   }
   if(q.type==='place'&&!fill){
    uses.push([q.c,i])
    if(q.extra)extra++
   }
   if(q.type==='target')hit={turn,j:o.target,before:score(rows[o.target])}
   st=it.next(idx)
   // Bartender may first request a gift, then a Defender response.
   if(hit&&!['gift','block'].includes(st.value?.type)){
    if(o.block!=='place'){
     hits.push({...hit,loss:hit.before-score(rows[hit.j])})
     attacks++
    }
    hit=null
   }
  }
  turns+=turn
  closing+=Number(g.closing)
  forced+=Number(oneChoice)
  late+=Number(hits.some(h=>h.turn>last[h.j]&&h.loss>=5))
  stars+=g.rows.reduce((sum,row)=>sum+score(row),0)
  const credit=i=>g.winners.includes(i)?1/g.winners.length:0
  first+=credit(g.first)
  for(const [role,i] of uses){
   played[role].uses++
   played[role].wins+=credit(i)
  }
 }
 const r=x=>Number(x.toFixed(2)),pct=(x,d=N)=>r(100*x/d)
 console.log(JSON.stringify({variant,n,N,turns:r(turns/N),closing:pct(closing),
  fillsWhenClosing:closing?r(fills/closing):null,forced:pct(forced),late:pct(late),
  attacks:r(attacks/N),stars:r(stars/N/n),first:pct(first),
  extra,disney:played[3].uses,usage:pct(extra,played[3].uses),
  playWin:Object.fromEntries([3,6,13,14,15].map(i=>[cards[i].name,pct(played[i].wins,played[i].uses)]))}))
}
