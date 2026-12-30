// Test Weekly Mowing with the same generator and decision indices as a live game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {create,play,cards,LAWN,lawnId,unwrap,localScore,score} from './lineup.mjs'

const [doctor,dj,costco,,ref,defender,jockey,contractor,pickle,diner,skipper,,,chef,captain,hiker]=cards.map(c=>c.id)
const full=[doctor,costco,ref,jockey,pickle,diner]
const pack=cards.flatMap(c=>Array(c.count).fill(c.id))
const sorted=ids=>ids.toSorted((a,b)=>a-b)

// Each array inside a team represents the actual face-down cards under one
// Lawn Care. Track their identities, not just their count, across moves.
function deal(hand,team,rival=[],rules=6,draw){
 const g=create(()=>.5,0,2)
 g.rules=rules
 g.peaceful=false
 g.hands=[hand.slice(),[ref]]
 for(const [i,row] of [team,rival].entries())row.forEach((card,s)=>{
  if(Array.isArray(card)){
   g.tucked[i][s]=card.slice()
   g.rows[i][s]=lawnId(card.length)
  }else g.rows[i][s]=card
 })
 const onTable=()=>[...g.hands.flat(),...g.rows.flat().flatMap(unwrap),...g.tucked.flat(2),...g.trash]
 g.deck=pack.slice()
 for(const id of onTable()){
  const index=g.deck.indexOf(id)
  assert.notEqual(index,-1,'fixture exhausted '+cards[id].name)
  g.deck.splice(index,1)
 }
 if(draw!=null){
  const index=g.deck.indexOf(draw)
  assert.notEqual(index,-1)
  g.deck.push(...g.deck.splice(index,1))
 }
 const game=play(g)
 let q=game.next().value
 function pick(type,match){
  assert.equal(q?.type,type)
  const index=q.options.findIndex(match)
  assert.notEqual(index,-1,'missing choice in '+type)
  const selection=q.options[index]
  q=game.next(index).value
  assert.deepEqual(sorted([...g.deck,...onTable()]),pack,'every physical card accounted for')
  return selection
 }
 function place(slot){
  pick('play',o=>o.hand===0)
  pick('place',o=>o.slot===slot)
 }
 return {g,get q(){return q},pick,place}
}

test('Weekly Mowing accepts only a hand card and still allows a normal play',()=>{
 const s=deal([pickle,jockey],[LAWN,defender])
 const options=s.q.options.filter(o=>o.mow===0)
 assert.deepEqual(options.map(o=>o.reserve),s.g.hands[0].map((_,i)=>i))
 assert(options.every(o=>o.from==null))
 s.pick('play',o=>o.mow===0&&o.reserve===0)
 assert.deepEqual(s.g.tucked[0][0],[pickle])
 assert.equal(localScore(s.g.rows[0],0),2)
 assert(!s.q.options.some(o=>o.mow!=null))
 s.place(2)
 assert.equal(s.g.rows[0][2],jockey)
 assert.equal(s.q.i,1)
 assert.deepEqual(s.g.trash,[])
})

test('Weekly Mowing after placement never offers a teammate as a sacrifice',()=>{
 const s=deal([LAWN,defender],[jockey])
 s.place(1)
 assert(s.q.options.every(o=>o.pass||o.mow===1&&o.reserve!=null&&o.from==null))
 s.pick('endTurn',o=>o.reserve===0)
 assert.deepEqual(s.g.tucked[0][1],[defender])
 assert.equal(s.g.rows[0][0],jockey)
})

test('Remix keeps a stationary lawn when an identical stack moves past it',()=>{
 const s=deal([dj],[[pickle],[doctor]])
 s.place(2)
 s.pick('remix',o=>o.row[0]===dj&&o.row[1]===lawnId(1)&&o.row[2]===lawnId(1))
 assert.deepEqual(s.g.rows[0].slice(0,3),[dj,lawnId(1),LAWN])
 assert.deepEqual(s.g.tucked[0].slice(0,3),[[],[doctor],[]])
 assert.deepEqual(s.g.trash,[pickle])
})

test('Remix only releases cards from lawns that actually changed spots',()=>{
 const s=deal([dj],[[pickle,defender],[doctor],jockey])
 s.place(3)
 s.pick('remix',o=>o.row[0]===lawnId(2)&&o.row[1]===lawnId(1)&&o.row[2]===dj&&o.row[3]===jockey)
 assert.deepEqual(s.g.tucked[0].slice(0,2),[[pickle,defender],[doctor]])
 assert.deepEqual(s.g.trash,[])
})

function finalTurn(){
 const s=deal([jockey,contractor],[[pickle],[doctor],[defender,diner],costco,ref],full)
 s.place(5)
 s.pick('endTurn',o=>o.pass)
 s.pick('finalSwap',o=>o.pass)
 assert.equal(s.q.i,0)
 return s
}

