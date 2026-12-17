// Run with node --test lineup-scenarios.mjs. No bots or UI needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {create,play,view} from './lineup.mjs'
import {cards,score,bonuses,protectors,positions,around,layout} from './lineup-cards.mjs'

const [doctor,dj,costco,disney,ref,defender,jockey,inspector,pickleball,dinner,curling,bartender,sheet,pancake,cruise,hiker,officer]=Array.from({length:17},(_,i)=>i)
const blank=()=>Array(6).fill(null)
const counts=ids=>Array.from({length:17},(_,id)=>ids.filter(c=>c===id).length)
const pack=()=>cards.flatMap(c=>Array(5).fill(c.id))
const all=g=>[...g.deck,...g.trash,...g.tray,...g.hands.flat(),...g.rows.flat()].filter(c=>c!==null)
const intact=g=>assert.deepEqual(counts(all(g)),Array(17).fill(5),'five copies of each role')
const pad=a=>Object.assign(blank(),a)

// Set up a reachable decision, with the first element of draws on top.
// Build from a whole pack so tests catch duplicates and lost cards as well.
function setup(hand,{team=[],rival=[],other=[doctor,dj,sheet],trash=[],draws=[hiker],first=0}={}){
 const g=create(()=>.45,first)
 g.hands=[hand,other,[pancake,cruise,ref],[doctor,costco,jockey]].map(h=>h.slice())
 g.rows=[pad(team),pad(rival),blank(),blank()]
 g.trash=trash.slice()
 g.deck=pack()
 for(const id of [...g.hands.flat(),...g.rows.flat(),...g.trash,...draws]){
  if(id===null)continue
  const k=g.deck.indexOf(id)
  assert(k!==-1,'fixture ran out of '+cards[id]?.name)
  g.deck.splice(k,1)
 }
 g.deck.push(...draws.slice().reverse())
 intact(g)
 const it=play(g)
 let step=it.next()
 function pick(type,match=()=>true){
  const q=step.value
  assert.equal(q?.type,type,'expected '+type+' but got '+q?.type)
  const k=q.options.findIndex(match)
  assert.notEqual(k,-1,'missing '+type+' choice: '+JSON.stringify(q.options.slice(0,4)))
  step=it.next(k)
 }
 function place(slot=0,hand=0){
  pick('play',o=>o.hand===hand)
  pick('place',o=>o.slot===slot)
 }
 function next(){
  assert.equal(step.value?.i,1)
  assert.equal(step.value.type,'play')
  intact(g)
 }
 return {g,get q(){return step.value},pick,place,next}
}

test('opening hands contain one from each starter pile and no targeted attacks',()=>{
 for(let k=0;k<30;k++){
  const g=create()
  intact(g)
  for(const h of g.hands){
   assert.equal(h.length,3)
   for(const pile of [[costco,defender,doctor],[ref,jockey,pancake],[cruise,hiker]])
    assert.equal(h.filter(c=>pile.includes(c)).length,1)
  }
 }
})

test('Jockey in the middle with two Refs gets 3 printed + 3 doubled + 3 for neighbors',()=>{
 const row=[ref,jockey,ref,pancake,hiker,cruise]
 assert.deepEqual(bonuses(row),[0,6,0,2,2,0])
 assert.equal(score(row),18)
 row[0]=null
 assert.equal(score(row),15,'one less neighbor and no Ref beside Pancake')
 row[2]=null
 assert.equal(score(row),11,'last Ref boost and one more neighbor lost')
})

test('Cruise doubles vertical neighbors, and never stacks with Ref',()=>{
 assert.deepEqual(bonuses([doctor,pickleball,ref,cruise,cruise,dinner]),[1,3,0,0,0,0])
 assert.deepEqual(bonuses(pad([cruise,cruise])),[0,0,0,0,0,0])
 assert.deepEqual(bonuses(pad([cruise,null,null,cruise])),[2,0,0,2,0,0])
})

