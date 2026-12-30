// Run with node --test lineup-scenarios.mjs. No bots or UI needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import {create,play,view,bot,RULES} from './lineup.mjs?v=43'
import {SPENT_DINER,buffet,scoringFor,baseId,cards,pancakeId,unwrap,score,localScore,bonuses,blockSpots,positions,legalSpots,around,layout,isProtected} from './lineup-cards.mjs?v=43'

const [doctor,dj,costco,disney,ref,defender,jockey,contractor,pickle,diner,skipper,bartender,sheet,chef,captain,hiker]=cards.map(c=>c.id)
const blank=()=>Array(6).fill(null)
const counts=ids=>cards.map(({id})=>ids.filter(c=>c===id).length)
const copies=cards.map(c=>c.count)
const DECK=copies.reduce((a,b)=>a+b,0)
const pack=()=>cards.flatMap(c=>Array(copies[c.id]).fill(c.id))
const all=g=>[...g.deck,...g.trash,...g.tray,...g.hands.flat(),...g.tucked.flat(2),...g.rows.flat().flatMap(unwrap)].filter(c=>c!==null)
const intact=g=>assert.deepEqual(counts(all(g).map(baseId)),copies,'all '+DECK+' cards accounted for')
const pad=a=>Object.assign(blank(),a)

// Set up a reachable decision, with the first element of draws on top.
// Build from a whole pack so tests catch duplicates and lost cards as well.
function setup(hand,{team=[],rival=[],other=[doctor,dj,contractor],trash=[],draws=[hiker,chef],first=0,exhaust=false,rules=2}={}){
 const g=create(()=>.45,first)
 g.rules=rules
 // Midgame fixtures start with teams already on the table.
 g.peaceful=false
 g.hands=[hand,other,[chef,captain,ref],[doctor,costco,jockey]].map(h=>h.slice())
 g.rows=[pad(team),pad(rival),blank(),blank()]
 g.trash=trash.slice()
 g.deck=pack()
 for(const id of [...g.hands.flat(),...g.tucked.flat(2),...g.rows.flat().flatMap(unwrap),...g.trash,...draws]){
  if(id===null)continue
  const k=g.deck.indexOf(id)
  assert(k!==-1,'fixture ran out of '+cards[id]?.name)
  g.deck.splice(k,1)
 }
 if(exhaust)g.trash.push(...g.deck.splice(0))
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
 return {g,get q(){return step.value},pick,place,next,cancel(){step=it.next(-1)}}
}

test('one whole-deck shuffle deals three clockwise laps from every possible starting seat',()=>{
 for(let n=2;n<=6;n++)for(let first=0;first<n;first++){
  // A Fisher–Yates draw of the last index each time leaves the pack in order.
  let calls=0
  const g=create(()=>{calls++;return .999999},first,n)
  assert.equal(calls,DECK-1)
  const topFirst=pack().reverse()
  for(const seat of g.seats){
   const offset=(seat-first+n)%n
   assert.deepEqual(g.hands[seat],[topFirst[offset],topFirst[n+offset],topFirst[2*n+offset]])
  }
  assert.deepEqual(g.deck,topFirst.slice(3*n).reverse())
  intact(g)
 }
})

test('any role can be dealt first, including attacks and duplicates',()=>{
 const ordered=pack()
 for(const {id} of cards){
  // Select this role for the very first card, then leave the rest in order.
  let first=true
  const g=create(()=>{
   if(!first)return .999999
   first=false
   return (ordered.indexOf(id)+.5)/ordered.length
  },1,2)
  assert.equal(g.hands[1][0],id)
  const expected=ordered.slice()
  expected[ordered.indexOf(id)]=ordered.at(-1)
  assert.deepEqual(g.hands[0].slice(0,2),[expected.at(-2),expected.at(-4)])
  intact(g)
 }
})

test('three cards are dealt, then only the starting seat draws a fourth before choosing',()=>{
 for(const n of [2,3,4,5,6]){
  const first=n-1,g=create(()=>.15,first,n)
  const before=g.hands.map(h=>h.slice()),top=g.deck.at(-1)
  assert(before.every(h=>h.length===3))
  const it=play(g)
  const q=it.next().value
  assert.equal(q.type,'play')
  assert.equal(q.i,first)
  before[first].push(top)
  assert.deepEqual(g.hands,before)
  assert.deepEqual(q.options.map(o=>o.id),before[first].filter(id=>id!==defender))
  assert.equal(g.deck.length,DECK-3*n-1)
  assert.equal(it.next(q.options.length-1).value.type,'place')
  assert.equal(it.next(-1).value.type,'play')
  assert.deepEqual(g.hands,before,'cancelling a placement cannot draw again')
  intact(g)
 }
})

test('Disney can play the opening draw immediately and draws again only after the extra play',()=>{
 const s=setup([disney],{draws:[jockey,doctor,ref,skipper]})
 assert.deepEqual(s.g.hands[0],[disney,jockey])
 s.place()
 assert(s.q.extra)
 assert.deepEqual(s.g.hands[0],[jockey])
 assert.equal(s.g.deck.at(-1),doctor)
 s.place(1)
 s.next()
 assert.deepEqual(s.g.hands[0],[doctor])
 assert.deepEqual(s.g.hands[1],[doctor,dj,contractor,ref])
 assert.equal(s.g.deck.at(-1),skipper)
 assert.deepEqual(s.g.log.filter(e=>e.delta>0).map(e=>[e.i,e.delta]),[[1,1],[0,1],[0,1]])
})

test('an empty hand draws just once and playing that Bartender cannot force an empty gift choice',()=>{
 const s=setup([],{rival:[jockey],draws:[bartender,doctor]})
 assert.deepEqual(s.g.hands[0],[bartender])
 s.place()
 s.next()
 assert.deepEqual(s.g.hands[0],[])
 assert.equal(s.g.rows[1][0],jockey)
 assert.equal(s.g.hands[1].at(-1),doctor)
})

test('all 720 scoring orders give 22 stars with Inside Rail',()=>{
 const row=Object.freeze([jockey,ref,skipper,captain,chef,hiker])
 const expected=[12,1,4,2,2,1]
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
  assert.equal(total,22)
  orders++
 }
 visit([],[0,1,2,3,4,5])
 assert.equal(orders,720)
 assert.equal(score(row),22)
 const g=create(()=>.5)
 g.rows[0]=row
 assert.equal(parseInt(view(g,0).players[0].score),22)
 assert.equal(score(row),22)
})

test('Hiker counts a boosted Jockey but excludes a Chef by printed stars',()=>{
 const row=[hiker,chef,doctor,jockey,ref,captain]
 assert.deepEqual(row.map((_,i)=>localScore(row,i)),[3,2,2,6,1,2])
 assert.equal(score(row),16)
})

test('opposing Captains double once each and empty spots contribute zero',()=>{
 const row=[captain,null,null,captain,null,null]
 assert.deepEqual(row.map((_,i)=>localScore(row,i)),[4,0,0,4,0,0])
 assert.equal(score(row),8)
})

test('Rules 15 · Photo Finish counts three neighbors before one double',()=>{
 const {bonuses,score}=scoringFor(15)
 const row=[ref,jockey,ref,chef,hiker,captain]
 assert.deepEqual(bonuses(row),[0,6,1,0,2,0])
 assert.equal(score(row),16)
 row[0]=null
 assert.equal(score(row),13)
 row[2]=null
 assert.equal(score(row),8)
})

test('Captain doubles the whole local bonus on Chef stacks and Hiker',()=>{
 const row=[defender,pancakeId(3),doctor,hiker,captain,skipper]
 assert.equal(localScore(row,1),12)
 const uphill=[captain,chef,doctor,hiker,defender,diner]
 assert.equal(localScore(uphill,3),6)
})

test('Captain doubles vertical neighbors, and stacks with Ref',()=>{
 assert.deepEqual(bonuses([doctor,pickle,ref,captain,captain,diner]),[1,9,0,0,0,0])
 assert.deepEqual(bonuses(pad([captain,captain])),[0,0,0,0,0,0])
 assert.deepEqual(bonuses(pad([captain,null,null,captain])),[2,0,0,2,0,0])
})

test('Hiker counts every adjacent printed zero or one exactly once',()=>{
 assert.deepEqual(bonuses([jockey,hiker,pickle,doctor,defender,pickle]),[2,4,0,0,0,0])
 assert.deepEqual(bonuses([captain,dj,doctor,skipper,hiker,chef]),[0,0,0,2,0,0])
 assert.equal(localScore([doctor,hiker,ref,doctor,defender,costco],1),7)
})

test('one to eight Chefs count as a single neighbor and score two per extra copy',()=>{
 for(let n=1;n<=8;n++){
  const row=pad([hiker,pancakeId(n),jockey])
  assert.equal(localScore(row,0),1)
  assert.equal(localScore(row,1),2*n)
  assert.equal(localScore(row,2),1)
  assert.deepEqual(unwrap(row[1]),Array(n).fill(chef))
 }
})

test('legacy rules: Doctor on a full team skips the opening draw but can recover a deep discard or the replaced card',()=>{
 for(const id of [jockey,captain]){
  const s=setup([doctor,dj],{trash:[jockey,sheet],team:[captain,costco,hiker,diner,contractor,chef]})
  s.place()
  s.pick('recover',o=>o.id===id)
  assert.equal(s.q.options.length,1)
  s.pick('recoverTo',o=>o.hand===true&&o.id===id)
  s.next()
  assert.deepEqual(s.g.hands[0],[dj,id])
  assert.deepEqual(s.g.trash,[jockey,sheet,captain].filter(x=>x!==id))
 }
})

test('Doctor can swap a recovery into any full-team slot without triggering another play',()=>{
 for(const slot of [0,1,2,3,4,5]){
  const s=setup([doctor,dj],{team:[captain,costco,hiker,diner,contractor,pancakeId(2)],trash:[disney],rules:10})
  s.place()
  s.pick('recover',o=>o.id===disney)
  assert.deepEqual(s.q.options.map(o=>o.hand?'hand':o.slot),['hand',0,1,2,3,4,5])
  const old=s.g.rows[0][slot]
  s.pick('recoverTo',o=>o.slot===slot)
  s.next()
  assert.deepEqual(s.g.hands[0],[dj])
  assert.equal(s.g.rows[0][slot],disney)
  assert.deepEqual(s.g.trash,[captain,...unwrap(old)])
  assert.equal(s.g.log.find(e=>e.recovered).old,old)
 }
})

test('Doctor filling the sixth spot can replace a grown lawn and releases all its tucks',()=>{
 const s=setup([doctor],{team:[null,lawnId(1),ref,pickle,diner,hiker],trash:[chef],rules:10})
 s.g.tucked[0][1].push(s.g.deck.shift())
 const [tuck]=s.g.tucked[0][1]
 s.place()
 s.pick('recover')
 s.pick('recoverTo',o=>o.slot===1)
 s.next()
 assert.deepEqual(s.g.rows[0].slice(),[doctor,chef,ref,pickle,diner,hiker])
 assert.deepEqual(s.g.trash,[tuck,lawn])
 assert.deepEqual(s.g.tucked[0][1],[])
})

test('Full-team recovery keeps hand first and preserves the old rule in existing games',()=>{
 for(const rules of [9,10]){
  const s=setup([doctor,dj],{team:[captain,costco,hiker,diner,contractor,chef],rules})
  s.place()
  s.pick('recover')
  assert.equal(s.q.options.length,rules===9?1:7)
  s.pick('recoverTo',o=>o.hand)
  s.next()
  assert.deepEqual(s.g.hands[0],[dj,captain])
 }
})

test('Doctor does not draw when the discard pile is empty',()=>{
 const s=setup([doctor,dj,jockey],{draws:[sheet,hiker]})
 s.place();s.next()
 assert.deepEqual(s.g.hands[0],[dj,jockey,sheet])
 assert.equal(s.g.hands[1].at(-1),hiker)
})

test('Doctor can recover directly to any vacancy without triggering powers or stacking',()=>{
 for(const id of [chef,disney,costco,dj,doctor,defender]){
  const s=setup([doctor],{team:[pancakeId(2),null,jockey],trash:[ref,id],rival:[skipper],other:[hiker]})
  s.place(1)
  s.pick('recover',o=>o.id===id)
  assert.deepEqual(s.q.options.map(o=>o.hand?'hand':o.slot).sort(),[3,4,5,'hand'])
  s.pick('recoverTo',o=>o.slot===3&&o.id===id)
  s.next()
  assert.deepEqual(s.g.rows[0].slice(),pad([pancakeId(2),doctor,jockey,id]))
  assert.deepEqual(s.g.hands[0],[hiker])
  assert.deepEqual(s.g.trash,[ref])
  assert.equal(s.g.hands[1].at(-1),chef)
 }
})

test('Doctor can put a discard in hand even while a team has vacancies',()=>{
 const s=setup([doctor],{trash:[disney]})
 s.place()
 s.pick('recover')
 s.pick('recoverTo',o=>o.hand)
 s.next()
 assert.deepEqual(s.g.rows[0].slice(),pad([doctor]))
 assert.deepEqual(s.g.hands[0],[hiker,disney])
})

test('Costco draws two extra after the normal turn draw',()=>{
 const s=setup([costco,defender,dj],{draws:[sheet,ref,doctor,hiker]})
 s.place();s.next()
 assert.deepEqual(s.g.hands[0],[defender,dj,sheet,ref,doctor])
 assert.equal(s.g.hands[1].at(-1),hiker)
 assert.deepEqual(s.g.log.filter(e=>e.i===0&&e.delta>0).map(e=>e.delta),[2,1])
})

test('the board always shows six spots but only a full team can replace a teammate',()=>{
 const points=[0,1,2,100,101,102]
 for(const ids of [[],[doctor],[null,ref,null,costco],[ref,dj,costco,hiker,captain,jockey]]){
  const row=pad(ids)
  assert.deepEqual(layout(row),points)
  const expected=points.map((point,slot)=>({slot,point}))
  assert.deepEqual(positions(row).slice().sort((a,b)=>a.slot-b.slot),expected)
  const legal=expected.filter(o=>row[o.slot]===null||!row.includes(null))
  assert.deepEqual(legalSpots(row).slice().sort((a,b)=>a.slot-b.slot),legal)
  const s=setup([diner],{team:row})
  s.pick('play')
  assert.deepEqual(s.q.options.map(o=>o.slot).sort(),legal.map(o=>o.slot))
 }
})

test('a regular turn cannot pass while even one spot is empty',()=>{
 for(const team of [[],[ref,jockey,skipper,chef,captain]]){
  const s=setup([doctor],{team})
  assert.equal(s.q.type,'play')
  assert(!s.q.options.some(o=>o.pass))
 }
})

test('passing with a full team and two cards leaves the next draw for the following player',()=>{
 const team=[ref,jockey,skipper,chef,captain,hiker]
 const s=setup([costco,doctor],{team,trash:[sheet],draws:[dj,diner]})
 const deckSize=s.g.deck.length
 assert.deepEqual(s.g.hands[0],[costco,doctor])
 assert.equal(s.g.deck.at(-1),dj)
 assert.equal(s.q.options.length,3)
 assert.equal(s.q.options.at(-1).label,'Pass')
 assert.equal(s.q.options.at(-1).pass,true)
 s.pick('play',o=>o.pass)
 s.next()
 assert.deepEqual(s.g.rows[0].slice(),team)
 assert.deepEqual(s.g.trash,[sheet])
 assert.deepEqual(s.g.hands[0],[costco,doctor])
 assert.equal(s.g.deck.length,deckSize-1)
 assert.equal(s.g.hands[1].at(-1),dj)
 assert.equal(s.g.log.filter(e=>e.i===0&&e.msg.startsWith('passed')).length,1)
})

test('a full team with two cards may still use Costco and draw exactly two from its power',()=>{
 const team=[ref,jockey,skipper,chef,captain,hiker]
 const s=setup([costco,disney],{team,draws:[dj,diner,defender]})
 assert.deepEqual(s.g.hands[0],[costco,disney])
 s.pick('play')
 s.cancel()
 assert.deepEqual(s.g.hands[0],[costco,disney])
 assert.equal(s.g.deck.at(-1),dj)
 s.place(1)
 s.next()
 assert.deepEqual(s.g.hands[0],[disney,dj,diner])
 assert.deepEqual(s.g.trash,[jockey])
 assert.deepEqual(s.g.log.filter(e=>e.i===0&&e.delta>0).map(e=>e.delta),[2])
 assert.equal(s.g.hands[1].at(-1),defender)
})

test('legacy rules: only a full team with at least two cards skips its regular draw',()=>{
 for(const full of [false,true])for(const held of [0,1,2,3,6]){
  const hand=[disney,diner,contractor,pickle,ref,chef].slice(0,held)
  const team=[ref,jockey,skipper,chef,captain,hiker].slice(0,full?6:5)
  const s=setup(hand,{team,draws:[defender,diner]})
  const shouldDraw=!full||held<2
  const expected=shouldDraw?[...hand,defender]:hand
  assert.deepEqual(s.g.hands[0],expected)
  assert.deepEqual(s.q.options.filter(o=>!o.pass).map(o=>o.id),expected)
  assert.equal(s.q.options.some(o=>o.pass),full||held===0)
  if(!held)continue
  assert.equal(s.g.deck.at(-1),shouldDraw?diner:defender)
  s.pick('play')
  s.cancel()
  assert.deepEqual(s.g.hands[0],expected)
  intact(s.g)
 }
})

test('a full team with an empty hand may play its one draw immediately',()=>{
 const s=setup([],{team:[ref,jockey,skipper,chef,captain,hiker],draws:[captain,diner]})
 assert.deepEqual(s.g.hands[0],[captain])
 assert.equal(s.g.deck.at(-1),diner)
 s.place(0)
 s.next()
 assert.deepEqual(s.g.hands[0],[])
 assert.equal(s.g.rows[0][0],captain)
 assert.equal(s.g.hands[1].at(-1),diner)
})

