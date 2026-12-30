import test from 'node:test'
import assert from 'node:assert/strict'
import {botTalk} from '../bot-talk.mjs'
import {table} from '../online/engine.mjs'
import * as M from '../lineup.mjs'
import {botView} from '../checkpoint.mjs'

const blank=()=>Array(6).fill(null)
function game(n=4){
 return {rules:54,round:4,turnNumber:10,rows:Array.from({length:n},blank),log:[],get hands(){throw Error('private')},rand(){throw Error('rng')}}
}
test('Only actual AI victims react, including against other bots. No extra log entry.',()=>{
 const g=game(),talk=botTalk([1,2],[null,'rush','attack'])
 for(const [victim,attacker] of [[0,1],[1,0],[2,1]]){
  g.turnNumber+=3
  const event={grudge:{victim,attacker}}
  g.log.unshift(event)
  const before=g.log.length
  talk(g,before-1)
  assert.equal(g.log.length,before)
  if(!victim)assert.equal(event.talk,undefined)
  else{
   assert.equal(event.talk.speaker,victim)
   assert.equal(event.talk.target,attacker)
  }
 }
})
test('A real board threat gets a callout once, from a different bot, with no score or private info',()=>{
 const speak=botTalk([1,2],[null,'attack','engine'])
 const g=game()
 const put=(i,row)=>{
  g.rows[i]=row
  const event={i,placed:row[0]}
  g.log.unshift(event)
  speak(g,g.log.length-1)
  return event.talk
 }
 assert(!put(0,[2,7,6,null,null,null]))
 assert(!put(0,[5,17,10,null,8,null]))
 assert(!put(0,[5,M.pancakeId(3),6,null,null,null]))
 const alert=put(0,[2,M.pancakeId(3),6,null,null,null])
 assert(alert.speaker>0)
 assert.equal(alert.target,0)
 assert.match(alert.suffix,/chef/)
 assert.doesNotMatch(alert.prefix+alert.suffix,/[0-9★]/)
 assert(!put(1,g.rows[0]))
 g.round+=2
 assert(!put(0,g.rows[0]))
 assert.equal(put(1,g.rows[0]).speaker,2)
 g.round+=2
 assert(!put(2,g.rows[0]))
})
test('Mixed room seats rotate together and public messages replay identically',()=>{
 const opts={names:['Alex','Ruby','Miles','Vera'],keys:['a',null,'b',null],rules:54,seed:42}
 let seen=0
 for(let seed=1;seed<20&&!seen;seed++){
  const t=table({...opts,seed}),moves=[]
  let n=0
  while(t.q){
   assert(++n<600)
   const {q,g}=t
   const idx=M.bot({...botView(g,q.i),rand:()=>((seed*13+17*n)%31)/31},q,'balanced')
   moves.push(idx)
   t.advance(idx)
  }
  const raw=t.publicView().v.log
  const rotated=t.snapshot(2).v.log
  for(const [i,e] of raw.entries()){
   if(!e.talk)continue
   assert([1,3].includes(e.talk.speaker))
   assert.equal(rotated[i].talk.speaker,(e.talk.speaker+2)%4)
   assert.equal(rotated[i].talk.target,(e.talk.target+2)%4)
   seen++
  }
  assert.deepEqual(raw,table({...opts,seed,moves,peaceful:true}).publicView().v.log)
  assert(!table({...opts,seed,moves,peaceful:true,keys:['a','b','c','d']}).publicView().v.log.some(e=>e.talk))
 }
 assert(seen)
})

test('All styles rotate short lowercase lines with occasional emphasis',()=>{
 const lines=new Set()
 for(const style of ['attack','balanced','engine','rush']){
  for(let seed=0;seed<128;seed++){
   const g=game()
   g.rows[0]=[2,M.pancakeId(3),6,null,null,null]
   for(const event of [{i:0,placed:2},{grudge:{attacker:0,victim:1}},{i:0,riffChallenge:1}]){
    g.log=[event]
    botTalk([1],[null,style],seed)(g,0)
    const {prefix,suffix}=event.talk
    const line=prefix+'alex'+suffix
    assert.doesNotMatch(line,/[A-Z,.@#]/)
    lines.add(line)
   }
  }
  const talk=botTalk([1],[null,style],2026),g=game(),pitches=new Set()
  for(let i=0;i<6;i++){
   const event={i:0,riffChallenge:1}
   g.log.unshift(event)
   talk(g,i)
   pitches.add(event.talk.prefix+'alex'+event.talk.suffix)
  }
  assert.equal(pitches.size,6)
 }
 assert.equal(lines.size,72)
 for(const mark of ['!!','…']){
  const count=[...lines].filter(line=>line.endsWith(mark)).length
  assert(count>0&&count<12)
 }
})
test('a bot calls out the original attacker once per successful payback',()=>{
 for(const style of ['balanced','attack','engine','rush']){
  const g=game(),say=botTalk([1,2],[null,style,'balanced'])
  function put(event){
   g.log.unshift(event)
   say(g,g.log.length-1)
   return event.talk
  }
  const grievance={victim:1,attacker:2,action:1}
  const hurt=put({grudge:grievance})
  assert.doesNotMatch(hurt.prefix+hurt.suffix,/owe you|well played/)
  assert(!put({blocked:10,i:2,attacker:1}))
  const reply=put({i:1,target:2,payback:1,grudge:{victim:2,attacker:1}})
  assert.equal(reply.speaker,1)
  assert.equal(reply.target,2)
  assert.doesNotMatch(reply.prefix+reply.suffix,/[A-Z,.@#]/)
  assert(!put({i:1,target:2,payback:1}))
  assert(!put({i:0,target:2,payback:3}))
 }
})