test('Hiker scores only strictly higher printed neighbors, excluding diagonals and doubled twos',()=>{
 assert.deepEqual(bonuses([jockey,hiker,pickleball,doctor,dinner,pickleball]),[2,4,0,0,0,0])
 assert.deepEqual(bonuses([cruise,dj,doctor,dinner,hiker,pancake]),[0,0,0,2,0,2])
})

test('Pancake scores each low neighbor, no legacy bonus for adjacent Crew roles',()=>{
 assert.equal(score(pad([doctor,costco,defender])),3)
 assert.deepEqual(bonuses([sheet,pancake,dj,doctor,ref,costco]),[0,6,0,0,0,0])
 assert.deepEqual(bonuses([sheet,pancake,dj,doctor,dinner,costco]),[0,4,0,0,0,0])
})

test('Doctor may take a deep discard or the card he just replaced, then still draws',()=>{
 for(const id of [jockey,cruise]){
  const s=setup([doctor,dj],{trash:[jockey,sheet],team:[cruise]})
  s.place()
  s.pick('recover',o=>o.id===id)
  s.next()
  assert.deepEqual(s.g.hands[0],[dj,id,hiker])
  assert.deepEqual(s.g.trash,[jockey,sheet,cruise].filter(x=>x!==id))
 }
})

test('Doctor with no discards draws twice and keeps the surplus',()=>{
 const s=setup([doctor,dj,jockey],{draws:[sheet,hiker]})
 s.place();s.next()
 assert.deepEqual(s.g.hands[0],[dj,jockey,sheet,hiker])
})

test('Costco draws three extra and exactly one normal card',()=>{
 const s=setup([costco,defender,dj],{draws:[sheet,ref,doctor,hiker]})
 s.place();s.next()
 assert.deepEqual(s.g.hands[0],[defender,dj,sheet,ref,doctor,hiker])
})

test('all six positions are available on empty, partial and full teams',()=>{
 const points=[0,1,2,100,101,102]
 for(const ids of [[],[doctor],[null,ref,null,costco],[ref,dj,costco,hiker,cruise,jockey]]){
  const row=pad(ids)
  assert.deepEqual(layout(row),points)
  const expected=points.map((point,slot)=>({slot,point}))
  assert.deepEqual(positions(row).slice().sort((a,b)=>a.slot-b.slot),expected)
 }
})

test('corners have two neighbors and the two middle slots have three',()=>{
 const r=[ref,jockey,hiker,cruise,defender,pancake]
 for(const [s,near] of [[1,3],[0,2,4],[1,5],[0,4],[1,3,5],[2,4]].entries()){
  assert.deepEqual(around(r,s).slice().sort(),near)
 }
})

test('DJ can move several pieces and blanks without triggering the moved cards',()=>{
 const s=setup([dj,dinner],{team:[costco,doctor,ref]})
 s.place(4)
 assert.equal(s.q.options.length,360)
 const spots=layout(s.g.rows[0]).slice()
 for(const {row} of s.q.options)assert.deepEqual(layout(row),spots)
 const desired=[null,ref,dj,costco,null,doctor]
 s.pick('remix',o=>o.row.every((x,k)=>x===desired[k]))
 s.next()
 assert.deepEqual(s.g.rows[0].slice(),desired)
 assert.deepEqual(layout(s.g.rows[0]),spots)
 assert.deepEqual(s.g.hands[0],[dinner,hiker])
})

test('pitch board with the revised Jockey scores 22, then 14 after Costco replaces Ref',()=>{
 const row=[pickleball,ref,curling,doctor,jockey,defender]
 assert.deepEqual(bonuses(row),[3,0,2,0,6,0])
 assert.equal(score(row),22)
 const s=setup([costco],{team:row})
 s.place(1);s.next()
 assert.equal(score(s.g.rows[0]),14)
 assert.deepEqual(s.g.trash,[ref])
 assert.deepEqual(bonuses(s.g.rows[0]),[0,0,0,0,3,0])
})

