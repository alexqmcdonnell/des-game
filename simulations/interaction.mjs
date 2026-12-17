// Isolate variants in fresh processes to avoid cross-deck AI score caches.
// for v in v25 piles swap six starter; do node simulations/interaction.mjs "$v" 576; done
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
const {create,play,bot,cards,getCard,pancakeId}=await snapshot('v26')

const [variant='plain',games='1152',sizes='2,4,6']=process.argv.slice(2)
const N=Number(games)
assert(Number.isSafeInteger(N)&&N>0)
const counts={
 v25:[4,4,4,4,4,5,5,4,5,4,4,5,3,9,4,4],
 piles:[4,4,4,5,4,7,5,4,5,4,4,3,2,9,4,4],
 plain:[4,4,4,5,4,7,5,4,5,4,4,3,2,9,4,4],
 swap:[4,4,4,5,4,5,5,5,6,4,4,3,2,9,4,4],
 six:[4,4,4,5,4,6,5,5,5,4,4,3,2,9,4,4],
 starter:[4,4,4,5,4,6,5,5,5,4,4,3,2,9,4,4]
}[variant]
assert(counts&&counts.reduce((a,b)=>a+b)===72)
cards.forEach((card,i)=>card.count=counts[i])
cards[3].stars=variant==='v25'?1:2
cards[6].stars=variant==='v25'?1:0
for(let h=1;h<=9;h++)getCard(pancakeId(h)).stars=variant==='v25'?1:2

