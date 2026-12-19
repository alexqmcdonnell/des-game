import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from './lineup.mjs'
import {newGame,resumeGame,clearGame} from './checkpoint.mjs'

const key='des.lineup.resume.v2'
function memory(t){
 const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 const storage={
  raw:null,writes:0,
  getItem(k){assert.equal(k,key);return this.raw},
  removeItem(k){assert.equal(k,key);this.raw=null},
  setItem(k,v){assert.equal(k,key);this.raw=v;this.writes++},
 }
 Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true})
 t.after(()=>{
  if(prior)Object.defineProperty(globalThis,'localStorage',prior)
  else delete globalThis.localStorage
 })
 return storage
}
function snapshot({g:{rand,...g},q,pending,dealt}){
 return {g,q,pending,dealt}
}

test('only a committed human play saves, and a new welcome deal leaves it alone',t=>{
 const storage=memory(t)
 const s=newGame(M,{players:4,seed:0})
 assert.equal(s.q.type,'play')
 assert.equal(s.dealt,3)
 s.advance(0)
 assert.equal(s.q.type,'place')
 s.advance(-1)
 s.advance(0)
 assert.equal(storage.raw,null)
 s.advance(0)
 const saved=JSON.parse(storage.raw)
 assert.deepEqual(saved.moves,[0,-1,0,0])
 assert.equal(saved.peaceful,true)
 assert.deepEqual(Object.keys(saved).sort(),['check','first','moves','peaceful','players','policy','rules','seed','six','time','v'])
 newGame(M,{players:6})
 assert.equal(resumeGame(M,{players:6}),null)
 assert.equal(resumeGame(M,{six:true}),null)
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(s))
 assert.equal(storage.writes,1)
 clearGame()
 assert.equal(resumeGame(M),null)
})

test('a 72-card save is not resumed, and a new deal opens peacefully',t=>{
 const storage=memory(t),time=1700000000000
 t.mock.method(Date,'now',()=>time)
 const deal={seed:13,players:2,first:1}
 // A version 1 save from the 72-card deck. Its moves mean something else now.
 storage.raw=JSON.stringify({v:1,time,...deal,six:false,moves:[0,2,0,0],policy:2,check:2147337285})
 assert.equal(resumeGame(M),null)
 assert.equal(storage.raw,null)
 const fresh=newGame(M,deal)
 assert.equal(fresh.g.peaceful,true)
 while(fresh.q.i!==0)fresh.advance(fresh.pending)
 assert.equal(fresh.g.round,1)
 assert.equal(fresh.q.type,'play')
 assert.equal(storage.raw,null)
 fresh.advance(0)
 fresh.advance(0)
 assert.equal(JSON.parse(storage.raw).peaceful,true)
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(fresh))
})

test('reload in private choices, Rally, trade cancellation, hand limits and final swaps',t=>{
 const storage=memory(t),seen=new Set(),passes=[]
 const observed={...M,bot(g,q){
  const choice=M.bot(g,q)
  if(q.type==='block'&&q.options[choice].block==='pass')passes.push(choice)
  return choice
 }}
 for(const [players,seed,six] of [[2,0,false],[2,1,false],[2,3,false],[2,4,false],[4,23,true],[4,0,false],[6,0,false],[2,5,true],[4,3,true],[4,7,true],[6,3,true],[6,7,true]]){
  const first=seed%players
  let s=newGame(observed,{players,first,seed,six}),cancelled=false,turns=0
  const actions=[]
  while(s.q){
   assert.ok(++turns<1000)
   const {q,pending}=s
   let index=pending??0
   if(q.i===0&&q.type==='tradeOut'&&q.targetFirst&&!cancelled){
    index=-1
    cancelled=true
   }
   const before=s.g.log.length
   passes.length=0
   const n=s.advance(index)
   const engineLogs=s.g.log.slice(0,s.g.log.length-before)
   assert.equal(n,engineLogs.length)
   actions.push(index,...passes)
   if(passes.length){
    assert.ok(engineLogs.some(e=>e.i!==0&&e.msg==='let the attack through.'))
    seen.add('private pass')
   }
   if(!s.q||!storage.raw)continue
   const tag=(s.q.i===0?'player ':'bot ')+s.q.type
   if(seen.has(tag)&&index!==-1&&s.q.type!=='rps'&&s.q.type!=='finalSwap')continue
   seen.add(tag)
   if(index===-1)seen.add('change target')
   assert.deepEqual(JSON.parse(storage.raw).moves,actions)
   const writes=storage.writes
   const restored=resumeGame(observed,{six,players})
   assert.ok(restored,tag)
   assert.equal(storage.writes,writes)
   // Includes hidden hands, history, options, board, current actor
   // and bot choice, even between the two throws in a Rally.
   assert.deepEqual(snapshot(restored),snapshot(s))
   s=restored
  }
  assert.ok(s.g.winners.length)
  assert.equal(storage.raw,null)
 }
 for(const tag of ['private pass','change target','player inspect','player offer',
   'player trim','player guess','bot guess','player rps','bot rps','player remix',
   'player tradeOut','player gift','player recoverTo','player finalSwap','bot finalSwap']){
  assert.ok(seen.has(tag),'missing reload at '+tag)
 }
})

