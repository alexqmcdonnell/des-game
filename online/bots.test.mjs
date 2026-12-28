// Run the real room handler against the same schema as D1. Freeze the clock
// so a poll can be tested on either side of the scheduled bot decision.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import server from './server.mjs'
import {table} from './engine.mjs'

function setup(t){
 let now=1800000000000
 t.mock.method(Date,'now',()=>now)
 // Repeat bot preferences and throws without sharing the deck's own RNG.
 let random=73
 t.mock.method(Math,'random',()=>{
  random=(Math.imul(1664525,random)+1013904223)>>>0
  return random/2**32
 })
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(readFileSync(new URL('./drizzle/0000_rooms.sql',import.meta.url),'utf8'))
 let rendezvous
 const DB={
  prepare(sql){return {bind(...args){
   const stmt=db.prepare(sql)
   return {
    async first(){
     const row=stmt.get(...args)
     if(rendezvous)await rendezvous()
     return row
    },
    async run(){return {meta:stmt.run(...args)}}
   }
  }}},
  async batch(stmts){return Promise.all(stmts.map(s=>s.run()))}
 }
 const read=()=>JSON.parse(db.prepare('SELECT payload FROM des_rooms').get().payload)
 const seed=(value,moves=[])=>db.prepare("UPDATE des_rooms SET payload=json_set(payload,'$.seed',?,'$.moves',json(?))").run(value,JSON.stringify(moves))
 async function act(device,action,extra={},status=200){
  const request=new Request('https://game.example/api/table',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action,code:'ABCDEFGHIJ',name:['Ruby','Bea','Cam'][device],
    token:String(device+1).padStart(64,'0'),...extra})
  })
  const response=await server.fetch(request,{DB})
  const data=await response.json()
  assert.equal(response.status,status,action+' '+(data.error||''))
  assert.doesNotMatch(JSON.stringify(data),/"(seed|moves|keys|token|hands|deck|botAt|picks)":/)
  return data
 }
 async function start(){
  let state=await act(0,'create')
  for(let i=0;i<2;i++)state=await act(0,'addBot',{rev:state.rev})
  state=await act(1,'join')
  state=await act(1,'lobbyReady',{game:0,value:true})
  return act(0,'start',{rev:state.rev})
 }
 // Force both devices to read the same revision before either may write.
 function race(){
  let release
  const gate=new Promise(resolve=>{release=resolve})
  rendezvous=()=>{
   rendezvous=()=>{rendezvous=null;release()}
   return gate
  }
 }
 return {act,read,seed,start,race,tick:(ms=10000)=>{now+=ms}}
}

test('only the host can manage bot seats in the lobby and the six-seat limit includes bots',async t=>{
 const {act}=setup(t)
 await act(0,'create')
 const guest=await act(1,'join')
 await act(1,'addBot',{rev:guest.rev},403)
 await act(2,'addBot',{rev:guest.rev},401)
 await act(0,'addBot',{rev:guest.rev-1},409)
 let state=guest
 for(let i=2;i<6;i++){
  state=await act(0,'addBot',{rev:state.rev})
  assert.equal(state.names.length,i+1)
  assert.equal(new Set(state.names.map(n=>n.toLowerCase())).size,i+1)
  assert.equal(new Set(state.faces).size,i+1)
 }
 assert.deepEqual(state.bots,[2,3,4,5])
 assert.deepEqual((await act(1,'poll')).bots,state.bots)
 await act(0,'addBot',{rev:state.rev},409)
 await act(2,'join',{},409)
 await act(1,'remove',{seat:3,rev:state.rev},403)
 const removed=state.names[3]
 state=await act(0,'remove',{seat:3,rev:state.rev})
 assert.ok(!state.names.includes(removed))
 assert.deepEqual(state.bots,[2,3,4])
 await act(1,'leave')
 const joined=await act(2,'join')
 assert.deepEqual(joined.bots,[1,2,3])
 assert.equal(joined.me,4)
 const game=await act(0,'start',{rev:(await act(2,'lobbyReady',{game:0,value:true})).rev})
 await act(0,'addBot',{rev:game.rev},409)
 await act(0,'remove',{seat:1,rev:game.rev},409)
})