test('Disney grants an optional second play, with power, but never a third',()=>{
 for(const extra of [disney,costco,null]){
  const s=setup([disney,extra??costco,dinner])
  s.place()
  assert.equal(s.q.extra,true)
  if(extra===null)s.pick('play',o=>o.pass)
  else {
   s.pick('play',o=>o.id===extra)
   s.pick('place',o=>o.point===100)
  }
  s.next()
  assert.equal(s.g.rows[0][3],extra)
  assert.equal(s.g.hands[0].length,extra===null?3:extra===costco?5:2)
 }
})

test('Inspector sees all cards and takes one, without Defender intervention or public disclosure',()=>{
 const s=setup([inspector],{other:[defender,defender,dj]})
 s.place()
 s.pick('rival',o=>o.target===1)
 assert.deepEqual(s.q.options.map(o=>o.id),[defender,defender,dj])
 s.pick('inspect',o=>o.k===2)
 s.next()
 assert.deepEqual(s.g.hands[0],[dj,hiker])
 assert.deepEqual(s.g.hands[1],[defender,defender])
 assert(!JSON.stringify(s.g.log).includes('DJ Des'))
})

test('Dinner requests a specific name, takes only one copy on a hit and none on a miss',()=>{
 for(const wanted of [defender,dj]){
  const s=setup([dinner],{other:[defender,defender]})
  s.place();s.pick('rival',o=>o.target===1)
  assert.equal(new Set(s.q.options.map(o=>o.id)).size,17)
  s.pick('request',o=>o.id===wanted)
  s.next()
  assert.deepEqual(s.g.hands[1],wanted===defender?[defender]:[defender,defender])
  assert.deepEqual(s.g.hands[0],wanted===defender?[defender,hiker]:[hiker])
 }
})

test('Inspector skips empty hands, and an empty seat draws one before playing',()=>{
 const s=setup([inspector],{other:[],draws:[hiker,doctor]})
 s.place()
 assert(!s.q.options.some(o=>o.target===1))
 s.pick('rival',o=>o.target===2)
 s.pick('inspect')
 s.next()
 assert.deepEqual(s.g.hands[1],[doctor])
})

test('Audit hides hand counts and waits for all three guesses before awarding permanent stars',()=>{
 const s=setup([sheet])
 const before=view(s.g,0).players
 s.g.hands[1].push(s.g.deck.pop())
 assert.deepEqual(view(s.g,0).players,before)
 s.place()
 for(const [j,n] of [[1,4],[2,0],[3,3]]){
  assert.equal(s.q.target,j)
  assert.equal(s.g.audit[0],0)
  assert(!s.g.log.some(e=>e.audit))
  s.pick('guess',o=>o.n===n)
 }
 s.next()
 assert.deepEqual(s.g.log.find(e=>e.audit).audit,{rivals:[1,2,3],guess:[4,0,3],actual:[4,3,3]})
 assert.equal(s.g.audit[0],4)
 s.g.rows[0][0]=null
 const me=view(s.g,0).players[0]
 assert.equal(me.audit,4)
 assert.equal(parseInt(me.score),4)
})

test('only orthogonal Defenders can block, never the targeted Defender itself',()=>{
 assert.deepEqual(protectors([defender,defender,defender,defender,defender,defender],1).sort(),[0,2,4])
 assert.deepEqual(protectors([defender,doctor,null,null,defender,defender],0),[])
})

function rally(s,winner){
 s.pick('rival',o=>o.target===1)
 for(const [a,b] of [['Rock','Rock'],['Rock','Scissors'],['Paper','Rock']]){
  const log=JSON.stringify(s.g.log)
  const first=s.q.i
  s.pick('rps',o=>o.throw===(first===winner?a:b))
  assert.notEqual(s.q.i,first)
  assert.equal(JSON.stringify(s.g.log),log,'first throw must stay secret')
  s.pick('rps',o=>o.throw===(first===winner?b:a))
 }
}

