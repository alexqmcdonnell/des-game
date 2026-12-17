// Run with node --test lineup-scenarios.mjs. No bots or UI needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {create,play,view} from './lineup.mjs?v=20'
import {cards,score,localScore,bonuses,blockSpots,positions,legalSpots,around,layout} from './lineup-cards.mjs?v=20'

const [doctor,dj,costco,disney,ref,defender,jockey,inspector,pickleball,dinner,curling,bartender,sheet,pancake,cruise,hiker]=cards.map(c=>c.id)
const blank=()=>Array(6).fill(null)
const counts=ids=>cards.map(({id})=>ids.filter(c=>c===id).length)
const copies=[4,5,4,4,5,5,5,4,5,4,4,5,3,5,5,5]
const pack=()=>cards.flatMap(c=>Array(copies[c.id]).fill(c.id))
const all=g=>[...g.deck,...g.trash,...g.tray,...g.hands.flat(),...g.rows.flat()].filter(c=>c!==null)
const intact=g=>assert.deepEqual(counts(all(g)),copies,'all 72 cards accounted for')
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

test('starter piles have 13, 15 and 10 cards before dealing',()=>{
 const piles=[[costco,defender,doctor],[ref,jockey,pancake],[cruise,hiker]]
 assert.deepEqual(piles.map(ids=>ids.reduce((n,id)=>n+cards[id].count,0)),[13,15,10])
 const g=create(()=>.5)
 assert.deepEqual(piles.map(ids=>g.deck.filter(id=>ids.includes(id)).length),[9,11,6])
 intact(g)
})

test('opening hands contain one from each starter pile and no targeted attacks',()=>{
 for(let k=0;k<30;k++){
  const g=create()
  assert.equal(all(g).length,72)
  assert.equal(g.deck.length,60)
  intact(g)
  for(const h of g.hands){
   assert.equal(h.length,3)
   for(const pile of [[costco,defender,doctor],[ref,jockey,pancake],[cruise,hiker]])
    assert.equal(h.filter(c=>pile.includes(c)).length,1)
  }
 }
})

test('all 720 scoring orders give 18 stars',()=>{
 const row=Object.freeze([ref,jockey,curling,pancake,cruise,hiker])
 const expected=[1,8,2,3,2,2]
 let orders=0
 function visit(order,remaining){
  if(remaining.length){
   for(const s of remaining)visit([...order,s],remaining.filter(k=>k!==s))
   return
  }
  let total=0
  for(const s of order){
   const stars=localScore(row,s)
   assert.equal(stars,expected[s])
   total+=stars
  }
  assert.equal(total,18)
  orders++
 }
 visit([],[0,1,2,3,4,5])
 assert.equal(orders,720)
 assert.equal(score(row),18)
 const g=create(()=>.5)
 g.rows[0]=row
 assert.equal(parseInt(view(g,0).players[0].score),18)
 assert.equal(score(row),18)
})

test('Pancake counts a doubled one and Hiker ignores a boosted Jockey',()=>{
 const row=[doctor,pancake,hiker,cruise,ref,jockey]
 assert.deepEqual(row.map((_,i)=>localScore(row,i)),[2,5,2,2,1,6])
 assert.equal(score(row),18)
})

test('opposing Cruises double once each and empty spots contribute zero',()=>{
 const row=[cruise,null,null,cruise,null,null]
 assert.deepEqual(row.map((_,i)=>localScore(row,i)),[4,0,0,4,0,0])
 assert.equal(score(row),8)
})

test('Jockey with two Refs gets one printed plus three neighbors before a single double',()=>{
 const row=[ref,jockey,ref,pancake,hiker,cruise]
 assert.deepEqual(bonuses(row),[0,7,1,2,0,0])
 assert.equal(score(row),18)
 row[0]=null
 assert.equal(score(row),13,'one less neighbor and no Ref beside Pancake')
 row[2]=null
 assert.equal(score(row),7,'last Ref boost and one more neighbor lost')
})