test('a full team with two cards passes the last draw to the next player, who can still use a power',()=>{
 const s=setup([doctor,disney],{team:[ref,jockey,skipper,chef,captain,hiker],draws:[diner],exhaust:true})
 s.g.refilled=1 // The regular refill has already been used.
 assert.equal(s.g.deck.length,1)
 s.pick('play',o=>o.pass)
 s.next()
 assert(!s.g.closing)
 assert.equal(s.g.deck.length,0)
 assert.equal(s.g.hands[1].at(-1),diner)
 s.pick('play',o=>o.id===diner)
 s.pick('place')
 s.pick('rival',o=>o.target===0)
 s.pick('request',o=>o.id===doctor)
 assert(s.g.closing)
 assert.deepEqual(s.g.hands[0],[disney])
 assert.equal(s.g.hands[1].at(-1),doctor)
 intact(s.g)
})

test('filling the team with Disney offers only the FastPass skip',()=>{
 const s=setup([disney,costco],{team:[ref,jockey,skipper,chef,captain]})
 s.place(5)
 assert(s.q.extra)
 assert.deepEqual(s.q.options.filter(o=>o.pass).map(o=>o.label),['Skip extra play'])
 s.pick('play',o=>o.pass)
 s.next()
 assert.deepEqual(s.g.hands[0],[costco,hiker])
 assert(!s.g.log.some(e=>e.msg.startsWith('passed')))
})

test('a full team with an empty hand can pass after taking the last draw and trigger closing',()=>{
 const s=setup([],{team:[ref,jockey,skipper,chef,captain,hiker],draws:[hiker],exhaust:true})
 s.g.refilled=1 // The regular refill has already been used.
 assert.deepEqual(s.g.hands[0],[hiker])
 assert.equal(s.q.options.length,2)
 assert.equal(s.q.options[0].id,hiker)
 assert.equal(s.g.deck.length,0)
 s.pick('play',o=>o.pass)
 s.next()
 assert(s.g.closing&&s.q.closing)
 assert.deepEqual(s.g.hands[0],[hiker])
 assert(!s.q.options.some(o=>o.pass))
})

test('corners have two neighbors and the two middle slots have three',()=>{
 const r=[ref,jockey,hiker,captain,defender,chef]
 for(const [s,near] of [[1,3],[0,2,4],[1,5],[0,4],[1,3,5],[2,4]].entries()){
  assert.deepEqual(around(r,s).slice().sort(),near)
 }
})

test('DJ can move several pieces and blanks without triggering the moved cards',()=>{
 const s=setup([dj,diner],{team:[costco,doctor,ref]})
 s.place(4)
 assert.equal(s.q.options.length,360)
 const spots=layout(s.g.rows[0]).slice()
 for(const {row} of s.q.options)assert.deepEqual(layout(row),spots)
 const desired=[null,ref,dj,costco,null,doctor]
 s.pick('remix',o=>o.row.every((x,k)=>x===desired[k]))
 s.next()
 assert.deepEqual(s.g.rows[0].slice(),desired)
 assert.deepEqual(layout(s.g.rows[0]),spots)
 assert.deepEqual(s.g.hands[0],[diner,hiker])
})

test('Legacy pitch board scores 18, then 10 after Costco replaces Ref',()=>{
 const {bonuses,score}=scoringFor(2)
 const row=[pickle,ref,skipper,doctor,jockey,defender]
 assert.deepEqual(bonuses(row),[3,0,2,0,6,0])
 assert.equal(score(row),18)
 const s=setup([costco],{team:row})
 s.place(1);s.next()
 assert.equal(score(s.g.rows[0]),10)
 assert.deepEqual(s.g.trash,[ref])
 assert.deepEqual(bonuses(s.g.rows[0]),[0,0,0,0,3,0])
})

test('skipping a nested FastPass still draws for the completed extra Disney',()=>{
 for(const extra of [disney,costco,null]){
  const s=setup([disney,extra??costco,diner],{draws:[hiker,chef,skipper,ref,pickle]})
  s.place()
  assert.equal(s.q.extra,true)
  if(extra===null)s.pick('play',o=>o.pass)
  else {
   s.pick('play',o=>o.id===extra)
   assert(!s.q.options.some(o=>o.slot===0))
   s.pick('place',o=>o.point===100)
   if(extra===disney){
    assert(s.q.extra)
    assert.deepEqual(s.g.hands[0],[diner,hiker])
    s.pick('play',o=>o.pass)
   }
  }
  s.next()
  assert.equal(s.g.rows[0][3],extra)
  const expected=extra===null?[costco,diner,hiker]:extra===costco?[diner,hiker,chef,skipper,ref]:[diner,hiker,chef]
  assert.deepEqual(s.g.hands[0],expected)
  assert.deepEqual(s.g.log.filter(e=>e.i===0&&e.delta>0).map(e=>e.delta),extra===null?[1]:extra===costco?[1,2,1]:[1,1])
 }
})

test('FastPass chains from hand, fully resolves Costco, then draws once per extra play',()=>{
 const s=setup([disney,disney,disney,costco],{draws:[hiker,ref,dj,skipper,doctor,pickle,chef]})
 for(let k=0;k<3;k++){
  s.place(k)
  assert(s.q.extra)
  assert.equal(s.g.deck.at(-1),ref)
 }
 s.place(3)
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker,ref,dj,skipper,doctor,pickle])
 assert.deepEqual(s.g.log.filter(e=>e.i===0&&e.delta>0).map(e=>e.delta),[1,1,1,2,1])
 assert.equal(s.g.hands[1].at(-1),chef)
})

test('Contractor sees all cards only after Security declines, and takes one privately',()=>{
 const s=setup([contractor],{other:[defender,defender,dj]})
 s.place()
 s.pick('rival',o=>o.target===1)
 s.pick('block',o=>o.block==='pass')
 assert.deepEqual(s.q.options.map(o=>o.id),[defender,defender,dj])
 s.pick('inspect',o=>o.k===2)
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker,dj])
 assert.deepEqual(s.g.hands[1],[defender,defender,chef])
 assert(!JSON.stringify(s.g.log).includes('DJ Des'))
})

test('Legacy Diner takes one named copy on a hit, or an exact hand choice on a miss after Security declines',()=>{
 for(const wanted of [defender,dj]){
  const s=setup([diner],{other:[defender,disney,defender]})
  s.place();s.pick('rival',o=>o.target===1)
  assert.equal(new Set(s.q.options.map(o=>o.id)).size,scoringFor(s.g.rules).cards.length)
  s.pick('request',o=>o.id===wanted)
  assert.equal(s.q.request,wanted)
  s.pick('block',o=>o.block==='pass')
  if(wanted===dj){
   assert.deepEqual([s.q.type,s.q.i,s.q.j,s.q.c,s.q.request],['offer',1,0,diner,dj])
   assert.deepEqual(s.q.options.map(o=>[o.hand,o.id,o.card.id]),[[0,defender,defender],[1,disney,disney],[2,defender,defender]])
   assert.deepEqual(s.g.hands[0],[hiker])
   s.pick('offer',o=>o.hand===2)
  }
  s.next()
  assert.deepEqual(s.g.hands[1],wanted===defender?[disney,defender,chef]:[defender,disney,chef])
  assert.deepEqual(s.g.hands[0],[hiker,defender])
  const offers=s.g.log.filter(e=>e.offer)
  assert.deepEqual(offers.map(e=>[e.i,e.delta]),wanted===dj?[[0,1],[1,-1]]:[])
  if(wanted===dj)assert.deepEqual([offers[0].obtained,offers[1].hand],[defender,2])
 }
})

test('Legacy Diner excludes empty hands and a lone card still needs its owner’s offer',()=>{
 const s=setup([diner],{other:[]})
 s.g.deck.unshift(...s.g.hands[2].splice(0),...s.g.hands[3].splice(1))
 s.place()
 assert.deepEqual(s.q.options.map(o=>o.target),[3])
 s.pick('rival')
 s.pick('request',o=>o.id===sheet)
 assert.equal(s.q.i,3)
 assert.deepEqual(s.q.options.map(o=>o.id),[doctor])
 s.pick('offer')
 s.next()
 assert.deepEqual(s.g.hands[3],[])
 assert.deepEqual(s.g.hands[0],[hiker,doctor])
 assert.deepEqual(s.g.trash,[])
})

test('Legacy Diner cannot request or take anything when all rival hands are empty',()=>{
 const s=setup([diner],{other:[]})
 for(const hand of s.g.hands.slice(1))s.g.deck.unshift(...hand.splice(0))
 s.place()
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker])
 assert(!s.g.log.some(e=>e.offer))
})

test('Contractor skips empty hands, and an empty seat draws one before playing',()=>{
 const s=setup([contractor],{other:[],draws:[hiker,doctor]})
 s.place()
 assert(!s.q.options.some(o=>o.target===1))
 s.pick('rival',o=>o.target===2)
 s.pick('inspect')
 s.next()
 assert.deepEqual(s.g.hands[1],[doctor])
})

test('Due Diligence hides counts until all guesses are in, then steals only from correct occupied teams',()=>{
 const s=setup([sheet],{rival:[doctor],draws:[hiker,chef]})
 s.g.rows[2][2]=s.g.deck.splice(s.g.deck.indexOf(disney),1)[0]
 const before=view(s.g,0).players
 s.g.hands[1].push(s.g.deck.pop())
 assert.deepEqual(view(s.g,0).players,before)
 s.place()
 for(const [j,n] of [[1,4],[2,0],[3,3]]){
  assert.equal(s.q.target,j)
  assert.equal(s.q.options.at(-1).n,scoringFor(s.g.rules).cards.reduce((n,c)=>n+c.count,0))
  assert(!("audit" in s.g))
  assert(!s.g.log.some(e=>e.audit))
  s.pick('guess',o=>o.n===n)
 }
 assert.deepEqual(s.g.log.find(e=>e.audit).audit,{rivals:[1,2,3],guess:[4,0,3],actual:[4,3,3]})
 assert.equal(s.g.log.find(e=>e.audit).eligible,1)
 assert.deepEqual(s.q.options.map(o=>o.target),[1])
 s.pick('target')
 s.next()
 assert.equal(s.g.rows[1][0],null)
 assert.equal(s.g.rows[2][2],disney)
 assert.deepEqual(s.g.hands[0],[hiker,doctor])
 const me=view(s.g,0).players[0]
 assert(!('audit' in me))
 assert.equal(parseInt(me.score),1)
})

test('a complete Due Diligence miss reveals counts without targeting anyone or spending a Security',()=>{
 const s=setup([sheet],{rival:[jockey],other:[defender]})
 s.place()
 for(const n of [0,2,4])s.pick('guess',o=>o.n===n)
 s.next()
 assert.deepEqual(s.g.log.find(e=>e.audit).audit,{rivals:[1,2,3],guess:[0,2,4],actual:[1,3,3]})
 assert.equal(s.g.log.find(e=>e.audit).eligible,0)
 assert.deepEqual(s.g.hands[0],[hiker])
 assert.deepEqual(s.g.hands[1],[defender,chef])
 assert.deepEqual(s.g.rows[1],pad([jockey]))
})

test('six-player Due Diligence skips misses and ignores Security cards in hand',()=>{
 const g=create(()=>.25,5,6)
 g.peaceful=false
 const take=id=>{
  const k=g.deck.indexOf(id)
  assert.notEqual(k,-1)
  return g.deck.splice(k,1)[0]
 }
 const targets=[costco,jockey,disney,skipper,dj]
 targets.forEach((id,i)=>{g.rows[i][2]=take(id)})
 for(const i of [0,2])g.hands[i].push(take(defender))
 g.hands[5].push(take(sheet))
 for(const i of targets.keys())g.rows[i][4]=g.deck.shift()
 const hand=g.hands[5].slice(0,3),draw=g.deck.at(-1)
 const it=play(g)
 assert.equal(it.next().value.i,5)
 assert.equal(it.next(3).value.type,'place')
 let q=it.next(0).value
 const guess=[4,1,4,0,3]
 for(const [i,n] of guess.entries()){
  assert.equal(q.type,'guess')
  assert.equal(q.target,i)
  assert.equal(g.log.filter(e=>e.audit).length,i)
  const count=g.hands[i].length
  q=it.next(n).value
  const e=g.log.find(e=>e.audit)
  assert.deepEqual(e.audit,{rivals:[i],guess:[n],actual:[count]})
  assert.equal(e.eligible,Number(count===n))
  if(count===n){
   assert.equal(q.type,'target')
   assert.deepEqual(q.options.map(o=>o.target),[i,i])
   q=it.next(0).value
   assert.equal(g.hands[5].at(-1),targets[i])
  }
 }
 assert.equal(q.type,'play')
 assert.equal(q.i,0)
 assert.deepEqual(g.rows.slice(0,5).map(row=>row[2]),[null,jockey,null,skipper,null])
 for(const i of [0,2])assert(g.hands[i].includes(defender))
 assert.deepEqual(g.log.filter(e=>e.audit).reverse().flatMap(e=>e.audit.actual),[4,3,4,3,3])
 assert.deepEqual(g.hands[5],[...hand,draw,costco,disney,dj])
 intact(g)
})

test('perfect Due Diligence steals once per occupied rival team without activating their powers',()=>{
 const s=setup([sheet],{rival:[jockey],other:[]})
 s.g.handLimit=6
 s.g.rows[3][4]=s.g.deck.splice(s.g.deck.indexOf(costco),1)[0]
 s.place()
 for(const n of [0,3,3]){
  assert.deepEqual(s.q.options.map(o=>o.n),[0,1,2,3,4,5,6])
  s.pick('guess',o=>o.n===n)
 }
 assert.equal(s.q.c,sheet)
 assert.deepEqual(s.q.options.map(o=>o.target),[1])
 assert.deepEqual(s.g.log[0].audit,{rivals:[1,2,3],guess:[0,3,3],actual:[0,3,3]})
 s.pick('target',o=>o.target===1)
 assert.equal(s.q.j,3)
 s.pick('target',o=>o.target===3)
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker,jockey,costco])
 assert.equal(s.g.rows[3][4],null)
 assert.equal(s.g.rows[1][0],null)
})

test('perfect Due Diligence on an empty table has no target',()=>{
 const s=setup([sheet])
 s.place()
 for(let j=0;j<3;j++)s.pick('guess',o=>o.n===3)
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker])
})

test('Security may fill any vacancy but cannot replace a teammate',()=>{
 assert.deepEqual(blockSpots(pad([null,jockey]),1).slice().sort(),[0,2,3,4,5])
 assert.deepEqual(blockSpots(pad([ref,jockey,null,null,chef]),1),[2,3,5])
 assert.deepEqual(blockSpots([ref,jockey,hiker,null,chef,null],1),[3,5])
 assert.deepEqual(blockSpots([ref,jockey,hiker,doctor,chef,dj],1),[])
})

test('Security blocks Skipper from afar, then guards only adjacent teammates',()=>{
 const s=setup([skipper],{rival:[ref,jockey,hiker,null,chef],other:[defender,doctor]})
 s.place()
 s.pick('target',o=>o.slot===1)
 s.pick('block',o=>o.slot===5)
 s.next()
 assert.deepEqual(s.g.hands[1],[doctor,chef])
 assert.deepEqual(s.g.trash,[])
 assert.equal(s.g.rows[1][1],jockey)
 assert.equal(s.g.rows[1][5],defender)
 assert.equal(isProtected(s.g.rows[1],1),false)
 assert.equal(isProtected(s.g.rows[1],4),true)
})

for(const c of [contractor,diner,pickle])for(const full of [false,true]){
 test(cards[c].name+(full?' bypasses Security on a full team':' can be stopped before resolving with an empty spot'),()=>{
  const rival=full?[ref,jockey,dj,hiker,doctor,diner]:[ref,jockey]
  const s=setup([c,costco],{rival,other:[defender,doctor]})
  s.place()
  s.pick('rival',o=>o.target===1)
  if(c===diner){
   s.pick('request',o=>o.id===dj)
   if(!full)assert.equal(s.q.request,dj,'a failed request still allows a block')
  }
  if(full){
   assert.equal(s.q.type,c===contractor?'inspect':c===diner?'offer':'rps')
   assert.deepEqual(s.g.rows[1].slice(),rival)
   assert.deepEqual(s.g.hands[1],[defender,doctor])
   return
  }
  assert.equal(s.q.type,'block')
  assert.equal(s.q.i,1)
  assert.equal(s.q.c,c)
  assert.equal(s.q.slot,null)
  assert.deepEqual(s.q.options.filter(o=>o.block==='place').map(o=>o.slot),[2,3,4,5])
  assert(!s.q.options.some(o=>o.id!=null))
  s.pick('block',o=>o.slot===5)
  s.next()
  assert.deepEqual(s.g.hands[0],[costco,hiker])
  assert.deepEqual(s.g.hands[1],[doctor,chef])
  assert.equal(s.g.rows[1][5],defender)
  assert.deepEqual(s.g.trash,[])
  assert(s.g.log.some(e=>e.blocked===c&&e.i===1&&e.delta===-1))
  assert(!s.g.log.some(e=>/threw |won the Rally|came up empty|inspected /.test(e.msg)))
 })
}

test('Due Diligence bypasses both Security in hand and passive protection on a whole stack',()=>{
 const s=setup([sheet],{rival:[defender,pancakeId(3)],other:[defender,doctor]})
 s.place()
 for(const n of [2,3,3])s.pick('guess',o=>o.n===n)
 assert(isProtected(s.g.rows[1],1))
 assert.deepEqual(s.q.options.map(o=>o.slot),[0,1])
 s.pick('target',o=>o.slot===1)
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker,chef,chef,chef])
 assert.deepEqual(s.g.rows[1].slice(),pad([defender]))
 assert.deepEqual(s.g.hands[1],[defender,doctor,chef])
 assert(!s.g.log.some(e=>e.blocked===sheet))
})