const styles=['balanced','rush','attack','engine']
function assign(n,k){
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
// Use the live deal for v26. For the discarded variants, rebuild the earlier
// two-shuffle deal without consuming any game randomness during initialization.
function starterDeal(rand,first,n){
 if(variant==='plain')return create(rand,first,n)
 const g=create(()=>.5,first,n)
 g.rand=rand
 const shuffle=a=>{
  for(let i=a.length-1;i>0;i--){
   const j=Math.floor(rand()*(i+1))
   ;[a[i],a[j]]=[a[j],a[i]]
  }
  return a
 }
 const deck=shuffle(cards.flatMap(c=>Array(c.count).fill(c.id)))
 const pools=[variant==='starter'?[2,5,0,7]:[2,5,0],[4,6,13],[14,15]]
 g.hands=g.seats.map(()=>pools.map(pool=>deck.splice(deck.findIndex(id=>pool.includes(id)),1)[0]))
 g.deck=shuffle(deck)
 assert.equal(g.deck.length,72-3*n)
 assert(g.hands.every(h=>h.every((id,j)=>pools[j].includes(id))))
 return g
}
function simulate(n){
 const raw={turns:0,closing:0,passes:0,attempts:0,attemptTurns:0,contacts:0,contactTurns:0,
  offers:0,blocks:0,filled:0,hand:0,board:0,reverse:0,gifts:0,knockouts:0,rallies:0,noPrize:0,
  quietRound:0,noOpeningAttempt:0,firstQuiet:0,quietGame:0,neverTarget:0,passive:0,noContact:0,
  noIncoming:0,noOutgoing:0,defended:0,noLoss:0,quiet4:0,quiet6:0,closure:0}
 const streaks=[],byCard={}
 const seats=Array(n).fill(0),opening={},seatContractor=Array.from({length:n},()=>({dealt:0,wins:0}))
 const earlyLoss={seats:0,wins:0,contractor:0,duplicate:0,duplicateWins:0}
 const extra={single:0,singleWins:0,first:0,firstWins:0}
 for(let k=0;k<N;k++){
  let seed=Math.imul(0x9e3779b1,6242000+n*100000+k)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=starterDeal(rand,k%n,n),styles=assign(n,k),it=play(g)
  const actors=g.seats.map(()=>({targeted:false,initiated:false,incoming:false,outgoing:false,blocked:false,loss:false}))
  const turns=[],starters=g.hands.map(h=>h.slice())
  const notPlayed=new Set(g.seats),earlyVictims=new Set()
  let turn,pending
  function attempt(c,i,j){
   assert(!pending&&i!==j)
   const name=cards[c].name.split(' ')[0]
   const stats=byCard[name]??={attempts:0,blocks:0,success:0}
   stats.attempts++
   raw.attempts++;turn.attempt=true
   actors[i].initiated=actors[j].targeted=true
   pending={c,i,j,stats}
  }
  function finish(kind){
   const {c,i,j,stats}=pending
   if(kind!=='miss'){
    raw.contacts++;turn.contact=true
    actors[i].outgoing=actors[j].incoming=true
    raw[kind]++
    if(kind==='blocks'){stats.blocks++;actors[j].blocked=true}
    else if(kind!=='noPrize'){
     if(kind!=='reverse')stats.success++
     actors[kind==='reverse'?i:j].loss=true
    }
   }
   if(c===8&&kind!=='blocks')raw.rallies++
   pending=null
  }
  for(let st=it.next();!st.done;){
   const q=st.value,{i,type,c}=q
   const {rows,log,trash,round,first,closing}=g
   const idx=bot({rand,rows,log,trash,round,first,turn:g.turn,closing,hands:g.hands.map((h,j)=>i===j?h:null)},q,styles[i])
   const o=q.options[idx]
   assert(o)
   if(type==='play'&&!q.extra){
    assert(!pending)
    turn={attempt:false,contact:false}
    turns.push(turn)
    notPlayed.delete(i)
    if(closing)raw.closing++
    if(o.pass)raw.passes++
   }
   // Count a challenge once, not again when the Rally winner picks a prize.
   // Audit only targets occupied teams after a correct guess.
   if(type==='rival'||(type==='target'&&c!==8))attempt(c,i,o.target)
   if(type==='block'){
    assert.equal(pending.j,i)
    assert.equal(pending.c,c)
    raw.offers++
   }
   const before=log.length
   st=it.next(idx)
   if(!pending)continue
   const events=log.slice(0,log.length-before)
   const block=events.find(e=>e.blocked!=null)
   const move=events.find(e=>e.target!=null&&e.slot!=null)
   const {i:a,j:b,c:role}=pending
   if(block){
    assert.equal(block.blocked,role)
    if(block.old==null)raw.filled++
    finish('blocks')
   }else if(move){
    const reverse=move.i===b
    assert.equal(move.target,reverse?a:b)
    if(reverse)assert.equal(role,8)
    if(move.gift!=null)assert.equal(role,11)
    finish(move.gift!=null?'gifts':move.delta>0?(reverse?'reverse':'board'):'knockouts')
   }else if((role===7||role===9)&&events.some(e=>e.i===b&&e.delta===-1)){
    assert(events.some(e=>e.i===a&&e.delta===1))
    if(notPlayed.has(b))earlyVictims.add(b)
    finish('hand')
   }else if(!['request','inspect','block','rps','gift','target'].includes(st.value?.type)){
    // Dinner miss, or an unblocked Rally won against an empty team.
    assert([8,9].includes(role))
    finish(role===8?'noPrize':'miss')
   }
  }
  assert(g.winners.length&&!pending)
  const contractorCount=starters.filter(h=>h.includes(7)).length
  for(const i of g.seats){
   const pos=(i+n-g.first)%n
   const credit=g.winners.includes(i)?1/g.winners.length:0
   seats[pos]+=credit
   if(new Set(starters[i]).size<3){earlyLoss.duplicate++;earlyLoss.duplicateWins+=credit}
   for(const id of new Set(starters[i])){
    const stats=opening[cards[id].name.split(' ')[0]]??={dealt:0,wins:0}
    stats.dealt++;stats.wins+=credit
   }
   if(starters[i].includes(7)){
    seatContractor[pos].dealt++
    seatContractor[pos].wins+=credit
    if(contractorCount===1){extra.single++;extra.singleWins+=credit}
    if(!g.seats.some(j=>j<pos&&starters[(g.first+j)%n].includes(7))){extra.first++;extra.firstWins+=credit}
   }
   if(earlyVictims.has(i)){
    earlyLoss.seats++
    earlyLoss.wins+=credit
    if(starters[i].includes(7))earlyLoss.contractor++
   }
  }
  raw.turns+=turns.length
  if(g.closing)raw.closure++
  if(!turns.slice(0,n).some(t=>t.contact))raw.quietRound++
  if(!turns.slice(0,n).some(t=>t.attempt))raw.noOpeningAttempt++
  if(!turns.some(t=>t.contact))raw.quietGame++
  const first=turns.findIndex(t=>t.contact)
  raw.firstQuiet+=first<0?turns.length:first
  let streak=0,max=0
  for(const t of turns){
   if(t.attempt)raw.attemptTurns++
   if(t.contact)raw.contactTurns++
   streak=t.contact?0:streak+1
   max=Math.max(max,streak)
  }
  streaks.push(max)
  if(max>=4)raw.quiet4++
  if(max>=6)raw.quiet6++
  for(const p of actors){
   if(!p.targeted)raw.neverTarget++
   if(!p.initiated)raw.passive++
   if(!p.incoming&&!p.outgoing)raw.noContact++
   if(!p.incoming)raw.noIncoming++
   if(!p.outgoing)raw.noOutgoing++
   if(p.blocked)raw.defended++
   if(!p.loss)raw.noLoss++
  }
 }
 const successes=raw.board+raw.hand+raw.gifts+raw.knockouts
 const total=key=>Object.values(byCard).reduce((sum,r)=>sum+r[key],0)
 assert.equal(raw.attempts,total('attempts'))
 assert.equal(raw.blocks,total('blocks'))
 assert.equal(successes,total('success'))
 for(const [name,r] of Object.entries(byCard)){
  if(name==='Dinner')continue
  const other=name==='Pickle'?raw.reverse+raw.noPrize:0
  assert.equal(r.attempts,r.blocks+r.success+other)
 }
 assert.equal(raw.contacts,successes+raw.blocks+raw.reverse+raw.noPrize)
 assert(raw.contacts<=raw.attempts)
 streaks.sort((a,b)=>a-b)
 const f=x=>+x.toFixed(2)
 const out={variant,n,N}
 for(const key of ['turns','attempts','contacts','hand','board','reverse','gifts','knockouts','rallies','noPrize','blocks','filled','firstQuiet','passes','closing'])out[key]=f(raw[key]/N)
 for(const key of ['neverTarget','passive','noContact','noIncoming','noOutgoing','defended','noLoss'])out[key]=f(100*raw[key]/(N*n))
 for(const key of ['quietRound','noOpeningAttempt','quiet4','quiet6','quietGame','closure'])out[key]=f(100*raw[key]/N)
 out.successes=f(successes/N)
 out.success100=f(100*successes/raw.turns)
 out.contact100=f(100*raw.contacts/raw.turns)
 out.attempt100=f(100*raw.attempts/raw.turns)
 out.contactTurns=f(100*raw.contactTurns/raw.turns)
 out.attemptTurns=f(100*raw.attemptTurns/raw.turns)
 out.blockRate=f(100*raw.blocks/raw.offers)
 out.longest50=streaks[Math.ceil(.5*N)-1]
 out.longest90=streaks[Math.ceil(.9*N)-1]
 console.log(JSON.stringify({...out,raw,byCard,seats,opening,seatContractor,earlyLoss,extra}))
}
for(const n of sizes.split(',').map(Number))simulate(n)
