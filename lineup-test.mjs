// node lineup-test.mjs [games per table] [optional 2–6 comma-separated styles]
import assert from 'node:assert/strict'
import {create,play,view} from './lineup.mjs?v=43'
import {cards,score,getCard,unwrap,baseId,stackSize,bonuses,blockSpots,layout,isProtected} from './lineup-cards.mjs?v=43'
import {bot,speech} from './lineup-ai.mjs?v=43'

const n=Number(process.argv[2]||1152)
assert(Number.isSafeInteger(n)&&n>0)
const custom=process.argv[3]?.split(',')
const players=custom?.length??4
assert(players>=2&&players<=6)
const seats=Array.from({length:players},(_,k)=>k)
const groups=custom?[custom]:[
 ['balanced','rush','engine','attack'],
 ['balanced','rush','stars','random'],
 ['balanced','balanced','balanced','balanced']
]
function permutations(a){
 if(a.length===1)return [a]
 return a.flatMap(x=>permutations(a.filter(y=>y!==x)).map(p=>[x,...p]))
}
const orders=permutations(seats)
const seedFor=k=>{
 let seed=Math.imul(0x9e3779b1,k+800813)>>>0
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const sum=a=>a.reduce((x,y)=>x+y,0)
const zeros=()=>seats.map(()=>0)
const fmt=(x,factor=1)=>+(x*factor/n).toFixed(2)
const pct=a=>a.map(x=>fmt(x,100))
const mean=a=>a.map(x=>fmt(x))
const copies=cards.map(c=>c.count)
assert.equal(copies.length,16)
assert.deepEqual(copies,[3,4,3,5,4,7,5,5,6,4,5,4,1,8,4,4])
assert.deepEqual(cards.map(c=>c.stars),[1,2,1,2,1,0,0,1,3,3,2,2,1,2,2,1])
assert.equal(sum(copies),72)
assert(copies.every(n=>Number.isInteger(n)&&n>0))
const byRole=()=>cards.map(()=>0)
function count(g){
 const a=byRole()
 for(const group of [g.deck,g.trash,...g.hands,g.tucked.flat(2),g.rows.flat().flatMap(unwrap)]){
  for(const id of group)if(id!=null){assert(cards[id]);a[id]++}
 }
 assert.deepEqual(a,copies)
}
// Score independently, using literal slot adjacencies. A neighbor can
// contribute to several powers, but each Des doubles at most once, after his own bonuses.
const adjacent=[[1,3],[0,2,4],[1,5],[0,4],[1,3,5],[2,4]]
// Use a literal adjacency table to check the entire target menu independently.
const shielded=(row,s)=>row[s]!=null&&row[s]!==5&&adjacent[s].some(k=>row[k]===5)
const defenses=(row,target)=>[0,1,2,3,4,5].filter(k=>k!==target&&row[k]==null)
function tally(row){
 const stars=sum(row.map(id=>id==null?0:getCard(id).stars))
 const extra=row.map((id,s)=>{
  if(id==null)return 0
  const near=adjacent[s].map(k=>row[k]).filter(c=>c!=null)
  const {stars}=getCard(id)
  let points=0
  if(id===6)points+=near.length
  if(stackSize(id))points+=2*(stackSize(id)-1)
  if(id===15)points+=near.filter(c=>getCard(c).stars<=1).length*2
  if([6,8,10].includes(id)&&near.includes(4)||row[(s+3)%6]===14)points+=stars+points
  return points
 })
 return {stars,extra,total:stars+sum(extra)}
}
function masked(g,i){
 const {rows,trash,round,turn,first,rand,log}=g
 return {rows,trash,round,turn,first,rand,log,closing:g.closing,hands:seats.map(j=>i===j?g.hands[j]:null)}
}
function decide(g,q,style){
 // A comparison policy plays its highest printed value first and relies
 // on ordinary tactics for placement, defense and other actions.
 if(style==='stars'&&q.type==='play'){
  const values=q.options.map(o=>o.pass?-1:cards[o.id].stars)
  return values.indexOf(Math.max(...values))
 }
 return bot(g,q,style==='stars'?'balanced':style)
}
function checkState(g,q,state,j){
 count(g)
 const ui=view(g,q.i)
 assert.deepEqual(ui.hand.map(c=>c.id),g.hands[q.i])
 const words=speech(state,q,j)
 assert(typeof words==='string'&&words.length&&!words.includes('undefined'))
 assert(!/[<>]/.test(JSON.stringify([q,words])))
 for(const i of seats){
  const r=g.rows[i],independent=tally(r)
  assert.equal(r.length,6)
  assert.deepEqual(layout(r),[0,1,2,100,101,102])
  assert.deepEqual(ui.players[i].slots.spots,layout(r))
  assert.equal(score(r),independent.total)
  assert.deepEqual(bonuses(r),independent.extra)
  assert.equal(parseInt(ui.players[i].score,10),independent.total)
  for(const s of [0,1,2,3,4,5]){
   assert.equal(isProtected(r,s),shielded(r,s))
   if(r[s]!=null)assert.deepEqual(blockSpots(r,s).slice().sort(),defenses(r,s))
  }
 }
}
// Cancelling a preview cannot change the game.
{
 const g=create(seedFor(0)),it=play(g)
 const prompt=it.next().value,before=JSON.stringify(g)
 assert.equal(it.next(0).value.type,'place')
 assert.deepEqual(it.next(-1).value,prompt)
 assert.equal(JSON.stringify(g),before)
}
function tournament(styles){
 const wins=zeros(),opening=zeros(),scores=zeros(),full=zeros(),position=zeros(),audits=zeros(),unlocks=zeros(),anyCorrect=zeros(),correctGuesses=zeros(),emptyMatches=zeros()
 const attacks=zeros(),finish=zeros(),finishingScores=zeros(),damage=zeros()
 const present=byRole(),credits=byRole(),dealt=byRole(),startWins=byRole()
 const triggered=byRole(),onTeam=byRole(),played=byRole(),created=byRole()
 const earlyBlocks=byRole(),earlyOffers=byRole(),attempts=byRole(),hits=byRole(),denied={noSpace:0,empty:0,replace:0,passEmpty:0,passFull:0,multiple:0,forcedLoss:0,acceptedLoss:0,sacrificedScore:0}
 const events={},duration={},gifts=byRole(),closingCards=byRole()
 let closings=0,firstFullWins=0,totalTurns=0,firstFullTurn=0
 const turnHistogram={}
 // Count normal turns on a full team separately from optional Disney plays.
 const passes={opportunities:zeros(),taken:zeros(),games:0,availableGames:0}
 let ties=0,maxMoves=0,checks=0,changed=0,bonusPlays=0,swaps=0,gain=0,rallies=0,roundCount=0
 for(let k=0;k<n;k++){
  const first=Math.floor(k/Math.min(orders.length,24))%players,order=orders[k%orders.length]
  const g=create(seedFor(k),first,players),it=play(g)
  count(g)
  const check=k<6||k%100===0
  assert.equal(g.deck.length,72-3*players)
  assert(g.hands.every(h=>h.length===3))
  // Reassemble the deck top-first and verify the entire seeded shuffle,
  // including the next draw after three clockwise laps.
  const topFirst=g.deck.slice().reverse()
  for(let lap=2;lap>=0;lap--)for(let offset=players-1;offset>=0;offset--){
   topFirst.unshift(g.hands[(first+offset)%players][lap])
  }
  const pool=cards.flatMap(c=>Array(c.count).fill(c.id)),random=seedFor(k)
  for(const id of topFirst){
   const index=Math.floor(random()*pool.length)
   assert.equal(id,pool[index])
   pool[index]=pool.at(-1)
   pool.pop()
  }
  const starts=g.hands.map(h=>h.slice())
  let step=it.next(),moves=0,raid=null,firstThrow=null,rally=null,turn=first
  let auditTargets=[],guesses=[],firstFull=null,turns=0,previous=null,available=false,passed=false
  let adjustments=0,bonus=0,refilled=0
  while(!step.done){
   const q=step.value,i=q.i
   if(refilled)assert.equal(g.refilled,refilled)
   if(g.refilled){
    assert(Number.isInteger(g.refilled)&&g.refilled>0&&g.refilled<=72)
    refilled=g.refilled
   }
   assert(seats.includes(i)&&q.options.length&&++moves<5000)
   const state=masked(g,i),j=decide(state,q,styles[order[i]]),o=q.options[j]
   assert(Number.isInteger(j)&&o,'Illegal '+q.type+' in deal '+k)
   events[q.type]=(events[q.type]||0)+1
   if(q.type==='finalSwap'){
    assert.equal(i,(previous+1+adjustments)%players)
    assert.equal(g.turn,i)
    assert(g.rows.every(row=>!row.includes(null)))
    assert.equal(g.winners.length,0)
    assert.equal(q.options.length,16+6*g.hands[i].filter(id=>id!==5).length)
    assert(q.options[0].pass)
    assert.deepEqual(q.options[0].row,g.rows[i])
    const pairs=new Set()
    for(const {a,b,row,pass} of q.options.slice(1,16)){
     assert(!pass&&Number.isInteger(a)&&Number.isInteger(b)&&0<=a&&a<b&&b<6)
     pairs.add(6*a+b)
     const expected=g.rows[i].slice()
     expected[a]=g.rows[i][b]
     expected[b]=g.rows[i][a]
     assert.deepEqual(row.slice(),expected)
    }
    assert.equal(pairs.size,15)
    const replacements=new Set()
    for(const {hand,id,slot,old,row,label} of q.options.slice(16)){
     assert(Number.isInteger(hand)&&hand>=0&&hand<g.hands[i].length)
     assert(Number.isInteger(slot)&&slot>=0&&slot<6)
     assert.notEqual(id,5)
     assert.equal(id,g.hands[i][hand])
     assert.equal(old,g.rows[i][slot])
     assert(label)
     assert.doesNotMatch(label,/★|[+−-]\d|\d+ stars?/i)
     replacements.add(hand*6+slot)
     const projected=g.rows[i].slice()
     projected[slot]=id
     assert.deepEqual(row.slice(),projected)
    }
    assert.equal(replacements.size,6*g.hands[i].filter(id=>id!==5).length)
    const values=q.options.map(opt=>tally(opt.row).total)
    assert.equal(j,values.indexOf(Math.max(...values)))
    if(check){checks++;checkState(g,q,state,j)}
    const expected=g.rows.map((row,k)=>(i===k?o.row:row).slice())
    const hands=g.hands.map(h=>h.slice()),trash=g.trash.slice(),deck=g.deck.slice()
    if(Number.isInteger(o.hand)){
     hands[i].splice(o.hand,1)
     trash.push(...unwrap(o.old))
    }
    step=it.next(j)
    assert.deepEqual(g.rows.map(row=>row.slice()),expected)
    assert.deepEqual(g.hands,hands)
    assert.deepEqual(g.trash,trash)
    assert.deepEqual(g.deck,deck)
    count(g)
    assert.equal(step.done,++adjustments===players)
    continue
   }
   assert.equal(adjustments,0)
   if(g.closing){
    assert(q.closing)
    assert(['play','place'].includes(q.type)&&!q.extra)
    assert(g.rows[i].includes(null))
   }
   if(q.type==='play'&&!q.extra){
    assert(g.rows.some(r=>r.includes(null)))
    let next=previous===null?first:(previous+1)%players
    if(g.closing)while(next!==i){
     assert(!g.rows[next].includes(null))
     next=(next+1)%players
    }
    assert.equal(i,next)
    if(!g.closing){
     assert.equal(g.round,Math.floor(turns/players)+1)
     const draw=g.log[0],drew=draw?.i===i&&draw.msg==='drew 1 card.'
     // Reconstruct the hand at the turn boundary from prior transfers, plays
     // and reactions. A completed team draws only when holding fewer than two.
     const before=starts[i].length+g.log.reduce((n,e,index)=>
      n+(e.i===i&&(!drew||index>0)?e.delta:0),0)
     assert.equal(drew,g.rows[i].includes(null)||before<2)
     if(drew)assert.equal(draw.delta,1)
     assert.equal(g.hands[i].length,before+Number(drew))
     if(turns===0)assert.equal(g.hands[i].length,4)
    }
    previous=i
    turns++
    turn=i
   }
   assert.equal(g.turn,turn)
   if(q.type!=='offer'&&q.type!=='block'&&q.type!=='rps'&&!(q.type==='target'&&q.c===8))assert.equal(i,turn)
   let passState
   if(q.type==='play'){
    assert.deepEqual(q.options.filter(x=>!x.pass).map(x=>[x.hand,x.id]),
     g.hands[i].flatMap((id,k)=>g.closing||id!==5?[[k,id]]:[]))
    if(!o.pass){assert.equal(g.hands[i][o.hand],o.id);played[o.id]++}
    if(q.extra){
     assert.equal(i,turn)
     if(!o.pass)bonusPlays++
    }else{
     const eligible=!g.closing&&(!g.rows[i].includes(null)||g.hands[i].every(id=>id===5))
     assert.equal(q.options.filter(x=>x.pass).length,Number(eligible))
     if(eligible){
      assert.equal(q.options.at(-1).pass,true)
      available=true
      passes.opportunities[order[i]]++
     }
     if(o.pass){
      passed=true
      passes.taken[order[i]]++
      passState={rows:g.rows.map(r=>r.slice()),log:g.log.length,hand:g.hands[i].slice()}
     }
     if(g.closing)closingCards[o.id]++
    }
   }
   if(['place','target','block','tradeOut'].includes(q.type)){
    for(const option of q.options)assert.doesNotMatch([option.label,option.desc===option.card?.condition?"":option.desc].join(' '),/★|[+−-]\d|\d+ stars?/i)
   }
   if(q.type==='place'){
    assert.equal(g.hands[i][q.hand],q.c)
    const points=layout(g.rows[i])
    const expected=[0,1,2,3,4,5].filter(k=>g.rows[i][k]==null||!g.rows[i].includes(null)||(!g.closing&&q.c===13&&stackSize(g.rows[i][k])))
    assert.deepEqual(q.options.map(o=>o.slot).sort(),expected)
    if(firstFull===null&&g.rows[i][o.slot]==null&&g.rows[i].filter(x=>x==null).length===1){
     firstFull=i
     firstFullTurn+=turns
    }
    for(const {slot,point} of q.options)assert.equal(point,points[slot])
   }
   if(q.type==='rival'&&q.c===8){
    rallies++
    rally={players:[i,o.target],wins:[0,0]}
   }
   if(q.type==='rps'){
    assert.equal(q.c,8)
    assert.deepEqual(q.options.map(t=>t.throw),['Rock','Paper','Scissors'])
    assert.equal(i,rally.players[Number(Boolean(firstThrow))])
    assert.deepEqual(q.wins,firstThrow?rally.wins.slice().reverse():rally.wins)
    if(firstThrow){
     assert.equal(firstThrow.j,i)
     assert.equal(firstThrow.i,q.j)
     assert.equal(firstThrow.events,g.log.length)
     if(firstThrow.index!==j){
      const winner=(firstThrow.index-j+3)%3===1?0:1
      rally.wins[winner]++
     }
     firstThrow=null
    }else firstThrow={i,j:q.j,events:g.log.length,index:j}
   }
   if(q.type==='guess'){
    assert.equal(q.c,12)
    assert.equal(q.target,seats.filter(j=>j!==i)[guesses.length])
    guesses.push(o.n)
   }
   if(q.type==='tradeOut'){
    assert.equal(q.c,1)
    assert(q.options.at(-1).pass)
    assert.deepEqual(q.options.slice(0,-1).map(a=>[a.hand,a.id]),g.hands[i].map((id,k)=>[k,id]))
   }
   if(q.type==='offer'){
    assert.equal(q.c,9)
    assert.equal(q.j,turn)
    assert.notEqual(i,turn)
    assert(!g.hands[i].includes(q.request))
    for(const option of q.options)assert.doesNotMatch(option.label,/★|[+−-]\d|\d+ stars?/i)
    assert.deepEqual(q.options.map(a=>[a.hand,a.id]),g.hands[i].map((id,k)=>[k,id]))
   }
   if(q.type==='target'){
    assert([1,8,10,11,12].includes(q.c))
    if(q.c===12){
     assert.equal(q.j,auditTargets.shift())
    }
    if(q.c===8){
     assert.equal(i,rally.players[rally.wins.indexOf(2)])
     assert(rally.players.includes(o.target))
    }
    const victims=q.c===8?rally.players.filter(j=>j!==i):q.c===12?[q.j]:seats.filter(j=>j!==i)
    const legal=victims.flatMap(j=>g.rows[j].flatMap((id,s)=>id==null||(cards[q.c].attack&&shielded(g.rows[j],s))?[]:[j*6+s]))
    assert.deepEqual(q.options.map(a=>a.target*6+a.slot).sort(),legal.sort())
    for(const a of q.options)assert.equal(g.rows[a.target][a.slot],a.id)
    assert.notEqual(o.target,i)
    assert.equal(g.rows[o.target][o.slot],o.id)
    attempts[q.c]++
    attacks[order[i]]++
    raid={logLength:g.log.length,i,id:o.id,c:q.c,j:o.target,slot:o.slot,before:score(g.rows[o.target])}
    if(q.c===1){
     assert(q.trade)
     assert.equal(g.hands[i][q.hand],q.gift)
     raid.hand=q.hand
     raid.gift=q.gift
     raid.pending=structuredClone([g.hands,g.rows,g.trash,g.deck])
    }
    if(q.c===11){
     assert.equal(q.gift,undefined)
     raid.pending=structuredClone([g.hands,g.rows,g.trash,g.deck])
    }
    const row=g.rows[o.target],hasDefender=g.hands[o.target].includes(5)
    raid.legal=defenses(row,o.slot)
    raid.canBlock=cards[q.c].attack&&q.c!==8&&hasDefender&&raid.legal.length>0
    if(hasDefender&&!raid.legal.length)denied.noSpace++
   }
   const early=q.type==='block'&&[7,8,9].includes(q.c)
   if(early){
    assert(!raid)
    assert.equal(q.slot,null)
    assert.equal(q.attacker,turn)
    assert(g.hands[i].includes(5))
    assert.deepEqual(q.options.filter(x=>x.block==='place').map(x=>x.slot).sort(),defenses(g.rows[i],null))
    assert.equal(q.options.filter(x=>x.block==='pass').length,1)
    earlyOffers[q.c]++
    if(o.block==='place'){
     earlyBlocks[q.c]++
     if(firstFull===null&&g.rows[i].filter(x=>x==null).length===1){
      firstFull=i
      firstFullTurn+=turns
     }
    }
   }
   if(q.type==='block'&&!early){
    assert.equal(raid.j,i)
    assert.equal(q.slot,raid.slot)
    assert(g.hands[i].includes(5))
    assert.deepEqual(q.options.filter(x=>x.block==='place').map(x=>x.slot).sort(),raid.legal)
    assert.equal(q.options.filter(x=>x.block==='pass').length,1)
    const row=g.rows[i],full=!row.includes(null)
    if(raid.legal.length>1)denied.multiple++
    // A costly block means every legal defense lowers this team's score.
    if(raid.legal.every(k=>tally(row.map((x,s)=>s===k?5:x)).total<raid.before)){
     denied.forcedLoss++
     if(o.block==='place')denied.acceptedLoss++
    }
    if(o.block==='pass'){
     denied[full?'passFull':'passEmpty']++
     const pass=tally(row.map((x,k)=>k===q.slot?(q.gift??null):x)).total
     if(raid.legal.some(k=>tally(row.map((x,s)=>s===k?5:x)).total>pass))denied.sacrificedScore++
    }
    else{
     assert.equal(o.block,'place')
     assert(raid.legal.includes(o.slot))
     raid.old=row[o.slot]
     denied[full?'replace':'empty']++
     if(firstFull===null&&row.filter(x=>x==null).length===1){
      firstFull=i
      firstFullTurn+=turns
     }
    }
   }
   if(q.type==='remix'){
    const row=g.rows[i]
    assert.deepEqual(q.options.find(a=>a.pass)?.row,row)
    if(check){
     const factorial=[1,1,2,6,24,120,720]
     const counts=Array.from(new Set(row),id=>row.filter(x=>x===id).length)
     const expected=counts.reduce((n,k)=>n/factorial[k],720)
     assert.equal(q.options.length,expected)
     assert.equal(new Set(q.options.map(a=>JSON.stringify(a.row))).size,expected)
    }
    assert.deepEqual(layout(o.row),layout(row))
    assert.deepEqual(o.row.slice().sort(),row.slice().sort())
    if(!o.pass){swaps++;gain+=score(o.row)-score(row)}
   }
   if(q.type==='inspect')assert.equal(g.hands[q.j][o.k],o.id)
   if(q.type==='recover')assert(g.trash.includes(o.id))
   if(q.type==='recoverTo'){
    assert.deepEqual(q.options.filter(a=>a.hand).map(a=>a.id),[q.id])
    assert.deepEqual(q.options.filter(a=>!a.hand).map(a=>a.slot),g.rows[i].flatMap((id,k)=>id==null?[k]:[]))
    assert(q.options.every(a=>a.id===q.id))
    if(!o.hand&&firstFull===null&&g.rows[i].filter(id=>id==null).length===1){
     firstFull=i
     firstFullTurn+=turns
    }
   }
   if(q.type==='gift'){
    assert.equal(raid.c,11)
    assert.deepEqual([i,q.c,q.j,q.slot],[raid.i,11,raid.j,raid.slot])
    assert.deepEqual(q.options.map(a=>[a.hand,a.id]),g.hands[i].map((id,k)=>[k,id]))
    raid.giftHand=o.hand
    raid.gift=o.id
   }
   if(check){checks++;checkState(g,q,state,j)}
   const matchEnding=q.type==='rps'&&rally.wins.includes(2)
   const beforeLog=g.log.length
   const rivals=q.type==='guess'?seats.filter(j=>j!==i):null
   const actual=rivals?.map(j=>g.hands[j].length)
   // Replacement discards are available to a pending draw, including every
   // layer of the displaced stack. Never count them after the regular refill.
   const stock=g.deck.length+(g.refilled||g.closing?0:g.trash.length+
    (q.type==='place'?unwrap(g.rows[i][o.slot]).length:0))
   const costcoDraw=q.type==='place'&&q.c===2&&!g.closing?Math.min(2,stock):0
   const expectExtra=q.type==='place'&&q.c===3&&!g.closing&&g.hands[i].length>1
   if(q.type==='place'&&q.extra)bonus++
   const beforeDraws=bonus?g.deck.slice().reverse():[]
   const mayRefill=!g.refilled
   const chefHeight=q.type==='place'&&q.c===13?stackSize(g.rows[i][o.slot])+1:0
   const challenged=q.type==='request'?q.j:q.type==='rival'&&q.c!==9?o.target:null
   const canBlock=challenged!=null&&g.hands[challenged].includes(5)&&g.rows[challenged].includes(null)
   const dinerOwner=q.type==='request'&&!canBlock?q.j:early&&q.c===9&&o.block==='pass'?i:null
   const wanted=q.type==='request'?o.id:q.request
   const expectOffer=dinerOwner!=null&&g.hands[dinerOwner].length>0&&!g.hands[dinerOwner].includes(wanted)
   const receiving=q.type==='offer'?g.hands[q.j].slice():null
   step=it.next(j)
   // The FastPass draw follows the entire extra power, including off-turn
   // decisions, and precedes trimming, the next turn or the finale.
   let bonusCards=[],drawDeltas=[]
   if(bonus&&!step.value?.extra&&['play','trim','finalSwap'].includes(step.value?.type)){
    const draws=g.log.slice(0,g.log.length-beforeLog).filter(e=>e.i===turn&&/^(drew |could not draw)/.test(e.msg))
    // FastPass resolves inside out after the deepest power. Only the exact
    // order of cards from a freshly shuffled reserve is unknown.
    const available=beforeDraws.length+(mayRefill?g.refilled||0:0)-costcoDraw
    drawDeltas=Array.from({length:bonus},(_,k)=>Number(k<available)).reverse()
    assert.deepEqual(draws.slice(0,bonus).map(e=>e.delta),drawDeltas)
    const count=sum(drawDeltas)
    if(count)bonusCards=g.hands[turn].slice(-count)
    const known=beforeDraws.slice(costcoDraw,costcoDraw+count)
    assert.deepEqual(bonusCards.slice(0,known.length),known)
    bonus=0
   }
   assert.equal(step.value?.type==='offer',expectOffer)
   if(expectOffer){
    assert.equal(step.value.i,dinerOwner)
    assert.equal(step.value.request,wanted)
   }
   if(q.type==='offer'){
    assert.deepEqual(g.hands[q.j],[...receiving,o.id,...bonusCards])
    const logs=g.log.slice(0,g.log.length-beforeLog).filter(e=>e.offer)
    assert.equal(logs.length,2)
    assert.deepEqual(logs.map(e=>[e.i,e.delta]),[[q.j,1],[i,-1]])
    assert.equal(logs[0].obtained,o.id)
    assert.equal(logs[1].hand,o.hand)
   }
   if(q.type==='tradeOut'){
    if(o.pass)assert(['play','finalSwap','trim'].includes(step.value.type))
    else{
     assert.equal(step.value.type,'target')
     assert.equal(step.value.i,i)
     assert.deepEqual([step.value.hand,step.value.gift],[o.hand,o.id])
    }
   }
   if(challenged!=null){
    assert.equal(step.value?.type==='block',canBlock)
    if(canBlock){
     assert.equal(step.value.i,challenged)
     assert.equal(step.value.c,q.c)
     if(q.c===9)assert.equal(step.value.request,o.id)
    }
   }
   if(early&&o.block==='place'){
    assert.equal(g.rows[i][o.slot],5)
    assert(g.log.slice(0,g.log.length-beforeLog).some(e=>e.i===i&&e.blocked===q.c&&e.slot===o.slot&&e.delta===-1))
    if(!step.done)assert(['play','finalSwap'].includes(step.value.type))
   }
   if(q.type==='guess'){
    if(guesses.length<players-1){
     assert.equal(g.log.length,beforeLog)
     assert.equal(step.value.type,'guess')
    }else{
     const event=g.log.slice(0,g.log.length-beforeLog).find(e=>e.audit)
     assert.equal(event.i,i)
     assert.deepEqual(event.audit.guess,guesses)
     assert.deepEqual(event.audit.actual,actual)
     assert.deepEqual(event.audit.rivals,rivals)
     // Keep the historical unlocks column as perfect Audits, even
     // though a partial match now earns its own target choices.
     const correct=rivals.filter((r,k)=>guesses[k]===actual[k])
     const style=order[i]
     audits[style]++
     anyCorrect[style]+=Number(correct.length>0)
     unlocks[style]+=Number(correct.length===rivals.length)
     correctGuesses[style]+=correct.length
     assert.equal(auditTargets.length,0)
     auditTargets=correct.filter(j=>g.rows[j].some(id=>id!=null))
     emptyMatches[style]+=correct.length-auditTargets.length
     assert.equal(event.eligible,auditTargets.length)
     assert.equal(step.value?.type==='target'&&step.value.c===12,auditTargets.length>0)
     guesses=[]
    }
   }
   if(q.type==='play'&&!o.pass)assert.equal(step.value.hand,o.hand)
   if(q.type==='place'){
    assert.notEqual(step.value?.type,'stack')
    const play=g.log.slice(0,g.log.length-beforeLog).find(e=>e.msg.startsWith('played '))
    assert.equal(play.hand,q.hand)
    assert.equal(play.slot,o.slot)
    assert.equal(play.delta,-1)
    if(q.c===1&&!g.closing)assert.equal(step.value.type,'remix')
    assert.equal(step.value?.type==='play'&&!!step.value.extra,expectExtra)
    if(q.c===0&&!g.closing){
     const draws=g.log.slice(0,g.log.length-beforeLog).filter(e=>e.i===i&&/^(drew |could not draw)/.test(e.msg))
     assert.deepEqual(draws.map(e=>e.delta),drawDeltas)
    }
    if(q.c===2){
     const draws=g.log.slice(0,g.log.length-beforeLog).filter(e=>e.i===i&&e.msg.startsWith('drew '))
     assert.deepEqual(draws.map(e=>e.delta),[...drawDeltas.filter(Boolean),...(costcoDraw?[costcoDraw]:[])])
    }
    if(chefHeight)assert.equal(stackSize(g.rows[i][o.slot]),chefHeight)
   }
   if(passState){
    assert.deepEqual(g.rows.map(r=>r.slice()),passState.rows)
    assert.deepEqual(g.hands[i],passState.hand)
    const events=g.log.slice(0,g.log.length-passState.log).filter(e=>e.i===i)
    assert(events.some(e=>e.msg.startsWith('passed')))
    assert.equal(sum(events.map(e=>e.delta)),0)
    assert.equal(step.value?.type,'play')
    assert(!step.value.extra)
   }
   if(q.type==='target'&&q.c===11)assert.equal(step.value?.type,'gift')
   else if(q.type==='target'||q.type==='gift')assert.equal(step.value?.type==='block',raid.canBlock)
   if([1,11].includes(raid?.c)&&(step.value?.type==='gift'||step.value?.type==='block')){
    assert.deepEqual([g.hands,g.rows,g.trash,g.deck],raid.pending)
    if(step.value.type==='block')assert.equal(step.value.gift,raid.gift)
   }
   if(matchEnding)assert.notEqual(step.value?.type,'rps')
   if(q.type==='remix'){
    assert.deepEqual(g.rows[i],o.row)
    const trade=g.hands[i].length>bonusCards.length&&seats.some(j=>j!==i&&g.rows[j].some((id,s)=>id!=null&&!shielded(g.rows[j],s)))
    assert.equal(step.value.type==='tradeOut',trade)
   }
   if(q.type==='recover'){
    assert.equal(step.value.type,'recoverTo')
    assert.equal(step.value.id,o.id)
   }
   if(q.type==='recoverTo'&&!o.hand)assert.equal(g.rows[i][o.slot],o.id)
   if((q.type==='recoverTo'&&o.hand)||q.type==='inspect')assert(g.hands[i].includes(o.id))
   if(raid&&step.value?.type!=='block'&&step.value?.type!=='gift'){
    const {i:attacker,id,c,j:victim,slot,before,gift}=raid
    const blocked=q.type==='block'&&o.block!=='pass'
    if(c===1){
     const [hands,rows]=raid.pending
     const trades=g.log.slice(0,g.log.length-raid.logLength).filter(e=>e.trade)
     assert.equal(trades.length,blocked?0:1)
     assert.deepEqual(g.rows[attacker],rows[attacker])
     if(!blocked){
      const taken=unwrap(id)
      hands[attacker].splice(raid.hand,1,...taken)
      const e=trades[0]
      assert.deepEqual([e.i,e.target,e.slot,e.hand,e.gift,e.removed,e.delta],[attacker,victim,slot,raid.hand,gift,id,taken.length-1])
     }
     assert.deepEqual(g.hands[attacker],[...hands[attacker],...bonusCards])
    }
    if(c===11){
     const delivered=g.log.slice(0,g.log.length-raid.logLength).filter(e=>e.gift!=null)
     assert.equal(delivered.length,blocked?0:1)
     if(!blocked){
      const event=delivered[0]
      assert.equal(event.i,attacker)
      assert.equal(event.gift,gift)
      assert.equal(event.hand,raid.giftHand)
      assert.equal(event.target,victim)
      assert.equal(event.removed,id)
      assert.equal(event.delta,-1)
     }
    }
    if(blocked){
     assert.equal(g.rows[victim][slot],id)
     assert.equal(g.rows[victim][o.slot],5)
     const event=g.log.slice(0,g.log.length-raid.logLength).find(e=>e.blocked!=null)
     assert.equal(event.i,victim)
     assert.equal(event.blocked,c)
     assert.equal(event.slot,o.slot)
     assert.equal(event.targetSlot,slot)
     assert.equal(event.old,raid.old)
     assert.equal(event.card.id,5)
     assert.equal(event.delta,-1)
     if(c===11)assert.deepEqual(g.hands[attacker],[...raid.pending[0][attacker],...bonusCards])
    }else{
     assert.equal(g.rows[victim][slot],c===11||c===1?gift:null)
     const result=g.log.slice(0,g.log.length-raid.logLength).find(e=>e.target===victim)
     assert.equal(result.slot,slot)
     if(c===11)gifts[gift]++
     // A transfer cannot start a new play power, even for a gifted Disney.
     if(!step.done&&!auditTargets.length){
      assert(['play','finalSwap'].includes(step.value.type))
      assert(!step.value.extra)
     }
     if(c===8||c===12)assert(g.hands[attacker].filter(c=>c===baseId(id)).length>=unwrap(id).length)
     hits[c]++
    }
    if(c===12)assert.equal(step.value?.type==='target'&&step.value.c===12,!!auditTargets.length)
    damage[order[attacker]]+=before-score(g.rows[victim])
    raid=null
   }
  }
  count(g)
  assert(!firstThrow&&!raid&&!bonus)
  assert.equal(adjustments,players)
  assert.equal(g.turn,previous)
  passes.games+=Number(passed)
  passes.availableGames+=Number(available)
  totalTurns+=turns
  turnHistogram[turns]=(turnHistogram[turns]||0)+1
  if(g.closing)closings++
  assert(g.round>=1)
  duration[g.round]=(duration[g.round]||0)+1
  roundCount+=g.round
  assert(g.rows.every(r=>!r.includes(null)))
  assert.notEqual(firstFull,null)
  const result=g.rows.map(r=>tally(r)),high=Math.max(...result.map(r=>r.total))
  const top=seats.filter(i=>result[i].total===high)
  assert.deepEqual(g.winners.slice().sort(),top)
  if(top.includes(firstFull))firstFullWins+=1/top.length
  const without=result.map(r=>r.total-sum(r.extra))
  changed+=+seats.some(i=>top.includes(i)!==(without[i]===Math.max(...without)))
  assert.equal(guesses.length,0)
  assert.equal(auditTargets.length,0)
  ties+=+(top.length>1)
  maxMoves=Math.max(maxMoves,moves)
  for(const i of seats){
   const s=order[i],place=(players+i-first)%players,late=(players-1+i-g.turn)%players
   position[s]+=sum(result[i].extra)
   for(const id of starts[i]){
    dealt[id]++
    if(top.includes(i))startWins[id]+=1/top.length
   }
   for(const id of new Set(g.rows[i].map(baseId)))if(id!=null){
    present[id]++
    if(top.includes(i))credits[id]+=1/top.length
   }
   g.rows[i].forEach((id,k)=>{
    if(id!=null){id=baseId(id);onTeam[id]++;triggered[id]+=+(result[i].extra[k]>0);created[id]+=result[i].extra[k]}
   })
   scores[s]+=result[i].total
   full[s]+=+g.rows[i].every(x=>x!=null)
   finishingScores[late]+=result[i].total
   if(top.includes(i)){wins[s]+=1/top.length;opening[place]+=1/top.length;finish[late]+=1/top.length}
  }
 }
 assert.equal(rallies,played[8]-closingCards[8])
 assert.equal(events.recover,events.recoverTo)
 assert.equal(events.remix??0,played[1]-closingCards[1])
 assert.equal(events.guess??0,(players-1)*(played[12]-closingCards[12]))
 assert.equal(sum(audits)*(players-1),events.guess??0)
 assert.equal(attempts[12],sum(correctGuesses)-sum(emptyMatches))
 assert(sum(unlocks)<=sum(anyCorrect)&&sum(anyCorrect)<=sum(audits))
 assert.equal(events.gift??0,attempts[11])
 assert.equal(sum(gifts),hits[11])
 assert.equal(sum(attempts),sum(hits)+denied.empty+denied.replace)
 assert.equal(totalTurns+bonusPlays,sum(played)+sum(passes.taken))
 passes.total=sum(passes.taken)
 passes.eligible=sum(passes.opportunities)
 passes.rate=passes.eligible?+(100*passes.total/passes.eligible).toFixed(2):0
 console.log(JSON.stringify({n,styles,copies,passes,duration,turnHistogram,turns:fmt(totalTurns),firstFullTurn:fmt(firstFullTurn),firstFullWin:fmt(firstFullWins,100),closings,closingCards,rounds:fmt(roundCount),wins:pct(wins),score:mean(scores),bonus:mean(position),audits,unlocks,perfectAudits:unlocks,anyCorrect,correctGuesses,emptyMatches,changed:fmt(changed,100),full:pct(full),opening:pct(opening),tiePct:fmt(ties,100),damage:mean(damage),played,gifts,earlyOffers,earlyBlocks,attempts,hits,attacks:mean(attacks),finalOrder:pct(finish),finalScore:mean(finishingScores),denied,events,maxMoves,checks,bonusPlays,swaps,gain,rallies}))
 if(styles.every(s=>s==='balanced')){
  console.table(cards.map(({name},id)=>({
   name,played:played[id],onTeam:onTeam[id],triggered:triggered[id],extra:created[id],
   teams:present[id],withCard:present[id]?(100*credits[id]/present[id]).toFixed(1):null,
   dealt:dealt[id],dealWin:dealt[id]?(100*startWins[id]/dealt[id]).toFixed(1):null
  })))
 }
}
for(const group of groups)tournament(group)