test('Security stops sword Attacks but never a Special Attack',()=>{
 assert.deepEqual(cards.filter(c=>c.blockable).map(c=>c.id),[dj,contractor,pickle,skipper,bartender,22])
 assert.deepEqual(cards.filter(c=>c.attack&&!c.blockable).map(c=>c.id),[sheet])
})

function rally(s,winner){
 s.pick('rival',o=>o.target===1)
 if(s.q.type==='block')s.pick('block',o=>o.block==='pass')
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
  for(const {label,desc,id} of s.q.options)assert.doesNotMatch([label,desc===cards[id]?.condition?'':desc].join(' '),/★|[+−-]\d|\d+ stars?/i)
 }
 s.pick('play',o=>o.hand===2)
 assert.equal(s.q.hand,2)
 noForecast()
 s.pick('place',o=>o.slot===4)
 const played=s.g.log.find(e=>e.msg.startsWith('played '))
 assert.deepEqual([played.hand,played.slot],[2,4])
 const zones=()=>[s.g.hands,s.g.rows,s.g.trash,s.g.deck]
 const pending=structuredClone(zones())
 noForecast()
 s.pick('target',o=>o.slot===1)
 assert.deepEqual([s.q.type,s.q.i,s.q.c,s.q.j,s.q.slot],['gift',0,bartender,1,1])
 assert.deepEqual(zones(),pending)
 noForecast()
 s.pick('gift',o=>o.hand===2)
 assert.deepEqual([s.q.type,s.q.i,s.q.c,s.q.gift,s.q.slot],['block',1,bartender,costco,1])
 assert.deepEqual(zones(),pending)
 noForecast()
 s.pick('block',o=>o.block==='pass')
 s.next()
 const given=s.g.log.find(e=>e.gift===costco)
 assert.deepEqual([given.hand,given.slot,given.target],[2,1,1])
 assert.deepEqual(s.g.rows[1].slice(0,2),[jockey,costco])
})

test('a blocked Bartender keeps the exact gift copy and leaves the rival stack intact',()=>{
 const s=setup([bartender,diner,costco,diner],{rival:[jockey,pancakeId(3)],other:[defender,ref]})
 s.place()
 const original=s.g.hands[0].slice()
 s.pick('target',o=>o.target===1&&o.slot===1)
 assert.deepEqual([s.q.c,s.q.j,s.q.slot],[bartender,1,1])
 s.pick('gift',o=>o.hand===2)
 assert.equal(s.q.gift,diner)
 s.pick('block',o=>o.slot===2)
 s.next()
 assert.deepEqual(s.g.hands[0],original)
 assert.deepEqual(s.g.rows[1].slice(),pad([jockey,pancakeId(3),defender]))
 assert.deepEqual(s.g.trash,[])
 assert(!s.g.log.some(e=>e.gift!=null))
})

test('discard and theft logs identify the chosen copy of a duplicate teammate',()=>{
 for(const id of [skipper,pickle]){
  const s=setup([id],{rival:[doctor,null,null,doctor],other:[contractor,dj,sheet]})
  s.place()
  if(id===pickle)rally(s,0)
  s.pick('target',o=>o.slot===3)
  s.next()
  const result=s.g.log.find(e=>e.target===1)
  assert.equal(result.slot,3)
  assert.equal(s.g.rows[1][0],doctor)
  assert.equal(s.g.rows[1][3],null)
 }
})

test('accepting the Rally spends the only block opportunity, even with Security cards on both sides',()=>{
 for(const winner of [0,1]){
  const s=setup([pickle,defender],{rival:[jockey],other:[defender,doctor]})
  s.place()
  rally(s,winner)
  s.pick('target')
  s.next()
  assert.equal(s.g.rows[1-winner][0],null)
  assert(s.g.hands[0].includes(defender)&&s.g.hands[1].includes(defender))
 }
})

for(const c of [skipper,bartender]){
 for(const action of ['pass','fill','no vacancy']){
  test(cards[c].name+' · Security '+action,()=>{
   const through=action!=='fill',full=action==='no vacancy'
   const rival=full?[ref,jockey,dj,hiker,doctor,diner]:[ref,jockey]
   const s=setup([c,costco],{rival,other:[defender,doctor]})
   s.place()
   s.pick('target',o=>o.target===1&&o.slot===1)
   if(c===bartender)s.pick('gift',o=>o.id===costco)
   assert.equal(s.q.i,1)
   if(!full){
    const placements=s.q.options.filter(o=>o.block==='place').map(o=>o.slot).sort()
    assert.deepEqual(placements,[2,3,4,5])
    s.pick('block',o=>through?o.block==='pass':o.block==='place'&&o.slot===4)
   }
   s.next()
   assert.equal(s.g.rows[1][1],through?(c===bartender?costco:null):jockey)
   assert.equal(s.g.rows[1][4],full?doctor:through?null:defender)
   const delivered=through&&c===bartender
   assert.deepEqual(s.g.hands[1],full&&c===bartender?[defender,doctor]:through?[defender,doctor,chef]:[doctor,chef])
   assert.deepEqual(s.g.trash,through?[jockey]:[])
   assert.deepEqual(s.g.hands[0],delivered?[hiker]:[costco,hiker])
   const blocks=s.g.log.filter(e=>e.blocked!=null)
   assert.equal(blocks.length,+!through)
   if(!through){
    const {i,card,blocked,slot,old,targetSlot,delta}=blocks[0]
    assert.deepEqual([i,card.id,blocked,slot,old,targetSlot,delta],[1,defender,c,4,null,1,-1])
    assert.equal(localScore(s.g.rows[1],4),0)
   }
  })
 }
}

// Lawn Care asks its new owner for upkeep; its own tests cover that.
for(const {id:gift,name} of cards.filter(c=>c.id!==19)){
 test('Bartender transfers '+name+' without firing a play power',()=>{
  const s=setup([bartender,gift,doctor],{rival:[jockey],other:[ref,hiker]})
  s.place()
  s.pick('target',o=>o.target===1)
  s.pick('gift',o=>o.id===gift)
  s.next()
  assert(!s.q.extra)
  assert.equal(s.g.rows[1][0],gift)
  assert.deepEqual(s.g.trash,[jockey])
  assert.deepEqual(s.g.hands[1],[ref,hiker,chef])
  assert.deepEqual(s.g.hands[0],[doctor,hiker])
  assert(!s.g.log.some(e=>e.audit))
  const deliveries=s.g.log.filter(e=>e.gift!=null)
  assert.equal(deliveries.length,1)
  assert.equal(deliveries[0].gift,gift)
  assert.equal(deliveries[0].target,1)
  assert.equal(deliveries[0].removed,jockey)
 })
}

test('a transferred Pickle gets Ref’s double without starting a Rally',()=>{
 const s=setup([bartender,pickle],{rival:[ref,jockey]})
 s.place()
 s.pick('target',o=>o.slot===1)
 s.pick('gift')
 s.next()
 assert.equal(localScore(s.g.rows[1],1),6)
})

for(const source of ['gift','block']){
 test('a Security protects adjacent cards but remains targetable after '+source,()=>{
  const gift=source==='gift',block=source==='block'
  const s=setup(gift?[bartender,defender]:[skipper],{
   rival:gift?[doctor,jockey]:[null,jockey],other:gift?[hiker]:[defender,hiker]
  })
  s.g.hands[2].push(s.g.deck.splice(s.g.deck.indexOf(skipper),1)[0])
  s.place()
  s.pick('target',o=>o.slot===(block?1:0))
  if(gift)s.pick('gift')
  if(block)s.pick('block',o=>o.block==='place'&&o.slot===0)
  s.next()
  s.place(2)
  assert.equal(s.g.rows[1][0],defender)
  s.pick('play',o=>o.id===skipper)
  s.pick('place')
  assert(!s.q.options.some(o=>o.target===1&&o.slot===1))
  s.pick('target',o=>o.target===1&&o.slot===0)
  assert.equal(s.q.i,3)
  assert.equal(s.g.rows[1][0],null)
  assert.equal(s.g.rows[1][1],jockey)
  assert.equal(isProtected(s.g.rows[1],1),false)
  assert.deepEqual(s.g.trash,block?[defender]:[doctor,defender])
  intact(s.g)
 })
}

test('FastPass activates Bartender from hand but the transferred Costco does not draw',()=>{
 const s=setup([disney,bartender,costco],{rival:[jockey],other:[ref,hiker],draws:[hiker,chef,skipper]})
 s.place()
 assert(s.q.extra)
 s.place(1)
 s.pick('target')
 s.pick('gift')
 s.next()
 assert.equal(s.g.rows[1][0],costco)
 assert.deepEqual(s.g.hands[0],[hiker,chef])
 assert.deepEqual(s.g.hands[1],[ref,hiker,skipper])
})

test('losing the rally puts the challenger’s own Pickle at risk',()=>{
 const s=setup([pickle])
 s.place()
 rally(s,1)
 assert.equal(s.q.i,1)
 assert(s.q.options.every(o=>o.target===0))
 s.pick('target',o=>o.id===pickle)
 s.next()
 assert.equal(s.g.rows[0][0],null)
 assert.deepEqual(s.g.hands[1].slice(-2),[pickle,chef])
})

test('empty targets never force a choice with no options',()=>{
 for(const [id,hand,rival] of [[skipper,[],[]],[bartender,[doctor],[]]]){
  const s=setup([id,...hand],{rival})
  s.place()
  s.next()
  assert.deepEqual(s.g.hands[0],[...hand,hiker])
 }
})

test('Costco draws short without recycling and the next player begins scoring-only play',()=>{
 const s=setup([costco],{trash:[dj,disney],draws:[doctor,hiker]})
 s.g.refilled=1 // The regular refill has already been used.
 s.g.hands[2].push(...s.g.deck.splice(0,s.g.deck.length-1))
 s.place();s.next()
 assert.deepEqual(s.g.hands[0],[doctor,hiker])
 assert.equal(s.g.deck.length,0)
 assert.deepEqual(s.g.trash,[dj,disney])
 assert(s.g.closing&&s.q.closing)
 s.place()
 assert.equal(s.q.i,2)
 assert.deepEqual(s.g.hands[1],[dj,contractor])
 assert.deepEqual(s.g.trash,[dj,disney])
})