for(const c of [pickleball,curling,bartender,officer]){
 for(const block of ['pass','board','hand']){
  test(cards[c].name+' · '+block,()=>{
   const s=setup([c,costco],{rival:[defender,jockey,null,null,defender],other:[defender,doctor],draws:[hiker,ref,dj,dinner]})
   s.place()
   if(c===pickleball)rally(s,0)
   if(c===bartender)s.pick('gift',o=>o.id===costco)
   s.pick('target',o=>o.target===1&&o.slot===1)
   assert.equal(s.q.i,1)
   assert.deepEqual(s.q.options.filter(o=>o.block==='board').map(o=>o.slot).sort(),[0,4])
   s.pick('block',o=>o.block===block&&(block!=='board'||o.slot===4))
   s.next()
   const steal=c===pickleball||c===officer
   const through=block==='pass'
   assert.equal(s.g.rows[1][1],through?(c===bartender?costco:null):jockey)
   assert.equal(s.g.rows[1][4],block==='board'?null:defender)
   const delivered=through&&c===bartender
   assert.deepEqual(s.g.hands[1],delivered?[defender,doctor,hiker,ref,dj]:block==='hand'?[doctor]:[defender,doctor])
   if(c===bartender)assert.equal(s.g.log.filter(e=>e.i===1&&e.delta===3).length,+delivered)
   assert.deepEqual(s.g.trash,through?(steal?[]:[jockey]):[defender])
   assert.deepEqual(s.g.hands[0],delivered?[dinner]:
    through&&steal?[costco,jockey,hiker]:[costco,hiker])
  })
 }
}

function deliver(gift,other=[ref,hiker],hand=[]){
 const s=setup([bartender,gift,...hand],{rival:[jockey],other})
 s.place()
 s.pick('gift',o=>o.id===gift)
 s.pick('target',o=>o.target===1)
 assert.equal(s.g.rows[1][0],gift)
 assert.deepEqual(s.g.trash,[jockey])
 return s
}
function recipient(s,seat=1){
 assert.equal(s.g.turn,0)
 assert.equal(s.q.i,seat)
 assert.equal(s.q.giftOrigin,seat)
 intact(s.g)
}

test('gifted Doctor lets the recipient recover the displaced card immediately',()=>{
 const s=deliver(doctor)
 recipient(s)
 s.pick('recover',o=>o.id===jockey)
 s.next()
 assert.deepEqual(s.g.hands[1],[ref,hiker,jockey])
 assert.deepEqual(s.g.trash,[])
 assert.deepEqual(s.g.hands[0],[hiker])
})

test('gifted DJ gives the recipient control of all spots including blanks',()=>{
 const s=deliver(dj)
 recipient(s)
 assert.equal(s.q.options.length,6)
 s.pick('remix',o=>o.row[5]===dj)
 s.next()
 assert.deepEqual(s.g.rows[1].slice(),[null,null,null,null,null,dj])
})

test('nested Bartender can return a gift to the active player',()=>{
 const s=deliver(bartender,[doctor,ref])
 recipient(s)
 s.pick('gift',o=>o.id===doctor)
 recipient(s)
 s.pick('target',o=>o.target===0)
 recipient(s,0)
 assert.deepEqual(s.g.trash,[jockey,bartender])
 s.pick('recover',o=>o.id===bartender)
 s.next()
 assert.deepEqual(s.g.hands[0],[bartender,hiker])
 assert.deepEqual(s.g.hands[1],[ref])
 assert.equal(s.g.rows[0][0],doctor)
 assert.equal(s.g.rows[1][0],bartender)
})

