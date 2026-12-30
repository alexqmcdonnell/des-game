import test from 'node:test'
import assert from 'node:assert/strict'
import {cards,create,play,view,score} from './lineup.mjs'

// Arrange a single legal deck for a reproducible sequence. Seat n-1 leads,
// so round one crosses seat zero and ends on a different seat from the lead.
function deal(n,plans,discard=[]){
 const g=create(()=>.5,n-1,n)
 assert.equal(g.peaceful,true)
 g.deck.push(...g.hands.flat())
 function take(id){
  const k=g.deck.indexOf(id)
  assert(k>=0,'The deck has enough '+cards[id].name+' copies')
  return g.deck.splice(k,1)[0]
 }
 g.trash.push(...discard.map(take))
 const order=g.seats.map(k=>(g.first+k)%n)
 for(const [k,seat] of order.entries())g.hands[seat]=plans[k].map(take)
 for(const hand of g.hands)while(hand.length<3)hand.push(g.deck.pop())
 assert.equal(g.deck.length+g.trash.length+g.hands.flat().length,cards.reduce((a,c)=>a+c.count,0))
 const stream=play(g)
 let q=stream.next().value
 function choose(type,predicate=()=>true){
  assert.equal(q.type,type)
  const k=q.options.findIndex(predicate)
  assert.notEqual(k,-1,'Expected a legal '+type+' choice')
  q=stream.next(k).value
 }
 function place(id,slot=0){
  choose('play',o=>o.id===id)
  choose('place',o=>o.slot===slot)
  if(q?.type==='endTurn')choose('endTurn',o=>o.pass)
 }
 return {g,order,choose,place,get q(){return q}}
}

// All five sword cards plus Due Diligence. DJ can still move his own teammates.
const prompts=new Map([[1,'target'],[7,'rival'],[8,'rival'],[10,'target'],[11,'target'],[12,'guess'],[22,'rival']])
test('the opening covers both Attacks and Special Attacks',()=>{
 assert.deepEqual([...prompts.keys()],cards.filter(c=>c.attack).map(c=>c.id))
})
for(const n of [2,3,4,5,6]){
 for(const [id,prompt] of prompts){
  test(n+' seats · '+cards[id].power+' waits until round three, even with FastPass',()=>{
   for(const extra of [false,true]){
    const plans=Array.from({length:n},()=>[13])
    plans[0].push(5) // A defender and legal targets are already available.
    plans[n-1]=extra?[3,id]:[id]
    const t=deal(n,plans),{g,order}=t
    for(const seat of order.slice(0,-1)){
     assert.equal(t.q.i,seat)
     t.place(13)
    }
    const actor=order.at(-1)
    assert.equal(t.q.i,actor)
    assert.equal(g.round,1)
    if(extra){
     t.place(3)
     assert.equal(t.q.extra,true)
    }
    t.place(id,extra?1:0)
    if(id===1)t.choose('remix',o=>o.row[5]===1)
    assert.equal(g.rows[actor][id===1?5:extra?1:0],id)
    assert.equal(g.hands[actor].length,3)
    assert.equal(g.trash.length,0)
    assert(!g.log.some(e=>e.audit||e.blocked!=null||e.trade||e.rally))
    for(const seat of order.slice(0,-1))assert.equal(g.rows[seat][0],13)
    assert.equal(t.q.type,'play')
    assert.equal(t.q.i,g.first)
    assert.equal(g.round,2)
    assert.equal(view(g,actor).peaceful,true)
   }

   // Attacks stay off through round 2 and fire from round 3.
   // Plain scorers to fill two laps, so no other power interrupts.
   const fill=[13,13,13,6,6,15]
   const plans=Array.from({length:n},(_,k)=>[fill[k],fill[k]])
   plans[0]=[13,id,id]
   const t=deal(n,plans)
   for(const [k,seat] of t.order.entries()){
    assert.equal(t.q.i,seat)
    t.place(fill[k])
   }
   assert.equal(t.g.round,2)
   t.place(id,1)
   if(id===1)t.choose('remix')
   assert.equal(t.q.type,'play','no attack in round 2')
   assert.equal(t.q.i,t.order[1])
   for(const [k,seat] of t.order.entries()){
    if(!k)continue
    assert.equal(t.q.i,seat)
    t.place(fill[k],1)
   }
   assert.equal(t.g.round,3)
   t.place(id,2)
   if(id===1)t.choose('remix')
   assert.equal(t.q.type,prompt)
   assert.equal(t.q.i,t.g.first)
   assert.equal(t.q.c,id)
   if(id===12){
    const hand=t.g.hands[t.g.first],before=hand.slice()
    for(const seat of t.order.slice(1)){
     assert.equal(t.q.target,seat)
     t.choose('guess',o=>o.n===3)
     assert.equal(t.q.j,seat)
     t.choose('target',o=>o.target===seat)
     assert.equal(t.g.rows[seat][0],null)
    }
    assert.deepEqual(hand,before.concat(t.order.slice(1).map((_,k)=>fill[k+1])))
   }
  })
 }

 test(n+' seats · chained FastPass draws and a Captain double work in round one',()=>{
  const plans=Array.from({length:n},()=>[13])
  plans[0]=[3,3,14]
  const t=deal(n,plans),{g,order}=t
  t.place(3)
  t.place(3,1)
  assert.equal(t.q.extra,true)
  t.place(14,3)
  assert.equal(g.hands[g.first].length,3)
  assert.equal(g.round,1)
  assert.equal(t.q.i,order[1])
  assert.equal(score(g.rows[g.first]),8) // Captain doubles the Disney directly above.
 })

 test(n+' seats · ordinary powers, scoring and Defender still work',()=>{
  const plans=Array.from({length:n},()=>[13])
  plans[0]=[3,2,10] // Disney, Costco, then Skipper next turn
  plans[1]=[0,5] // Doctor with a Defender in hand
  const t=deal(n,plans,[4]),{g,order}=t
  const [lead,rival]=order
  t.place(3)
  assert.equal(t.q.extra,true)
  t.place(2,1)
  assert.equal(g.hands[lead].length,5) // 3 + turn draw − two plays + two Costco draws + FastPass draw
  assert.equal(t.q.i,rival)
  t.place(0)
  t.choose('recover',o=>o.id===4)
  t.choose('recoverTo',o=>o.slot===1)
  assert.deepEqual(g.trash,[])
  assert.equal(g.rows[rival][1],4)
  for(const seat of order.slice(2)){
   assert.equal(t.q.i,seat)
   t.place(13)
  }
  assert.equal(g.round,2)
  g.peaceful=false // Jump to when attacks are live (round 3 in a peaceful opening).
  t.place(10,2)
  t.choose('target',o=>o.target===rival&&o.slot===1)
  assert.equal(t.q.i,rival)
  t.choose('block',o=>o.block==='place'&&o.slot===2)
  assert.deepEqual(g.rows[rival].slice(0,3),[0,4,5])
  assert.equal(score(g.rows[lead]),5) // Disney 2 + Costco 1 + Skipper 2
 })
}