test('a Rally won against an empty team cannot steal from a different seat',()=>{
 const s=setup([pickle],{rival:[]})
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
// In end-of-turn scenarios, preserve the positions that the original test
// set up. No swap may be offered before the very last regular/closing play.
function keepTeams(s,last){
 const {g}=s
 const before=g.rows.map(row=>row.slice())
 for(const offset of g.seats){
  assert.equal(s.q?.type,'finalSwap')
  assert.equal(s.q.i,(last+1+offset)%g.seats.length)
  assert.deepEqual(g.winners,[])
  s.pick('finalSwap',o=>o.pass)
 }
 assert.equal(s.q,undefined)
 assert.equal(g.turn,last)
 assert.deepEqual(g.rows.map(row=>row.slice()),before)
}

test('the normal draw precedes the final swaps and passing preserves shared victories',()=>{
 for(const leaders of [[2],[0,3]]){
  const base=[contractor,skipper,ref,chef,defender]
  const g=create(()=>.5)
  g.rows=[pad(base),...Array.from({length:3},()=>[...base,hiker])]
  for(const i of leaders)g.rows[i][0]=pickle
  g.hands=[[hiker],[contractor],[jockey],[defender]]
  g.deck=pack()
  for(const id of [...g.rows.flat().flatMap(unwrap),...g.hands.flat()].filter(x=>x!==null))g.deck.splice(g.deck.indexOf(id),1)
  intact(g)
  const it=play(g),draw=g.deck.at(-1)
  assert.equal(it.next().value.i,0)
  assert.deepEqual(it.next(0).value.options.map(o=>o.slot),[5])
  let step=it.next(0)
  assert.deepEqual(g.hands[0],[draw])
  for(const i of [1,2,3,0]){
   assert.equal(step.value.type,'finalSwap')
   assert.equal(step.value.i,i)
   assert.deepEqual(g.winners,[])
   assert(step.value.options[0].pass)
   step=it.next(0)
  }
  assert(step.done)
  assert.deepEqual(g.hands[0],[draw])
  assert.equal(g.turn,0)
  assert.deepEqual(g.winners,leaders)
  intact(g)
 }
})

test('the last spot still resolves Skipper against a full team holding Security',()=>{
 const s=setup([skipper],{team:[sheet,chef,diner,hiker,costco],rival:[defender,jockey],other:[defender,dj]})
 fillRivals(s.g)
 s.place(5)
 s.pick('target',o=>o.target===1&&o.slot===0)
 s.next()
 assert.deepEqual(s.g.winners,[])
 assert.deepEqual(s.g.hands[0],[hiker])
 assert(s.g.hands[1].includes(defender))
 s.pick('play')
 assert.deepEqual(s.q.options.map(o=>o.slot),[0])
 intact(s.g)
})

test('Security can fill the final gap off-turn and start final swaps without an end draw',()=>{
 const s=setup([skipper],{team:[sheet,chef,diner,hiker,costco],rival:[jockey,dj],other:[defender,doctor]})
 fillRivals(s.g)
 s.g.hands[2].push(s.g.rows[1][1])
 s.g.rows[1][1]=null
 s.place(5)
 s.pick('target',o=>o.target===1&&o.slot===0)
 s.pick('block',o=>o.block==='place'&&o.slot===1)
 keepTeams(s,0)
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
 const s=setup([disney,doctor],{team:[sheet,chef,diner,hiker,costco]})
 fillRivals(s.g)
 s.place(5)
 assert(s.q.extra)
 s.pick('play',o=>o.id===doctor)
 assert.equal(s.q.options.length,6)
 s.pick('place',o=>o.slot===4)
 assert.deepEqual(s.g.hands[0],[hiker])
 s.pick('recover',o=>o.id===costco)
 s.pick('recoverTo',o=>o.hand)
 assert.deepEqual(s.g.hands[0],[hiker,costco,chef])
 keepTeams(s,0)
 assert.deepEqual(s.g.hands[0],[hiker,costco,chef])
 assert(s.g.winners.length)
 intact(s.g)
})

test('fixed clockwise play continues past nine rounds if attacks keep opening gaps',()=>{
 const g=create(()=>.25,3)
 // Plain cards for the first four laps. Then repeatedly clear the next seat’s spot.
 // A synthetic deck isolates turn order and termination from the normal deck composition.
 g.hands=Array.from({length:4},()=>[hiker])
 g.deck=[...Array(40).fill(hiker),...Array(24).fill(skipper),...Array(12).fill(hiker)]
 const it=play(g)
 let step=it.next(),turns=0
 while(!step.done&&step.value.type!=='finalSwap'){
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
 for(let i=0;i<4;i++){
  assert.equal(step.value.type,'finalSwap')
  assert.equal(step.value.i,(3+turns+i)%4)
  step=it.next(0)
 }
 assert(step.done)
 assert(g.round>9)
 assert(!g.closing)
 assert(g.rows.every(r=>!r.includes(null)))
})

test('closing skips full teams, recycles only for an empty hand and skips Due Diligence',()=>{
 const s=setup([hiker],{team:[doctor,dj,defender,diner,ref],other:[],trash:[sheet],draws:[chef]})
 s.g.refilled=1 // The regular refill has already been used.
 fillRivals(s.g)
 s.g.hands[2].push(s.g.rows[1][2],s.g.rows[3][4],...s.g.deck.splice(0))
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
 keepTeams(s,3)
 assert.deepEqual(s.g.hands[3],[costco,jockey])
 assert(!s.g.log.some(e=>e.audit))
 assert(s.g.winners.length)
 intact(s.g)
})

test('drawing the last card still allows its power, then only empty hands draw from recycled cards',()=>{
 const g=create(()=>.3)
 g.deck=pack()
 function take(id){return g.deck.splice(g.deck.indexOf(id),1)[0]}
 g.hands=[[take(jockey)],[],[take(costco)],[take(hiker)]]
 g.rows[0][0]=take(chef)
 const finalCard=take(disney)
 g.trash=g.deck.splice(0)
 g.refilled=1 // Only emergency draws are left.
 g.deck.push(finalCard)
 const it=play(g)
 assert.deepEqual(it.next().value.options.map(o=>o.id),[jockey,disney])
 assert(!g.closing)
 assert.equal(it.next(1).value.type,'place')
 assert(it.next(0).value.extra)
 assert.equal(it.next(0).value.type,'place')
 let q=it.next(0).value
 assert.equal(q.i,1)
 assert(q.closing)
 assert.equal(g.hands[1].length,1)
 const recycled=g.deck.slice()
 assert(recycled.length>0)
 assert.equal(it.next(0).value.type,'place')
 q=it.next(0).value
 assert.equal(q.i,2)
 assert.deepEqual(g.hands[2],[costco])
 assert.deepEqual(g.deck,recycled)
 assert.equal(it.next(0).value.type,'place')
 assert.equal(it.next(0).value.i,3)
 assert.deepEqual(g.hands[2],[])
 assert.deepEqual(g.deck,recycled)
 intact(g)
})

test('closing takes one card from the largest hand if both piles are empty',()=>{
 const s=setup([hiker],{team:[doctor,dj,defender,diner,ref],other:[],draws:[chef]})
 fillRivals(s.g)
 const {rows,hands,deck}=s.g
 hands[2].push(rows[1][2],...deck.splice(0))
 rows[1][2]=null
 const donor=hands[2].slice()
 const [transferred]=donor.splice(Math.floor(.45*donor.length),1)
 s.place(5)
 s.next()
 assert(s.g.closing)
 assert.deepEqual(hands[1],[transferred])
 assert.deepEqual(hands[2],donor)
 s.place(2)
 keepTeams(s,1)
 assert.equal(rows[1][2],transferred)
 assert(s.g.winners.length)
 intact(s.g)
})

test('a Rally winner takes Costco into hand without triggering his draw power',()=>{
 const s=setup([pickle],{team:[chef],rival:[costco,null,null,null,defender]})
 s.place(1)
 rally(s,0)
 s.pick('target',o=>o.target===1&&o.slot===0)
 s.next()
 assert.equal(s.g.rows[1][0],null)
 assert.deepEqual(s.g.hands[0],[hiker,costco])
 assert.deepEqual(s.g.trash,[])
})

test('legacy rules: an unfinished team holding only Security cards passes without spending one',()=>{
 const s=setup([defender,defender],{draws:[defender,jockey],rules:0})
 assert.equal(s.q.options.length,1)
 s.pick('play',o=>o.pass)
 s.next()
 assert.deepEqual(s.g.rows[0].slice(),blank())
 assert.deepEqual(s.g.hands[0],[defender,defender,defender])
 assert.equal(s.g.hands[1].at(-1),jockey)
})

test('legacy rules: FastPass cannot spend Security, and skipping grants no bonus draw',()=>{
 const s=setup([defender,disney],{draws:[defender,jockey],rules:0})
 assert.deepEqual(s.q.options.map(o=>o.hand),[1])
 s.place(0,1)
 assert(s.q.extra)
 assert.equal(s.q.options.length,1)
 s.pick('play',o=>o.pass)
 s.next()
 assert.deepEqual(s.g.hands[0],[defender,defender])
 assert.equal(s.g.hands[1].at(-1),jockey)
})

test('scoring-only gap filling permits Security alongside other choices',()=>{
 const s=setup([jockey],{other:[defender,disney],draws:[hiker]})
 s.g.hands[2].push(...s.g.deck.splice(0))
 s.place()
 s.next()
 assert(s.q.closing)
 assert.deepEqual(s.q.options.map(o=>o.id),[defender,disney])
 s.place(3)
 assert.equal(s.g.rows[1][3],defender)
 assert.deepEqual(s.g.hands[1],[disney])
 intact(s.g)
})

test('all six spots use edges for scoring and any vacancy for Security',()=>{
 for(let s=0;s<6;s++){
  const adjacent=Array.from({length:6},(_,n)=>n).filter(n=>
   Math.abs(n%3-s%3)+Math.abs(Math.floor(n/3)-Math.floor(s/3))===1)
  const row=blank()
  row[s]=jockey
  assert.deepEqual(blockSpots(row,s).sort(),[0,1,2,3,4,5].filter(k=>k!==s))
  for(let n=0;n<6;n++)if(n!==s){
   row[n]=ref
   assert.equal(localScore(row,s),(s%3===0?3:1)*(adjacent.includes(n)?2:1))
   assert.equal(scoringFor(15).localScore(row,s),adjacent.includes(n)?2:0)
   row[n]=null
  }
  row.fill(doctor);row[s]=jockey
  assert.deepEqual(around(row,s).sort(),adjacent)
  assert.deepEqual(blockSpots(row,s),[])
 }
})

test('six-card trial discards one choice at a time after the opening draw and Costco',()=>{
 const s=setup([costco,doctor,jockey,diner,hiker,ref],{draws:[hiker,captain,dj]})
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
 assert.deepEqual(s.g.hands[0],[doctor,jockey,diner,hiker,ref,captain])
 s.next()
})

test('off-turn Rally winner also trims after the active player',()=>{
 const s=setup([pickle,hiker,jockey,diner,captain,ref,hiker],{other:[dj,doctor,sheet,hiker,ref,captain]})
 s.g.handLimit=6
 s.place()
 rally(s,1)
 s.pick('target')
 assert.equal(s.q.i,0)
 s.pick('trim')
 assert.equal(s.q.i,1)
 s.pick('trim',o=>o.id===pickle)
 assert.deepEqual(s.g.trash,[hiker,pickle])
 s.next()
})

test('the trial skips discards when all teams are full',()=>{
 const s=setup([costco,jockey,ref,diner,hiker],{team:[doctor,jockey,ref,captain,chef]})
 s.g.handLimit=6
 fillRivals(s.g)
 s.place(5)
 keepTeams(s,0)
 assert(s.g.winners.length)
 assert.equal(s.g.hands[0].length,7)
 intact(s.g)
})

test('default game keeps the entire hand after an oversized draw',()=>{
 const s=setup([costco,doctor,jockey,diner,hiker])
 s.place()
 assert.equal(s.g.hands[0].length,7)
 s.next()
})

test('last draw resolves the hand limit before scoring-only play begins',()=>{
 const s=setup([costco,ref,dj,captain,jockey,hiker],{draws:[doctor,diner,defender]})
 s.g.refilled=1 // The regular refill has already been used.
 s.g.handLimit=6
 s.g.trash.push(...s.g.deck.splice(0,s.g.deck.length-2))
 s.place()
 assert.equal(s.g.deck.length,0)
 assert.equal(s.q.title,'Discard 2 cards')
 assert(!s.g.closing)
 for(let j=0;j<2;j++)s.pick('trim')
 s.next()
 assert(s.g.closing&&s.q.closing)
 assert.equal(s.g.hands[0].length,6)
 assert.equal(s.g.deck.length,0)
})

test('each table size deals three cards each and checks exactly its rivals',()=>{
 for(const n of [2,3,4,5,6]){
  const g=create(()=>.25,n-1,n)
  g.peaceful=false
  assert.deepEqual(g.seats,Array.from({length:n},(_,i)=>i))
  assert.equal(g.deck.length,DECK-3*n)
  assert(g.hands.every(h=>h.length===3))
  const sheetIndex=g.deck.indexOf(sheet)
  assert.notEqual(sheetIndex,-1)
  g.hands[n-1].push(g.deck.splice(sheetIndex,1)[0])
  for(const i of g.seats.slice(0,-1)){g.rows[i][0]=g.hands[i].shift();g.rows[i][1]=g.deck.shift()}
  const it=play(g)
  assert.equal(it.next().value.i,n-1)
  assert.equal(it.next(3).value.type,'place')
  let q=it.next(0).value
  for(let i=0;i<n-1;i++){
   assert.equal(q.type,'guess')
   assert.equal(q.target,i)
   q=it.next(2).value
   assert.equal(q.type,'target')
   assert.equal(q.j,i)
   q=it.next(0).value
  }
  assert.equal(q.type,'play')
  assert.equal(q.i,0)
  assert.equal(g.hands[n-1].length,3+n)
  intact(g)
 }
})

test('starting a Chef stack consumes only the selected copy and ends the turn',()=>{
 const s=setup([chef,doctor,chef,chef])
 s.place(2,2)
 s.next()
 assert.equal(s.g.rows[0][2],chef)
 assert.deepEqual(s.g.hands[0],[chef,doctor,chef,hiker])
 const played=s.g.log.find(e=>e.msg.startsWith('played '))
 assert.equal(played.hand,2)
 assert.equal(played.delta,-1)
})

test('rules 25 build a Chef stack only one layer per play across successive turns',()=>{
 const g=create(()=>.36,0,2,undefined,25)
 g.deck=pack()
 function take(id){
  const k=g.deck.indexOf(id)
  assert.notEqual(k,-1)
  return g.deck.splice(k,1)[0]
 }
 g.hands=[[take(chef),take(doctor),take(captain)],[take(ref),take(defender),take(hiker)]]
 const draws=[],rivalDraws=[jockey,jockey,jockey,jockey,ref,ref]
 for(let n=1;n<=cards[chef].count;n++){
  draws.push(take(n===1?jockey:chef))
  if(n<=6)draws.push(take(rivalDraws[n-1]))
 }
 g.deck.push(...draws.reverse())
 const it=play(g)
 let q=it.next().value
 for(let n=1;n<=cards[chef].count;n++){
  assert.equal(q.type,'play')
  assert.equal(q.i,0)
  assert.equal(g.round,n)
  q=it.next(q.options.findIndex(o=>o.id===chef)).value
  assert.equal(q.type,'place')
  q=it.next(q.options.findIndex(o=>o.slot===1)).value
  assert.equal(q.type,'play')
  assert.equal(q.i,1)
  assert.equal(g.rows[0][1],pancakeId(n))
  assert.equal(localScore(g.rows[0],1),2*n)
  assert.equal(g.hands[0].length,3)
  assert.equal(g.trash.length,0)
  intact(g)
  if(n===cards[chef].count)break
  // A full opponent may pass, allowing the stack to keep growing.
  if(n>6)q=it.next(q.options.findIndex(o=>o.pass)).value
  else{
   q=it.next(0).value
   assert.equal(q.type,'place')
   q=it.next(0).value
  }
 }
})

test('FastPass can start a Chef stack with one copy only',()=>{
 const s=setup([disney,chef,chef])
 s.place()
 assert(s.q.extra)
 s.place(1)
 s.next()
 assert.deepEqual(s.g.rows[0].slice(0,2),[disney,chef])
 assert.deepEqual(s.g.hands[0],[chef,hiker,chef])
})

test('adding a layer instead of filling a gap costs one play and cannot bundle extras',()=>{
 const s=setup([chef,chef],{team:[pancakeId(2),jockey]})
 s.pick('play')
 assert.deepEqual(s.q.options.map(o=>o.slot).sort(),[0,2,3,4,5])
 s.pick('place',o=>o.slot===0)
 s.next()
 assert.deepEqual(s.g.hands[0],[chef,hiker])
 assert.equal(s.g.rows[0][0],pancakeId(3))
 assert.deepEqual(s.g.trash,[])
})

test('a stack remixes as one teammate and a replacement discards all its layers',()=>{
 const tower=pancakeId(3)
 const s=setup([dj],{team:[tower]})
 s.place(1)
 s.pick('remix',o=>o.row[5]===tower)
 s.next()
 assert.equal(s.g.rows[0][5],tower)
 const r=setup([jockey],{team:[tower,dj,jockey,costco,defender,doctor]})
 r.place()
 r.next()
 assert.deepEqual(r.g.trash,[chef,chef,chef])
})

for(const c of [skipper,bartender,pickle,sheet]){
 test(cards[c].name+' moves every physical Chef in the targeted stack',()=>{
  const s=setup([c,chef],{rival:[pancakeId(3)]})
  s.place()
  if(c===pickle)rally(s,0)
  if(c===sheet)for(let j=0;j<3;j++)s.pick('guess',o=>o.n===3)
  s.pick('target')
  if(c===bartender)s.pick('gift')
  s.next()
  assert.equal(s.g.rows[1][0],c===bartender?chef:null)
  const steal=c===sheet||c===pickle
  assert.deepEqual(s.g.trash,steal?[]:[chef,chef,chef])
  assert.deepEqual(s.g.hands[0],steal?[chef,hiker,chef,chef,chef]:c===bartender?[hiker]:[chef,hiker])
  if(steal)assert.equal(s.g.log.find(e=>e.target===1).delta,3)
 })
}

test('a full team cannot sacrifice a stack to play Security',()=>{
 const s=setup([skipper],{rival:[jockey,ref,doctor,dj,hiker,pancakeId(3)],other:[defender,dj]})
 s.place()
 s.pick('target',o=>o.slot===0)
 s.next()
 assert.equal(s.g.rows[1][5],pancakeId(3))
 assert.deepEqual(s.g.trash,[jockey])
})

test('closing always fills a gap with one Chef even with spare copies and a stack',()=>{
 const s=setup([hiker],{rival:[pancakeId(2)],other:[chef,chef]})
 s.g.hands[2].push(...s.g.deck.splice(0))
 s.place()
 s.next()
 assert(s.g.closing)
 s.pick('play')
 assert.deepEqual(s.q.options.map(o=>o.slot),[1,2,3,4,5])
 s.pick('place')
 assert.equal(s.q.type,'play')
 assert.equal(s.q.i,2)
 assert.deepEqual(s.g.rows[1].slice(0,2),[pancakeId(2),chef])
 assert.deepEqual(s.g.hands[1],[chef])
 intact(s.g)
})

test('a final swap moves a complete stack under Captain, changes the winner and fires no powers',()=>{
 const g=create(()=>.42,0,2)
 const tower=pancakeId(3)
 g.rows=[pad([pickle,pickle,pickle,skipper,pickle]),[tower,doctor,dj,disney,captain,costco]]
 g.hands=[[chef],[defender]]
 g.deck=pack()
 for(const id of [...g.rows.flat().flatMap(unwrap),...g.hands.flat()]){
  const k=g.deck.indexOf(id)
  assert.notEqual(k,-1)
  g.deck.splice(k,1)
 }
 intact(g)
 const it=play(g)
 assert.equal(it.next().value.type,'play')
 assert.equal(it.next(0).value.type,'place')
 let q=it.next(0).value
 assert.equal(q.type,'finalSwap')
 assert.equal(q.i,1)
 assert.equal(q.options.length,22,'Security in hand can replace any of six teammates')
 assert.deepEqual(g.rows.map(score),[16,15])
 const before=structuredClone({hands:g.hands,deck:g.deck,trash:g.trash,round:g.round})
 const start=g.log.length
 const swap=q.options.findIndex(o=>o.a===0&&o.b===1)
 assert(swap>0)
 q=it.next(swap).value
 assert.equal(q.type,'finalSwap')
 assert.equal(q.i,0)
 assert.deepEqual(g.rows[1].slice(),[doctor,tower,dj,disney,captain,costco])
 assert.equal(localScore(g.rows[1],1),12)
 assert.deepEqual(g.rows.map(score),[16,20])
 assert.deepEqual(g.winners,[])
 // Exchanging Pickle and Skipper cannot trigger a Rally or an attack.
 const last=q.options.findIndex(o=>o.a===0&&o.b===3)
 assert(last>0)
 assert(it.next(last).done)
 assert.deepEqual(g.winners,[1])
 assert.deepEqual(g.rows.map(score),[16,20])
 assert.deepEqual({hands:g.hands,deck:g.deck,trash:g.trash,round:g.round},before)
 assert.deepEqual(g.log.slice(0,g.log.length-start).map(e=>[e.i,e.swap,e.delta]),[[0,[0,3],0],[1,[0,1],0]])
 intact(g)
})

test('keep and 15 unordered swaps precede all hand choices, even with identical cards or empty hands',()=>{
 for(const n of [2,3,4,5,6]){
  const last=n-2,g=create(()=>.3,last,n)
  g.deck=pack()
  g.hands=g.seats.map(()=>[])
  g.hands[last].push(g.deck.splice(g.deck.indexOf(chef),1)[0])
  g.rows=g.seats.map(i=>pad(g.deck.splice(0,i===last?5:6)))
  const it=play(g)
  assert.equal(it.next().value.i,last)
  assert.equal(it.next(0).value.type,'place')
  let step=it.next(0)
  const initial=g.rows.map(r=>r.slice())
  for(const offset of g.seats){
   const {type,i,options}=step.value
   assert.equal(type,'finalSwap')
   assert.equal(i,(last+1+offset)%n)
   assert.equal(g.turn,i)
   assert.equal(options.length,16+6*g.hands[i].length)
   assert(options[0].pass)
   assert.deepEqual(options[0].row.slice(),initial[i])
   const pairs=new Set()
   for(const {a,b,row,label} of options.slice(1,16)){
    assert(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<b&&b<6)
    assert(label)
    pairs.add(a*6+b)
    const expected=initial[i].slice()
    expected[a]=initial[i][b]
    expected[b]=initial[i][a]
    assert.deepEqual(row.slice(),expected)
   }
   assert.equal(pairs.size,15)
   assert.equal(g.hands[i].length,i===last?1:0)
   if(i===last){
    const slots=options.slice(16).map(o=>o.slot)
    assert.deepEqual(slots.sort(),[0,1,2,3,4,5])
   }
   assert.deepEqual(g.winners,[])
   step=it.next(0)
  }
  assert(step.done)
  assert.deepEqual(g.rows.map(r=>r.slice()),initial)
  assert.equal(g.turn,last)
  assert(g.winners.length)
  intact(g)
 }
})

test('an empty deck still permits a final swap without recycling or firing play powers',()=>{
 const s=setup([chef],{team:[defender,diner,captain,doctor,dj],draws:[ref]})
 s.g.refilled=1 // The regular refill has already been used.
 fillRivals(s.g)
 s.g.trash.push(...s.g.deck.splice(0),s.g.rows[1][5])
 s.g.rows[1][5]=null
 s.place(5)
 s.next()
 assert(s.g.closing)
 s.place(5)
 const {g}=s
 const trash=g.trash.slice()
 for(const i of [2,3,0,1]){
  assert.equal(s.q.i,i)
  assert.deepEqual(g.winners,[])
  s.pick('finalSwap',o=>i===0?o.a===1&&o.b===4:o.pass)
 }
 assert(!s.q)
 assert.deepEqual(g.rows[0].slice(),[defender,dj,captain,doctor,diner,chef])
 assert.deepEqual(g.trash,trash)
 assert.deepEqual(g.deck,[])
 assert(g.winners.length)
 intact(g)
})


test('each eligible hand index can replace any teammate once, discarding the whole stack and skipping powers',()=>{
 for(const {id} of cards){
  // Identical hand cards are distinct choices. The middle card reveals which copy was spent.
  const first=id===sheet||id===23?dj:id // Investor and Gamemaster have only one copy each.
  const middle=id===diner?pickle:diner
  const s=setup([chef],{team:[ref,jockey,contractor,hiker,defender],rival:[pancakeId(3),captain],
   other:[first,middle,id],trash:[skipper],draws:[bartender,hiker]})
  const {g}=s
  fillRivals(g)
  s.place(5)
  assert.equal(s.q.type,'finalSwap')
  assert.equal(s.q.i,1)
  const before=g.rows[1].slice(),deck=g.deck.slice()
  const choices=s.q.options.slice(16)
  assert.equal(choices.length,18)
  for(const [hand,card] of g.hands[1].entries()){
   for(let slot=0;slot<6;slot++){
    const o=choices.find(o=>o.hand===hand&&o.slot===slot)
    assert(o?.label)
    // A Chef joins the Chef stack instead of replacing it.
    if(card===chef&&slot===0){
     assert.deepEqual([o.stack,o.prior,o.row[0]],[true,before[0],pancakeId(4)])
     continue
    }
    assert.equal(o.old,before[slot])
    assert.equal(o.id,card)
    const row=before.slice()
    row[slot]=card
    assert.deepEqual(o.row.slice(),row)
   }
  }
  if(id===chef)continue // Covered by the final stacking scenario.
  s.pick('finalSwap',o=>o.hand===2&&o.slot===0)
  assert.equal(s.q.type,'finalSwap')
  assert.equal(s.q.i,2)
  assert.deepEqual(g.rows[1].slice(),[id,...before.slice(1)])
  assert.deepEqual(g.hands[1],[first,middle])
  const event=g.log[0]
  assert.deepEqual([event.i,event.final,event.old,event.slot,event.hand,event.placed,event.delta],
   [1,true,pancakeId(3),0,2,id,-1])
  assert.deepEqual(g.trash,[skipper,chef,chef,chef])
  assert.deepEqual(g.deck,deck)
  assert.deepEqual(g.winners,[])
  for(const i of [2,3,0]){
   assert.equal(s.q.i,i)
   s.pick('finalSwap',o=>o.pass)
  }
  assert(!s.q)
  const totals=g.rows.map(scoringFor(g.rules).score)
  assert.deepEqual(g.winners,g.seats.filter(i=>totals[i]===Math.max(...totals)))
  intact(g)
 }
})

test('a hand replacement after deck exhaustion can change the winner without drawing or recycling',()=>{
 const g=create(()=>.5,0,2)
 g.rows=[pad([doctor,disney,skipper,costco,ref]),[defender,dj,disney,captain,doctor,ref]]
 g.hands=[[chef],[pickle]]
 const pool=pack()
 for(const id of [...g.rows.flat(),...g.hands.flat(),hiker].filter(id=>id!==null)){
  const index=pool.indexOf(id)
  assert.notEqual(index,-1)
  pool.splice(index,1)
 }
 g.trash=pool
 g.deck=[hiker]
 intact(g)
 const it=play(g)
 assert.equal(it.next().value.type,'play')
 assert.equal(it.next(0).value.type,'place')
 const q=it.next(0).value
 assert.equal(q.type,'finalSwap')
 assert.equal(q.i,1)
 assert.deepEqual(g.rows.map(score),[9,8])
 const choice=q.options.findIndex(o=>o.hand===0&&o.slot===0)
 assert(choice>=16)
 const trash=g.trash.slice()
 const last=it.next(choice).value
 assert.equal(last.type,'finalSwap')
 assert.equal(last.i,0)
 assert.deepEqual(g.hands,[[hiker],[]])
 assert.deepEqual(g.deck,[])
 assert.deepEqual(g.trash,[...trash,defender])
 assert.deepEqual(g.winners,[])
 assert(it.next(0).done)
 assert.deepEqual(g.rows.map(score),[9,14])
 assert.deepEqual(g.winners,[1])
 intact(g)
})

test('Security protects only occupied teammates other than Security that share an edge',()=>{
 for(let guard=0;guard<6;guard++){
  for(let slot=0;slot<6;slot++)for(const id of [null,defender,jockey,pancakeId(4)]){
   const row=blank()
   row[slot]=id
   row[guard]=defender
   const edge=Math.abs(guard%3-slot%3)+Math.abs(Math.floor(guard/3)-Math.floor(slot/3))===1
   assert.equal(isProtected(row,slot),edge&&id!=null&&id!==defender)
  }
 }
})

for(const c of [skipper,bartender,pickle]){
 test(cards[c].name+' cannot target a protected stack, but either of two adjacent Security cards is legal',()=>{
  const s=setup([c,costco],{rival:[defender,defender,pancakeId(3),jockey,dj,hiker]})
  s.place()
  if(c===pickle)rally(s,0)
  assert.equal(s.q.type,'target')
  assert.deepEqual(s.q.options.map(o=>o.slot).sort(),[0,1,5])
  s.pick('target',o=>o.slot===1)
  if(c===bartender)s.pick('gift',o=>o.id===costco)
  s.next()
  const row=s.g.rows[1]
  assert.equal(row[2],pancakeId(3))
  assert.equal(isProtected(row,2),false)
  assert.equal(isProtected(row,3),true)
  assert.equal(isProtected(row,4),false)
 })
}

test('losing a Rally exposes the challenger’s Security instead of the protected Pickle',()=>{
 const s=setup([pickle],{team:[defender]})
 s.place(1)
 rally(s,1)
 assert.equal(s.q.i,1)
 assert.deepEqual(s.q.options.map(o=>o.id),[defender])
 s.pick('target')
 s.next()
 assert.deepEqual(s.g.rows[0].slice(),pad([null,pickle]))
 assert.equal(s.g.hands[1].at(-2),defender)
})

test('Security does not prevent its owner from replacing a protected teammate',()=>{
 const s=setup([jockey],{team:[defender,doctor,chef,ref,dj,hiker]})
 assert.equal(isProtected(s.g.rows[0],1),true)
 s.place(1)
 s.next()
 assert.deepEqual(s.g.trash,[doctor])
 assert.equal(s.g.rows[0][1],jockey)
})

test('DJ moves protection with Security before the next rival can attack',()=>{
 const s=setup([dj],{team:[defender,doctor,null,null,hiker],other:[skipper]})
 assert.equal(isProtected(s.g.rows[0],1),true)
 assert.equal(isProtected(s.g.rows[0],4),false)
 s.place(3)
 s.pick('remix',o=>o.row[1]===doctor&&o.row[4]===hiker&&o.row[5]===defender&&o.row[3]===dj)
 s.next()
 s.place()
 assert.equal(s.q.type,'target')
 assert.deepEqual(s.q.options.map(o=>o.slot).sort(),[1,3,5])
 s.pick('target',o=>o.slot===1)
 assert.deepEqual(s.g.trash,[doctor])
 intact(s.g)
})

test('a second Security from hand may block an attack on the Security in play',()=>{
 const s=setup([skipper],{rival:[defender,chef],other:[defender,hiker]})
 s.place()
 assert.deepEqual(s.q.options.map(o=>o.slot),[0])
 s.pick('target')
 s.pick('block',o=>o.slot===3)
 s.next()
 assert.deepEqual(s.g.rows[1].slice(),pad([defender,chef,null,defender]))
 assert.deepEqual(s.g.trash,[])
 assert.equal(isProtected(s.g.rows[1],0),false)
 assert.equal(isProtected(s.g.rows[1],1),true)
})

test('the entire Chef supply stacks to 14 stars, or 28 under Captain',()=>{
 assert.equal(cards[chef].count,7)
 const team=pad([pancakeId(7)])
 assert.equal(localScore(team,0),14)
 team[3]=captain
 assert.equal(localScore(team,0),28)
 assert.throws(()=>pancakeId(9),RangeError)
})


test('DJ can Remix and then skip the optional hand trade',()=>{
 const s=setup([dj],{team:[doctor],rival:[jockey]})
 s.place(1)
 s.pick('remix',o=>o.row[5]===dj&&o.row[1]===doctor)
 assert(s.q.options.at(-1).pass)
 s.pick('tradeOut',o=>o.pass)
 s.next()
 assert.deepEqual(s.g.rows[1].slice(),pad([jockey]))
 assert(!s.g.log.some(e=>e.trade))
})

test('DJ trades only from hand for an unprotected rival without triggering either power',()=>{
 const s=setup([dj,disney],{team:[defender,ref],rival:[defender,doctor,costco],other:[pickle]})
 s.place(2)
 s.pick('remix',o=>o.pass)
 assert.deepEqual(s.q.options.map(o=>o.hand),[0,1,undefined])
 s.pick('tradeOut',o=>o.hand===0)
 assert.deepEqual([s.q.trade,s.q.gift,s.q.hand],[true,disney,0])
 assert.deepEqual(s.q.options.map(o=>o.slot),[0,2])
 s.pick('target',o=>o.slot===2)
 s.next()
 assert.deepEqual(s.g.rows[1].slice(),pad([defender,doctor,disney]))
 assert.deepEqual(s.g.rows[0].slice(),pad([defender,ref,dj]))
 assert.deepEqual(s.g.hands[0],[costco,hiker])
 assert.deepEqual(s.g.hands[1],[pickle,chef])
 assert.deepEqual(s.g.trash,[])
})

test('DJ with an empty hand can still Remix but has no trade',()=>{
 const s=setup([],{draws:[dj,hiker],rival:[dj]})
 s.place()
 s.pick('remix',o=>o.row[4]===dj)
 s.next()
 assert.equal(s.g.rows[0][4],dj)
 assert(!s.g.log.some(e=>e.trade))
})

for(const block of [true,false])test('DJ takes all Chefs into hand only if Security declines · block '+block,()=>{
 const a=pancakeId(2),b=pancakeId(3)
 const s=setup([dj,disney],{team:[a,ref],rival:[b,jockey],other:[defender]})
 s.place(2)
 s.pick('remix',o=>o.row[4]===a)
 s.pick('tradeOut',o=>o.hand===0)
 s.pick('target',o=>o.slot===0)
 assert.deepEqual([s.q.i,s.q.c,s.q.trade,s.q.gift,s.q.slot],[1,dj,true,disney,0])
 assert.deepEqual(s.g.hands[0],[disney,hiker])
 assert.equal(s.g.rows[1][0],b)
 s.pick('block',o=>block?o.slot===3:o.block==='pass')
 s.next()
 assert.equal(s.g.rows[0][4],a)
 assert.equal(s.g.rows[1][0],block?b:disney)
 assert.equal(s.g.rows[1][3],block?defender:null)
 assert.deepEqual(s.g.hands[0],block?[disney,hiker]:[chef,chef,chef,hiker])
 const trades=s.g.log.filter(e=>e.trade)
 assert.equal(trades.length,block?0:1)
 if(!block){
  const e=trades[0]
  assert.deepEqual([e.i,e.hand,e.target,e.slot,e.gift,e.removed,e.delta],[0,0,1,0,disney,b,2])
 }
 assert.deepEqual(s.g.trash,[])
 assert.deepEqual(s.g.hands[1],block?[chef]:[defender,chef])
})

test('backing out of a DJ target preserves the completed Remix and every hand card',()=>{
 const s=setup([dj,disney,ref],{rival:[costco],other:[defender]})
 s.place(2)
 s.pick('remix',o=>o.row[3]===dj)
 const prompt=structuredClone(s.q),original=JSON.stringify(s.g)
 for(const id of [ref,disney]){
  s.pick('tradeOut',o=>o.id===id)
  assert.equal(s.q.type,'target')
  assert.equal(s.q.gift,id)
  s.cancel()
  assert.deepEqual(s.q,prompt)
  assert.equal(JSON.stringify(s.g),original)
 }
 s.pick('tradeOut',o=>o.hand===1)
 s.pick('target')
 s.pick('block',o=>o.block==='pass')
 s.next()
 assert.deepEqual(s.g.rows[0].slice(),pad([null,null,null,dj]))
 assert.equal(s.g.rows[1][0],ref)
 assert.deepEqual(s.g.hands[0],[disney,costco,hiker])
 assert.equal(s.g.log.filter(e=>e.trade).length,1)
})

test('Legacy FastPass waits for Diner’s fallback before drawing, even when the turn started without a draw',()=>{
 const team=[ref,jockey,skipper,chef,hiker,captain]
 const s=setup([disney,diner],{team,other:[costco],draws:[bartender,pickle]})
 s.place(0)
 assert.deepEqual(s.g.hands[0],[diner])
 s.place(1)
 s.pick('rival',o=>o.target===1)
 s.pick('request',o=>o.id===dj)
 assert.deepEqual(s.g.hands[0],[])
 assert.equal(s.g.deck.at(-1),bartender)
 s.pick('offer')
 s.next()
 assert.deepEqual(s.g.hands[0],[costco,bartender])
 assert.deepEqual(s.g.hands[1],[pickle])
 assert.deepEqual(s.g.trash,[ref,jockey])
})

test('FastPass cannot recycle discards after Costco takes the last available card',()=>{
 const s=setup([disney,costco],{draws:[ref,captain],exhaust:true})
 s.g.refilled=1 // The regular refill has already been used.
 const trash=s.g.trash.slice()
 s.place()
 s.place(1)
 s.next()
 assert(s.g.closing)
 assert.deepEqual(s.g.hands[0],[ref,captain])
 assert.equal(s.g.deck.length,0)
 assert.deepEqual(s.g.trash,trash)
 assert(s.g.log.some(e=>e.i===0&&e.msg.startsWith('could not draw')&&e.delta===0))
})

test('Last-card Disney draws once without offering the new card as an extra play',()=>{
 const s=setup([disney],{rules:RULES,team:[chef],draws:[chef,hiker,ref]})
 s.place(0,1)
 s.place(1)
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker])
 assert.equal(s.g.hands[1].at(-1),ref)
})

test('Last-card Disney in a chain draws once for each FastPass',()=>{
 const s=setup([disney],{rules:RULES,draws:[disney,hiker,ref,skipper]})
 s.place()
 s.place(1)
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker,ref])
})

