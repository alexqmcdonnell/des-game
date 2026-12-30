import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../lineup.mjs'
import {botView,newGame,verifiedFinish} from '../checkpoint.mjs'

const stack=M.pancakeId(3)
function scene(card=10,{rules=54,other=[7,2],victim=[stack,2],block=false}={}){
 const g=M.create(()=>.31,0,3,undefined,rules)
 g.peaceful=false
 g.hands=[[card,2],[block?5:2],[7]]
 g.deck=Array(30).fill(6)
 for(const [seat,team] of [[1,victim],[2,other]])g.rows[seat].splice(0,team.length,...team)
 const it=M.play(g)
 let q=it.next().value
 function pick(type,idx=0){
  assert.equal(q.type,type)
  q=it.next(idx).value
 }
 pick('play')
 pick('place')
 return {g,pick,get q(){return q}}
}
test('Major hit remembers the chosen opponent, including AI vs AI. Expires after two responses',()=>{
 const s=scene()
 s.pick('target')
 const [hit]=s.g.grudges
 assert.deepEqual(hit,{victim:1,attacker:0,cost:6,round:1,expires:2,action:4})
 assert.deepEqual(s.g.log[s.g.log.length-hit.action].grudge,hit)
 assert.deepEqual(botView(s.g,1).grudges,[hit])
 for(let round=1;round<3;round++){
  while(s.g.round===round){
   assert.deepEqual(s.g.grudges,[hit])
   s.pick(s.q.type)
  }
 }
 assert.deepEqual(s.g.grudges,[])
})
test('No grudge on a forced target, minor loss, blocked attack or old rules',()=>{
 for(const setup of [{other:[2]},{victim:[8,2]},{victim:[4,8]},{block:true},{rules:53}]){
  const s=scene(10,setup)
  s.pick('target')
  if(setup.block)s.pick('block')
  assert.equal(s.g.grudges?.length??0,0,JSON.stringify(setup))
  assert(!s.g.log.some(e=>e.grudge))
 }
})
test('Net damage counts bonuses lost on neighboring cards and discounts the replacement',()=>{
 const ref=scene(10,{victim:[4,8,null,8]})
 ref.pick('target')
 assert.equal(ref.g.grudges[0].cost,7)
 for(const id of [1,11]){
  const s=scene(id)
  if(id===1)s.pick('remix')
  s.pick('target')
  s.pick(id===1?'tradeOut':'gift')
  assert.equal(s.g.grudges[0].cost,5)
 }
})
test('Investor audits everyone. Rally and Riff Off defenders did not initiate the attack',()=>{
 const audit=scene(12)
 audit.pick('guess',1)
 audit.pick('target')
 assert.deepEqual(audit.g.grudges,[])
 for(const attack of [8,22])for(const won of [true,false]){
  const s=scene(attack)
  s.g.rows[0][1]=stack
  s.pick('rival')
  if(attack===8)for(let point=0;point<2;point++){
   s.pick('rps',+won)
   s.pick('rps',+!won)
  } else {
   s.pick('riff',+won)
   s.pick('riff',+!won)
  }
  s.pick('target',won?0:1)
  assert.equal(s.g.grudges.length,+won)
 }
})
test('Close calls lean toward retaliation without ignoring a better target or changing Santa',()=>{
 const g=M.create(()=>.32,0,3,undefined,54)
 for(const seat of [1,2])g.rows[seat].splice(0,2,8,2)
 g.round=4
 g.grudges=[{victim:0,attacker:2,round:3,expires:4,cost:6,action:4}]
 function choose(style,c=10){
  const q={type:c===10?'target':'rival',c,i:0,options:[1,2].map(target=>({target,slot:0}))}
  return q.options[M.bot(botView(g,0),q,style,3)].target
 }
 for(const style of ['balanced','engine','rush','attack']){
  for(const c of [10,7,8,22])assert.equal(choose(style,c),2)
  assert.equal(choose(style,16),1)
  g.rows[1][0]=stack
  assert.equal(choose(style),1)
  g.rows[1][0]=8
  g.round=5
  assert.equal(choose(style),1)
  g.round=4
 }
})
test('A full solo replay reconstructs AI vs AI grudges without extra moves or RNG draws',()=>{
 const engine={...M,RULES:54}
 let seen=false
 for(let seed=0;seed<5&&!seen;seed++){
  const session=newGame(engine,{seed,players:6,mixed:true})
  let moves=0
  while(session.q){
   assert(++moves<1000)
   session.advance(session.pending??0)
  }
  const replay=verifiedFinish(engine,session.finish())
  assert.deepEqual(replay.rows,session.g.rows)
  const hits=g=>g.log.filter(e=>e.grudge).map(e=>e.grudge)
  assert.deepEqual(hits(replay),hits(session.g))
  assert.deepEqual(replay.grudges,[])
  seen=hits(replay).some(hit=>hit.victim!==0&&hit.attacker!==0)
 }
 assert(seen)
})
test('payback requires real damage to the right player during the grudge',()=>{
 for(const [attacker,expires,block,expected] of [[1,2,false,91],[2,2,false,undefined],[1,0,false,undefined],[1,2,true,undefined]]){
  const s=scene(10,{block,victim:[8,2]})
  s.g.grudges=[{victim:0,attacker,expires,action:91}]
  s.pick('target')
  if(block)s.pick('block')
  assert.equal(s.g.log.find(e=>e.payback)?.payback,expected)
 }
})