test('simultaneous polls commit a due bot play and placement exactly once',async t=>{
 const {act,start,seed,read,tick,race}=setup(t)
 const game=await start()
 seed(17) // Chef, then two bot turns.
 const state=await act(0,'move',{rev:game.rev,index:[0,0]})
 assert.equal(state.snapshot.v.active,1)
 assert.equal(state.snapshot.v.question,null)
 const {rev}=state
 assert.ok(read().botAt>Date.now())
 tick(read().botAt-Date.now()-1)
 assert.deepEqual(await act(0,'poll',{rev}),{unchanged:true})
 tick(1)
 await act(2,'poll',{rev},401)
 await act(1,'move',{rev,index:0},403)
 assert.deepEqual(read().moves,[0,0])
 race()
 const [host,guest]=await Promise.all([act(0,'poll',{rev}),act(1,'poll',{rev})])
 assert.equal(host.rev,rev+1)
 assert.equal(guest.rev,host.rev)
 assert.equal(guest.me,3)
 assert.deepEqual(host.bots,[1,2])
 assert.deepEqual(guest.bots,host.bots)
 assert.equal(read().moves.length,4)
 assert.deepEqual(await act(1,'poll',{rev:host.rev}),{unchanged:true})
 assert.equal(read().moves.length,4)
})

test('two devices and two bots finish Final Optimization, wait for humans and rematch',async t=>{
 const {act,start,seed,read,tick}=setup(t)
 await start()
 seed(7)
 let host=await act(0,'poll')
 const final=new Set()
 let humanReaction=false
 for(let step=0;host.status==='playing';step++){
  assert.ok(step<350,'the mixed table should reach the final count')
  const guest=await act(1,'poll')
  assert.equal(guest.rev,host.rev)
  const v=host.snapshot.v
  const seat=v.responder??v.active
  if(v.phase==='finalSwap')final.add(seat)
  const q=v.question??guest.snapshot.v.question
  const {rev}=host
  if(q){
   if(host.bots.includes(v.turn))humanReaction=true
   assert.equal(!!v.question,seat===0)
   assert.equal(!!guest.snapshot.v.question,seat===3)
   tick()
   assert.deepEqual(await act(1,'poll',{rev}),{unchanged:true},'a poll cannot answer a human prompt')
   const index=q.type==='rps'&&v.turn!==seat?1:0
   const moved=await act(seat===0?0:1,'move',{rev,index})
   host=seat===0?moved:await act(0,'poll')
  }else{
   assert.ok(host.bots.includes(seat))
   tick()
   host=await act(0,'poll',{rev})
  }
  assert.equal(host.rev,rev+1)
 }
 assert.ok(humanReaction,'a human response during a bot’s turn must also wait')
 assert.deepEqual(final,new Set([0,1,2,3]))
 assert.equal(host.status,'finished')
 assert.deepEqual(host.ready.slice().sort(),[1,2])
 assert.equal(table(read()).q,null)
 const waiting=await act(1,'ready')
 assert.deepEqual(waiting.ready.slice().sort(),[1,2,3])
 assert.equal(waiting.tie,undefined)
 await act(0,'reopen',{rev:waiting.rev,game:waiting.game},409)
 const ready=await act(0,'ready')
 assert.deepEqual(ready.ready.slice().sort(),[0,1,2,3])
 assert.deepEqual(await act(0,'resume'),{resume:false,lobby:false})
 const lobby=await act(1,'reopen',{rev:ready.rev,game:ready.game})
 assert.equal(lobby.status,'lobby')
 assert.equal(lobby.snapshot,undefined)
 assert.deepEqual(lobby.bots,ready.bots)
 assert.deepEqual(lobby.faces,ready.faces)
 assert.equal(lobby.game,ready.game)
 assert.deepEqual(lobby.replayReady,[false,true,true,true])
 const hostLobby=await act(0,'reopen',{rev:ready.rev,game:ready.game})
 assert.deepEqual(hostLobby,{...lobby,rev:lobby.rev+1,me:0,replayReady:[true,true,true,true]})
 assert.deepEqual(await act(0,'reopen',{rev:ready.rev,game:ready.game}),hostLobby)
 assert.deepEqual(await act(0,'resume'),{resume:true,lobby:true})
 await act(1,'start',{rev:lobby.rev},403)
 const next=await act(0,'start',{rev:(await act(1,'lobbyReady',{game:lobby.game,value:true})).rev})
 assert.equal(next.game,2)
 assert.deepEqual(next.bots,[1,2])
 assert.deepEqual(next.names,host.names)
 assert.equal(next.snapshot.v.active,1)
 assert.equal(next.ready,undefined)
 assert.equal(next.replayReady,undefined)
 assert.deepEqual(await act(0,'reopen',{rev:ready.rev,game:ready.game}),next)
 tick()
 assert.equal((await act(1,'poll',{rev:next.rev})).rev,next.rev+1)
})