test('Final swap releases both explicitly moved lawns, even with identical bonuses',()=>{
 const s=finalTurn()
 const preview=s.pick('finalSwap',o=>o.a===0&&o.b===1)
 assert.deepEqual(s.g.rows[0].slice(0,3),[LAWN,LAWN,lawnId(2)])
 assert.deepEqual(s.g.tucked[0].slice(0,3),[[],[],[defender,diner]])
 assert.deepEqual(sorted(s.g.trash),sorted([pickle,doctor]))
 assert.equal(score(preview.row),score(s.g.rows[0]))
})

test('Final swap with another teammate removes growth only from the moved lawn',()=>{
 const s=finalTurn()
 const preview=s.pick('finalSwap',o=>o.a===2&&o.b===3)
 assert.equal(s.g.rows[0][3],LAWN)
 assert.deepEqual(s.g.tucked[0].slice(0,4),[[pickle],[doctor],[],[]])
 assert.deepEqual(sorted(s.g.trash),sorted([defender,diner]))
 assert.equal(score(preview.row),score(s.g.rows[0]))
})

test('Final replacement discards tucked cards and the removed lawn exactly once',()=>{
 const s=finalTurn()
 s.pick('finalSwap',o=>o.slot===2&&o.hand===0)
 assert.equal(s.g.rows[0][2],contractor)
 assert.deepEqual(s.g.tucked[0].slice(0,3),[[pickle],[doctor],[]])
 assert.deepEqual(s.g.trash,[defender,diner,LAWN])
})

test('An attack removing Lawn Care discards its growth under the removed card',()=>{
 const s=deal([skipper],[],[[defender,pickle]])
 s.place(0)
 s.pick('target',o=>o.slot===0)
 assert.deepEqual(s.g.tucked[1][0],[])
 assert.equal(s.g.rows[1][0],null)
 assert.deepEqual(s.g.trash,[defender,pickle,LAWN])
})

test('Saved rule 5 games still allow team sacrifices and carry growth through Remix',()=>{
 const s=deal([dj],[LAWN,jockey],[],5)
 s.pick('play',o=>o.mow===0&&o.from===1)
 s.place(1)
 s.pick('remix',o=>o.row[2]===lawnId(1))
 assert.deepEqual(s.g.tucked[0][2],[jockey])
 assert.deepEqual(s.g.trash,[])
})

test('An empty hand leaves no Weekly Mowing prompt, even with a teammate available',()=>{
 const s=deal([],[LAWN,jockey],[],6,LAWN)
 // The normal draw is Lawn Care, the last remaining copy at the top of the deck.
 s.place(2)
 assert.equal(s.g.hands[0].length,0)
 assert.equal(s.q.i,1)
 assert.deepEqual(s.g.rows[0].slice(0,3),[LAWN,jockey,LAWN])
})

test('DJ takes a bare Lawn Care into hand and discards only the tucked cards',()=>{
 const s=deal([dj,contractor],[],[[pickle,doctor]])
 s.place(0)
 s.pick('remix',o=>o.pass)
 s.pick('tradeOut',o=>o.hand===0)
 s.pick('target',o=>o.slot===0)
 assert.equal(s.g.hands[0][0],LAWN)
 assert.equal(s.g.rows[1][0],contractor)
 assert.deepEqual(s.g.tucked[1][0],[])
 assert.deepEqual(s.g.trash,[pickle,doctor])
})

test('Rules 15 · a +4 lawn cannot consume the lone draw needed to finish the table',()=>{
 const team=[contractor,dj,chef,[costco,pickle,diner,doctor],hiker]
 const s=deal([],team,full,15,jockey)
 assert.deepEqual(s.g.hands[0],[jockey])
 assert.deepEqual(s.q.options.map(o=>o.id),[jockey])
 s.place(5)
 assert.equal(s.q.type,'finalSwap')
 assert.equal(s.g.rows[0][5],jockey)
 assert.equal(localScore(s.g.rows[0],3),5)
 assert.deepEqual(s.g.tucked[0][3],team[3])
})

test('Rules 15 · the fourth tuck still adds 1★ and doubles with Captain, with no fifth end-of-turn offer',()=>{
 const team=[[costco,pickle,doctor],null,null,captain]
 const s=deal([jockey,diner],team,[],15)
 s.place(1)
 s.pick('endTurn',o=>o.mow===0&&o.reserve===0)
 assert.equal(s.g.rows[0][0],lawnId(4))
 assert.equal(localScore(s.g.rows[0],0),10)
 assert.equal(s.q.i,1)
 const t=deal([jockey,diner],[s.g.tucked[0][0],null,null,captain],[],15)
 t.place(1)
 assert.equal(t.q.i,1)
 assert.equal(t.q.type,'play')
})

test('Rules 15 · filling one lawn leaves another eligible, still only once per turn',()=>{
 const s=deal([jockey,diner],[[costco,pickle,doctor,ref],[defender]],[],15)
 const options=s.q.options.filter(o=>o.mow!=null)
 assert.deepEqual(options.map(o=>o.mow),s.g.hands[0].map(()=>1))
 s.pick('play',o=>o.mow===1&&o.reserve===1)
 assert(!s.q.options.some(o=>o.mow!=null))
 assert.equal(s.g.rows[0][0],lawnId(4))
 assert.equal(s.g.rows[0][1],lawnId(2))
 s.place(2)
 assert.equal(s.q.i,1)
})
