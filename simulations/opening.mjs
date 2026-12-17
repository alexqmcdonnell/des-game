// node simulations/opening.mjs [games per size and deal, default 4320] [2,4,6]
// Enumerate the physical deals exactly, then let the unchanged balanced bots
// play two rounds with each setup, including reactions and the first draw.
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
const {cards,create,play,score,bot,pancakeId}=await snapshot('v26')
const deck=cards.flatMap(c=>Array(c.count).fill(c.id))
assert.equal(deck.length,72)
const groups=[[2,5,0],[4,6,13],[14,15]]
const direct=id=>id===10||id===11||id===12
const starts=id=>[0,2,3,7,9].includes(id)
const fmt=x=>Number(x.toFixed(2))
const pct=(x,n)=>fmt(100*x/n)
const pairScores=cards.map(({id:a})=>cards.map(({id:b})=>{
 // A vertical pair can take every available two-card adjacency bonus.
 const side=score([a,null,null,b,null,null])
 const stack=a===13&&b===13?score([pancakeId(2),null,null,null,null,null]):0
 return Math.max(side,stack)
}))
function handStats(){
 let count=0,duplicate=0,roles=0,low=0,positive=0,noStar=0,guard=0,target=0,noStart=0,
  doubleTarget=0,high=0,pair=0,mean=0,fullBonus=0
 const kinds=new Set()
 return {
  observe(h){
   count++
   kinds.add([...h].sort((a,b)=>a-b).join(','))
   const unique=[...new Set(h)],stars=unique.filter(id=>cards[id].stars>0)
   const directCount=h.filter(direct).length
   roles+=unique.length
   duplicate+=+(unique.length<h.length)
   low+=+(unique.length<3)
   positive+=+(stars.length>=2)
   noStar+=+!stars.length
   guard+=+h.includes(5)
   target+=+(directCount>0)
   doubleTarget+=+(directCount>=2)
   noStart+=+!h.some(starts)
   let max=0,bonus=0
   for(let i=0;i<h.length;i++)for(let j=0;j<i;j++){
    const a=h[i],b=h[j],v=pairScores[a][b]
    max=Math.max(max,v)
    bonus=Math.max(bonus,v-cards[a].stars-cards[b].stars)
   }
   pair+=+(bonus>0)
   fullBonus+=+(bonus>=2)
   high+=+(max>=5)
   mean+=max
  },
  summary(){
   return {count,distinctHands:kinds.size,roles:fmt(roles/count),duplicate:pct(duplicate,count),under3:pct(low,count),
    twoPositiveRoles:pct(positive,count),noPrintedStars:pct(noStar,count),defender:pct(guard,count),
    teamAttack:pct(target,count),twoTeamAttacks:pct(doubleTarget,count),noOpeningAction:pct(noStart,count),
    bonus:pct(pair,count),bonus2:pct(fullBonus,count),fiveStars:pct(high,count),bestPair:fmt(mean/count)}
  }
 }
}
function exact(){
 const piles=handStats(),random=handStats()
 const [first,second,third]=groups.map(ids=>deck.filter(id=>ids.includes(id)))
 for(const a of first)for(const b of second)for(const c of third)piles.observe([a,b,c])
 for(let i=0;i<deck.length;i++)for(let j=0;j<i;j++)for(let k=0;k<j;k++)
  random.observe([deck[i],deck[j],deck[k]])
 return {piles:piles.summary(),random:random.summary()}
}
console.log(JSON.stringify(exact()))
function trial(n,games,random){
 const hand=handStats(),lead=handStats(),choices=cards.map(()=>0),leadChoices=choices.slice(),offered=choices.slice()
 let noTarget=0,stalled=0,weak=0,targetChoice=0,emptyRaid=0,badRally=0,
  guarded=0,under4=0,blocked=0,secondStars=0,firstTargets=0,early=0
 for(let k=0;k<games;k++){
  let seed=Math.imul(k+831037+n*10007,0x9e3779b1)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=create(rand,k%n,n)
  if(!random){
   // Undo the three clockwise laps to recover the exact same shuffle.
   // Recreate the old starter pools with v26 counts and stars. The extra
   // shuffle of remaining cards does not advance either policy's RNG.
   const resume=seed
   for(let lap=2;lap>=0;lap--)for(let j=n-1;j>=0;j--)
    g.deck.push(g.hands[(j+g.first)%n].pop())
   g.hands=g.seats.map(()=>groups.map(ids=>g.deck.splice(g.deck.findIndex(id=>ids.includes(id)),1)[0]))
   seed^=0xa17e671f
   for(let a=g.deck.length-1;a>0;a--){
    const b=Math.floor(rand()*(a+1))
    ;[g.deck[a],g.deck[b]]=[g.deck[b],g.deck[a]]
   }
   seed=resume
  }
  assert(g.hands.every(h=>h.length===3))
  assert.equal(g.deck.length,72-3*n)
  const it=play(g)
  let interactions=0,opened=0
  for(let step=it.next();!step.done&&g.round<=2;){
   const q=step.value,i=q.i,h=g.hands[i]
   const move=bot({...g,hands:{[i]:h}},q,'balanced'),o=q.options[move]
   if(g.round===1){
    if(q.type==='play'&&!q.extra){
     opened++
     hand.observe(h)
     if(g.first===i){lead.observe(h);leadChoices[o.id]++}
     choices[o.id]++
     for(const id of new Set(h))offered[id]++
     const team=g.rows.some((row,j)=>j!==i&&row.some(id=>id!=null))
     const blockedEffect=id=>!team&&direct(id)||id===11&&h.length<2
     const noPrize=id=>id===8&&!team
     // A card worth two or more printed stars qualifies unless its power has
     // no target. This separates power availability from score potential.
     const viable=new Set(h.filter(id=>!blockedEffect(id)&&!noPrize(id)&&
        (cards[id].stars>=2||starts(id)||direct(id))))
     weak+=+(viable.size<2)
     noTarget+=+h.some(blockedEffect)
     stalled+=+h.every(blockedEffect)
     targetChoice+=+direct(o.id)
     emptyRaid+=+blockedEffect(o.id)
     badRally+=+noPrize(o.id)
     guarded+=+h.includes(5)
     under4+=+(h.length<4)
    }
    if(q.type==='block'&&o.block==='place')blocked++
    if(q.type==='rival'||(q.type==='target'&&q.c!==8))interactions++
   }
   step=it.next(move)
  }
  assert.equal(opened,n)
  firstTargets+=interactions
  early+=+(interactions>0)
  secondStars+=g.rows.reduce((s,r)=>s+score(r),0)
 }
 const seats=n*games
 return {n,games,deal:random?'random':'piles',hand:hand.summary(),lead:lead.summary(),
  rolePct:Object.fromEntries(cards.map((c,i)=>[c.name,[pct(offered[i],seats),pct(choices[i],seats),pct(leadChoices[i],games)]])),
  under4:pct(under4,seats),noTarget:pct(noTarget,seats),allNoTarget:pct(stalled,seats),
  lowOptions:pct(weak,seats),targetChoice:pct(targetChoice,seats),emptyRaid:pct(emptyRaid,seats),
  noPrizeRally:pct(badRally,seats),defender:pct(guarded,seats),roundOneBlocks:fmt(blocked/games),
  roundOneTargets:fmt(firstTargets/games),earlyAttack:pct(early,games),roundTwoStars:fmt(secondStars/seats),
  topThree:pct(choices.sort((a,b)=>b-a).slice(0,3).reduce((a,b)=>a+b,0),seats)}
}
const games=Number(process.argv[2]??4320),sizes=(process.argv[3]??'2,4,6').split(',').map(Number)
for(const n of sizes){
 assert([2,4,6].includes(n)&&games>0&&games%n===0)
 for(const random of [false,true])console.log(JSON.stringify(trial(n,games,random)))
}
