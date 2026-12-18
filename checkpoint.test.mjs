import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from './lineup.mjs'
import {newGame,resumeGame,clearGame} from './checkpoint.mjs'

const key='des.lineup.resume.v1'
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

test('a pre-update opening block reloads, while a new deal of the same seed opens peacefully',t=>{
 const storage=memory(t),time=1700000000000
 t.mock.method(Date,'now',()=>time)
 // Captured at 53fb4f4. Pickle challenged seat 0 before their first turn.
 const deal={seed:13,players:2,first:1}
 storage.raw=JSON.stringify({v:1,time,...deal,six:false,moves:[0,2,0,0],policy:2,check:2147337285})
 const old=resumeGame(M)
 assert.equal(old.g.peaceful,false)
 assert.equal(old.g.rows[0][0],5)
 old.advance(old.pending??0)
 assert.equal(Object.hasOwn(JSON.parse(storage.raw),'peaceful'),false)
 assert.deepEqual(snapshot(resumeGame(M)),snapshot(old))

 clearGame()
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
 for(const [players,seed,six] of [[2,0,false],[2,1,false],[4,0,false],[6,0,false],[2,5,true],[4,3,true],[4,7,true],[6,3,true]]){
  const first=seed%players
  let s=newGame(observed,{players,first,seed,six}),cancelled=false,turns=0
  const actions=[]
  while(s.q){
   assert.ok(++turns<1000)
   const {q,pending}=s
   let index=pending??0
   if(q.i===0&&q.type==='target'&&q.trade&&!cancelled){
    index=-1
    cancelled=true
   }
   const before=s.g.log.length
   passes.length=0
   const n=s.advance(index)
   const engineLogs=s.g.log.slice(0,s.g.log.length-before).filter(e=>!e.quote)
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
   if(index===-1)seen.add('change offer')
   assert.deepEqual(JSON.parse(storage.raw).moves,actions)
   const writes=storage.writes
   const restored=resumeGame(observed,{six,players})
   assert.ok(restored,tag)
   assert.equal(storage.writes,writes)
   // Includes hidden hands, quotes, history, options, board, current actor
   // and bot choice, even between the two throws in a Rally.
   assert.deepEqual(snapshot(restored),snapshot(s))
   s=restored
  }
  assert.ok(s.g.winners.length)
  assert.equal(storage.raw,null)
 }
 for(const tag of ['private pass','change offer','player inspect','player request','player offer',
   'player trim','player guess','bot guess','player rps','bot rps','player remix',
   'player tradeOut','player gift','player recoverTo','player finalSwap','bot finalSwap']){
  assert.ok(seen.has(tag),'missing reload at '+tag)
 }
})