test('old saves keep the rule 11 request and rule 12 optional Buffet',t=>{
 memory(t)
 const old=newGame({...M,RULES:11},{seed:3,players:2})
 while(old.q&&(old.q.i!==0||old.q.type!=='request'))old.advance(old.pending??0)
 assert.equal(old.q.type,'request')
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(old))

 const current=newGame({...M,RULES:12},{seed:0,players:2})
 while(current.q&&(current.q.i!==0||!current.q.options.some(o=>o.eat!=null)))current.advance(current.pending??0)
 assert.equal(current.q.type,'endTurn')
 const restored=resumeGame(M)
 assert.deepEqual(snapshot(restored),snapshot(current))
 const choice=restored.q.options.findIndex(o=>o.eat!=null)
 const {eat,meal}=restored.q.options[choice]
 restored.advance(choice)
 assert.equal(restored.g.tucked[0][eat].length,meal)
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(restored))
})

test('expired, impossible, corrupt or different-engine saves safely disappear',t=>{
 const storage=memory(t)
 const s=newGame(M,{seed:0})
 s.advance(0)
 s.advance(0)
 const raw=storage.raw
 for(const data of ['','{', 'x'.repeat(32769),...[{v:1},{v:3},{moves:[-1]},{moves:[0,400]},
   {moves:[0,1]},{moves:[0,1.1]},{peaceful:false},{peaceful:1},{peaceful:null},{peaceful:undefined},{seed:-1},{players:1},{first:4},{six:1},
   {moves:Array(4097).fill(0)}].map(over=>JSON.stringify({...JSON.parse(raw),...over}))]){
  storage.raw=data
  assert.equal(resumeGame(M),null)
  assert.equal(storage.raw,null)
 }
 storage.raw=raw
 const changed={...M,create(...args){
  const g=M.create(...args)
  g.deck.reverse()
  return g
 }}
 assert.equal(resumeGame(changed),null)
 assert.equal(storage.raw,null)
 storage.raw=raw
 const future=Date.now()+8*86400000
 t.mock.method(Date,'now',()=>future)
 assert.equal(resumeGame(M),null)
 assert.equal(storage.raw,null)
})

test('storage quota, privacy mode and stale tabs do not interrupt play',t=>{
 const storage=memory(t)
 const save=storage.setItem
 storage.setItem=()=>{throw new Error('quota')}
 const s=newGame(M,{seed:0})
 s.advance(0)
 s.advance(0)
 assert.equal(storage.raw,null)
 storage.setItem=save
 s.advance(s.pending??0)
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(s))
 const other=newGame(M,{seed:4})
 other.advance(0)
 other.advance(0)
 const newer=storage.raw
 while(s.q)s.advance(s.pending??0)
 assert.equal(storage.raw,newer)
 Object.defineProperty(globalThis,'localStorage',{get(){throw new Error('denied')},configurable:true})
 assert.equal(resumeGame(M),null)
 clearGame()
 while(other.q)other.advance(other.pending??0)
 assert.ok(other.g.winners.length)
})

test('a pre-change save with three commentary lines resumes silently',t=>{
 const storage=memory(t)
 t.mock.method(Date,'now',()=>1700000000000)
 storage.raw=JSON.stringify({v:2,time:Date.now(),seed:13,players:4,first:1,six:false,
  moves:[2,3,3,1,1],policy:2,peaceful:true,rules:6,check:1976963064})
 const s=resumeGame(M)
 assert.equal(s.pending,1)
 assert.ok(s.g.log.every(e=>!e.quote))
 s.advance(s.pending)
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(s))
})

