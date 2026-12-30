import {test} from 'node:test'
import assert from 'node:assert/strict'
import {table} from './online/engine.mjs'
import {botView} from './checkpoint.mjs'
import {botTalk} from './bot-talk.mjs'
import {bot,pancakeId,getCard} from './lineup.mjs'

const stack=pancakeId(3)
const attack={i:0,target:1,card:getCard(stack),slot:1}
const targets={type:'target',i:0,c:10,options:[{target:1},{target:2}]}
function scene(){
 const notify=botTalk([1,2],[null,'engine','attack'],0)
 const rows=Array.from({length:3},()=>Array(6).fill(null))
 const g={log:[],rows,rules:28,get hands(){throw Error('private')},rand(){throw Error('game RNG')}}
 return {rows,put(event,q=targets,turn=10){
  const before=g.log.length
  g.log.unshift({...event})
  notify(g,before,q,turn,4)
  assert.equal(g.log.length,before+1)
  return g.log[0].talk
 }}
}

test('Only voluntary public damage triggers an upset bot. Payback requires a successful counterhit.',()=>{
 assert(!scene().put(attack,{...targets,options:[{target:1}]}))
 assert(!scene().put({...attack,card:getCard(8)}))
 assert(!scene().put({...attack,gift:8,removed:pancakeId(2)}))
 const {put}=scene()
 const reaction=put(attack)
 assert.equal(reaction.speaker,1)
 assert.equal(reaction.target,0)
 assert.doesNotMatch(reaction.prefix+reaction.suffix,/owe you|[A-Z,.]/)
 assert(!put({i:0,blocked:10,slot:0,attacker:1},{type:'block'},11))
 const counter={i:1,target:0,slot:2,card:getCard(10)}
 const reply=put(counter,{type:'block'},11)
 assert.equal(reply.speaker,1)
 assert.equal(reply.target,0)
 assert(!put(counter,{type:'block'},14))
 const later=scene()
 later.put(attack)
 assert(!later.put(counter,{type:'block'},17))
})

test('Callouts identify a public vulnerable combo once with no score or private info',()=>{
 const {put,rows}=scene()
 const event={i:0,placed:stack}
 rows[0][1]=stack
 rows[0][0]=5
 assert(!put(event))
 rows[0][0]=2
 const alert=put(event)
 assert(alert.speaker>0)
 assert.equal(alert.target,0)
 assert.match(alert.suffix,/chef/)
 assert.doesNotMatch(alert.prefix+alert.suffix,/[0-9★]/)
 assert(!put(event))
})

test('Commentary rotates through mixed seats, replays consistently and leaves decisions unchanged',()=>{
 const opts={names:['Alex','Ruby','Miles','Vera'],keys:['a',null,'b',null],rules:28}
 let seen=0
 for(let seed=1;seed<=6;seed++){
  const t=table({...opts,seed}),silent=table({...opts,seed,keys:['a','b','c','d']}),moves=[]
  while(t.q){
   const {q,g}=t
   const index=bot(botView(g,q.i),q,'balanced')
   assert.equal(index,bot(botView(silent.g,q.i),silent.q,'balanced'))
   moves.push(index)
   t.advance(index)
   silent.advance(index)
  }
  const raw=t.publicView().v.log,rotated=t.snapshot(2).v.log
  assert.deepEqual(raw.map(({talk,...e})=>e),silent.publicView().v.log)
  assert.deepEqual(t.g.rows,silent.g.rows)
  assert.deepEqual(t.g.winners,silent.g.winners)
  for(const [i,e] of raw.entries()){
   if(!e.talk)continue
   assert([1,3].includes(e.talk.speaker))
   assert.equal(rotated[i].talk.speaker,(e.talk.speaker+2)%4)
   assert.equal(rotated[i].talk.target,(e.talk.target+2)%4)
   seen++
  }
  assert.deepEqual(raw,table({...opts,seed,moves,peaceful:true}).publicView().v.log)
 }
 assert(seen)
})
