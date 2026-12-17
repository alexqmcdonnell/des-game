// node lineup-test.mjs [games per table] [optional comma-separated styles]
import assert from 'node:assert/strict'
import {create,play,view} from './lineup.mjs'
import {cards,score,seats,rounds,bonuses,protectors,layout} from './lineup-cards.mjs'
import {bot,speech} from './lineup-ai.mjs'

const n=Number(process.argv[2]||1152)
assert(Number.isSafeInteger(n)&&n>0)
const custom=process.argv[3]?.split(',')
if(custom)assert.equal(custom.length,4)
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
const copies=Array(17).fill(5)
assert.equal(cards[16].stars,0)
assert.deepEqual(cards.map(c=>c.count),copies)
// Remove surplus Officers after dealing so the seed preserves the same
// opening hands and the relative order of all remaining cards.
copies[16]=Number(process.env.OFFICERS??5)
assert(Number.isInteger(copies[16])&&copies[16]>=0&&copies[16]<=5)
const byRole=()=>cards.map(()=>0)
function count(g){
 const a=byRole()
 for(const group of [g.deck,g.trash,...g.hands,...g.rows]){
  for(const id of group)if(id!=null){assert(cards[id]);a[id]++}
 }
 assert.deepEqual(a,copies)
}
// Score independently, using literal slot adjacencies. A neighbor can
// contribute to several powers, but doubling printed stars happens once.
const adjacent=[[1,3],[0,2,4],[1,5],[0,4],[1,3,5],[2,4]]
function tally(row,audit=0){
 const stars=sum(row.map(id=>id==null?0:cards[id].stars))
 const extra=row.map((id,s)=>{
  if(id==null)return 0
  const near=adjacent[s].map(k=>row[k]).filter(c=>c!=null)
  const {stars}=cards[id]
  let points=0
  if([6,8,10].includes(id)&&near.includes(4)||row[(s+3)%6]===14)points+=stars
  if(id===6)points+=near.length
  if(id===13)points+=near.filter(c=>cards[c].stars<=1).length*2
  if(id===15)points+=near.filter(c=>cards[c].stars>stars).length*2
  return points
 })
 return {stars,extra,total:stars+sum(extra)+audit}
}
function masked(g,i){
 const {rows,trash,round,turn,first,rand,log,audit}=g
 return {rows,trash,round,turn,first,rand,log,audit,hands:seats.map(j=>i===j?g.hands[j]:null)}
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
  assert.equal(ui.players[i].audit,g.audit[i])
  for(const s of [0,1,2,3,4,5])if(r[s]!=null)
   assert.deepEqual(protectors(r,s).slice().sort(),adjacent[s].filter(k=>r[k]===5))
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
 const wins=zeros(),opening=zeros(),scores=zeros(),full=zeros(),position=zeros(),audit=zeros()
 const attacks=zeros(),finish=zeros(),finishingScores=zeros(),damage=zeros()
 const present=byRole(),credits=byRole(),dealt=byRole(),startWins=byRole()
 const triggered=byRole(),onTeam=byRole(),played=byRole(),created=byRole()
 const attempts=byRole(),hits=byRole(),denied={hand:0,board:0,pass:0}
 const events={},duration={},gifts=byRole()
 let ties=0,maxMoves=0,checks=0,changed=0,auditStars=0,bonusPlays=0,swaps=0,gain=0,rallies=0,roundCount=0
 for(let k=0;k<n;k++){
  const first=Math.floor(k/orders.length)%4,order=orders[k%orders.length]
  const g=create(seedFor(k),first),it=play(g)
  if(copies[16]<5){
   const choose=seedFor(k+1000000)
   for(let p=5;p>copies[16];p--){
    const indexes=g.deck.flatMap((id,s)=>id===16?[s]:[])
    assert.equal(indexes.length,p)
    g.deck.splice(indexes[Math.floor(choose()*p)],1)
   }
  }
  count(g)
  const check=k<6||k%100===0
  for(const h of g.hands){
   assert.equal(h.length,3)
   for(const pool of [[2,5,0],[4,6,13],[14,15]])assert.equal(h.filter(c=>pool.includes(c)).length,1)
  }
  let step=it.next(),moves=0,raid=null,firstThrow=null,extra=false,rally=null,turn=first,giftOwner=null
  const turns=zeros(),starts=g.hands.map(h=>h.slice())
  while(!step.done){
   const q=step.value,i=q.i
   assert(seats.includes(i)&&q.options.length&&++moves<1000)
   const state=masked(g,i),j=decide(state,q,styles[order[i]]),o=q.options[j]
   assert(Number.isInteger(j)&&o,'Illegal '+q.type+' in deal '+k)
   events[q.type]=(events[q.type]||0)+1
   if(g.round===1)assert(['play','place','recover'].includes(q.type))
   if(q.type==='play'&&!q.extra){
    turn=i
    giftOwner=null
   }
   assert.equal(g.turn,turn)
   assert.equal(q.giftOrigin??null,giftOwner)
   if(giftOwner!=null&&q.type!=='block'&&q.type!=='rps'&&!(q.type==='target'&&q.c===8)){
    assert.equal(i,giftOwner)
   }
   if(q.type==='play'){
    if(!o.pass){assert.equal(g.hands[i][o.hand],o.id);played[o.id]++}
    if(q.extra){
     assert(!extra)
     extra=true
     if(!o.pass)bonusPlays++
    }else{
     extra=false
     assert(!o.pass)
     assert.equal(g.round,++turns[i])
    }
   }
   if(q.type==='place'){
    const points=layout(g.rows[i])
    assert.equal(q.options.length,6)
    assert.deepEqual(q.options.map(o=>o.slot).sort(),[0,1,2,3,4,5])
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
   if(q.type==='target'){
    assert([8,10,11,16].includes(q.c))
    if(q.c===8){
     assert.equal(i,rally.players[rally.wins.indexOf(2)])
     assert(rally.players.includes(o.target))
    }
    assert.notEqual(o.target,i)
    assert.equal(g.rows[o.target][o.slot],o.id)
    attempts[q.c]++
    attacks[order[i]]++
    raid={logLength:g.log.length,i,id:o.id,c:q.c,j:o.target,slot:o.slot,before:score(g.rows[o.target]),gift:q.gift}
   }
   if(q.type==='block'){
    assert.equal(raid.j,i)
    denied[o.block]++
    if(o.block==='board'){
     assert.equal(g.rows[i][o.slot],5)
     assert(adjacent[q.slot].includes(o.slot))
    }
    if(o.block==='hand')assert(g.hands[i].includes(5))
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
   if(q.type==='gift')assert.equal(g.hands[i][o.hand],o.id)
   if(check){checks++;checkState(g,q,state,j)}
   const matchEnding=q.type==='rps'&&rally.wins.includes(2)
   step=it.next(j)
   if(matchEnding)assert.notEqual(step.value?.type,'rps')
   if(q.type==='remix')assert.deepEqual(g.rows[i],o.row)
   if(q.type==='recover'||q.type==='inspect')assert(g.hands[i].includes(o.id))
   if(raid&&step.value?.type!=='block'){
    const {i:attacker,id,c,j:victim,slot,before,gift}=raid
    const blocked=q.type==='block'&&o.block!=='pass'
    if(c===11){
     const delivered=g.log.slice(0,g.log.length-raid.logLength).filter(e=>e.gift!=null)
     assert.equal(delivered.length,blocked?0:1)
     if(!blocked){
      const event=delivered[0]
      assert.equal(event.i,attacker)
      assert.equal(event.gift,gift)
      assert.equal(event.target,victim)
      assert.equal(event.removed,id)
      assert.equal(event.delta,-1)
     }
    }
    if(blocked){
     assert.equal(g.rows[victim][slot],id)
     if(o.block==='board')assert.equal(g.rows[victim][o.slot],null)
     if(c===11)assert(g.hands[attacker].includes(gift))
    }else{
     assert.equal(g.rows[victim][slot],c===11?gift:null)
     if(c===11){
      gifts[gift]++
      giftOwner=victim
      // A gifted FastPass begins a separate, one-play opportunity.
      if(gift===3)extra=false
     }
     if(c===8||c===16)assert(g.hands[attacker].includes(id))
     hits[c]++
    }
    damage[order[attacker]]+=before-score(g.rows[victim])
    raid=null
   }
  }
  count(g)
  assert(!firstThrow&&!raid)
  assert(g.round<=rounds&&g.round>=5)
  duration[g.round]=(duration[g.round]||0)+1
  roundCount+=g.round
  if(g.round<rounds)assert(g.rows.every(r=>!r.includes(null)))
  assert.deepEqual(turns,Array(4).fill(g.round))
  const result=g.rows.map((r,i)=>tally(r,g.audit[i])),high=Math.max(...result.map(r=>r.total))
  const top=seats.filter(i=>result[i].total===high)
  assert.deepEqual(g.winners.slice().sort(),top)
  const without=result.map(r=>r.total-sum(r.extra))
  changed+=+seats.some(i=>top.includes(i)!==(without[i]===Math.max(...without)))
  const earned=zeros()
  for(const e of g.log)if(e.audit){
   const {guess,actual}=e.audit
   earned[e.i]+=2*guess.filter((x,j)=>x===actual[j]).length
  }
  assert.deepEqual(earned,g.audit)
  auditStars+=sum(earned)
  ties+=+(top.length>1)
  maxMoves=Math.max(maxMoves,moves)
  for(const i of seats){
   const s=order[i],place=(4+i-first)%4,late=(3+i-g.turn)%4
   position[s]+=sum(result[i].extra)
   for(const id of starts[i]){
    dealt[id]++
    if(top.includes(i))startWins[id]+=1/top.length
   }
   for(const id of new Set(g.rows[i]))if(id!=null){
    present[id]++
    if(top.includes(i))credits[id]+=1/top.length
   }
   audit[s]+=g.audit[i]
   g.rows[i].forEach((id,k)=>{
    if(id!=null){onTeam[id]++;triggered[id]+=+(result[i].extra[k]>0);created[id]+=result[i].extra[k]}
   })
   scores[s]+=result[i].total
   full[s]+=+g.rows[i].every(x=>x!=null)
   finishingScores[late]+=result[i].total
   if(top.includes(i)){wins[s]+=1/top.length;opening[place]+=1/top.length;finish[late]+=1/top.length}
  }
 }
 assert.equal(rallies,played[8]+gifts[8])
 assert.equal(sum(gifts),hits[11])
 assert.equal(sum(attempts),sum(hits)+denied.hand+denied.board)
 console.log(JSON.stringify({n,styles,duration,rounds:fmt(roundCount),wins:pct(wins),score:mean(scores),bonus:mean(position),audit:mean(audit),changed:fmt(changed,100),full:pct(full),opening:pct(opening),tiePct:fmt(ties,100),damage:mean(damage),officers:copies[16],played,gifts,attempts,hits,attacks:mean(attacks),finalOrder:pct(finish),finalScore:mean(finishingScores),denied,events,maxMoves,checks,auditStars,bonusPlays,swaps,gain,rallies}))
 if(styles.every(s=>s==='balanced')){
  console.table(cards.map(({name},id)=>({
   name,played:played[id],onTeam:onTeam[id],triggered:triggered[id],extra:created[id],
   teams:present[id],withCard:present[id]?(100*credits[id]/present[id]).toFixed(1):null,
   dealt:dealt[id],dealWin:dealt[id]?(100*startWins[id]/dealt[id]).toFixed(1):null
  })))
 }
}
for(const group of groups)tournament(group)
