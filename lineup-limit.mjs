// Run both versions of each seeded deal using the actual engine and Balanced bots.
import assert from 'node:assert/strict'
import {collectGuesses} from './simulations/investor.mjs'
import {bot,cards,create,play,score,unwrap} from './lineup.mjs?v=43'

// Optional arguments are game count followed by player count.
const players=Number(process.argv[3]??4)
assert(Number.isInteger(players)&&players>=2&&players<=6)
const seats=Array.from({length:players},(_,k)=>k)
const games=Number(process.argv[2]??768)
assert(Number.isSafeInteger(games)&&games>0)
function seedFor(k){
 let seed=Math.imul(0x9e3779b1,k+800813)>>>0
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const sum=a=>a.reduce((n,x)=>n+x,0)
const ratio=(a,b)=>+(a/b).toFixed(3)

function trial(limit){
 const stats={games,players,deckSize:sum(cards.map(c=>c.count)),limit:limit??'uncapped',turns:0,closingTurns:0,sizes:{},max:0,overSix:0,overSeats:0,overGames:0,
  trimGames:0,trimSeats:0,trims:0,offTurn:0,multi:0,maxDiscard:0,discards:0,discardedByRole:cards.map(()=>0),
  passes:0,attacks:0,blocks:0,recoveries:0,audits:0,unlocks:0,anyCorrect:0,correctGuesses:0,emptyMatches:0,auditTargets:0,auditBlocks:0,totalStars:0,winningStars:0,closing:0}
 for(let k=0;k<games;k++){
  const g=create(seedFor(k),k%players,players)
  if(limit)g.handLimit=limit
  const over=new Set(),trimmed=new Set()
  const it=play(g)
  let step=it.next(),remaining=0
  while(!step.done){
   const q=step.value,i=q.i,hand=g.hands[i]
   const {rows,trash,round,turn,first,rand,log,closing,handLimit}=g
   const state={rows,trash,round,turn,first,rand,log,closing,handLimit,
    hands:seats.map(j=>i===j?hand:null)}
   const index=bot(state,q,'balanced'),o=q.options[index]
   assert(o)
   if(remaining)assert.equal(q.type,'trim')
   if(q.type==='play'&&closing)stats.closingTurns++
   if(q.type==='play'&&!q.extra&&!closing){
    // Count choices at the start of normal turns, after the regular draw.
    if(limit)assert(g.hands.every((h,j)=>h.length<=limit+Number(i===j)))
    const n=hand.length
    stats.turns++
    stats.sizes[n]=(stats.sizes[n]??0)+1
    stats.max=Math.max(stats.max,n)
    if(n>6){stats.overSix++;over.add(i)}
    if(o.pass)stats.passes++
   }
   if(q.type==='trim'){
    assert(limit&&hand.length>limit&&!closing)
    assert.equal(hand[o.hand],o.id)
    // One player trimming three cards is one cleanup and three choices.
    if(!remaining){
     remaining=hand.length-limit
     stats.trims++
     trimmed.add(i)
     if(i!==turn)stats.offTurn++
     if(remaining>1)stats.multi++
     stats.maxDiscard=Math.max(stats.maxDiscard,remaining)
    }
    assert.equal(hand.length-limit,remaining--)
    stats.discards++
    stats.discardedByRole[o.id]++
   }
   if(q.type==='recover')stats.recoveries++
   if(q.type==='target'){stats.attacks++;if(q.c===12)stats.auditTargets++}
   if(q.type==='block'&&o.block==='place'){stats.blocks++;if(q.c===12)stats.auditBlocks++}
   step=it.next(index)
  }
  assert.equal(remaining,0)
  if(over.size)stats.overGames++
  if(trimmed.size)stats.trimGames++
  stats.overSeats+=over.size
  stats.trimSeats+=trimmed.size
  const collect=collectGuesses(players)
  for(const event of g.log.slice().reverse()){
   const audit=collect(event)
   if(!audit)continue
   const {eligible}=audit
   stats.audits++
   const correct=audit.guess.filter((n,j)=>n===audit.actual[j]).length
   assert(eligible>=0&&eligible<=correct)
   stats.emptyMatches+=correct-eligible
   stats.correctGuesses+=correct
   if(correct)stats.anyCorrect++
   if(correct===players-1)stats.unlocks++ // Historical perfect-Audit count.
  }
  const totals=g.rows.map(row=>score(row))
  stats.totalStars+=sum(totals)
  stats.winningStars+=Math.max(...totals)
  if(g.closing)stats.closing++
  const all=[...g.deck,...g.trash,...g.hands.flat(),...g.tucked.flat(2),...g.rows.flat().flatMap(unwrap)]
  assert.deepEqual(cards.map(c=>all.filter(id=>id===c.id).length),cards.map(c=>c.count))
 }
 assert(stats.unlocks<=stats.anyCorrect&&stats.anyCorrect<=stats.audits)
 assert(stats.auditBlocks<=stats.auditTargets)
 assert.equal(stats.auditTargets,stats.correctGuesses-stats.emptyMatches)
 const pct=x=>stats.audits?ratio(100*x,stats.audits):null
 return {...stats,meanTurns:ratio(stats.turns+stats.closingTurns,games),meanStars:ratio(stats.totalStars,games*seats.length),
  meanWinningStars:ratio(stats.winningStars,games),unlockPct:pct(stats.unlocks),
  perfectAudits:stats.unlocks,perfectPct:pct(stats.unlocks),anyCorrectPct:pct(stats.anyCorrect),
  correctPct:pct(stats.correctGuesses/(players-1)),
  auditSteals:stats.auditTargets-stats.auditBlocks}
}

for(const limit of [undefined,6])console.log(JSON.stringify(trial(limit)))