test('expired, impossible, corrupt or different-engine saves safely disappear',t=>{
 const storage=memory(t)
 const s=newGame(M,{seed:0})
 s.advance(0)
 s.advance(0)
 const raw=storage.raw
 for(const data of ['','{', 'x'.repeat(32769),...[{v:2},{moves:[-1]},{moves:[0,400]},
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

test('private block passes are immediate, generic lines are quiet and useful speech survives',t=>{
 memory(t)
 const seen=new Set()
 const observed={...M,speech(g,q,index){
  assert.ok(q.type!=='block'||q.options[index].block!=='pass','do not request a private pass line')
  assert.ok(q.type!=='rival'||q.c!==9,'do not reveal a pending Diner target')
  return M.speech(g,q,index)
 }}
 for(const seed of [0,1,24]){
  const s=newGame(observed,{players:4,seed})
  while(s.q){
   const {q,pending,g}=s
   if(q.i!==0){
    if(q.type==='block')assert.notEqual(q.options[pending].block,'pass')
    if(q.type==='rival'&&q.c===9){
     seen.add('quiet Diner')
     assert.equal(g.lines[q.i],'')
    }
    if(q.type==='place'){
     const line=M.speech(g,q,pending)
     if(line.startsWith('I’ll fill this gap')||line.endsWith('power here.')){
      seen.add('generic')
      assert.equal(g.lines[q.i],'')
     }else{
      seen.add('strategic')
      assert.equal(g.lines[q.i],line)
      assert.deepEqual(g.log[0],{quote:true,i:q.i,msg:line})
     }
    }
   }
   const before=g.log.length
   const events=s.advance(pending??0)
   const added=g.log.slice(0,g.log.length-before).filter(e=>!e.quote)
   assert.equal(events,added.length)
   if(events>1&&added.some(e=>e.i!==0&&e.msg==='let the attack through.')){
    seen.add('combined')
    assert.deepEqual(snapshot(resumeGame(observed)),snapshot(s))
   }
  }
 }
 assert.deepEqual(seen,new Set(['quiet Diner','generic','strategic','combined']))
})

test('bots and dialogue get only their own hand and public evidence, including on replay',t=>{
 memory(t)
 let table,decisions=0,lines=0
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
   {quote:true,msg:'private marker'},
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
 },speech(view,q,index){
  check(view,q)
  lines++
  return M.speech(view,q,index)
 }}
 const s=newGame(guarded,{players:4,seed:0})
 while(s.q&&!lines)s.advance(s.pending??0)
 assert.ok(lines>0&&decisions>0)
 const before=[decisions,lines]
 assert.deepEqual(snapshot(resumeGame(guarded)),snapshot(s))
 assert.deepEqual([decisions,lines],before.map(n=>2*n))
})

test('masked planning replays the simulation policy with identical draws, moves and dialogue',t=>{
 memory(t)
 // Run a second table with the simulator's complete non-quote event stream.
 // The two independent RNG streams should stay in step through the finale.
 let table
 const reference={...M,create(...args){
  table=M.create(...args)
  return table
 },bot(view,q){
  return M.bot({...view,log:table.log.filter(e=>!e.quote)},q)
 },speech(view,q,index){
  return M.speech(table,q,index)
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

test('old and updated Rally checkpoints keep their own choices through reload and finale',t=>{
 const storage=memory(t),time=1700000000000
 t.mock.method(Date,'now',()=>time)
 // Captured with newGame at 45c0aab (untagged) and 4617145 (policy 2).
 // Seat 0 starts and always picks index 0. Freeze just before the first
 // different bot choice, preserving the original checksums and move indices.
 const cases=[
  // A private Defender pass (index 6) already happened before this play.
  {seed:211,players:4,moves:[0,0,0,0,0,6,0,1,0,0,0,1,1],type:'play',
   old:[570533480,[2],'place',[10,17,15,17]],live:[1998393217,[1],'place',[10,14,14,13]]},
  // The old rival choice asks us to block. The new rival privately passes
  // (index 5), so the next visible decision must be the first throw.
  {seed:797,players:3,moves:[0,0,2,2,0,2,0,2,0,0,2,0,0,0,1,3],type:'rival',
   old:[2954881046,[0],'block',[10,13,18]],live:[3085257439,[1,5],'rps',[8,18,16]]}
 ]
 for(const {seed,players,moves,type,old,live} of cases){
  for(const [tag,[check,added,next,scores]] of [[{},old],[{policy:2},live]]){
   const data={v:1,time,seed,players,first:0,six:false,moves,...tag,check}
   storage.raw=JSON.stringify(data)
   const s=resumeGame(M)
   assert.ok(s,'failed to restore seed '+seed+' checksum '+check)
   assert.deepEqual([s.q.type,s.q.i,s.pending],[type,1,added[0]])
   s.advance(s.pending)
   assert.equal(s.q.type,next)
   const updated=JSON.parse(storage.raw)
   assert.equal(updated.policy,tag.policy)
   assert.equal(s.g.peaceful,false)
   assert.equal(Object.hasOwn(updated,'peaceful'),false)
   assert.deepEqual(updated.moves,[...moves,...added])
   const resumed=resumeGame(M)
   assert.deepEqual(snapshot(resumed),snapshot(s))
   assert.deepEqual(resumed.frames,s.frames)
   for(let i=0;resumed.q;i++){
    assert.ok(i<1000)
    resumed.advance(resumed.pending??0)
   }
   assert.deepEqual(resumed.g.rows.map(row=>M.score(row)),scores)
   assert.equal(storage.raw,null)
  }
 }
})