test('Cruise doubles the whole local bonus on Pancake and Hiker',()=>{
 const row=[defender,pancake,doctor,hiker,cruise,curling]
 assert.equal(localScore(row,1),10,'Pancake doubles one printed plus four from Defender and Doctor')
 const uphill=[cruise,pancake,doctor,hiker,dinner,defender]
 assert.equal(localScore(uphill,3),8,'Hiker doubles two printed plus two from Dinner')
})

test('Cruise doubles vertical neighbors, and never stacks with Ref',()=>{
 assert.deepEqual(bonuses([doctor,pickleball,ref,cruise,cruise,dinner]),[1,3,0,0,0,0])
 assert.deepEqual(bonuses(pad([cruise,cruise])),[0,0,0,0,0,0])
 assert.deepEqual(bonuses(pad([cruise,null,null,cruise])),[2,0,0,2,0,0])
})

test('Hiker scores only strictly higher printed neighbors, excluding diagonals and doubled twos',()=>{
 assert.deepEqual(bonuses([jockey,hiker,pickleball,doctor,dinner,pickleball]),[2,4,0,0,0,0])
 assert.deepEqual(bonuses([cruise,dj,doctor,curling,hiker,pancake]),[0,0,0,2,0,2])
})

test('Pancake scores each low neighbor, no legacy bonus for adjacent Crew roles',()=>{
 assert.equal(score(pad([doctor,costco,defender])),2)
 assert.deepEqual(bonuses([sheet,pancake,disney,doctor,ref,costco]),[0,6,0,0,0,0])
 assert.deepEqual(bonuses([sheet,pancake,disney,doctor,dinner,costco]),[0,4,0,0,0,0])
})