test('Rules 18: Disney played with an otherwise empty hand grants neither extra play nor bonus draw',()=>{
 const s=setup([],{rules:18,draws:[disney,hiker]})
 s.place()
 s.next()
 assert.deepEqual(s.g.hands[0],[])
 assert.equal(s.g.hands[1].at(-1),hiker)
 assert.deepEqual(s.g.log.filter(e=>e.i===0&&e.delta>0).map(e=>e.delta),[1])
})


test('Costco refills mid-draw once and a later discard cannot restart regular play',()=>{
 const s=setup([costco],{trash:[dj,disney],draws:[doctor,hiker],other:[skipper]})
 const {g}=s
 g.hands[2].push(...g.deck.splice(0,g.deck.length-1))
 assert(!g.refilled)
 assert.deepEqual(g.deck,[hiker])
 s.place()
 s.next()
 assert.equal(g.refilled,2)
 assert.deepEqual(g.hands[0],[doctor,hiker,dj])
 assert.deepEqual(g.hands[1],[skipper,disney])
 assert.deepEqual(g.trash,[])
 assert.equal(g.deck.length,0)
 assert(!g.closing)
 s.place()
 s.pick('target',o=>o.target===0)
 assert.equal(g.refilled,2)
 assert.deepEqual(g.trash,[costco])
 assert.deepEqual(g.deck,[])
 assert(s.q.closing&&g.closing)
 intact(g)
})

test('when the draw pile empties, normal play resumes from the discards after the current turn',()=>{
 const s=setup([ref],{trash:[dj,hiker,skipper],draws:[pickle]})
 const {g}=s
 g.hands[2].push(...g.deck.splice(0))
 assert(!g.refilled)
 s.place()
 s.next()
 assert.equal(g.refilled,3)
 assert(!g.closing)
 assert.equal(g.deck.length,2)
 assert.equal(g.trash.length,0)
 assert.deepEqual([...g.deck,g.hands[1].at(-1)].sort(),[dj,hiker,skipper].sort())
})

test('FastPass can use the regular refill after a power draws the last card',()=>{
 const s=setup([disney,costco],{trash:[jockey,diner],draws:[hiker,captain,ref]})
 const {g}=s
 g.hands[2].push(...g.deck.splice(0,g.deck.length-2))
 s.place()
 s.place(1)
 s.next()
 assert.equal(g.refilled,2)
 assert.deepEqual(g.hands[0],[hiker,captain,ref,jockey])
 assert.equal(g.hands[1].at(-1),diner)
 assert.deepEqual(g.trash,[])
 assert(!g.closing)
})

test('DJ can trade a Security from hand, even when the full rival holds another Security',()=>{
 const s=setup([dj,defender],{rival:[jockey,ref,doctor,dj,hiker,chef],other:[defender,disney]})
 s.place(1)
 s.pick('remix',o=>o.pass)
 s.pick('tradeOut',o=>o.id===defender)
 s.pick('target',o=>o.target===1&&o.slot===0)
 assert.deepEqual(s.g.hands[0],[jockey,hiker])
 assert.equal(s.g.rows[1][0],defender)
 assert(isProtected(s.g.rows[1],1))
 s.next()
 assert.deepEqual(s.g.hands[1],[defender,disney])
 assert.deepEqual(s.g.trash,[])
})

test('Doctor fills the final gap from discard before nested FastPass draws and final swaps',()=>{
 const s=setup([disney,disney,doctor],{team:[ref,chef],trash:[disney],draws:[hiker,skipper,jockey]})
 fillRivals(s.g)
 s.place(2)
 s.place(3)
 s.place(4)
 s.pick('recover')
 assert.deepEqual(s.g.hands[0],[hiker])
 s.pick('recoverTo',o=>o.slot===5)
 assert.deepEqual(s.g.rows[0].slice(),[ref,chef,disney,disney,doctor,disney])
 assert.deepEqual(s.g.hands[0],[hiker,skipper,jockey])
 assert.deepEqual(s.g.trash,[])
 keepTeams(s,0)
 intact(s.g)
})

test('a nested FastPass draws the last card and uses the reserve once before closing',()=>{
 const s=setup([disney,disney,jockey],{trash:[skipper],draws:[hiker,chef]})
 s.g.hands[2].push(...s.g.deck.splice(0,s.g.deck.length-1))
 s.place(0)
 s.place(1)
 s.place(2)
 s.next()
 assert.equal(s.g.refilled,1)
 assert.deepEqual(s.g.hands[0],[hiker,chef,skipper])
 assert.deepEqual(s.g.trash,[])
 assert(s.g.closing)
})