test('private block passes are immediate and bot decisions never generate dialogue',t=>{
 memory(t)
 let combined=false
 for(const seed of [0,1,13,22]){
  const s=newGame(M,{players:4,seed})
  while(s.q){
   const {q,pending,g}=s
   assert.equal('lines' in g,false)
   if(q.i&&q.type==='block')assert.notEqual(q.options[pending].block,'pass')
   const before=g.log.length
   const events=s.advance(pending??0)
   const added=g.log.slice(0,g.log.length-before)
   assert.equal(events,added.length)
   if(events>1&&added.some(e=>e.i!==0&&e.msg==='let the attack through.')){
    combined=true
    assert.deepEqual(snapshot(resumeGame(M)),snapshot(s))
   }
   assert.ok(added.every(e=>!e.quote))
  }
 }
 assert.ok(combined)
})

test('bots get only their own hand and public evidence, including on replay',t=>{
 memory(t)
 let table,decisions=0
 function check(view,q){
  assert.deepEqual(Object.keys(view).sort(),
   ['closing','first','handLimit','hands','log','peaceful','rand','round','rows','rules','seats','trash','turn'])
  assert.equal(view.peaceful,table.peaceful)
  assert.deepEqual(view.hands,table.hands.map((hand,i)=>i===q.i?hand:null))
  assert.notEqual(view.hands[q.i],table.hands[q.i])
  assert.deepEqual(view.log.slice(-5),[
   {},{i:0,delta:-1,count:1,placed:8},{i:0,delta:0,obtained:0},
   {audit:{rivals:[0],actual:[4]}},{i:0,delta:1}
  ])
  assert.ok(!JSON.stringify(view).includes('private marker'))
 }
 const guarded={...M,create(...args){
  table=M.create(...args)
  table.private='private marker'
  table.log.push(
   {i:0,delta:0,msg:'let the attack through.'},
   {i:0,delta:-1,count:1,placed:8,hand:2,msg:'played Pickle.',private:'private marker'},
   {i:0,delta:0,trade:true,obtained:0,hand:1},
   {i:1,delta:0,audit:{rivals:[0],actual:[4],private:'private marker'}},
   {i:0,delta:1,card:'private marker'})
  return table
 },bot(view,q){
  check(view,q)
  decisions++
  return M.bot(view,q)
 }}
 const s=newGame(guarded,{players:4,seed:0})
 while(s.q&&!decisions)s.advance(s.pending??0)
 assert.ok(decisions>0)
 const before=decisions
 assert.deepEqual(snapshot(resumeGame(guarded)),snapshot(s))
 assert.equal(decisions,2*before)
})

test('masked planning replays the simulation policy with identical draws and moves',t=>{
 memory(t)
 // Run a second table with the simulator's complete event stream.
 // The two independent RNG streams should stay in step through the finale.
 let table
 const reference={...M,create(...args){
  table=M.create(...args)
  return table
 },bot(view,q){
  return M.bot({...view,log:table.log},q)
 }}
 for(const [players,seed,six] of [[2,0,false],[4,24,false],[6,3,true]]){
  const config={players,seed,six,first:seed%players}
  const actual=newGame(M,config),expected=newGame(reference,config)
  while(expected.q){
   assert.equal(actual.q.type,expected.q.type)
   assert.equal(actual.q.i,expected.q.i)
   assert.equal(actual.pending,expected.pending)
   const idx=expected.pending??0
   actual.advance(idx)
   expected.advance(idx)
  }
  assert.deepEqual(snapshot(actual),snapshot(expected))
 }
})

test('mixed tables keep priorities across refreshes and re-deals without changing the shuffle',t=>{
 memory(t)
 for(const players of [2,4,6]){
  const seed=35
  const mixed=newGame(M,{players,seed,mixed:true})
  const standard=newGame(M,{players,seed})
  assert.deepEqual(mixed.g.deck,standard.g.deck)
  assert.deepEqual(mixed.g.hands,standard.g.hands)
  assert.deepEqual(mixed.g.styles,[null,'attack','rush','engine','attack','rush'].slice(0,players))
  let turns=0
  while(mixed.q&&turns<3){
   if(!mixed.q.i&&mixed.q.type==='play')turns++
   mixed.advance(mixed.q.i?mixed.pending:0)
  }
  const saved=resumeGame(M,{players})
  assert.deepEqual(snapshot(saved),snapshot(mixed))
  assert.equal(saved.lastStart,mixed.lastStart)
 }
})