test('Doctor may take a deep discard or the card he just replaced, then still draws',()=>{
 for(const id of [jockey,cruise]){
  const s=setup([doctor,dj],{trash:[jockey,sheet],team:[cruise,costco,hiker,dinner,inspector,pancake]})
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

test('the board always shows six spots but only a full team can replace a teammate',()=>{
 const points=[0,1,2,100,101,102]
 for(const ids of [[],[doctor],[null,ref,null,costco],[ref,dj,costco,hiker,cruise,jockey]]){
  const row=pad(ids)
  assert.deepEqual(layout(row),points)
  const expected=points.map((point,slot)=>({slot,point}))
  assert.deepEqual(positions(row).slice().sort((a,b)=>a.slot-b.slot),expected)
  const legal=expected.filter(o=>row[o.slot]===null||!row.includes(null))
  assert.deepEqual(legalSpots(row).slice().sort((a,b)=>a.slot-b.slot),legal)
  const s=setup([dinner],{team:row})
  s.pick('play')
  assert.deepEqual(s.q.options.map(o=>o.slot).sort(),legal.map(o=>o.slot))
 }
})

test('a regular turn cannot pass while even one spot is empty',()=>{
 for(const team of [[],[ref,jockey,curling,pancake,cruise]]){
  const s=setup([doctor],{team})
  assert.equal(s.q.type,'play')
  assert(!s.q.options.some(o=>o.pass))
 }
})

test('passing with a full team keeps every card and draws exactly once',()=>{
 const team=[ref,jockey,curling,pancake,cruise,hiker]
 const s=setup([costco,doctor],{team,trash:[sheet],draws:[dj,dinner]})
 const deckSize=s.g.deck.length
 assert.equal(s.q.options.length,3)
 assert.equal(s.q.options.at(-1).label,'Pass')
 assert.equal(s.q.options.at(-1).pass,true)
 s.pick('play',o=>o.pass)
 s.next()
 assert.deepEqual(s.g.rows[0].slice(),team)
 assert.deepEqual(s.g.trash,[sheet])
 assert.deepEqual(s.g.hands[0],[costco,doctor,dj])
 assert.equal(s.g.deck.length,deckSize-1)
 assert.equal(s.g.deck.at(-1),dinner)
 assert.equal(s.g.log.filter(e=>e.i===0&&e.msg.startsWith('passed')).length,1)
})

test('filling the team with Disney offers only the FastPass skip',()=>{
 const s=setup([disney,costco],{team:[ref,jockey,curling,pancake,cruise]})
 s.place(5)
 assert(s.q.extra)
 assert.deepEqual(s.q.options.filter(o=>o.pass).map(o=>o.label),['Skip extra play'])
 s.pick('play',o=>o.pass)
 s.next()
 assert.deepEqual(s.g.hands[0],[costco,hiker])
 assert(!s.g.log.some(e=>e.msg.startsWith('passed')))
})

test('passing on the final draw starts closing and the next player must fill a spot',()=>{
 const s=setup([doctor],{team:[ref,jockey,curling,pancake,cruise,hiker]})
 s.g.hands[2].push(...s.g.deck.splice(0,s.g.deck.length-1))
 s.pick('play',o=>o.pass)
 s.next()
 assert(s.g.closing&&s.q.closing)
 assert.deepEqual(s.g.hands[0],[doctor,hiker])
 assert(!s.q.options.some(o=>o.pass))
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

test('pitch board with the revised Jockey scores 20, then 11 after Costco replaces Ref',()=>{
 const row=[pickleball,ref,curling,doctor,jockey,defender]
 assert.deepEqual(bonuses(row),[3,0,2,0,7,0])
 assert.equal(score(row),20)
 const s=setup([costco],{team:row})
 s.place(1);s.next()
 assert.equal(score(s.g.rows[0]),11)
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
   assert(!s.q.options.some(o=>o.slot===0))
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
  assert.equal(new Set(s.q.options.map(o=>o.id)).size,cards.length)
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

test('Audit hides hand counts and waits for all three guesses and awards nothing for two hits',()=>{
 const s=setup([sheet],{rival:[doctor]})
 const before=view(s.g,0).players
 s.g.hands[1].push(s.g.deck.pop())
 assert.deepEqual(view(s.g,0).players,before)
 s.place()
 for(const [j,n] of [[1,4],[2,0],[3,3]]){
  assert.equal(s.q.target,j)
  assert.equal(s.q.options.at(-1).n,pack().length)
  assert(!("audit" in s.g))
  assert(!s.g.log.some(e=>e.audit))
  s.pick('guess',o=>o.n===n)
 }
 s.next()
 assert.deepEqual(s.g.log.find(e=>e.audit).audit,{rivals:[1,2,3],guess:[4,0,3],actual:[4,3,3]})
 assert.equal(s.g.rows[1][0],doctor)
 const me=view(s.g,0).players[0]
 assert(!('audit' in me))
 assert.equal(parseInt(me.score),1)
})

test('perfect Audit chooses any rival teammate, stealing without activating its power',()=>{
 const s=setup([sheet],{rival:[jockey],other:[]})
 s.g.handLimit=6
 s.g.rows[3][4]=s.g.deck.splice(s.g.deck.indexOf(costco),1)[0]
 s.place()
 for(const n of [0,3,3]){
  assert.deepEqual(s.q.options.map(o=>o.n),[0,1,2,3,4,5,6])
  s.pick('guess',o=>o.n===n)
 }
 assert.equal(s.q.c,sheet)
 assert.deepEqual(s.q.options.map(o=>o.target),[1,3])
 assert.deepEqual(s.g.log[0].audit,{rivals:[1,2,3],guess:[0,3,3],actual:[0,3,3]})
 s.pick('target',o=>o.target===3)
 s.next()
 assert.deepEqual(s.g.hands[0],[costco,hiker])
 assert.equal(s.g.rows[3][4],null)
 assert.equal(s.g.rows[1][0],jockey)
})

test('perfect Audit on an empty table has no target',()=>{
 const s=setup([sheet])
 s.place()
 for(let j=0;j<3;j++)s.pick('guess',o=>o.n===3)
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker])
})

test('a block must share an edge and may only replace a neighbor on a full team',()=>{
 assert.deepEqual(blockSpots(pad([null,jockey]),1).slice().sort(),[0,2,4])
 assert.deepEqual(blockSpots(pad([ref,jockey,null,null,pancake]),1),[2])
 assert.deepEqual(blockSpots([ref,jockey,hiker,null,pancake,null],1),[])
 assert.deepEqual(blockSpots([ref,jockey,hiker,doctor,pancake,dj],1).slice().sort(),[0,2,4])
})

test('a Defender stays in hand when the only open spaces are not beside the target',()=>{
 const s=setup([curling],{rival:[ref,jockey,hiker,null,pancake],other:[defender,doctor]})
 s.place()
 s.pick('target',o=>o.slot===1)
 s.next()
 assert.deepEqual(s.g.hands[1],[defender,doctor])
 assert.deepEqual(s.g.trash,[jockey])
 assert.equal(s.g.rows[1][1],null)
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

test('duplicate Bartenders, gifts and targets keep their exact positions without score hints',()=>{
 const s=setup([bartender,costco,bartender,costco],{rival:[jockey,jockey],other:[defender,ref]})
 function noForecast(){
  for(const {label,desc} of s.q.options)assert.doesNotMatch([label,desc].join(' '),/★|[+−-]\d|\d+ stars?/i)
 }
 s.pick('play',o=>o.hand===2)
 assert.equal(s.q.hand,2)
 noForecast()
 s.pick('place',o=>o.slot===4)
 const played=s.g.log.find(e=>e.msg.startsWith('played '))
 assert.deepEqual([played.hand,played.slot],[2,4])
 s.pick('gift',o=>o.hand===2)
 noForecast()
 s.pick('target',o=>o.slot===1)
 noForecast()
 s.pick('block',o=>o.block==='pass')
 s.next()
 const given=s.g.log.find(e=>e.gift===costco)
 assert.deepEqual([given.hand,given.slot,given.target],[2,1,1])
 assert.deepEqual(s.g.rows[1].slice(0,2),[jockey,costco])
})

test('discard and theft logs identify the chosen copy of a duplicate teammate',()=>{
 for(const id of [curling,pickleball]){
  const s=setup([id],{rival:[doctor,null,null,doctor]})
  s.place()
  if(id===pickleball)rally(s,0)
  s.pick('target',o=>o.slot===3)
  s.next()
  const result=s.g.log.find(e=>e.target===1)
  assert.equal(result.slot,3)
  assert.equal(s.g.rows[1][0],doctor)
  assert.equal(s.g.rows[1][3],null)
 }
})

for(const c of [pickleball,curling,bartender,sheet]){
 for(const action of ['pass','fill','replace']){
  test(cards[c].name+' · Defender '+action,()=>{
   const through=action==='pass',full=action==='replace'
   const rival=full?[ref,jockey,dj,hiker,doctor,dinner]:[ref,jockey]
   const s=setup([c,costco],{rival,other:[defender,doctor]})
   s.place()
   if(c===pickleball)rally(s,0)
   if(c===sheet)for(const n of [2,3,3])s.pick('guess',o=>o.n===n)
   if(c===bartender)s.pick('gift',o=>o.id===costco)
   s.pick('target',o=>o.target===1&&o.slot===1)
   assert.equal(s.q.i,1)
   const placements=s.q.options.filter(o=>o.block==='place').map(o=>o.slot).sort()
   assert.deepEqual(placements,full?[0,2,4]:[2,4])
   s.pick('block',o=>through?o.block==='pass':o.block==='place'&&o.slot===4)
   s.next()
   const steal=c===pickleball||c===sheet
   assert.equal(s.g.rows[1][1],through?(c===bartender?costco:null):jockey)
   assert.equal(s.g.rows[1][4],through?null:defender)
   const delivered=through&&c===bartender
   assert.deepEqual(s.g.hands[1],through?[defender,doctor]:[doctor])
   assert.deepEqual(s.g.trash,through?(steal?[]:[jockey]):full?[doctor]:[])
   assert.deepEqual(s.g.hands[0],delivered?[hiker]:
    through&&steal?[costco,jockey,hiker]:[costco,hiker])
   const blocks=s.g.log.filter(e=>e.blocked!=null)
   assert.equal(blocks.length,+!through)
   if(!through){
    const {i,card,blocked,slot,old,targetSlot,delta}=blocks[0]
    assert.deepEqual([i,card.id,blocked,slot,old,targetSlot,delta],[1,defender,c,4,full?doctor:null,1,-1])
    assert.equal(localScore(s.g.rows[1],4),0)
   }
  })
 }
}

for(const {id:gift,name} of cards){
 test('Bartender transfers '+name+' without firing a play power',()=>{
  const s=setup([bartender,gift,doctor],{rival:[jockey],other:[ref,hiker]})
  s.place()
  s.pick('gift',o=>o.id===gift)
  s.pick('target',o=>o.target===1)
  s.next()
  assert(!s.q.extra)
  assert.equal(s.g.rows[1][0],gift)
  assert.deepEqual(s.g.trash,[jockey])
  assert.deepEqual(s.g.hands[1],[ref,hiker])
  assert.deepEqual(s.g.hands[0],[doctor,hiker])
  assert(!s.g.log.some(e=>e.audit))
  const deliveries=s.g.log.filter(e=>e.gift!=null)
  assert.equal(deliveries.length,1)
  assert.equal(deliveries[0].gift,gift)
  assert.equal(deliveries[0].target,1)
  assert.equal(deliveries[0].removed,jockey)
 })
}

test('a transferred Pickleball gets Ref’s double without starting a Rally',()=>{
 const s=setup([bartender,pickleball],{rival:[ref,jockey]})
 s.place()
 s.pick('gift')
 s.pick('target',o=>o.slot===1)
 s.next()
 assert.equal(localScore(s.g.rows[1],1),6)
})

for(const source of ['gift','block','normal play']){
 test('a Defender on the team cannot block a later attack after '+source,()=>{
  const gift=source==='gift',block=source==='block'
  const s=setup(gift?[bartender,defender]:[curling],{
   rival:gift||!block?[doctor,jockey]:[null,jockey],other:gift?[hiker]:[defender,hiker]
  })
  s.g.hands[2].push(s.g.deck.splice(s.g.deck.indexOf(curling),1)[0])
  s.place()
  if(gift)s.pick('gift')
  s.pick('target',o=>o.slot===(block?1:0))
  if(block)s.pick('block',o=>o.block==='place'&&o.slot===0)
  else if(!gift)s.pick('block',o=>o.block==='pass')
  s.next()
  s.place(gift||block?2:0)
  assert.equal(s.g.rows[1][0],defender)
  s.pick('play',o=>o.id===curling)
  s.pick('place')
  s.pick('target',o=>o.target===1&&o.slot===1)
  assert.equal(s.q.i,3)
  assert.equal(s.g.rows[1][0],defender)
  assert.equal(s.g.rows[1][1],null)
  assert.deepEqual(s.g.trash,block?[jockey]:[doctor,jockey])
  intact(s.g)
 })
}

test('FastPass activates Bartender from hand but the transferred Costco does not draw',()=>{
 const s=setup([disney,bartender,costco],{rival:[jockey],other:[ref,hiker]})
 s.place()
 assert(s.q.extra)
 s.place(1)
 s.pick('gift')
 s.pick('target')
 s.next()
 assert.equal(s.g.rows[1][0],costco)
 assert.deepEqual(s.g.hands[0],[hiker])
 assert.deepEqual(s.g.hands[1],[ref,hiker])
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
 for(const [id,hand,rival] of [[curling,[],[]],[bartender,[doctor],[]],[bartender,[],[jockey]]]){
  const s=setup([id,...hand],{rival})
  s.place()
  s.next()
  assert.deepEqual(s.g.hands[0],[...hand,hiker])
 }
})

test('Costco draws short without recycling and the next player begins scoring-only play',()=>{
 const s=setup([costco],{trash:[dj,disney],draws:[doctor]})
 s.g.hands[2].push(...s.g.deck.splice(0,s.g.deck.length-1))
 s.place();s.next()
 assert.deepEqual(s.g.hands[0],[doctor])
 assert.equal(s.g.deck.length,0)
 assert.deepEqual(s.g.trash,[dj,disney])
 assert(s.g.closing&&s.q.closing)
 s.place()
 assert.equal(s.q.i,2)
 assert.deepEqual(s.g.hands[1],[dj,sheet])
 assert.deepEqual(s.g.trash,[dj,disney])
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

// Complete the other teams using cards from the bottom, preserving the next draws.
function fillRivals(g){
 for(const row of g.rows.slice(1))for(let k=0;k<6;k++)if(row[k]===null)row[k]=g.deck.shift()
 intact(g)
}
test('the final team finishes immediately after its normal draw, including shared victories',()=>{
 for(const leaders of [[2],[0,3]]){
  const base=[doctor,dj,costco,disney,defender]
  const g=create(()=>.5)
  g.rows=[pad(base),...Array.from({length:3},()=>[...base,hiker])]
  for(const i of leaders)g.rows[i][2]=dinner
  g.hands=[[hiker],[inspector],[dj],[defender]]
  g.deck=pack()
  for(const id of [...g.rows.flat(),...g.hands.flat()].filter(x=>x!==null))g.deck.splice(g.deck.indexOf(id),1)
  intact(g)
  const it=play(g),draw=g.deck.at(-1)
  assert.equal(it.next().value.i,0)
  assert.deepEqual(it.next(0).value.options.map(o=>o.slot),[5])
  assert(it.next(0).done)
  assert.deepEqual(g.hands[0],[draw])
  assert.equal(g.turn,0)
  assert.deepEqual(g.winners,leaders)
  intact(g)
 }
})

test('the last spot still resolves Curling and a hand block can end the game',()=>{
 for(const block of ['pass','place']){
  const s=setup([curling],{team:[sheet,pancake,dinner,hiker,costco],rival:[jockey,defender],other:[defender,dj]})
  fillRivals(s.g)
  s.place(5)
  assert.equal(s.q.type,'target')
  s.pick('target',o=>o.target===1&&o.slot===0)
  assert.deepEqual(s.g.winners,[])
  s.pick('block',o=>o.block===block)
  assert.deepEqual(s.g.hands[0],[hiker])
  if(block==='place'){
   assert(!s.q)
   assert(s.g.winners.length)
  }else{
   s.next()
   assert.deepEqual(s.g.winners,[])
   s.pick('play')
   assert.deepEqual(s.q.options.map(o=>o.slot),[0])
  }
  intact(s.g)
 }
})

test('Defender can fill the final gap off-turn and ends the game after the attacker draws',()=>{
 const s=setup([curling],{team:[sheet,pancake,dinner,hiker,costco],rival:[jockey,dj],other:[defender,doctor]})
 fillRivals(s.g)
 s.g.hands[2].push(s.g.rows[1][1])
 s.g.rows[1][1]=null
 s.place(5)
 s.pick('target',o=>o.target===1&&o.slot===0)
 s.pick('block',o=>o.block==='place'&&o.slot===1)
 assert(!s.q)
 assert(s.g.winners.length)
 assert.equal(s.g.turn,0)
 assert.equal(s.g.rows[1][0],jockey)
 assert.equal(s.g.rows[1][1],defender)
 assert.deepEqual(s.g.hands[0],[hiker])
 assert.deepEqual(s.g.hands[1],[doctor])
 assert.deepEqual(s.g.trash,[])
 intact(s.g)
})

test('Disney on the last open spot may still replace a teammate before scoring',()=>{
 const s=setup([disney,doctor],{team:[sheet,pancake,dinner,hiker,costco]})
 fillRivals(s.g)
 s.place(5)
 assert(s.q.extra)
 s.pick('play',o=>o.id===doctor)
 assert.equal(s.q.options.length,6)
 s.pick('place',o=>o.slot===4)
 s.pick('recover',o=>o.id===costco)
 assert(!s.q)
 assert.deepEqual(s.g.hands[0],[costco,hiker])
 assert(s.g.winners.length)
 intact(s.g)
})

test('fixed clockwise play continues past nine rounds if attacks keep opening gaps',()=>{
 const g=create(()=>.25,3)
 // Plain cards for the first four laps. Then repeatedly clear the next seat’s spot.
 // A synthetic deck isolates turn order and termination from the normal deck composition.
 g.hands=Array.from({length:4},()=>[hiker])
 g.deck=[...Array(40).fill(hiker),...Array(24).fill(curling),...Array(12).fill(hiker)]
 const it=play(g)
 let step=it.next(),turns=0
 while(!step.done){
  const q=step.value
  if(q.type==='play'){
   assert.equal(q.i,(3+turns)%4)
   assert.equal(g.round,1+Math.floor(turns/4))
   turns++
   assert(turns<60)
  }else assert(['place','target'].includes(q.type))
  const j=q.type==='target'?q.options.findIndex(o=>o.target===(q.i+1)%4):0
  assert(j>=0)
  step=it.next(j)
 }
 assert(g.round>9)
 assert(!g.closing)
 assert(g.rows.every(r=>!r.includes(null)))
})

test('closing skips full teams, recycles only for an empty hand and skips Audit',()=>{
 const s=setup([hiker],{team:[doctor,dj,defender,dinner,ref],other:[],trash:[sheet],draws:[pancake]})
 fillRivals(s.g)
 s.g.hands[2].push(s.g.rows[1][2],s.g.rows[3][4],...s.g.deck.splice(0,s.g.deck.length-1))
 s.g.rows[1][2]=s.g.rows[3][4]=null
 s.place(5)
 s.next()
 assert(s.g.closing&&s.q.closing)
 assert.deepEqual(s.g.hands[1],[sheet])
 s.place(2)
 assert.equal(s.q.i,3)
 assert.equal(s.q.type,'play')
 assert.deepEqual(s.g.hands[1],[])
 s.place(4,0)
 assert(!s.q)
 assert.deepEqual(s.g.hands[3],[costco,jockey])
 assert(!s.g.log.some(e=>e.audit))
 assert(s.g.winners.length)
 intact(s.g)
})

test('closing takes one card from the largest hand if both piles are empty',()=>{
 const s=setup([hiker],{team:[doctor,dj,defender,dinner,ref],other:[],draws:[pancake]})
 fillRivals(s.g)
 const {rows,hands,deck}=s.g
 hands[2].push(rows[1][2],...deck.splice(0,deck.length-1))
 rows[1][2]=null
 const donor=hands[2].slice()
 const [transferred]=donor.splice(Math.floor(.45*donor.length),1)
 s.place(5)
 s.next()
 assert(s.g.closing)
 assert.deepEqual(hands[1],[transferred])
 assert.deepEqual(hands[2],donor)
 s.place(2)
 assert(!s.q)
 assert.equal(rows[1][2],transferred)
 assert(s.g.winners.length)
 intact(s.g)
})

test('a Rally winner takes Costco into hand without triggering his draw power',()=>{
 const s=setup([pickleball],{team:[pancake],rival:[costco,null,null,null,defender]})
 s.place(1)
 rally(s,0)
 s.pick('target',o=>o.target===1&&o.slot===0)
 s.next()
 assert.equal(s.g.rows[1][0],null)
 assert.deepEqual(s.g.hands[0],[costco,hiker])
 assert.deepEqual(s.g.trash,[])
})

test('all six spots use shared edges only for scoring and Defender',()=>{
 for(let s=0;s<6;s++){
  const adjacent=Array.from({length:6},(_,n)=>n).filter(n=>
   Math.abs(n%3-s%3)+Math.abs(Math.floor(n/3)-Math.floor(s/3))===1)
  const row=blank()
  row[s]=jockey
  assert.deepEqual(blockSpots(row,s).sort(),adjacent)
  for(let n=0;n<6;n++)if(n!==s){
   row[n]=ref
   assert.equal(localScore(row,s),adjacent.includes(n)?4:1)
   row[n]=null
  }
  row.fill(doctor);row[s]=jockey
  assert.deepEqual(around(row,s).sort(),adjacent)
  assert.deepEqual(blockSpots(row,s).sort(),adjacent)
 }
})

test('six-card trial discards one choice at a time after Costco and the normal draw',()=>{
 const s=setup([costco,doctor,jockey,dinner,hiker],{draws:[ref,hiker,cruise,dj]})
 s.g.handLimit=6
 s.place()
 assert.equal(s.q.title,'Discard 2 cards')
 assert.equal(s.q.options.length,8)
 assert.equal(s.q.options[7].id,dj)
 s.pick('trim',o=>o.hand===5)
 assert.equal(s.q.title,'Discard 1 card')
 assert.equal(s.g.log[0].hand,5)
 assert.equal(s.g.log[0].delta,-1)
 assert.equal(s.g.log[0].card.id,hiker)
 s.pick('trim',o=>o.hand===6)
 assert.deepEqual(s.g.trash,[hiker,dj])
 assert.deepEqual(s.g.hands[0],[doctor,jockey,dinner,hiker,ref,cruise])
 s.next()
})

test('off-turn Rally winner also trims after the active player',()=>{
 const s=setup([pickleball,hiker,jockey,dinner,cruise,ref,hiker],{other:[dj,doctor,sheet,hiker,ref,cruise]})
 s.g.handLimit=6
 s.place()
 rally(s,1)
 s.pick('target')
 assert.equal(s.q.i,0)
 s.pick('trim')
 assert.equal(s.q.i,1)
 s.pick('trim',o=>o.id===pickleball)
 assert.deepEqual(s.g.trash,[hiker,pickleball])
 s.next()
})

test('the trial skips discards when all teams are full',()=>{
 const s=setup([costco,jockey,ref,doctor,hiker],{team:[doctor,jockey,ref,cruise,pancake]})
 s.g.handLimit=6
 fillRivals(s.g)
 s.place(5)
 assert(!s.q)
 assert(s.g.winners.length)
 assert.equal(s.g.hands[0].length,8)
 intact(s.g)
})

test('default game keeps the entire hand after an oversized draw',()=>{
 const s=setup([costco,doctor,jockey,dinner,hiker])
 s.place()
 assert.equal(s.g.hands[0].length,8)
 s.next()
})

test('last draw resolves the hand limit before scoring-only play begins',()=>{
 const s=setup([costco,ref,dj,cruise,jockey,hiker],{draws:[doctor,dinner,defender,disney]})
 s.g.handLimit=6
 s.g.trash.push(...s.g.deck.splice(0,s.g.deck.length-4))
 s.place()
 assert.equal(s.g.deck.length,0)
 assert.equal(s.q.title,'Discard 3 cards')
 assert(!s.g.closing)
 for(let j=0;j<3;j++)s.pick('trim')
 s.next()
 assert(s.g.closing&&s.q.closing)
 assert.equal(s.g.hands[0].length,6)
 assert.equal(s.g.deck.length,0)
})