test('rules 25 allow a Chef stack as the final play',()=>{
 const g=create(()=>.42,0,2,undefined,25)
 const tower=pancakeId(3)
 g.rows=[pad([pickle,pickle,pickle,skipper,pickle]),[tower,doctor,dj,disney,ref,costco]]
 g.hands=[[chef],[chef,jockey]]
 g.deck=pack()
 for(const id of [...g.rows.flat().flatMap(unwrap),...g.hands.flat()]){
  const k=g.deck.indexOf(id)
  assert.notEqual(k,-1)
  g.deck.splice(k,1)
 }
 intact(g)
 const it=play(g)
 assert.equal(it.next().value.type,'play')
 assert.equal(it.next(0).value.type,'place')
 let q=it.next(0).value
 assert.equal(q.type,'finalSwap')
 assert.equal(q.i,1)
 const stacks=q.options.filter(o=>o.stack)
 assert.deepEqual(stacks.map(o=>[o.hand,o.slot]),[[0,0]],'only the Chef can stack, and only on the stack')
 assert(!q.options.some(o=>o.hand===0&&o.slot===0&&!o.stack),'stacking replaces the no-op Chef-for-stack replacement')
 const trash=g.trash.slice(),before=score(g.rows[1])
 q=it.next(q.options.indexOf(stacks[0])).value
 assert.equal(g.rows[1][0],pancakeId(4))
 assert.deepEqual(g.hands[1],[jockey])
 assert.deepEqual(g.trash,trash,'nothing is discarded')
 assert.equal(score(g.rows[1]),before+2)
 const e=g.log.find(e=>e.stacked)
 assert.deepEqual([e.i,e.final,e.prior,e.placed,e.slot],[1,true,tower,pancakeId(4),0])
 assert.equal(q.type,'finalSwap')
 assert.equal(q.i,0)
 assert(it.next(q.options.findIndex(o=>o.pass)).done)
 intact(g)
})

test('Security can be played like any Des, and a hand of only Security cards may still pass',()=>{
 const s=setup([defender,defender],{draws:[defender,jockey]})
 assert.equal(s.q.title,'Only Security cards')
 assert.deepEqual(s.q.options.map(o=>o.pass?'pass':o.id),[defender,defender,defender,'pass'])
 s.place(2,0)
 assert.equal(s.g.rows[0][2],defender)
 assert.deepEqual(s.g.hands[0],[defender,defender])
 assert(s.g.log.some(e=>e.i===0&&e.placed===defender&&e.msg.startsWith('played ')))
 intact(s.g)
})

test('FastPass can spend Security as the extra play and still draws',()=>{
 const s=setup([defender,disney],{draws:[defender,jockey,hiker]})
 assert.deepEqual(s.q.options.map(o=>o.hand),[0,1,2])
 s.place(0,1)
 assert(s.q.extra)
 assert.deepEqual(s.q.options.map(o=>o.pass?'pass':o.id),[defender,defender,'pass'])
 s.place(1,0)
 assert.equal(s.g.rows[0][1],defender)
 assert.equal(s.g.hands[0].length,2,'one Security left plus the FastPass draw')
 intact(s.g)
})

// Expansion roles
const [santa,concert,yoga,lawn]=[16,17,18,19]
import {lawnId,stillId,growth} from './lineup-cards.mjs'

test('Deja Vu counts only immediate horizontal teammates with 2 printed stars',()=>{
 assert.equal(cards[concert].power,'Deja Vu')
 assert.equal(cards[concert].stars,2)
 assert.equal(score(pad([concert])),2)
 assert.equal(score(pad([concert,null,null,null,null,concert])),4)
 assert.equal(score(pad([concert,dj])),6)
 assert.equal(score(pad([concert,concert,concert])),14)
 assert.equal(localScore(pad([concert,null,dj,dj]),0),2)
 assert.equal(localScore(pad([null,null,concert,dj]),2),2)
 assert.equal(localScore(pad([null,null,dj,concert]),3),2)
 assert.equal(localScore(pad([dj,concert,disney,null,dj]),1),6)
 // A stack is one qualifying neighbor, however many Chefs it contains.
 for(let n=1;n<=cards[chef].count;n++){
  assert.equal(localScore(pad([lawnId(1),concert,pancakeId(n)]),1),4)
  assert.equal(localScore(pad([pancakeId(n),concert,dj]),1),6)
 }
 assert.equal(localScore(pad([dj,concert,concert,null,captain]),1),12)
})

test('Saved games and bots keep their original Deja Vu rule across tables',()=>{
 const options=[{pass:true,row:pad([concert,ref,dj])},{row:pad([concert,dj,ref])}]
 for(const rules of [11,10,11]){
  const g=create(()=>.45,0,2)
  g.rules=rules
  g.rows[0]=pad([concert,dj,concert])
  g.rows[1]=pad([concert,null,concert])
  const [a,b]=view(g,0).players
  assert.equal(a.slots[0].power,'Deja Vu')
  assert.match(a.slots[0].condition,rules===11?/left or right/:/another Concert/)
  assert.equal(a.score,'10 ★')
  assert.equal(b.score,rules===11?'4 ★':'8 ★')
  assert.equal(bot(g,{type:'finalSwap',i:0,options}),rules===11?1:0)
 }
})

test('Santa works in round 1: the chosen player picks the card to give',()=>{
 const s=setup([santa],{other:[doctor,dj,contractor]})
 s.g.peaceful=true
 s.place()
 assert.equal(s.q.type,'rival')
 assert.equal(s.q.c,santa)
 s.pick('rival',o=>o.target===1)
 assert.equal(s.q.type,'offer')
 assert.equal(s.q.i,1)
 s.pick('offer',o=>o.id===dj)
 assert(s.g.hands[0].includes(dj))
 assert.deepEqual(s.g.hands[1].slice(0,2),[doctor,contractor])
 assert(!s.g.log.some(e=>e.blocked!=null))
 intact(s.g)
})

test('Legacy saves: Lawn Care grows two stars per mow, up to four, and wilts when skipped',()=>{
 const s=setup([jockey,hiker],{team:[lawn]})
 assert.equal(s.q.type,'mow')
 assert(s.q.options.at(-1).pass)
 s.pick('mow',o=>o.id===jockey)
 assert.equal(s.g.rows[0][0],lawnId(2))
 assert.equal(localScore(s.g.rows[0],0),3)
 assert(s.g.trash.includes(jockey))
 assert.equal(s.q.type,'play')
 intact(s.g)
 const t=setup([jockey],{team:[lawnId(2)]})
 t.pick('mow',o=>o.pass)
 assert.equal(t.g.rows[0][0],lawnId(1))
 assert(t.g.log.some(e=>e.msg==='skipped the mowing. Lawn Care wilts 1★.'))
 const u=setup([jockey,hiker],{team:[lawnId(4)]})
 assert.equal(u.q.type,'play','a fully grown lawn needs no mowing')
})

test('Yoga holds the pose for +3 only when the team is kept in the final swap',()=>{
 const g=create(()=>.42,0,2)
 g.rows=[pad([yoga,pickle,skipper,pickle,pickle]),[defender,dj,disney,captain,doctor,ref]]
 g.hands=[[chef],[jockey]]
 g.deck=pack()
 for(const id of [...g.rows.flat().flatMap(unwrap),...g.hands.flat()]){
  const k=g.deck.indexOf(id)
  g.deck.splice(k,1)
 }
 const it=play(g)
 assert.equal(it.next().value.type,'play')
 assert.equal(it.next(0).value.type,'place')
 let q=it.next(0).value
 assert.equal(q.type,'finalSwap')
 q=it.next(q.options.findIndex(o=>o.pass)).value
 assert.equal(q.i,0)
 const kept=q.options.find(o=>o.pass)
 assert.equal(kept.row[0],stillId)
 assert.equal(score(kept.row),score(g.rows[0])+3)
 assert(q.options.filter(o=>!o.pass).every(o=>!o.row.includes(stillId)))
 assert(it.next(q.options.indexOf(kept)).done)
 assert.equal(g.rows[0][0],stillId)
 assert(g.log.some(e=>/holds the pose/.test(e.msg)))
 intact(g)
})

for(const id of [defender,pickle])test('Lawn Care: a '+cards[id].stars+'★ card from hand adds exactly one star and stays out of Discard',()=>{
 const s=setup([id,hiker],{team:[lawn,lawn],rules:4,other:[ref]})
 assert.equal(s.q.type,'play')
 s.pick('play',o=>o.mow===1&&o.reserve===0)
 assert.deepEqual(s.g.tucked[0][1],[id])
 assert.equal(localScore(s.g.rows[0],1),2)
 assert.equal(s.g.trash.length,0)
 assert.equal(s.g.log[0].card,undefined)
 assert(!s.g.log[0].msg.includes(cards[id].name))
 assert(!s.q.options.some(o=>o.mow!=null))
 s.place(2)
 s.next()
})

test('A newly played Lawn Care can tuck a teammate after play, even with no hand cards',()=>{
 const s=setup([],{team:[defender],draws:[lawn],rules:4})
 s.place(1)
 assert(!s.q.options.some(o=>o.from===1))
 s.pick('endTurn',o=>o.from===0)
 assert.equal(s.g.rows[0][0],null)
 assert.deepEqual(s.g.tucked[0][1],[defender])
 s.next()
})

test('Lawn Care takes one Chef and FastPass cannot mow twice',()=>{
 const s=setup([disney,hiker],{team:[lawn,pancakeId(3)],rules:4})
 s.place(2)
 assert(s.q.extra)
 s.pick('play',o=>o.from===1&&o.mow===0)
 assert.equal(s.g.rows[0][1],pancakeId(2))
 assert(s.q.extra)
 assert(!s.q.options.some(o=>o.mow!=null))
 s.place(3)
 s.next()
})

test('Mowing moves with DJ, then the tucked card goes to Discard when Lawn Care leaves',()=>{
 const s=setup([dj,hiker],{team:[lawn],rules:4,other:[skipper]})
 s.pick('play',o=>o.reserve===1)
 s.place(1)
 s.pick('remix',o=>o.row[3]===lawnId(1))
 assert.deepEqual(s.g.tucked[0][3],[hiker])
 s.place(0)
 s.pick('target',o=>o.slot===3)
 assert.deepEqual(s.g.trash,[hiker,lawn])
 intact(s.g)
})

test('Ending a turn keeps every tucked card, even when another Lawn Care is available',()=>{
 const s=setup([hiker],{team:[lawn,lawn],rules:4,other:[ref]})
 s.pick('play',o=>o.reserve===0&&o.mow===0)
 s.place(2)
 for(const hand of [0,0,2])s.place(0,hand)
 s.place(3)
 s.pick('endTurn',o=>o.pass)
 assert.equal(s.g.rows[0][0],lawnId(1))
 intact(s.g)
})

for(const rules of [5,14])test('Rules '+rules+' · a fifth tuck still grows Lawn Care, doubles with Captain and stays distinct from Yoga',()=>{
 const s=setup([pickle,hiker],{team:[lawnId(4),yoga,null,captain],rules})
 s.g.tucked[0][0]=s.g.deck.splice(0,4)
 s.pick('play',o=>o.mow===0&&o.reserve===0)
 assert.equal(s.g.tucked[0][0].length,5)
 assert.equal(s.g.tucked[0][0].at(-1),pickle)
 assert.equal(s.g.rows[0][0],lawnId(5))
 assert.equal(scoringFor(rules).localScore(s.g.rows[0],0),12)
 assert.equal(stillId,cards.length+11)
 assert.equal(lawnId(4),cards.length+10)
 assert.equal(growth(stillId),0)
 assert.equal(growth(lawnId(5)),5)
 assert.equal(growth(lawnId(22)),22)
 assert.deepEqual(unwrap(lawnId(5)),[lawn])
 assert(!s.q.options.some(o=>o.mow!=null))
 s.place(2)
 s.next()
})

test('Saved rule 4 games retain the original four-card mowing limit',()=>{
 const s=setup([hiker,pickle],{team:[lawnId(4)],rules:4})
 s.g.tucked[0][0]=s.g.deck.splice(0,4)
 assert(!s.q.options.some(o=>o.mow!=null))
 s.place(1)
 s.next()
})

test('Rules 14 · when all loose cards are tucked, final swaps still finish with no phantom draw',()=>{
 const g=create(()=>.5,0,2)
 g.rules=14
 const loose=pack()
 loose.splice(loose.indexOf(lawn),1)
 g.rows[0][0]=lawnId(loose.length)
 g.tucked[0][0]=loose
 g.deck=[]
 g.hands=[[],[]]
 g.closing=true
 const it=play(g)
 assert.equal(it.next().value.type,'finalSwap')
 assert.equal(it.next(0).value.type,'finalSwap')
 assert(it.next(0).done)
 assert.deepEqual(g.winners,[0])
 assert.equal(scoringFor(14).score(g.rows[0]),DECK)
 intact(g)
})

test('Rule 7 DJ can change the rival pick or skip without undoing Remix',()=>{
 const s=setup([dj,disney,ref],{rules:7,rival:[defender,doctor,costco],other:[pickle]})
 s.place(2)
 s.pick('remix',o=>o.row[3]===dj)
 const prompt=structuredClone(s.q),original=JSON.stringify(s.g)
 assert.equal(prompt.trade,true)
 assert.equal(prompt.targetFirst,true)
 assert.deepEqual(prompt.options.map(o=>o.slot),[0,2,undefined])
 for(const slot of [0,2]){
  s.pick('target',o=>o.slot===slot)
  assert.equal(s.q.type,'tradeOut')
  assert.deepEqual([s.q.target,s.q.slot,s.q.targetFirst],[1,slot,true])
  assert.deepEqual(s.q.options.map(o=>o.id),[disney,ref,hiker])
  assert.equal(JSON.stringify(s.g),original)
  s.cancel()
  assert.deepEqual(s.q,prompt)
  assert.equal(JSON.stringify(s.g),original)
 }
 s.pick('target',o=>o.pass)
 s.next()
 assert.equal(s.g.rows[0][3],dj)
 assert.deepEqual(s.g.hands[0],[disney,ref,hiker])
 assert(!s.g.log.some(e=>e.trade))
})

test('Rule 7 DJ bots evaluate both halves of the swap and can decline',()=>{
 const s=setup([dj,captain,jockey],{rules:7,rival:[pancakeId(3),doctor],other:[pickle]})
 s.place()
 s.pick('remix',o=>o.pass)
 const best=()=>s.q.options[bot(s.g,s.q)]
 assert.equal(best().slot,0)
 s.pick('target',o=>o.slot===0)
 const out=best()
 assert.equal(out.id,jockey)
 s.pick('tradeOut',o=>o===out)
 s.next()
 assert.deepEqual(s.g.hands[0],[captain,chef,chef,chef,hiker])
 const skip=setup([dj,hiker],{rules:7,rival:[hiker],other:[pickle]})
 skip.place()
 skip.pick('remix',o=>o.pass)
 assert(skip.q.options[bot(skip.g,skip.q)].pass)
})

test('Only teams with at least two occupied spots can be attacked',()=>{
 for(const id of [dj,contractor,pickle,diner,skipper,bartender,sheet]){
  for(const rival of [[],[doctor],[pancakeId(2)]]){
   const s=setup([id],{rules:9,rival})
   s.place()
   if(id===dj){
    assert.equal(s.q.canTrade,false)
    s.pick('remix')
   }
   s.next()
   assert(!s.g.log.some(e=>e.audit||e.attacker!=null))
  }
  const s=setup([id],{rules:9,rival:[hiker]})
  s.g.rows[2][0]=s.g.hands[2].pop()
  s.g.rows[2][3]=s.g.hands[2].pop()
  s.place()
  if(id===dj){
   assert(s.q.canTrade)
   s.pick('remix')
  }
  if(id===sheet){
   assert.deepEqual([s.q.target,s.q.guessNumber,s.q.guessCount],[2,1,1])
   s.pick('guess',o=>o.n===1)
  }
  assert(['rival','target'].includes(s.q.type))
  assert.deepEqual([...new Set(s.q.options.filter(o=>!o.pass).map(o=>o.target))],[2])
  intact(s.g)
 }
 const gift=setup([santa],{rules:9})
 gift.place()
 assert.deepEqual(gift.q.options.map(o=>o.target),[1,2,3])
})

test('The winner can take a lone Pickle from the player who initiated the Rally',()=>{
 const s=setup([pickle],{rival:[doctor,hiker],rules:9})
 s.place()
 s.pick('rival',o=>o.target===1)
 for(let k=0;k<2;k++){
  s.pick('rps',o=>o.throw==='Rock')
  s.pick('rps',o=>o.throw==='Paper')
 }
 assert.equal(s.q.i,1)
 s.pick('target',o=>o.target===0&&o.id===pickle)
 assert(s.g.rows[0].every(id=>id==null))
 assert(s.g.hands[1].includes(pickle))
 s.next()
})

test('Buffet consumes every adjacent stack once, shedding Lawn Care tucks and leaving diagonals',()=>{
 const s=setup([diner,ref],{team:[pancakeId(3),null,lawnId(2),chef,defender],rules:12})
 const {g}=s
 const lawnCards=g.deck.splice(0,2)
 g.tucked[0][2]=lawnCards.slice()
 s.place(1)
 const eat=s.q.options.find(o=>o.eat===1)
 assert.deepEqual(eat.food,[0,2,4])
 assert.equal(eat.meal,5)
 assert.equal(eat.discarded,2)
 s.pick('endTurn',o=>o.eat===1)
 assert.deepEqual(g.trash,lawnCards)
 assert.deepEqual(g.tucked[0][1],[chef,chef,chef,lawn,defender])
 assert.equal(scoringFor(12).localScore(g.rows[0],1),10)
 assert.equal(scoringFor(12).localScore([...g.rows[0].slice(0,4),captain,null],1),20)
 assert.deepEqual(g.rows[0].slice(2),[null,chef,null,null])
 s.next()
})

