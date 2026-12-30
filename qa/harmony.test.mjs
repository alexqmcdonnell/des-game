import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../lineup.mjs'
import {botTalk} from '../bot-talk.mjs'
function scene({rules=55,own=[],other=[6,2],hand=[2],rival=[7],draw=4}={}){
 const g=M.create(()=>.31,0,2,undefined,rules)
 g.peaceful=false
 g.rows[0].splice(0,own.length,...own)
 g.rows[1].splice(0,other.length,...other)
 g.hands=[[22,...hand],rival.slice()]
 g.deck=Array(26).fill(draw)
 const it=M.play(g)
 let q=it.next().value
 function act(type,fn=()=>true){
  assert.equal(q.type,type)
  const idx=q.options.findIndex(fn)
  assert(idx>=0,type)
  q=it.next(idx).value
 }
 act('play');act('place');act('rival');act('riff');act('riff')
 return {g,act,get q(){return q}}
}
test('Free plays use powers, with no reward draw or change to normal turn order',()=>{
 const {g,act,...start}=scene({rival:[6]})
 assert(start.q.harmony)
 assert.deepEqual(g.hands,[[2,4],[6]])
 act('play');act('place')
 assert.deepEqual(g.hands,[[4,4,4],[6]])
 assert.equal(g.turn,1)
 assert.equal(g.turnNumber,1)
 act('play');act('place')
 assert.equal(g.turn,1)
 assert.equal(g.turnNumber,2)
 assert.deepEqual(g.hands[1],[4,4])
})
test('Full players can swap before final optimization even without a hand',()=>{
 const s=scene({own:[14,1,2,4,6],other:[14,1,2,4,6,8],hand:[14],rival:[]})
 for(const i of [0,1]){
  assert.equal(s.q.i,i)
  assert(s.q.optimize && s.q.harmony)
  assert(s.g.rows[i].filter(id=>id===14).length===1)
  s.act('play',o=>o.a===0&&o.b===1)
  assert.equal(s.g.rows[i][1],14)
 }
 assert.equal(s.q.type,'finalSwap')
})
test('An unplayable hand skips only that seat, with no illegal Captain or bonus draw',()=>{
 const s=scene({own:[14],hand:[14],draw:14})
 assert.equal(s.q.i,1)
 assert(s.q.harmony)
 assert.deepEqual(s.g.hands[0],[14,14])
})
test('Nested Riff Off resolves both moves before resuming the outer reward',()=>{
 const s=scene({own:[2],rival:[22,6]})
 s.act('play',o=>o.pass)
 s.act('play');s.act('place');s.act('rival');s.act('riff');s.act('riff')
 for(const i of [1,0]){
  assert.equal(s.q.i,i)
  assert(s.q.harmony)
  s.act('play',o=>o.pass)
 }
 assert.equal(s.g.turnNumber,2)
 assert.equal(s.g.turn,1)
})
test('Older matches still draw for Harmonize',()=>{
 const s=scene({rules:54})
 assert.equal(s.g.log.find(e=>e.riff).riff,'draw')
 assert.equal(s.g.hands[0].length,3)
 assert.equal(s.g.hands[1].length,3)
})
test('Riff talk comes only from a participating bot, before any choice',()=>{
 for(const bots of [[0],[1],[0,1],[2],[]]){
  const event={i:0,riffChallenge:1}
  botTalk(bots,['attack','engine'])({rules:55,log:[event]},0)
  assert.equal(!!event.talk,bots.some(i=>i<2))
  if(event.talk)assert(bots.includes(event.talk.speaker))
 }
})
