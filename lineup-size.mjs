// node lineup-size.mjs [games per cell] [sizes] [hand limits] [mixed|balanced]
// Example: node lineup-size.mjs 288 2,4,6 unlimited,6 mixed
// Each limit replays the same seeds, opening leader and clockwise mix of styles.
// A complete 288-game block balances seats, pairings and styles at 2, 4 and 6 players.
import assert from 'node:assert/strict'
import {collectGuesses} from './simulations/investor.mjs'
import {create,play,bot,score} from './lineup.mjs?v=43'
import {cards,unwrap,stackSize} from './lineup-cards.mjs?v=43'

const [count='288',sizes='2,4,6',limits='unlimited,6',mode='mixed']=process.argv.slice(2)
const games=Number(count)
assert(Number.isSafeInteger(games)&&games>0)
assert(['mixed','balanced'].includes(mode))
const roles=['balanced','rush','attack','engine']
function assignments(k,n){
 if(mode==='balanced')return Array(n).fill('balanced')
 // Choose from every ordered pairing at two, every orientation of the
 // four styles at four, repeat a pair at six. Rotate the repeated pair.
 const rotation=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>roles[(order[i%4]+rotation)%4])
}
const format=x=>+x.toFixed(2)
const percent=(x,y)=>y?format(100*x/y):null
const copies=cards.map(c=>c.count)
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const gaps=g=>g.rows.flat().filter(id=>id==null).length
// Simulate a closing phase with every card concentrated in the discard
// pile or held by one player. Every placement must reduce the gap count.
function checkClosing(n){
 for(const source of ['trash','hand']){
  const g=create(()=>.42,0,n)
  const all=g.deck.splice(0).concat(...g.hands.map(h=>h.splice(0)))
  const store=source==='trash'?g.trash:g.hands[n-1]
  store.push(...all)
  g.closing=true
  const iter=play(g)
  let step=iter.next()
  for(let left=n*6;left>0;left--){
   assert.equal(step.value.type,'play')
   assert(step.value.options.length>0)
   step=iter.next(0)
   assert.equal(step.value.type,'place')
   step=iter.next(0)
   assert.equal(gaps(g),left-1)
  }
  for(let i=0;i<n;i++){
   assert.equal(step.value.type,'finalSwap')
   assert.equal(step.value.i,i)
   assert(step.value.options[0].pass)
   step=iter.next(0)
  }
  assert(step.done&&g.winners.length)
 }
}
function simulate(n,limit){
 checkClosing(n)
 assert(['unlimited','6'].includes(limit))
 const position=Array(n).fill(0),lengths=[],styles={}
 let attacks=0,blocks=0,blockOffers=0,guesses=0,audits=0,hits=0,auditTargets=0,auditBlocks=0
 let anyCorrect=0,correctGuesses=0,emptyMatches=0
 let improved=0,gain=0,improvedGames=0,changedWinners=0,newChampions=0,previousTies=0
 let closures=0,closingTurns=0,empty=0,left=0,trim=0,borrow=0,passes=0
 let stackGames=0,stackEnds=0,finalStacks=0,tallest=0,ties=0,winning=0,team=0
 for(let k=0;k<games;k++){
  let seed=Math.imul(0x9e3779b1,k+800813)>>>0
  const g=create(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),k%n,n)
  if(limit==='6')g.handLimit=6
  const {seats}=g,policy=assignments(k,n)
  assert.equal(g.deck.length,sum(copies)-3*n)
  assert(g.hands.every(h=>h.length===3))
  let pending=[]
  let preSwap=null,adjustments=0
  let turns=0,maxStack=0,closingGaps=null
  const iter=play(g)
  for(let step=iter.next();!step.done;){
   const q=step.value,i=q.i
   if(g.closing&&q.type!=='finalSwap'){
    assert(q.type==='play'||q.type==='place')
    if(closingGaps===null)closingGaps=gaps(g)
    assert(closingGaps>0)
    assert.equal(gaps(g),closingGaps)
    if(q.type==='place')closingGaps--
   }
   if(q.type==='play'&&!q.extra)assert(gaps(g)>0)
   const index=bot({...g,hands:g.hands.map((h,j)=>i===j?h:null)},q,policy[i])
   const choice=q.options[index]
   assert(choice,'Illegal bot response to '+q.type)
   if(q.type==='finalSwap'){
    assert.equal(gaps(g),0)
    preSwap??=g.rows.map(score)
    adjustments++
    assert.equal(score(choice.row),Math.max(...q.options.map(o=>score(o.row))))
    // Keeping a Yoga team can raise the score without swapping.
    assert.equal(!!choice.pass,score(choice.row)===score(q.options.find(o=>o.pass).row))
   }else assert.equal(adjustments,0)
   if(q.type==='play'&&!q.extra){
    turns++
    if(g.closing)closingTurns++
    if(choice.pass)passes++
   }
   if(q.type==='target'){
    attacks++
    if(q.c===12){
     assert.equal(q.j,pending.shift())
     assert.equal(choice.target,q.j)
     auditTargets++
    }
   }
   if(q.type==='block'){
    blockOffers++
    if(choice.block==='place'){
     blocks++
     if(q.c===12)auditBlocks++
    }
   }
   if(q.type==='trim')trim++
   if(q.type==='guess')guesses++
   const previous=g.log[0]
   step=iter.next(index)
   if(q.type==='guess'&&g.log[0]!==previous){
    const {audit:{rivals,guess,actual},eligible}=g.log.find(e=>e.audit)
    assert.equal(pending.length,0)
    const matches=rivals.filter((j,k)=>guess[k]===actual[k])
    pending=matches.filter(j=>g.rows[j].some(id=>id!=null))
    emptyMatches+=matches.length-pending.length
    assert.equal(eligible,pending.length)
   }
   if(q.type==='place')
    for(const id of g.rows[i])maxStack=Math.max(maxStack,stackSize(id))
  }
  assert.equal(pending.length,0)
  if(g.closing)assert.equal(closingGaps,0)
  assert.equal(gaps(g),0)
  lengths.push(turns)
  if(g.closing)closures++
  if(g.closing||!g.deck.length)empty++
  else left+=g.deck.length
  const collect=collectGuesses(n)
  for(const e of g.log.slice().reverse()){
   if(e.msg.startsWith('gave up a random card'))borrow++
   const audit=collect(e)
   if(!audit)continue
   const {guess,actual}=audit
   assert.equal(guess.length,n-1)
   audits++
   const matched=guess.filter((v,i)=>v===actual[i]).length
   correctGuesses+=matched
   if(matched)anyCorrect++
   if(matched===n-1)hits++ // Legacy hits and hitPct track perfect Audits.
  }
  if(maxStack>1)stackGames++
  if(g.rows.some(row=>row.some(id=>stackSize(id)>1)))stackEnds++
  tallest=Math.max(tallest,maxStack)
  const scores=g.rows.map(score)
  assert.equal(adjustments,n)
  // Same board before and after the final phase. A tie changing membership
  // counts separately from an outcome with no former leader left on top.
  const oldHigh=Math.max(...preSwap),leaders=seats.filter(i=>preSwap[i]===oldHigh)
  if(leaders.length>1)previousTies++
  if(seats.some(i=>leaders.includes(i)!==g.winners.includes(i)))changedWinners++
  if(!leaders.some(i=>g.winners.includes(i)))newChampions++
  if(scores.some((v,i)=>v>preSwap[i]))improvedGames++
  for(const i of seats){
   assert(scores[i]>=preSwap[i])
   if(scores[i]>preSwap[i])improved++
   gain+=scores[i]-preSwap[i]
  }
  const high=Math.max(...scores)
  assert.deepEqual(g.winners,seats.filter(i=>scores[i]===high))
  if(g.winners.length>1)ties++
  winning+=high
  team+=sum(scores)/n
  const inventory=copies.map(()=>0)
  for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.tucked.flat(2),...g.rows.flat().flatMap(unwrap)])inventory[id]++
  assert.deepEqual(inventory,copies)
  for(const i of seats){
   assert(!g.rows[i].includes(null))
   finalStacks+=g.rows[i].filter(id=>stackSize(id)>1).length
   const share=g.winners.includes(i)?1/g.winners.length:0
   position[(i+n-g.first)%n]+=share
   const stats=styles[policy[i]]??={games:0,wins:0}
   stats.games++;stats.wins+=share
  }
 }
 assert.equal(guesses,audits*(n-1))
 assert.equal(auditTargets,correctGuesses-emptyMatches)
 assert(hits<=anyCorrect&&anyCorrect<=audits&&auditBlocks<=auditTargets)
 assert(Math.abs(sum(position)-games)<1e-6)
 lengths.sort((a,b)=>a-b)
 const avg=x=>format(x/games)
 return {n,limit,mode,games,turns:avg(sum(lengths)),p95:lengths[Math.ceil(.95*games)-1],passes:avg(passes),
  // Team targets include won Rallies. Defender can also stop a hand attack or prevent a Rally.
  teamTargets:avg(attacks),blockOffers:avg(blockOffers),blocks:avg(blocks),trims:avg(trim),
  audits,hits,hitPct:percent(hits,audits),perfectAudits:hits,perfectPct:percent(hits,audits),
  anyCorrect,anyCorrectPct:percent(anyCorrect,audits),correctGuesses,correctPct:percent(correctGuesses,guesses),
  emptyMatches,auditTargets,auditBlocks,auditSteals:auditTargets-auditBlocks,
  stackGames,stackGamePct:percent(stackGames,games),stackEnds,stackEndPct:percent(stackEnds,games),finalStacks:avg(finalStacks),tallest,
  exhausted:empty,closing:closures,closingPct:percent(closures,games),
  closingTurns:closures?format(closingTurns/closures):0,borrow,meanDeckLeft:avg(left),
  team:avg(team),winner:avg(winning),tiePct:percent(ties,games),
  finalSwap:{improved,improvedPct:percent(improved,n*games),improvedGames,gain,
   meanPerSeat:format(gain/(n*games)),meanPerSwap:improved?format(gain/improved):null,
   previousTies,changedWinners,newChampions},
  clockwiseWinPct:position.map(v=>percent(v,games)),
  styleWinPct:Object.fromEntries(Object.entries(styles).map(([id,s])=>[id,percent(s.wins,s.games)]))}
}
for(const size of sizes.split(','))for(const limit of limits.split(','))console.log(JSON.stringify(simulate(Number(size),limit)))