test('Hungry Diners can wait, eat independently, or consume a fed Diner and his meal',()=>{
 const s=setup([diner],{team:[diner,null,diner,null,doctor],rules:12})
 assert.ok(!s.q.options.some(o=>o.eat!=null))
 s.place(1)
 assert.deepEqual(s.q.options.filter(o=>o.eat!=null).map(o=>o.eat),[0,1,2])
 s.pick('endTurn',o=>o.eat===0)
 assert.equal(scoringFor(12).localScore(s.g.rows[0],0),2)
 s.next()
 const t=setup([diner],{team:[diner,pancakeId(3)],rules:12})
 t.pick('play',o=>o.eat===0)
 t.place(1)
 assert.deepEqual(t.q.options.filter(o=>o.eat!=null).map(o=>o.eat),[1])
 t.pick('endTurn',o=>o.eat===1)
 assert.equal(scoringFor(12).localScore(t.g.rows[0],1),8)
 assert.deepEqual(t.g.tucked[0][1],[SPENT_DINER,chef,chef,chef])
 t.next()
})

test('Eating before play keeps the normal play, Remix moves the meal and replacement discards it',()=>{
 const s=setup([dj,ref],{team:[diner,chef],rules:12})
 s.pick('play',o=>o.eat===0)
 const fed=s.g.rows[0][0]
 s.place(1)
 s.pick('remix',o=>o.row[4]===fed&&o.row[1]===dj)
 assert.deepEqual(s.g.tucked[0][4],[chef])
 assert.equal(scoringFor(12).localScore(s.g.rows[0],4),2)
 s.next()
 const t=setup([ref],{team:[fed,doctor,dj,defender,skipper,captain],rules:12})
 t.g.tucked[0][0]=t.g.deck.splice(t.g.deck.indexOf(chef),1)
 t.place(0)
 assert.deepEqual(t.g.trash,[chef,SPENT_DINER])
 t.next()
})

test('Mow and Buffet coexist. A hungry Diner can decline his last chance before Final Optimization',()=>{
 const s=setup([chef,ref],{team:[diner,lawn],rules:12})
 s.pick('play',o=>o.mow===1&&o.reserve===1)
 s.pick('play',o=>o.eat===0)
 assert.deepEqual(s.g.trash,[ref])
 s.place(1)
 s.next()
 const g=create(()=>.42,0,2)
 g.rules=12
 g.rows=[pad([diner,chef,doctor,dj,defender]),[chef,doctor,dj,defender,diner,ref]]
 g.hands=[[ref],[chef]]
 const it=play(g)
 assert.ok(it.next().value.options.some(o=>o.eat===0))
 it.next(0)
 const last=it.next(0).value
 assert.equal(last.type,'endTurn')
 assert.ok(last.options.some(o=>o.eat===0))
 for(let k=0;k<2;k++){
  const q=it.next(0).value
  assert.equal(q.type,'finalSwap')
  assert.ok(q.options.every(o=>o.eat==null))
 }
 assert.ok(it.next(0).done)
 assert.equal(scoringFor(12).localScore(g.rows[0],0),0)
})

test('Remix preserves the exact meal of a stationary Diner beside an equal-size meal',()=>{
 const fed=buffet([diner,chef,null,null,null,null],0).row[0]
 const s=setup([dj],{team:[fed,fed],rules:12})
 for(const [i,id] of [chef,contractor].entries()){
  s.g.tucked[0][i]=s.g.deck.splice(s.g.deck.indexOf(id),1)
 }
 s.place(3)
 s.pick('remix',o=>o.row[1]===fed&&o.row[2]===fed&&o.row[3]===dj)
 assert.deepEqual(s.g.tucked[0].slice(0,3),[[],[contractor],[chef]])
 s.next()
})

test('A discarded Diner cannot eat again after Doctor recovers him',()=>{
 // A full-team replacement can discard a fed Diner. Recover that same copy.
 const fed=buffet([diner,chef,null,null,null,null],0).row[0]
 const t=setup([doctor],{team:[fed,chef,dj,defender,skipper,captain],rules:12})
 t.g.tucked[0][0]=t.g.deck.splice(t.g.deck.indexOf(ref),1)
 t.place(0)
 t.pick('recover',o=>o.id===SPENT_DINER&&o.card.spent)
 t.pick('recoverTo',o=>o.slot===1)
 assert.equal(t.g.rows[0][1],SPENT_DINER)
 assert.equal(buffet(t.g.rows[0],1),null)
 t.next()
})

test('Diner keeps the name, timing and attack status from the original deal',()=>{
 for(const [rules,power,timing,stars,attack] of [
  [11,'Gluten-free Menu','play',3,true],
  [12,'Buffet','score',0,false],
  [13,'Gluten-Free Menu','play',0,false],
  [14,'Gluten-Free Menu','play',2,false],
  [15,'Gluten-Free Menu','play',2,false]
 ]){
  const card=scoringFor(rules).getCard(diner)
  assert.equal(card.name,rules>=13?'Dining Des':'Diner Des')
  assert.deepEqual([card.power,card.timing,card.stars,card.attack],[power,timing,stars,attack])
 }
})

test('Gluten-Free Menu waits for commitment and consumes only edge neighbors before checking for a full team',()=>{
 const s=setup([diner,ref],{team:[pancakeId(3),null,lawnId(2),chef,defender,dj],rules:13})
 const {g}=s
 fillRivals(g)
 const lawnCards=g.deck.splice(0,2)
 g.tucked[0][2]=lawnCards.slice()
 s.pick('play',o=>o.id===diner)
 s.cancel()
 assert.deepEqual(g.rows[0].slice(),[pancakeId(3),null,lawnId(2),chef,defender,dj])
 assert.deepEqual(g.tucked[0][2],lawnCards)
 s.place(1)
 assert.deepEqual(g.trash,lawnCards)
 assert.deepEqual(g.tucked[0][1],[chef,chef,chef,lawn,defender])
 assert.deepEqual(g.rows[0].slice(2),[null,chef,null,dj])
 assert.equal(g.rows[0][0],null)
 assert.equal(scoringFor(13).localScore(g.rows[0],1),10)
 assert.equal(g.log.filter(e=>e.eat===1).length,1)
 s.next()
})

test('Dining cannot store an unused play power or trigger it on movement or recovery',()=>{
 const s=setup([chef],{team:[diner],rules:13})
 s.place(1)
 assert.deepEqual(s.g.rows[0].slice(0,2),[diner,chef])
 s.next()
 const t=setup([dj],{team:[diner,chef],rules:13})
 assert(!t.q.options.some(o=>o.eat!=null))
 t.place(2)
 t.pick('remix',o=>o.row[4]===diner&&o.row[1]===chef)
 t.next()
 assert.deepEqual(t.g.tucked[0][4],[])
 const u=setup([doctor],{team:[chef],trash:[diner],rules:13})
 u.place(2)
 u.pick('recover',o=>o.id===diner)
 u.pick('recoverTo',o=>o.slot===1)
 assert.deepEqual(u.g.rows[0].slice(0,3),[chef,diner,doctor])
 u.next()
})

test('Gluten-Free Menu consumes a previous meal on a FastPass play before drawing',()=>{
 const fed=buffet(pad([diner,chef]),0).row[0]
 const s=setup([disney,diner],{team:[fed],rules:13})
 s.g.tucked[0][0]=s.g.deck.splice(s.g.deck.indexOf(chef),1)
 s.place(2)
 assert(s.q.extra)
 s.place(1)
 assert.deepEqual(s.g.tucked[0][1],[diner,chef,disney])
 assert.equal(scoringFor(13).localScore(s.g.rows[0],1),6)
 assert.deepEqual(s.g.hands[0],[hiker,chef])
 s.next()
})

for(const rules of [13,14])test('Rules '+rules+' · replacing a fed Dining releases its meal and returns a playable copy to discard',()=>{
 const fed=buffet(pad([diner,chef]),0).row[0]
 const s=setup([diner],{team:[fed,doctor,ref,skipper,dj,pickle],rules})
 s.g.tucked[0][0]=s.g.deck.splice(s.g.deck.indexOf(chef),1)
 s.place(0)
 assert.deepEqual(s.g.trash,[chef,diner])
 assert.deepEqual(s.g.tucked[0][0],[doctor,skipper])
 assert.equal(scoringFor(rules).localScore(s.g.rows[0],0),4)
 s.next()
})

test('gap filling and Final Optimization place Dining without opening more spots',()=>{
 const g=create(()=>.42,0,2)
 g.closing=true
 g.rows=[pad([ref,chef,doctor,dj,defender]),[chef,doctor,dj,defender,pickle,ref]]
 g.hands=[[diner],[diner]]
 const it=play(g)
 assert.equal(it.next().value.type,'play')
 assert.equal(it.next(0).value.type,'place')
 const final=it.next(0).value
 assert.equal(final.type,'finalSwap')
 assert.equal(final.i,1)
 const swap=final.options.findIndex(o=>o.id===diner&&o.slot===1)
 assert.notEqual(swap,-1)
 assert.equal(it.next(swap).value.type,'finalSwap')
 assert.ok(it.next(0).done)
 assert.deepEqual(g.rows[0].slice(),[ref,chef,doctor,dj,defender,diner])
 assert.deepEqual(g.rows[1].slice(),[chef,diner,dj,defender,pickle,ref])
 assert(!g.log.some(e=>e.eat!=null))
})

test('a bot places Dining beside Security to preserve the Ref and Pickle double',()=>{
 const s=setup([diner],{team:[pickle,ref,defender],rules:13})
 s.pick('play',o=>o.id===diner)
 const choice=s.q.options[bot(s.g,s.q)]
 assert.equal(choice.slot,5)
 s.pick('place',o=>o===choice)
 assert.deepEqual(s.g.tucked[0][5],[defender])
 assert.equal(scoringFor(13).localScore(s.g.rows[0],0),6)
 s.next()
})

test('Dining and Lawn Care explain their shared movement cost',()=>{
 const fine=' (discard stack if this card moves)'
 assert.equal(cards[diner].condition,'Eat up to 2 adjacent cards by placing them under this card. Score the total ★ value of eaten cards. (Can’t eat if team is full. Loses meal if moved.)')
 assert.equal(scoringFor(17).getCard(diner).condition,'Eat two adjacent cards. Place them under this card. +1★ per card. A stack counts as one pick. (discard stack if this card moves)')
 const mow='Once per turn, you may place one card from your hand under this card. +1★ for each'
 assert.equal(scoringFor(14).getCard(lawn).condition,mow+'.'+fine)
 assert.equal(cards[lawn].condition,'Once per turn, you may tuck 1 card from your hand here, then draw 1. +1★ each, up to +4★. (Mowing doesn’t count as a move. Discard the stack if Lawn Care moves.)')
})

test('Feed Dining pancakes: a stack uses one pick and every Chef earns its on-card value',()=>{
 for(const [second,points] of [[null,8],[defender,8],[pancakeId(2),12]]){
  const s=setup([diner],{team:[pancakeId(3),null,second],rules:RULES,draws:[hiker]})
  s.pick('play',o=>o.id===diner)
  s.pick('place',o=>o.slot===1)
  const meal=s.g.log.find(e=>e.eat===1)
  assert.deepEqual(meal.food,second==null?[0]:[0,2])
  assert.equal(meal.mealBonus,points-2)
  assert.deepEqual(s.g.tucked[0][1],[chef,chef,chef,...unwrap(second)])
  assert.equal(localScore(s.g.rows[0],1),points)
  intact(s.g)
 }
})

test('Dining commits a pair only on placement, counting all Chefs but only the Lawn Care host',()=>{
 const s=setup([diner,ref],{team:[pancakeId(3),null,lawnId(2),chef,defender,dj],rules:14})
 const {g}=s
 fillRivals(g)
 const grass=g.deck.splice(0,2)
 g.tucked[0][2]=grass.slice()
 s.pick('play',o=>o.id===diner)
 assert.deepEqual(s.q.options.map(o=>[o.slot,o.spare]),[[1,0],[1,2],[1,4]])
 s.cancel()
 assert.deepEqual(g.rows[0],[pancakeId(3),null,lawnId(2),chef,defender,dj])
 assert.deepEqual(g.tucked[0][2],grass)
 assert.deepEqual(g.trash,[])
 s.pick('play',o=>o.id===diner)
 s.pick('place',o=>o.spare===4)
 assert.deepEqual(g.trash,grass)
 assert.deepEqual(g.tucked[0][1],[chef,chef,chef,lawn])
 assert.deepEqual(g.rows[0].slice(2),[null,chef,defender,dj])
 assert.equal(g.rows[0][0],null)
 assert.equal(localScore(g.rows[0],1),6)
 assert.equal(g.log.filter(e=>e.eat===1).length,1)
 s.next()
})

test('Dining eats what is available immediately and cannot save its power',()=>{
 for(const team of [[],[chef]]){
  const s=setup([diner],{team,rules:14})
  s.pick('play',o=>o.id===diner)
  assert.equal(s.q.options.filter(o=>o.slot===1).length,1)
  s.pick('place',o=>o.slot===1)
  assert.deepEqual(s.g.tucked[0][1],team)
  assert.equal(localScore(s.g.rows[0],1),2+team.length)
  assert.equal(s.g.log.filter(e=>e.eat===1).length,team.length)
  s.next()
 }
})

test('FastPass Dining discards the old meal before swallowing a fed teammate',()=>{
 const fed=buffet(pad([diner,chef]),0).row[0]
 const s=setup([disney,diner],{team:[fed],rules:14})
 s.g.tucked[0][0]=s.g.deck.splice(s.g.deck.indexOf(chef),1)
 s.place(2)
 assert(s.q.extra)
 s.place(1)
 assert.deepEqual(s.g.tucked[0][1],[diner,disney])
 assert.deepEqual(s.g.trash,[chef])
 assert.equal(localScore(s.g.rows[0],1),4)
 s.next()
})

test('Remix releases the moved meal but keeps an equally full stationary Dining intact',()=>{
 const fed=buffet(pad([diner,chef]),0).row[0]
 const s=setup([dj],{team:[fed,fed],rules:14})
 for(const [i,id] of [chef,contractor].entries()){
  s.g.tucked[0][i]=s.g.deck.splice(s.g.deck.indexOf(id),1)
 }
 s.place(3)
 s.pick('remix',o=>o.row[1]===fed&&o.row[2]===fed&&o.row[3]===dj)
 assert.deepEqual(s.g.tucked[0].slice(0,3),[[],[contractor],[]])
 assert.deepEqual(s.g.rows[0].slice(0,3),[null,fed,diner])
 assert.deepEqual(s.g.trash,[chef])
 s.next()
})

test('Final Optimization swapping two equally fed Dining cards loses both meals',()=>{
 const fed=buffet(pad([diner,chef]),0).row[0]
 const s=setup([ref],{team:[fed,fed,chef,dj,defender],rules:14})
 const {g}=s
 for(const [i,id] of [chef,contractor].entries())g.tucked[0][i]=g.deck.splice(g.deck.indexOf(id),1)
 fillRivals(g)
 s.place(5)
 for(let i=0;i<3;i++)s.pick('finalSwap',o=>o.pass)
 s.pick('finalSwap',o=>o.a===0&&o.b===1)
 assert.deepEqual(g.rows[0].slice(0,2),[diner,diner])
 assert.deepEqual(g.tucked[0].slice(0,2),[[],[]])
 assert.deepEqual(g.trash,[chef,contractor])
 intact(g)
})

test('Dining counts as one 2★ teammate regardless of meal size, and Captain doubles the whole value',()=>{
 const fed=buffet(pad([diner,chef,null,ref]),0).row[0]
 const row=[dj,concert,captain,costco,chef,fed]
 assert.deepEqual(row.map((_,i)=>localScore(row,i)),[2,6,2,1,2,10])
 assert.equal(score(row),23)
 for(const id of [diner,fed]){
  const neighbors=pad([hiker,id,concert])
  assert.equal(localScore(neighbors,0),1)
  assert.equal(localScore(neighbors,2),4)
  assert.equal(scoringFor(13).localScore(neighbors,0),3)
  assert.equal(scoringFor(13).localScore(neighbors,2),2)
 }
})

test('a bot choosing two neighbors at the same placement keeps Captain to double Dining',()=>{
 const s=setup([diner],{team:[ref,null,defender,chef,captain,dj],rules:14})
 s.pick('play',o=>o.id===diner)
 const choice=s.q.options[bot(s.g,s.q)]
 assert.equal(choice.spare,4)
 s.pick('place',o=>o===choice)
 assert.equal(localScore(s.g.rows[0],1),8)
 s.next()
})

test('Inside Rail scores the two left spots on empty and full teams without any adjacent bonus',()=>{
 const c=cards[jockey]
 assert.deepEqual([c.name,c.stars,c.badge,c.power,c.condition],['Jockey Des',1,'★1','Inside Rail','+2★ in the left column.'])
 for(const rules of [0,11,13,14,15]){
  const old=scoringFor(rules).getCard(jockey)
  assert.deepEqual([old.stars,old.badge,old.power,old.condition],[0,'★0','Photo Finish','+1★ per adjacent card.'])
 }
 for(const [slot,points] of [3,1,1,3,1,1].entries()){
  const row=blank()
  row[slot]=jockey
  assert.equal(localScore(row,slot),points)
  assert.equal(scoringFor(15).localScore(row,slot),0)
  row.fill(doctor)
  row[slot]=jockey
  assert.equal(localScore(row,slot),points)
  assert.equal(scoringFor(15).localScore(row,slot),slot%3===1?3:2)
 }
})