for(const onlyBots of [false,true])test(onlyBots?'two tied bots can resolve the last rally without a human throw':'a bot plays the last rally only after both humans are ready',async t=>{
 const {act,seed,read,tick}=setup(t)
 let state=await act(0,'create')
 state=await act(0,'addBot',{rev:state.rev})
 state=onlyBots?await act(0,'addBot',{rev:state.rev}):await act(1,'join')
 if(!onlyBots)state=await act(1,'lobbyReady',{game:0,value:true})
 state=await act(0,'start',{rev:state.rev})

 // Replay a known tied deal up to the host's final choice. Let the handler
 // calculate the scores and create its own tie, including the bot schedule.
 const deal=onlyBots?169:86
 const game=table({names:state.names,seed:deal})
 const moves=[]
 while(game.q&&!(game.q.type==='finalSwap'&&game.q.i===0)){
  const index=game.q.type==='rps'&&game.g.turn!==game.q.i?1:0
  game.advance(index)
  moves.push(index)
 }
 assert.equal(game.q?.type,'finalSwap')
 seed(deal,moves)
 state=await act(0,'move',{rev:state.rev,index:0})
 assert.equal(state.status,'finished')
 assert.deepEqual(state.snapshot.v.winners,onlyBots?[1,2]:[0,1])
 if(!onlyBots)state=await act(1,'ready')
 tick()
 assert.deepEqual(await act(0,'poll',{rev:state.rev}),{unchanged:true})
 assert.deepEqual(read().tie.picks,[null,null])
 state=await act(0,'ready')
 tick()
 const counting=await act(0,'poll',{rev:state.rev,counting:true})
 assert.ok(counting.unchanged||counting.rev===state.rev)
 assert.deepEqual(read().tie.picks,[null,null])
 assert.equal(read().tie.point,0)
 await act(0,'reopen',{rev:state.rev,game:state.game},409)
 assert.deepEqual(await act(0,'resume'),{resume:true,lobby:false})
 for(let step=0;state.tie.champion==null;step++){
  assert.ok(step<60,'the rally should eventually produce one champion')
  if(!onlyBots&&!state.tie.locked[0]){
   state=await act(0,'rally',{game:state.game,point:state.tie.point,index:step%3})
  }else{
   tick()
   state=await act(0,'poll',{rev:state.rev})
   assert.ok(state.tie)
  }
 }
 assert.deepEqual(state.snapshot.v.winners,[state.tie.champion])
 assert.ok(state.tie.point>=2)
 const room=await act(0,'reopen',{rev:state.rev,game:state.game})
 const confirmed=onlyBots?room:await act(1,'lobbyReady',{game:room.game,value:true})
 const game2=await act(0,'start',{rev:confirmed.rev})
 assert.equal(game2.tie,undefined)
 assert.deepEqual(game2.bots,state.bots)
})

test('a human Rally against a bot returns both signs without another poll',async t=>{
 const {act,start,seed,read}=setup(t)
 const {rev}=await start()
 seed(64,Array(44).fill(0))
 const q=table(read()).q
 assert.equal(q.type,'rps')
 assert.equal(q.i,0)
 assert.equal(q.j,2)
 const result=await act(0,'move',{rev,index:0})
 assert.equal(result.rev,rev+1)
 assert.equal(result.snapshot.v.log[0].point.throws[0],0)
 assert.equal(read().moves.length,46)
 assert.equal(result.snapshot.v.question.type,'rps')
})
