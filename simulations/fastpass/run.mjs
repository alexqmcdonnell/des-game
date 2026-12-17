import * as normal from './normal/lineup.mjs'
import * as extra from './extra/lineup.mjs'
import * as star from './star/lineup.mjs'
import assert from 'node:assert/strict'
const n=+process.argv[2], N=+process.argv[3]||1152
assert.equal(star.cards[3].stars,2)
function run(k,engine,force){
 let seed=Math.imul(0x9e3779b1,k+173515+n*12000)>>>0
 const focus=k%n,first=Math.floor(k/n)%n
 const g=engine.create(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),first,n)
 if(force){g.force=focus;g.pick=((Math.imul(k+78813,0x6c8e9cf5)>>>0)/4294967296)}
 const iter=engine.play(g)
 let turns=0,actions=0,used=0,firsts=0,seconds=0,firstOffer=0,firstPlayed=0
 const seen=new Set(),played=new Set()
 let chefs=0
 for(let step=iter.next();!step.done;){
  const q=step.value,z=engine.bot(g,q),opt=q.options[z]
  if(q.type==='play'){
   if(!q.extra){turns++;chefs=0}
   if(!opt.pass)actions++
   if(q.extra&&!opt.pass){if(q.extra===2)seconds++;else firsts++}
   if(!q.extra&&!g.closing&&q.options.some(o=>o.id===3)){
    seen.add(q.i)
    if(g.round===1&&q.i===focus){firstOffer++;if(opt.id===3)firstPlayed++}
   }
   if(!q.extra&&!g.closing&&opt.id===3){played.add(q.i);used++}
   if(opt.id===13)assert(++chefs<=1)
  }
  step=iter.next(z)
 }
 const share=i=>g.winners.includes(i)?1/g.winners.length:0
 const held=g.seats.filter(i=>g.rows[i].includes(3))
 if(force&&!g.missed)assert(firstOffer)
 return {turns,actions,used,firsts,seconds,seen:seen.size,seenWins:[...seen].reduce((v,i)=>v+share(i),0),played:played.size,playedWins:[...played].reduce((v,i)=>v+share(i),0),held:held.length,heldWins:held.reduce((v,i)=>v+share(i),0),firstOffer,firstPlayed,focusUse:+played.has(focus),focusWin:share(focus),missed:+!!g.missed,close:+g.closing,stars:engine.score(g.rows[focus])}
}
for(let k=0;k<N;k++) console.log(JSON.stringify({n,k,data:[normal,extra,star].map(e=>[run(k,e,false),run(k,e,true)])}))