test('gifted Disney allows one optional play without an extra draw or Disney chain',()=>{
 for(const extra of [null,disney,doctor]){
  const s=deliver(disney,[extra??hiker,ref])
  recipient(s)
  assert.equal(s.q.extra,true)
  if(extra===null)s.pick('play',o=>o.pass)
  else{
   s.pick('play',o=>o.id===extra)
   recipient(s)
   s.pick('place',o=>o.slot===3)
   if(extra===doctor){
    recipient(s)
    s.pick('recover',o=>o.id===jockey)
   }
  }
  s.next()
  assert.deepEqual(s.g.hands[1],extra===null?[hiker,ref]:extra===doctor?[ref,jockey]:[ref])
  assert.deepEqual(s.g.hands[0],[hiker])
 }
})

test('gifted Disney cannot draw from an empty hand before the next regular turn',()=>{
 const s=setup([bartender,disney],{rival:[jockey],other:[],draws:[hiker,dj,doctor]})
 s.place()
 s.pick('gift')
 s.pick('target')
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker])
 assert.deepEqual(s.g.hands[1],[dj])
})

test('gifted Officer can detain the original Bartender before the giver draws',()=>{
 const s=deliver(officer)
 recipient(s)
 s.pick('target',o=>o.target===0)
 s.next()
 assert.equal(s.g.rows[0][0],null)
 assert.deepEqual(s.g.hands[1],[ref,hiker,bartender])
 assert.deepEqual(s.g.hands[0],[hiker])
})

test('nested gifts may be blocked without firing or discarding the retained gift',()=>{
 const s=deliver(bartender,[costco,ref],[defender])
 recipient(s)
 s.pick('gift',o=>o.id===costco)
 recipient(s)
 s.pick('target',o=>o.target===0)
 assert.equal(s.q.i,0)
 assert.equal(s.q.giftOrigin,1)
 assert.equal(s.q.attacker,1)
 s.pick('block',o=>o.block==='hand')
 s.next()
 assert.deepEqual(s.g.hands[1],[costco,ref])
 assert.deepEqual(s.g.hands[0],[hiker])
 assert.deepEqual(s.g.trash,[jockey,defender])
 const delivered=s.g.log.filter(e=>e.gift!=null)
 assert.equal(delivered.length,1)
 assert.equal(delivered[0].gift,bartender)
 assert.equal(delivered[0].removed,jockey)
 assert.equal(delivered[0].target,1)
})

test('gifted Inspector gives the whole private hand to the recipient for selection',()=>{
 const s=deliver(inspector,[ref],[doctor,defender,dj])
 recipient(s)
 s.pick('rival',o=>o.target===0)
 recipient(s)
 assert.deepEqual(s.q.options.map(o=>o.id),[doctor,defender,dj])
 s.pick('inspect',o=>o.id===dj)
 s.next()
 assert.deepEqual(s.g.hands[1],[ref,dj])
 assert.deepEqual(s.g.hands[0],[doctor,defender,hiker])
 assert(!JSON.stringify(s.g.log).includes('DJ Des'))
})

test('gifted Spreadsheet awards permanent stars to the recipient',()=>{
 const s=deliver(sheet)
 for(const n of [0,3,3]){
  recipient(s)
  s.pick('guess',o=>o.n===n)
 }
 s.next()
 assert.deepEqual(s.g.audit,[0,6,0,0])
 assert.equal(s.g.log.find(e=>e.audit).i,1)
})

test('losing the rally puts the challenger’s own Pickleball at risk',()=>{
 const s=setup([pickleball])
 s.place()
 rally(s,1)
 assert.equal(s.q.i,1)
 assert(s.q.options.every(o=>o.target===0))
 s.pick('target',o=>o.id===pickleball)
 s.next()
 assert.equal(s.g.rows[0][0],null)
 assert.equal(s.g.hands[1].at(-1),pickleball)
})

test('empty targets and missing gifts never force a choice with no options',()=>{
 for(const [id,hand,rival] of [[officer,[],[]],[curling,[],[]],[bartender,[doctor],[]],[bartender,[],[jockey]]]){
  const s=setup([id,...hand],{rival})
  s.place()
  s.next()
  assert.deepEqual(s.g.hands[0],[...hand,hiker])
 }
})