test('an accepted deal resumes before the first placement, including a pending card',t=>{
 const storage=memory(t)
 const game=newGame(M,{players:4,seed:18})
 game.saveDeal()
 assert.deepEqual(JSON.parse(storage.raw).moves,[])
 const resumed=resumeGame(M)
 assert.deepEqual(snapshot(resumed),snapshot(game))
 resumed.advance(0)
 assert.equal(resumed.q.type,'place')
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(resumed))
})

test('resuming either side of a Dining placement consumes the same neighbor exactly once',t=>{
 memory(t)
 const s=newGame(M,{seed:17,players:2})
 const choose=(game,id)=>game.advance(game.q.options.findIndex(o=>o.id===id))
 choose(s,13)
 s.advance(0)
 while(s.q.i!==0)s.advance(s.pending)
 choose(s,M.DINER)
 assert.equal(s.q.type,'place')
 const resumed=resumeGame(M)
 assert.deepEqual(snapshot(resumed),snapshot(s))
 for(const game of [s,resumed])game.advance(game.q.options.findIndex(o=>o.slot===1))
 assert.deepEqual(s.g.tucked[0][1],[13])
 assert.equal(s.g.rows[0][0],null)
 assert.equal(M.localScore(s.g.rows[0],1),3)
 assert.deepEqual(snapshot(resumed),snapshot(s))
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(s))
})

test('a rule 13 save before a three-neighbor meal still eats all three for 6★',t=>{
 const storage=memory(t),time=1730000000000
 t.mock.method(Date,'now',()=>time)
 // Recorded on daf7a1b, before placements gained spare-slot choices.
 storage.raw=JSON.stringify({v:2,time,seed:2,players:2,first:0,six:false,
  moves:[0,0,2,0,0,1,3,3,2,2,5,0,3],policy:2,peaceful:true,rules:13,check:2857020700})
 const s=resumeGame(M)
 assert.equal(s.q.type,'place')
 assert.equal(s.q.c,M.DINER)
 assert.equal(s.q.options.filter(o=>o.slot===1).length,1)
 s.advance(0)
 assert.deepEqual(s.g.tucked[0][1],[14,6,13])
 assert.equal(M.scoringFor(s.g.rules).localScore(s.g.rows[0],1),6)
 assert.equal(JSON.parse(storage.raw).check,812637893)
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(s))
})

test('Rules 15 · a saved first-turn Jockey keeps Photo Finish when the next new deal has Inside Rail',t=>{
 const storage=memory(t),time=1730000000000
 t.mock.method(Date,'now',()=>time)
 storage.raw=JSON.stringify({v:2,time,seed:2,players:2,first:0,six:false,
  moves:[1,0,1,0],policy:2,peaceful:true,rules:15,check:2462494672})
 const saved=resumeGame(M)
 assert.equal(saved.g.rules,15)
 const current=newGame(M,{players:2,seed:2,first:0})
 assert.equal(current.g.rules,17)
 current.advance(1)
 current.advance(0)
 for(const [session,power,stars] of [[current,'Inside Rail',3],[saved,'Photo Finish',0]]){
  const player=M.view(session.g,0).players[0]
  assert.equal(player.slots[0].power,power)
  assert.equal(parseInt(player.score),stars)
 }
})

test('a saved rule 16 meal keeps both Chef stars while a new deal scores their spot once',t=>{
 const storage=memory(t),time=1730000000000
 t.mock.method(Date,'now',()=>time)
 // Recorded on a00d4b2 just after Dining ate two Chefs in one spot.
 const moves=[0,0,1,3,1,0,0,2,1,0]
 storage.raw=JSON.stringify({v:2,time,seed:122,players:2,first:0,six:false,
  moves,policy:2,peaceful:true,rules:16,check:274567591})
 const saved=resumeGame(M)
 assert.equal(saved.g.rules,16)
 const current=newGame(M,{players:2,seed:122})
 for(const k of moves)current.advance(k)
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(current))
 for(const [game,stars] of [[saved,4],[current,3]]){
  assert.deepEqual(game.g.tucked[0][1],[13,13])
  const team=M.view(game.g,0).players[0]
  assert.equal(team.slots[1].meal,2)
  assert.equal(team.slots[1].mealBonus,stars-2)
  assert.equal(parseInt(team.score),stars)
 }
})