test('Moving Jockey in Final Optimization recalculates both the column and Ref, leaving the printed 1★ for Hiker',()=>{
 const s=setup([chef],{team:[hiker,jockey,pickle,ref,defender],rules:16})
 fillRivals(s.g)
 s.place(5)
 for(const i of [1,2,3]){
  assert.equal(s.q.i,i)
  s.pick('finalSwap',o=>o.pass)
 }
 const row=s.g.rows[0]
 assert.equal(localScore(row,1),1)
 assert.equal(localScore(row,0),5)
 const swap=o=>o.a===0&&o.b===1
 const preview=s.q.options.find(swap).row
 assert.equal(localScore(preview,0),6)
 assert.equal(localScore(preview,1),5)
 s.pick('finalSwap',swap)
 assert.deepEqual(s.g.rows[0],preview)
 assert.equal(s.q,undefined)
 intact(s.g)
})

test('Dining can finish the game without opening slots, including a full-team replacement',()=>{
 for(const prior of [null,hiker]){
  const team=[pancakeId(3),prior,defender,pickle,ref,jockey]
  const s=setup([diner],{team,rules:RULES})
  fillRivals(s.g)
  s.pick('play',o=>o.id===diner)
  assert.equal(s.q.options.filter(o=>o.slot===1).length,1)
  s.pick('place',o=>o.slot===1)
  assert.equal(s.q.type,'finalSwap')
  assert.deepEqual([...s.g.rows[0]],[pancakeId(3),diner,defender,pickle,ref,jockey])
  assert.deepEqual(s.g.tucked[0][1],[])
  intact(s.g)
 }
})

test('Rules 17 still offers the three saved meal choices on the last spot',()=>{
 const s=setup([diner],{team:[pancakeId(3),null,defender,pickle,ref,jockey],rules:17})
 s.pick('play',o=>o.id===diner)
 assert.equal(s.q.options.length,3)
 s.pick('place',o=>o.spare===4)
 assert.equal(localScore(s.g.rows[0],1),6)
 assert.deepEqual(s.g.tucked[0][1],[chef,chef,chef,defender])
 intact(s.g)
})

const earlySix=[ref,jockey,skipper,chef,captain,hiker]
test('Optimize draws even with cards in hand and commits one of 15 swaps without spending a card',()=>{
 const s=setup([doctor,costco],{team:earlySix,rules:RULES,draws:[dj,diner]})
 assert.equal(s.q.optimize,true)
 assert.equal(s.q.options.filter(o=>o.a!=null).length,15)
 assert.deepEqual(s.g.hands[0],[doctor,costco,dj])
 s.pick('play',o=>o.hand===0)
 s.cancel()
 assert.equal(s.q.optimize,true)
 s.pick('play',o=>o.a===0&&o.b===5)
 s.next()
 assert.deepEqual([...s.g.rows[0]],[hiker,jockey,skipper,chef,captain,ref])
 assert.deepEqual(s.g.hands[0],[doctor,costco,dj])
 assert.equal(s.g.log.filter(e=>e.optimize).length,1)
 assert(!s.q.optimize)
})

test('Optimize replacements still trigger Costco, and FastPass cannot start another Optimize',()=>{
 const s=setup([costco,doctor],{team:earlySix,rules:RULES,draws:[dj,diner,pickle]})
 s.place(1)
 s.next()
 assert.deepEqual(s.g.hands[0],[doctor,dj,diner,pickle])
 assert.deepEqual(s.g.trash,[jockey])
 const extra=setup([disney,ref],{team:earlySix,rules:RULES})
 extra.place(1)
 assert(extra.q.extra)
 assert(!extra.q.optimize)
 assert(!extra.q.options.some(o=>o.a!=null))
})

test('rules 25 allow a swap after mowing the last hand card',()=>{
 const s=setup([],{team:[19,...earlySix.slice(1)],rules:25,draws:[doctor]})
 s.pick('play',o=>o.mow===0)
 assert.deepEqual(s.g.hands[0],[])
 assert.equal(s.q.optimize,true)
 s.pick('play',o=>o.a===0&&o.b===1)
 s.next()
 assert.equal(s.g.rows[0][1],19)
 assert.deepEqual(s.g.trash,[doctor])
})

test('rules 21 keeps full-team draw restrictions and the old move list',()=>{
 const s=setup([doctor,costco],{team:earlySix,rules:21})
 assert.equal(s.q.skippedDraw,true)
 assert.deepEqual(s.q.options.map(o=>o.hand??o.pass),[0,1,true])
 assert.deepEqual(s.g.hands[0],[doctor,costco])
})

test('Rules 24 replay · FastPass in the last spot offers only a swap or keep, then draws once',()=>{
 for(const keep of [false,true]){
  const s=setup([disney,costco],{team:earlySix.slice(0,5),rules:24})
  s.place(5)
  assert(s.q.extra&&s.q.optimize)
  assert.equal(s.q.options.length,16)
  assert(s.q.options.every(o=>o.pass||o.a<o.b))
  assert.deepEqual(s.g.hands[0],[costco,hiker])
  s.pick('play',o=>keep?o.pass:o.a===0&&o.b===5)
  s.next()
  assert.deepEqual([...s.g.rows[0]],keep?[ref,jockey,skipper,chef,captain,disney]:[disney,jockey,skipper,chef,captain,ref])
  assert.deepEqual(s.g.hands[0],[costco,hiker,chef])
  assert.equal(s.g.log.filter(e=>e.optimize).length,keep?0:1)
 }
})

test('Rules 24 replay · a last-card Disney still swaps before drawing and entering Final Optimization',()=>{
 const g=create(()=>.4,0,2,undefined,24)
 g.rows=[earlySix.slice(0,5).concat(null),earlySix.slice()]
 g.hands=[[],[]]
 g.deck=[costco,disney]
 const it=play(g)
 assert.equal(it.next().value.type,'play')
 assert.equal(it.next(0).value.type,'place')
 const q=it.next(0).value
 assert(q.optimize&&q.extra)
 assert.deepEqual(g.hands[0],[])
 const final=it.next(q.options.findIndex(o=>o.a===0&&o.b===1)).value
 assert.equal(final.type,'finalSwap')
 assert.equal(final.i,1)
 assert.deepEqual(g.hands[0],[costco])
 assert.equal(g.rows[0][0],jockey)
 assert.equal(it.next(0).value.type,'finalSwap')
 it.next(0)
 assert.equal(g.finalPositions[0].row[0],jockey)
})

test('Rules 24 replay · chained Disney filling spot six finishes the swap before both draws',()=>{
 const s=setup([disney,disney],{team:earlySix.slice(0,4),rules:24,draws:[dj,hiker,chef]})
 s.place(4)
 assert(s.q.extra&&!s.q.optimize)
 s.place(5)
 assert(s.q.extra&&s.q.optimize)
 assert.deepEqual(s.g.hands[0],[dj])
 s.pick('play',o=>o.pass)
 s.next()
 assert.deepEqual(s.g.hands[0],[dj,hiker,chef])
})

test('saved rules 23 still offer replacement after sixth-slot Disney',()=>{
 const s=setup([disney,costco],{team:earlySix.slice(0,5),rules:23})
 s.place(5)
 assert(s.q.extra&&!s.q.optimize)
 assert(s.q.options.some(o=>o.id===costco))
})

test('sixth Disney offers a hand replacement with its power, then draws before Final Optimization',()=>{
 const g=create(()=>.4,0,2)
 g.rows=[earlySix.slice(0,5).concat(null),earlySix.slice()]
 g.hands=[[disney],[]]
 g.deck=[dj,hiker,chef,costco]
 const it=play(g)
 assert.equal(it.next().value.type,'play')
 assert.equal(it.next(0).value.type,'place')
 const q=it.next(0).value
 assert(q.extra&&!q.optimize)
 assert.deepEqual(q.options.map(o=>o.id),[costco,undefined])
 const place=it.next(0).value
 assert.equal(place.type,'place')
 assert.equal(place.options.length,6)
 assert.equal(it.next(0).value.type,'endTurn')
 assert.equal(it.next(0).value.type,'finalSwap')
 assert.equal(g.rows[0][0],costco)
 assert.deepEqual(g.trash,[ref])
 assert.deepEqual(g.hands[0],[chef,hiker,dj])
})
test('sixth Disney draws when alone but skipping an available replacement skips the draw',()=>{
 for(const skip of [false,true]){
  const s=setup([disney],{team:earlySix.slice(0,5),rules:RULES,draws:[skip?costco:chef,hiker]})
  if(!skip)s.place(3,1)
  s.place(5)
  if(skip)s.pick('play',o=>o.pass)
  s.next()
  assert.deepEqual(s.g.hands[0],[skip?costco:hiker])
 }
})

test('free Chefs stack repeatedly before a play and mowing remains independent',()=>{
 const s=setup([chef,chef,ref],{team:[chef,19],draws:[hiker],rules:RULES})
 s.place(0)
 s.place(0)
 assert.equal(s.g.rows[0][0],pancakeId(3))
 assert.equal(s.g.turnNumber,1)
 assert.deepEqual(s.g.hands[0],[ref,hiker])
 s.pick('play',o=>o.mow===1&&o.reserve===0)
 s.place(2)
 s.next()
 assert.equal(s.g.rows[0][2],hiker)
})

test('a free stack or legacy mow spending the last card ends a full-team turn',()=>{
 for(const [first,draw,rules] of [[chef,chef,RULES],[chef,chef,28],[19,hiker,28]]){
  const s=setup([],{team:[first,hiker,captain,jockey,ref,chef],draws:[chef,draw],rules})
  assert(s.q.optimize)
  assert.deepEqual(s.g.hands[0],[chef,draw])
  s.place(5)
  if(first===chef)s.place(0)
  else s.pick('play',o=>o.mow===0)
  s.next()
  assert.equal(s.g.hands[0].length,0)
 }
})

test('the final slot allows free stacking before the finale, never during it',()=>{
 const g=create(()=>.4,0,2)
 g.rows=[pad([captain,ref,doctor,jockey,hiker]),[chef,ref,hiker,dj,captain,jockey]]
 g.hands=[[chef,chef],[chef]]
 g.deck=[hiker,chef]
 const it=play(g)
 assert.equal(it.next().value.type,'play')
 assert.equal(it.next(0).value.type,'place')
 let q=it.next(0).value
 for(const height of [2,3]){
  assert.equal(q.type,'endTurn')
  const k=q.options.findIndex(o=>o.hand===0)
  const p=it.next(k).value
  assert.deepEqual(p.options.map(o=>o.slot),[5])
  assert.equal(it.next(-1).value.type,'endTurn')
  it.next(k)
  q=it.next(0).value
  assert.equal(g.rows[0][5],pancakeId(height))
 }
 assert.equal(g.turnNumber,1)
 assert.equal(q.type,'finalSwap')
 assert(!q.options.some(o=>o.stack||o.hand===0&&o.slot===0))
 assert(q.options.some(o=>o.hand===0&&o.slot===1))
 assert.equal(it.next(0).value.type,'finalSwap')
 assert(it.next(0).done)
 assert.equal(g.rows[0][5],pancakeId(3))
})

test('free stacking during FastPass preserves the extra play and draws only for a real play',()=>{
 const s=setup([disney,chef],{team:[chef],draws:[hiker,ref],rules:RULES})
 s.place(1)
 assert(s.q.extra)
 s.place(0)
 assert(s.q.extra)
 assert.deepEqual(s.g.hands[0],[hiker])
 s.place(2)
 s.next()
 assert.deepEqual(s.g.hands[0],[ref])
})

test('Weekly Mowing replenishes the tucked card before playing a teammate',()=>{
 const s=setup([],{team:[19],draws:[jockey,hiker,ref],rules:RULES})
 s.pick('play',o=>o.mow===0&&o.reserve===0)
 assert.deepEqual(s.g.hands[0],[hiker,ref])
 s.place(1)
 s.next()
 assert.deepEqual(s.g.hands[0],[ref])
 intact(s.g)
})

test('Rules 27 offer a choice after depletion, even when the player mows first',()=>{
 const s=setup([],{team:[19],draws:[jockey,hiker,ref],rules:27})
 assert.deepEqual(s.g.hands[0],[jockey,hiker])
 assert.equal(s.g.log[0].delta,2)
 s.pick('play',o=>o.mow===0&&o.reserve===0)
 assert.deepEqual(s.g.hands[0],[hiker])
 s.place(1)
 s.next()
 assert.equal(s.g.hands[0].length,0)
 assert.equal(s.g.hands[1].at(-1),ref)
})

test('Rules 26 keep the single draw on replay. A nonempty hand always draws one',()=>{
 for(const [rules,hand] of [[26,[]],[RULES,[jockey]]]){
  const s=setup(hand.slice(),{rules,draws:[ref,hiker]})
  assert.deepEqual(s.g.hands[0],[...hand,ref])
  assert.equal(s.g.deck.at(-1),hiker)
 }
})

test('An empty hand can draw across a reshuffle but cannot force a second refill',()=>{
 const s=setup([],{draws:[jockey],exhaust:true,rules:RULES})
 assert(s.g.refilled)
 assert.equal(s.g.hands[0].length,2)
 intact(s.g)
 for(const closing of [true,false]){
  const g=create(()=>.4,0,2)
  g.hands[0]=[]
  g.closing=closing
  g.refilled=1
  g.trash=[chef]
  g.deck=closing?[ref,hiker]:[hiker]
  assert.equal(play(g).next().value.type,'play')
  assert.deepEqual(g.hands[0],[hiker])
  assert.deepEqual(g.trash,[chef])
 }
})

test('One Takeout discards the whole Chef stack, then Doctor recovers only one card',()=>{
 const s=setup([skipper],{rules:RULES,rival:[pancakeId(3),jockey],other:[doctor],draws:[hiker,ref]})
 s.place()
 s.pick('target',o=>o.target===1&&o.slot===0)
 s.next()
 assert.equal(s.g.rows[1][0],null)
 assert.deepEqual(s.g.trash,[chef,chef,chef])
 s.place(0)
 s.pick('recover',o=>o.id===chef)
 s.pick('recoverTo',o=>o.hand===true)
 assert.deepEqual(s.g.hands[1],[ref,chef])
 assert.deepEqual(s.g.trash,[chef,chef])
 intact(s.g)
})

test('One successful Investor steal puts every layer of a Chef stack into hand separately',()=>{
 const s=setup([sheet],{rules:RULES,rival:[defender,pancakeId(3)],other:[defender,doctor],draws:[hiker,ref]})
 s.place()
 s.pick('guess',o=>o.n===2)
 s.pick('target',o=>o.slot===1&&o.target===1)
 s.next()
 assert.deepEqual(s.g.hands[0],[hiker,chef,chef,chef])
 assert.equal(s.g.rows[1][1],null)
 assert.deepEqual(s.g.trash,[])
 intact(s.g)
})

test('Free team stacking combines whole stacks in either direction and reopens normal placement',()=>{
 const s=setup([ref],{rules:RULES,team:[pancakeId(2),jockey,doctor,captain,hiker,pancakeId(2)],draws:[hiker]})
 assert(s.q.optimize)
 assert.deepEqual(s.q.options.filter(o=>o.mergeFrom!=null).map(o=>[o.mergeFrom,o.mergeTo]),[[0,5],[5,0]])
 s.pick('play',o=>o.mergeFrom===0&&o.mergeTo===5)
 assert.equal(s.g.rows[0][5],pancakeId(4))
 assert.equal(s.g.rows[0][0],null)
 assert.deepEqual(s.g.hands[0],[ref,hiker])
 assert(!s.q.optimize)
 s.place(0)
 s.next()
})

test('After playing Chef, combine team slots repeatedly for free without another regular play',()=>{
 const s=setup([chef],{rules:RULES,team:[chef,chef],draws:[hiker]})
 s.place(4)
 s.pick('endTurn',o=>o.mergeFrom===0&&o.mergeTo===4)
 s.pick('endTurn',o=>o.mergeFrom===4&&o.mergeTo===1)
 assert.deepEqual(s.g.rows[0].slice(),pad([null,pancakeId(3)]).slice())
 assert.deepEqual(s.g.hands[0],[hiker])
 s.next()
})

test('Team stacking is unavailable on old replays and in Final Optimization',()=>{
 const s=setup([ref],{rules:27,team:[chef,chef]})
 assert(!s.q.options.some(o=>o.mergeFrom!=null))
 const g=create(()=>.4,0,2)
 g.rows=[[chef,chef,doctor,jockey,hiker,null],[chef,chef,hiker,dj,captain,jockey]]
 g.hands=[[ref],[chef]]
 g.deck=[hiker,chef]
 const it=play(g)
 it.next()
 it.next(0)
 const end=it.next(0).value
 assert.equal(end.type,'endTurn')
 assert(end.options.some(o=>o.mergeFrom===0))
 const final=it.next(0).value
 assert.equal(final.type,'finalSwap')
 assert(!final.options.some(o=>o.mergeFrom!=null||o.stack))
})
test('Doctor adds a recovered Chef to a single Chef or an existing stack, even on a full team',()=>{
 for(const full of [false,true])for(const height of [1,3]){
  const s=setup([doctor],{team:[null,pancakeId(height),ref,pickle,diner,full?hiker:null],trash:[captain,chef],rules:RULES})
  s.place()
  s.pick('recover',o=>o.id===chef)
  s.pick('recoverTo',o=>o.slot===1)
  const event=s.g.log.find(e=>e.recovered)
  assert.equal(s.g.rows[0][1],pancakeId(height+1))
  assert.equal(event.placed,pancakeId(height+1))
  assert.equal(event.old,null)
  assert.deepEqual(s.g.trash,[captain])
  s.next()
 }
})