test('Costco recycles discards mid-draw and stops when nothing remains',()=>{
 const s=setup([costco],{trash:[dj,disney],draws:[doctor]})
 s.g.hands[2].push(...s.g.deck.splice(0,s.g.deck.length-1))
 s.place();s.next()
 assert.deepEqual(s.g.hands[0].slice().sort((a,b)=>a-b),[doctor,dj,disney])
 assert.equal(s.g.deck.length,0)
 assert.equal(s.g.trash.length,0)
})

test('a Rally won against an empty team cannot steal from a different seat',()=>{
 const s=setup([pickleball],{rival:[]})
 s.g.rows[2][0]=s.g.hands[2].pop()
 s.place()
 rally(s,0)
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker])
 assert.equal(s.g.rows[2][0],ref)
})

test('finishing the final empty slot gives all seats their turn, with banked audits breaking or sharing ties',()=>{
 for(const leaders of [[2],[0,3]]){
  const g=create(()=>.5)
  const base=[doctor,dj,costco,disney,defender]
  g.rows=[pad(base),...Array.from({length:3},()=>[...base,hiker])]
  g.hands=[[hiker],[doctor],[dj],[defender]]
  g.deck=pack()
  for(const id of [...g.rows.flat(),...g.hands.flat()].filter(x=>x!==null))g.deck.splice(g.deck.indexOf(id),1)
  intact(g)
  for(const i of leaders)g.audit[i]=2
  const it=play(g)
  let step=it.next()
  for(const [i,slot] of [5,0,1,4].entries()){
   assert.equal(step.value.i,i)
   assert.equal(step.value.type,'play')
   step=it.next(0)
   assert.equal(step.value.type,'place')
   step=it.next(step.value.options.findIndex(o=>o.slot===slot&&(i!==0||o.point===102)))
   if(i===1){
    assert.equal(step.value.type,'recover')
    step=it.next(0)
   }
   if(i===2){
    assert.equal(step.value.type,'remix')
    step=it.next(step.value.options.findIndex(o=>o.pass))
   }
  }
  assert(step.done)
  assert.deepEqual(g.winners,leaders)
  intact(g)
 }
})

test('repeated replacements cannot extend play beyond nine complete rounds',()=>{
 const g=create(()=>.25,3)
 // A controlled run of ordinary placements. Always replace the same slot.
 const plain=[ref,jockey,pancake,defender,cruise,hiker]
 const cardsForPlay=plain.flatMap(id=>Array(5).fill(id))
 g.hands=Array.from({length:4},()=>[cardsForPlay.pop()])
 g.deck=cardsForPlay
 g.trash=[]
 const it=play(g)
 let step=it.next()
 const turns=[0,0,0,0]
 while(!step.done){
  const q=step.value
  assert.equal(q.type,'play')
  turns[q.i]++
  assert(g.round<=9)
  step=it.next(0)
  assert.equal(step.value.type,'place')
  step=it.next(step.value.options.findIndex(o=>o.point===0))
 }
 assert.deepEqual(turns,[9,9,9,9])
 assert.equal(g.round,9)
 assert(g.winners.length)
})

test('Officer takes a rival Des into hand without a Rally or triggering his power',()=>{
 const s=setup([officer],{team:[pancake],rival:[costco,null,null,null,defender]})
 s.place(1)
 assert.equal(cards[officer].name,'Officer Des')
 assert.equal(cards[officer].power,'Detain')
 assert.equal(cards[officer].stars,0)
 assert.equal(score(s.g.rows[0]),3,'Officer qualifies for Breakfast Stack')
 s.pick('target',o=>o.target===1&&o.slot===0)
 s.next()
 assert.equal(s.g.rows[1][0],null)
 assert.deepEqual(s.g.hands[0],[costco,hiker])
 assert.deepEqual(s.g.trash,[])
})
