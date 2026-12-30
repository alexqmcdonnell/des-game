// node --test online/server.test.mjs (Node 22.13+)
// Exercise the actual migration, SQL and HTTP handler, without a cloud account.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import server from './server.mjs'
import {faceCount,face,dealFaces,freeFace} from '../faces.mjs'
import {table} from './engine.mjs'

const endpoint='https://game.example/api/table'
const site=new URL(endpoint).origin
const code='ABCDEFGHIJ'
const names=['Ari','Bea','Cam','Des','Éli','Fox','Greg']
const token=i=>(i+10).toString(16).padStart(64,'0')
async function readyDeal(act,...devices){
 let room=await act(0,'poll')
 if(room.status==='finished')room=await act(0,'reopen',{game:room.game})
 if(!devices.length)devices=room.names.slice(1).map((_,i)=>i+1)
 for(const i of devices)room=await act(i,'lobbyReady',{game:room.game,value:true})
 return act(0,'start',{rev:room.rev})
}
function setup(t,onRead){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(readFileSync(new URL('./drizzle/0000_rooms.sql',import.meta.url),'utf8'))
 db.exec(readFileSync(new URL('./drizzle/0005_presence.sql',import.meta.url),'utf8'))
 db.exec(readFileSync(new URL('./drizzle/0008_leaderboard.sql',import.meta.url),'utf8'))
 db.exec(readFileSync(new URL('./drizzle/0009_invites.sql',import.meta.url),'utf8'))
 const DB={
  prepare(sql){return {bind(...args){
   const stmt=db.prepare(sql)
   return {
    all:()=>({results:stmt.all(...args)}),
    async first(){
     const row=stmt.get(...args)
     onRead?.(row)
     return row
    },
    async run(){return {meta:stmt.run(...args)}}
   }
  }}},
  async batch(stmts){return Promise.all(stmts.map(s=>s.run()))}
 }
 async function send(body,options={}){
  const request=new Request(endpoint,{
   method:'POST',headers:{'Content-Type':'application/json',Origin:site},body:JSON.stringify(body),...options
  })
  const answer=await server.fetch(request,{DB})
  assert.equal(answer.headers.get('Cache-Control'),'no-store')
  return answer
 }
 async function act(i,action,extra={},status=200){
  const response=await send({action,code,token:token(i),name:names[i],...extra})
  const data=await response.json()
  assert.equal(response.status,status,action+' '+(data.error||''))
  assert(!/"(seed|moves|keys|token|hands|deck)":/.test(JSON.stringify(data)))
  if(status!==200)assert.deepEqual(Object.keys(data),['error'])
  return data
 }
 async function start(n=2,seed=187){
  await act(0,'create')
  for(let i=1;i<n;i++)await act(i,'join')
  await readyDeal(act)
  // Choose a repeatable deal in the database, never through a client command.
  db.prepare("UPDATE des_rooms SET payload=json_set(payload,'$.seed',?)").run(seed)
  return act(0,'poll')
 }
 return {db,DB,send,act,start}
}

test('JSON, CORS and room credentials are required',async t=>{
 const {act,send,db}=setup(t)
 const pre=await server.fetch(new Request(endpoint,{method:'OPTIONS',headers:{Origin:site}}),{})
 assert.equal(pre.status,204)
 assert.equal(pre.headers.get('Access-Control-Allow-Origin'),site)
 assert.equal((await send({}, {headers:{Origin:'https://other.example'}})).status,403)
 assert.equal((await send({}, {headers:{'Content-Type':'text/plain'}})).status,415)
 assert.equal((await send('a'.repeat(3000))).status,413)
 await act(0,'create',{code:'abc'},400)
 await act(0,'create',{token:'123'},401)
 for(const name of ['','You','Host','abcdefghijkl','<script>'])await act(0,'create',{name},400)
 const room=await act(0,'create')
 assert.deepEqual(await act(0,'create'),room)
 await act(1,'create',{},409)
 await act(1,'poll',{rev:1},401)
 await act(1,'join',{name:'aRi'},409)
 await act(0,'start',{rev:1},409)
 const guest=await act(1,'join')
 assert.deepEqual(await act(1,'join'),guest)
 assert.deepEqual(await act(1,'poll',{rev:2}),{unchanged:true})
 await act(1,'start',{rev:2},403)
 await act(1,'remove',{rev:2,seat:0},403)
 await act(0,'remove',{rev:2,seat:0},400)
 await act(0,'start',{rev:1},409)
 const raw=JSON.stringify(db.prepare('SELECT * FROM des_rooms').get())
 for(const secret of [token(0),token(1),code])assert(!raw.includes(secret))
})

test('unchanged polls check the current seat in one compact read, including after code reuse',async t=>{
 const reads=[]
 const {act,db}=setup(t,row=>reads.push(row))
 await act(0,'create')
 const guest=await act(1,'join')
 const {rev}=guest
 const before=db.prepare('SELECT * FROM des_rooms').get()
 reads.length=0
 assert.deepEqual(await act(1,'poll',{rev}),{unchanged:true})
 assert.equal(reads.length,1)
 assert.equal(reads[0].payload,1)
 assert.deepEqual(db.prepare('SELECT * FROM des_rooms').get(),before)
 await act(2,'poll',{rev},401)
 assert.equal(reads.at(-1).payload,0)
 // Non-integer client revisions must never coerce to an unchanged result.
 for(const old of [rev-1,rev+1,String(rev),null,[rev]]){
  reads.length=0
  assert.deepEqual(await act(1,'poll',{rev:old}),guest)
  assert.equal(reads.length,1)
 }
 await act(0,'remove',{rev,seat:1})
 await act(1,'poll',{rev:rev+1},401)
 await act(0,'leave')
 await act(1,'poll',{rev},404)
 await act(2,'create')
 await act(3,'join')
 await act(1,'poll',{rev},401)
 assert.deepEqual(await act(3,'poll',{rev}),{unchanged:true})
 db.exec('UPDATE des_rooms SET expires=0')
 await act(3,'poll',{rev},404)
})

test('five parallel guests can join, leave, be removed or lose access',async t=>{
 const {act}=setup(t)
 await act(0,'create')
 await Promise.all([1,2,3,4,5].map(i=>act(i,'join')))
 const full=await act(0,'poll')
 assert.equal(full.names.length,6)
 assert.equal(full.rev,6)
 await act(6,'join',{},409)
 assert.deepEqual(await act(1,'leave'),{left:true})
 await act(1,'poll',{},401)
 const joined=await act(6,'join')
 assert.equal(joined.me,5)
 await act(0,'remove',{rev:joined.rev,seat:5})
 await act(6,'poll',{},401)
 assert.deepEqual(await act(0,'leave'),{left:true})
 await act(2,'poll',{},404)
})

test('an idle table expires even before a later create cleans it up',async t=>{
 const {act,db}=setup(t)
 await act(0,'create')
 db.exec('UPDATE des_rooms SET expires=0')
 await act(0,'poll',{},404)
 await act(1,'join',{},404)
 await act(1,'create',{code:'ABCDEFGHIK'})
 assert.equal(db.prepare('SELECT count(*) AS n FROM des_rooms').get().n,1)
})

test('reject stale, invalid and unauthorized choices and commit paired moves atomically',async t=>{
 const {act,start,send}=setup(t)
 const {rev,snapshot}=await start(2,1)
 assert.equal(snapshot.v.hand.length,4)
 const guest=await act(1,'poll')
 assert.equal(guest.snapshot.v.hand.length,3)
 assert.equal(guest.snapshot.v.question,null)
 await act(1,'move',{rev,index:0},403)
 await act(2,'move',{rev,index:0},401)
 await act(2,'join',{},409)
 await act(0,'leave',{},409)
 await act(0,'rematch',{rev},409)
 for(const index of [null,{},'1',-1,2.3,[],[0],[0,0,0],[0,-1],[0,6],[1,'1']])
  await act(0,'move',{index,rev},400)
 assert.deepEqual(await act(0,'poll',{rev}),{unchanged:true})
 const place=await act(0,'move',{index:0,rev})
 assert.equal(place.snapshot.v.question.type,'place')
 const waiting=await act(1,'poll')
 assert.equal(waiting.snapshot.v.played,null)
 assert.equal(waiting.snapshot.v.question,null)
 const cancel=await act(0,'move',{index:-1,rev:place.rev})
 assert.deepEqual(cancel.snapshot,snapshot)
 assert.deepEqual((await act(0,'poll')).snapshot,snapshot)
 await act(0,'move',{rev,index:0},409)
 // Two overlapping requests for the same move can spend the card only once.
 const move=()=>send({action:'move',code,token:token(0),rev:cancel.rev,index:[0,4]})
 const responses=await Promise.all([move(),move()])
 assert.deepEqual(responses.map(r=>r.status).sort(),[200,409])
 const played=await responses.find(r=>r.ok).json()
 assert.equal(played.rev,cancel.rev+1)
 assert.equal(played.snapshot.v.players[0].slots[4].id,13)
 assert.equal((await act(1,'poll')).snapshot.v.players[1].slots[4].id,13)
})

test('a new room and an old room interpret the same opening move under their own rules',async t=>{
 const {db,act,start}=setup(t)
 const {rev}=await start(4,119)
 const played=await act(0,'move',{rev,index:[1,0],peaceful:false})
 assert.equal(played.snapshot.v.players[0].slots[0].id,7)
 assert.equal(played.snapshot.v.peaceful,true)
 assert.equal(played.snapshot.v.question,null)
 assert.equal((await act(1,'poll')).snapshot.v.question.type,'play')
 // An already-started game saved before the rule change has no flag.
 db.exec("UPDATE des_rooms SET payload=json_set(json_remove(payload,'$.peaceful'),'$.rules',8)")
 const legacy=await act(0,'poll',{peaceful:true})
 assert.equal(legacy.snapshot.v.peaceful,false)
 assert.equal(legacy.snapshot.v.question.type,'rival')
 const target=await act(0,'move',{rev:legacy.rev,index:0})
 assert.equal(target.snapshot.v.peaceful,false)
 assert.equal(target.snapshot.v.question.type,'inspect')
 assert.deepEqual((await act(0,'poll')).snapshot,target.snapshot)
})

test('a finished legacy replay keeps its scores and receives the new rule only on rematch',async t=>{
 const {db,act,start}=setup(t)
 await start(2,0)
 const room=JSON.parse(db.prepare('SELECT payload FROM des_rooms').get().payload)
 delete room.peaceful
 const legacy=table({...room,peaceful:false})
 while(legacy.q){
  assert(room.moves.length<350)
  const index=legacy.q.type==='rps'&&legacy.q.i!==legacy.g.turn?1:0
  legacy.advance(index)
  room.moves.push(index)
 }
 room.status='finished'
 db.prepare('UPDATE des_rooms SET rev=rev+?,payload=?').run(room.moves.length,JSON.stringify(room))
 const previous=await act(0,'poll')
 assert.equal(previous.snapshot.v.peaceful,false)
 assert.deepEqual(previous.snapshot.v.winners,legacy.g.winners)
 assert.deepEqual(previous.snapshot.v.players.map(p=>p.score),legacy.snapshot(0).v.players.map(p=>p.score))
 const next=await readyDeal(act)
 assert.equal(next.snapshot.v.peaceful,true)
 assert.equal((await act(1,'poll')).snapshot.v.peaceful,true)
})

for(const n of [2,4,6])test(n+' devices can play all the way to a fresh rematch',async t=>{
 const {act,start,db}=setup(t)
 // Keep a post-opening Audit, Rally, block and inspection at every size.
 let current=await start(n,n===6?3:0)
 const phases=new Set()
 for(let count=0;current.status==='playing';count++){
  assert(count<350)
  // Every device polls independently. The actual decision may be a
  // private Defender prompt rather than a move for the turn owner.
  const devices=await Promise.all(names.slice(0,n).map((_,i)=>act(i,'poll')))
  const prompted=devices.filter(d=>d.snapshot.v.question)
  assert.equal(prompted.length,prompted[0]?.snapshot.v.question.type==='rps'&&
   !devices.some(d=>d.snapshot.watch?.type==='rps'&&d.snapshot.watch.j===0)?2:1)
  const [{me:actor,snapshot,rev}]=prompted
  assert(devices.every(d=>d.snapshot.v.peaceful===true))
  const q=snapshot.v.question
  assert.equal(q.i,0)
  phases.add(q.type)
  const index=q.type==='rps'&&snapshot.v.turn!==0?1:0
  current=await act(actor,'move',{rev,index})
 }
 assert.equal(current.status,'finished')
 assert.equal(db.prepare('SELECT COUNT(*) n FROM des_leaders').get().n,Math.min(5,n))
 for(const row of db.prepare('SELECT * FROM des_leaders').all()){
  const saved=JSON.parse(row.team)
  assert.deepEqual(saved.opponents,names.slice(0,n).filter(name=>name!==row.name))
  assert.equal(saved.cards.length,6)
  assert(row.finished>0)
 }
 assert.equal(current.game,1)
 for(const phase of ['rps','guess','block','inspect','finalSwap'])assert(phases.has(phase),phase)
 const host=await act(0,'poll')
 assert(host.snapshot.v.winners.length)
 assert.deepEqual(await act(0,'poll',{rev:host.rev}),{unchanged:true})
 for(let i=1;i<n;i++){
  assert.deepEqual(await act(i,'poll',{rev:host.rev}),{unchanged:true})
  const guest=await act(i,'poll',{rev:host.rev-1})
  assert.deepEqual(guest.snapshot.v.winners.map(j=>(j+i)%n),host.snapshot.v.winners)
 }
 // Gluten-Free Menu can change a formerly decisive deal into a tie. Finish
 // scoring and settle each pair before asking the host for a fresh deal.
 for(let i=n-1;i>=0;i--)current=await act(i,'ready')
 while(current.tie&&current.tie.champion==null){
  const {point,pair}=current.tie
  assert.ok(point<2*n)
  await act(pair[0],'rally',{game:1,point,index:0})
  await act(pair[1],'rally',{game:1,point,index:2})
  current=await act(0,'poll')
 }
 assert.equal(current.snapshot.v.winners.length,1)
 await act(1,'rematch',{rev:current.rev},403)
 const next=await readyDeal(act)
 assert.equal(next.game,2)
 assert.equal(next.status,'playing')
 assert.equal(next.snapshot.v.peaceful,true)
 assert.equal(next.snapshot.v.turn,1)
 assert.equal((await act(1,'poll')).snapshot.v.question.type,'play')
})

test('a finished table waits until every player presses Ready for the final count',async t=>{
 const {db,act,start}=setup(t)
 await start(3,4) // A single winner, so Ready leads directly to rematch.
 await act(1,'ready',{},409)
 // Finish the deal by playing it out with the engine's own choices.
 for(let k=0;k<600;k++){
  const polls=await Promise.all([0,1,2].map(i=>act(i,'poll')))
  if(polls[0].status==='finished')break
  const turn=polls.findIndex(p=>p.snapshot.v.question)
  assert.notEqual(turn,-1)
  const q=polls[turn].snapshot.v.question
  // Use opposite throws to keep this ready-gate fixture deterministic.
  const index=q.type==='rps'&&polls[turn].snapshot.v.turn!==0?1:0
  await act(turn,'move',{rev:polls[turn].rev,index})
 }
 let state=await act(2,'poll')
 assert.equal(state.status,'finished')
 assert.deepEqual(state.ready,[])
 const spectator=await act(3,'join',{watch:true})
 assert.equal(spectator.scores,undefined)
 assert.deepEqual(spectator.publicView.v.winners,[])
 assert(!spectator.publicView.v.players.some(player=>'score' in player||'bonuses' in player))
 assert.equal(spectator.publicView.v.finalPosition,undefined)
 assert.deepEqual(spectator.publicView.v.hand,[])
 state=await act(2,'ready')
 assert.deepEqual(state.ready,[2])
 state=await act(2,'ready')
 assert.deepEqual(state.ready,[2],'pressing twice counts once')
 // Ready ignores the revision, so two players can press at the same moment.
 state=await act(0,'ready',{rev:1})
 state=await act(1,'ready')
 assert.deepEqual(state.ready.slice().sort(),[0,1,2])
 const finished=await act(3,'watch')
 const {v}=finished.publicView
 assert.deepEqual(v.winners,[finished.champion])
 assert.deepEqual(v.countOrder,[0,1,2])
 assert.deepEqual(v.players.map(p=>parseInt(p.score)),finished.scores)
 assert.deepEqual(v.players.map(p=>p.slots.map(c=>c?.id??null)),finished.rows)
 assert.equal(v.finalPosition,undefined)
 await act(3,'unwatch')
 const rematch=await readyDeal(act)
 assert.equal(rematch.status,'playing')
 assert.equal(Object.hasOwn(rematch,'ready'),false)
})

test('a table dealt from the 72-card deck returns to its lobby for a new deal',async t=>{
 const {db,act,start}=setup(t)
 await start(2)
 db.exec("UPDATE des_rooms SET payload=json_set(payload,'$.rules',2)")
 const back=await act(1,'poll')
 assert.equal(back.status,'lobby')
 assert.equal(back.snapshot,undefined)
 const fresh=await readyDeal(act)
 assert.equal(fresh.status,'playing')
 assert.equal(fresh.snapshot.v.hand.length,fresh.snapshot.v.turn===0?4:3)
})

// Compare the actual drawings, independent of the ID or accessible name.
function checkFaces(ids){
 const drawings=ids.map(face)
 for(const part of ['faceShape','faceEyes','faceMouth']){
  const paths=drawings.map(svg=>svg.split('class="'+part+'"')[1].split(part==='faceShape'?'/>' : '</g>')[0])
  assert.equal(new Set(paths).size,ids.length,part+' repeated in '+ids)
 }
}

test('a full lobby can always shuffle without reusing another seat’s features',()=>{
 const visit=(used,start)=>{
  if(used.length===5){
   const choices=new Set()
   for(let k=0;k<faceCount;k++)choices.add(freeFace(used,k))
   assert.ok(choices.size>=6)
   return
  }
  for(let k=start;k<faceCount;k++)if(freeFace(used,k)===k)visit([...used,k],k+1)
 }
 visit([],0)
})

test('older rooms with overlapping features agree on stable replacements',async t=>{
 const {db,act,start}=setup(t)
 await start(6)
 db.exec("UPDATE des_rooms SET payload=json_set(payload,'$.faces',json('[0,12,24,4,8,16]'))")
 const room=await act(0,'poll')
 checkFaces(room.faces)
 assert.equal(room.faces[0],0)
 assert.deepEqual((await act(3,'poll')).faces,room.faces)
})

test('AI seats get distinct, repeatable expressions from the lobby set',()=>{
 for(let seed=1;seed<=50;seed++){
  const ids=dealFaces(seed,6)
  assert.deepEqual(ids,dealFaces(seed,6))
  checkFaces(ids)
  assert.ok(ids.every(i=>i>=0&&i<faceCount))
 }
})

test('Lobby faces are unique, change only for their owner and follow seats',async t=>{
 const {act}=setup(t)
 let room=await act(0,'create')
 const seen=new Set()
 const first=room.faces[0]
 for(let k=0;k<faceCount;k++){
  seen.add(room.faces[0])
  room=await act(0,'face',{rev:room.rev})
 }
 assert.equal(seen.size,faceCount)
 assert.equal(room.faces[0],first)
 assert.equal(new Set([...seen].map(id=>face(id).replace(/aria-label="[^"]+"/,''))).size,faceCount)
 for(let i=1;i<6;i++)room=await act(i,'join')
 checkFaces(room.faces)
 room=await act(0,'face',{expression:room.faces[1]})
 checkFaces(room.faces)
 const free=freeFace(room.faces.slice(1),room.faces[0]+1,room.faces[0])
 room=await act(0,'face',{expression:free})
 assert.equal(room.faces[0],free)
 // Both players must be able to claim this face before either changes.
 // A face sharing a feature with each of them would be unavailable to both.
 const shared=freeFace(room.faces,0)
 await Promise.all([0,1].map(i=>act(i,'face',{expression:shared,rev:room.rev})))
 room=await act(0,'poll')
 checkFaces(room.faces)
 assert.ok(room.faces.slice(0,2).includes(shared))
 const old=room.faces
 await Promise.all(old.map((_,i)=>act(i,'face',{rev:room.rev})))
 room=await act(0,'poll')
 checkFaces(room.faces)
 room.faces.forEach((v,i)=>assert.notEqual(v,old[i]))
 const next=await act(2,'face',{seat:0,rev:room.rev})
 assert.equal(next.faces[0],room.faces[0])
 await act(1,'leave')
 room=await act(0,'poll')
 assert.deepEqual(room.faces,next.faces.filter((_,i)=>i!==1))
 const started=await readyDeal(act,2,3,4,5)
 assert.deepEqual(started.faces,room.faces)
 assert.deepEqual((await act(2,'poll')).faces,room.faces)
 await act(1,'face',{},401)
 await act(0,'face',{},409)
})

test('DJ keeps the provisional pick private, cancels only step two and replays both orders',async t=>{
 const {db,start,act}=setup(t)
 await start(2,25)
 // Seat 1 has just finished rearranging. Both versions share this prefix.
 const moves=[...Array(14).fill(0),3,0,0]
 db.prepare("UPDATE des_rooms SET payload=json_set(payload,'$.rules',28,'$.moves',json(?))").run(JSON.stringify(moves))
 const before=await act(0,'poll')
 let state=await act(1,'poll')
 const move=async(index,status=200)=>{
  const result=await act(1,'move',{index,rev:state.rev},status)
  if(status===200)state=result
 }
 const prompt=()=>state.snapshot.v.question
 assert.equal(state.snapshot.v.rules,28)
 assert.equal(prompt().type,'target')
 assert.equal(prompt().options.at(-1).pass,true)
 await move(-1,400)
 await move(0)
 assert.equal(prompt().type,'tradeOut')
 assert.equal(prompt().targetFirst,true)
 assert.equal(prompt().target,1) // rotated to the attacker's perspective
 assert.deepEqual(prompt().options.map(o=>o.id),[2,8,10])
 assert.deepEqual((await act(0,'poll')).snapshot,before.snapshot)
 assert.deepEqual((await act(1,'poll')).snapshot,state.snapshot)
 await move(-1)
 assert.equal(prompt().type,'target')
 assert.deepEqual((await act(1,'poll')).snapshot,state.snapshot)
 await move(0)
 await move(1)
 const defense=(await act(0,'poll')).snapshot.v.question
 assert.equal(defense.type,'block')
 assert.equal(defense.gift,8)
 // The same swap in a resumed v6 room starts with the hand.
 db.prepare("UPDATE des_rooms SET payload=json_set(payload,'$.rules',6,'$.moves',json(?))").run(JSON.stringify(moves))
 state=await act(1,'poll')
 assert.equal(prompt().type,'tradeOut')
 await move(-1,400)
 await move(1)
 assert.equal(prompt().type,'target')
 await move(-1)
 assert.equal(prompt().type,'tradeOut')
 await move(1)
 await move(0)
 assert.deepEqual((await act(0,'poll')).snapshot.v.question,defense)
})

test('One last rally keeps picks private across reconnects and awards a single trophy after a tied count',async t=>{
 const {start,act}=setup(t)
 let state=await start(3,86)
 for(let k=0;k<300&&state.status==='playing';k++){
  assert.equal(state.snapshot.highlight,null)
  const seats=await Promise.all([0,1,2].map(i=>act(i,'poll')))
  const {snapshot:{v},me,rev}=seats.find(d=>d.snapshot.v.question)
  state=await act(me,'move',{rev,index:v.question.type==='rps'&&v.turn!==0?1:0})
 }
 const host=await act(0,'poll')
 assert.deepEqual(host.snapshot.v.winners,[0,1])
 const totals=host.snapshot.v.players.map(p=>p.score)
 for(const i of [0,1,2]){
  const {highlight:h}= (await act(i,'poll')).snapshot
  const unrotate=s=>({...s,i:(s.i+i)%3})
  assert.deepEqual({...h,actor:(h.actor+i)%3,table:h.table.slice(3-i).concat(h.table.slice(0,3-i)),
   stages:h.stages.map(unrotate),targets:h.targets.map(unrotate)},host.snapshot.highlight)
 }
 const play=(i,point,index,status=200)=>act(i,'rally',{point,index,game:1},status)
 await play(0,0,2,409)
 for(const i of [1,2,0])state=await act(i,'ready')
 assert.deepEqual(state.tie.pair,[0,1])
 await act(0,'rematch',{rev:state.rev},409)
 await play(2,0,0,409)
 await play(0,0,2)
 await play(0,0,0,409)
 const other=await act(1,'poll')
 assert.deepEqual(other.tie,{pair:[2,0],remaining:2,point:0,wins:[0,0],locked:[true,false],last:null,champion:null})
 assert.equal((await play(1,0,2)).tie.last.winner,null)
 await play(0,0,2,409)
 await Promise.all([play(0,1,0),play(1,1,1)])
 await Promise.all([play(1,2,0),play(0,2,2)])
 state=await act(0,'poll')
 assert.equal(state.tie.champion,1)
 assert.deepEqual(state.snapshot.v.players.map(p=>p.score),totals)
 for(const i of [0,1,2])assert.deepEqual((await act(i,'poll')).snapshot.v.winners,[(4-i)%3])
 await play(1,3,0,409)
 assert.equal((await readyDeal(act)).tie,undefined)
})

test('table chat is seat-only, bounded and never consumes a game revision',async t=>{
 const {act,start,db}=setup(t)
 const {game,rev,snapshot}=await start()
 const msg={text:'  Great   play! 🎉 ',seat:1,game}
 await act(2,'chat',msg,401)
 await act(0,'chat',{...msg,game:game+1},409)
 for(const text of [' ','x'.repeat(61),null])await act(0,'chat',{...msg,text},400)
 const reply=await act(0,'chat',msg)
 assert.equal(reply.chat[0].text,'Great play! 🎉')
 assert.equal(reply.chat[0].seat,0)
 assert.equal(reply.snapshot,undefined)
 await act(0,'chat',msg,429)
 await act(2,'poll',{rev,chatId:0},401)
 assert.deepEqual(await act(1,'poll',{rev,chatId:0}),{unchanged:true,chat:reply.chat})
 assert.deepEqual(await act(1,'poll',{rev,chatId:1}),{unchanged:true})
 assert.deepEqual((await act(0,'poll')).snapshot,snapshot)
 const [move]=await Promise.all([act(0,'move',{index:0,rev}),act(1,'chat',msg)])
 assert.equal(move.rev,rev+1)
 const next=await act(0,'poll')
 assert.equal(next.chat.length,2)
 assert.equal(next.snapshot.v.turnNumber,1)
 await act(0,'move',{index:0,rev},409)
 const room=JSON.parse(db.prepare('SELECT payload FROM des_rooms').get().payload)
 room.chat=Array.from({length:256},(_,k)=>({seat:1,text:'Hello',id:k+1,time:0}))
 db.prepare('UPDATE des_rooms SET payload=?').run(JSON.stringify(room))
 const {chat}=await act(1,'chat',msg)
 assert.equal(chat.length,256)
 assert.equal(chat[0].id,2)
 assert.equal(chat.at(-1).id,257)
})

test('lobby name follows the authenticated seat, validates duplicates and locks at deal',async t=>{
 const {act}=setup(t)
 await act(0,'create')
 await act(1,'join')
 const room=await act(2,'join')
 const guest=await act(2,'rename',{seat:0,name:'  Cám  ',rev:1})
 assert.deepEqual(guest.names,['Ari','Bea','Cám'])
 assert.deepEqual(guest.faces,room.faces)
 await act(1,'rename',{name:'cÁM'},409)
 for(const name of ['','Host','you','TooLongForUs','bad!'])await act(1,'rename',{name},400)
 await act(0,'remove',{seat:1,rev:guest.rev})
 await act(1,'rename',{name:'Other'},401)
 const moved=await act(2,'rename',{seat:2,name:'Cam'})
 assert.deepEqual(moved.names,['Ari','Cam'])
 const host=await act(0,'rename',{name:'ARI'})
 assert.deepEqual((await act(2,'poll')).names,['ARI','Cam'])
 await readyDeal(act,2)
 await act(0,'rename',{name:'Other'},409)
})

test('retiring analytics preserves room state and seat access',async t=>{
 const {act,db,start}=setup(t)
 const before=await start()
 const migration=readFileSync(new URL('./drizzle/0003_remove_game_stats.sql',import.meta.url),'utf8')
 db.exec("UPDATE des_rooms SET payload=json_set(payload,'$.stats',1,'$.dealStats',2,'$.connections',3)")
 db.exec(migration)
 db.exec(migration)
 assert.deepEqual(await act(0,'poll'),before)
 assert(!/stats|connections|dealStats/.test(db.prepare('SELECT payload FROM des_rooms').get().payload))
})

test('six seats can stack after placement, reject an invalid slot and resume the whole stack',async t=>{
 const {start,act}=setup(t)
 let state=await start(6,2436)
 for(const height of [1,2,3]){
  const {rev,snapshot:{v}}=state
  const k=v.question.options.findIndex(o=>o.hand!=null&&o.id===13)
  assert(k>=0)
  if(height>1){
   assert.equal(v.question.type,'endTurn')
   await act(0,'move',{rev,index:[k,1]},400)
   assert.equal((await act(0,'poll')).rev,rev)
  }
  state=await act(0,'move',{rev,index:[k,0]})
  assert.equal(state.snapshot.v.players[0].slots[0].height,height)
 }
 const rival=await act(1,'poll')
 assert.equal(rival.snapshot.v.players[5].slots[0].height,3)
 assert.equal(rival.snapshot.v.turnNumber,2)
})

test('Play Again records simultaneous votes once and follows the roster until the next deal',async t=>{
 const {act,start,db}=setup(t)
 const {game,rev}=await start(4)
 db.prepare("UPDATE des_rooms SET payload=json_set(payload,'$.status','finished')").run()
 await Promise.all([1,2,1,0].map(i=>act(i,'reopen',{game,rev})))
 const lobby=await act(0,'poll')
 assert.deepEqual(lobby.replayReady,[true,true,true,false])
 assert.equal(lobby.rev,rev+3)
 const removed=await act(0,'remove',{rev:lobby.rev,seat:1})
 assert.deepEqual(removed.replayReady,[true,true,false])
 await act(1,'reopen',{game,rev},401)
 const joined=await act(4,'join')
 assert.deepEqual(joined.replayReady,[true,true,false,null])
 await act(0,'start',{rev:removed.rev},409)
 const updated=await act(3,'reopen',{game,rev})
 assert.deepEqual(updated.replayReady,[true,true,true,null])
 const deal=await readyDeal(act,2,3,4)
 assert.equal(deal.game,game+1)
 assert.equal(deal.replayReady,undefined)
 assert.deepEqual(await act(0,'reopen',{game,rev}),deal)
})

test('Live now shows active humans only, respects seat changes and drops expired sessions',async t=>{
 const {db,DB,act}=setup(t)
 async function pulse(i,fields={},status=200){
  const r=await server.fetch(new Request(site+'/api/live',{method:'POST',
   headers:{Origin:site,'Content-Type':'application/json'},
   body:JSON.stringify({mode:'home',session:token(i).slice(-32),...fields})}),{DB})
  const result=await r.json()
  assert.equal(r.status,status,JSON.stringify(result))
  return result
 }
 await act(0,'create')
 await act(1,'join')
 await act(0,'addBot',{rev:2})
 for(const i of [0,1,2,3])await pulse(i,{mode:'room',code,token:token(i===2?1:i)})
 await pulse(4,{mode:'ai',name:''},400)
 await pulse(4,{mode:'ai',name:'Des'})
 const report=()=>pulse(5,{name:'Sam'})
 assert.equal((await report()).count,1)
 await act(1,'rename',{name:'Alex',rev:3})
 await readyDeal(act,1)
 const result=await report()
 assert.equal(result.count,3)
 assert.deepEqual(result.groups.find(g=>g.status==='playing').names.sort(),['Alex','Ari'])
 assert.deepEqual(result.groups.find(g=>g.status==='ai').names,['Des'])
 assert(!JSON.stringify(result).includes(code))
 assert(!/session|seat|token|room|address|invite|offer|deck|moves/.test(JSON.stringify(result)))
 await pulse(4)
 assert.equal((await report()).count,2)
 db.exec("UPDATE des_rooms SET payload=json_set(payload,'$.status','finished')")
 assert.deepEqual(await report(),{count:0,groups:[]})
 await pulse(4,{mode:'ai',name:'Des'})
 db.exec('UPDATE des_presence SET expires=0')
 assert.deepEqual(await report(),{count:0,groups:[]})
})

test('lobby chat follows seats, the deal and results into Play Again',async t=>{
 const {act,db}=setup(t)
 await act(0,'create')
 await act(1,'join')
 const room=await act(2,'join')
 const msg={game:0,text:'Hi!'}
 await act(3,'chat',msg,401)
 await act(2,'chat',msg)
 await act(1,'leave',{rev:room.rev})
 const state=await act(0,'poll')
 assert.equal(state.chat[0].seat,1)
 assert.equal(state.chat[0].author,room.names[2])
 const {game,rev,chat}=await readyDeal(act,2)
 assert.equal(chat[0].text,'Hi!')
 await act(0,'chat',msg,409)
 db.prepare("UPDATE des_rooms SET payload=json_set(payload,'$.status','finished')").run()
 await act(0,'chat',{game,text:'Rematch?'})
 const again=await act(2,'reopen',{game,rev})
 assert.equal(again.chat.at(-1).text,'Rematch?')
 assert.equal((await readyDeal(act,2)).chat,undefined)
})

test('Leaderboard verifies completed solo deals, skips bots and keeps only five teams',async t=>{
 const {DB,db}=setup(t)
 const game=await import('../lineup.mjs')
 const {newGame}=await import('../checkpoint.mjs')
 const api=body=>server.fetch(new Request(site+'/api/leaderboard',body?{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
 }:{}),{DB})
 const entries=await (await api()).json()
 assert.deepEqual(entries.map(e=>e.score),[32,29,27,25,25])
 assert.deepEqual(entries[0].team,[6,8,14,10,17,game.pancakeId(4)])
 for(let seed=1;seed<=7;seed++){
  const s=newGame(game,{seed,players:seed%5+2,mixed:true})
  while(s.q)s.advance(s.q.i?s.pending:0)
  const body={...s.finish(),name:'Bea',score:999}
  assert.equal((await api({...body,moves:body.moves.slice(0,-1)})).status,400)
  assert.equal((await api(body)).status,200)
  assert.equal((await api(body)).status,200)
  const rows=db.prepare('SELECT * FROM des_leaders').all()
  assert.equal(rows.length,Math.min(seed,5))
  for(const entry of (await (await api()).json()).filter(e=>e.name==='Bea')){
   assert.deepEqual(entry.opponents,['AI'])
   assert(entry.finished>0)
  }
  assert(rows.every(r=>r.name==='Bea'&&r.score===game.scoringFor(r.rules).score(JSON.parse(r.team))))
 }
})

test('late invite watches public boards without taking a turn and joins the next deal',async t=>{
 const {act,start,db}=setup(t)
 const {rev,game}=await start(3)
 await act(0,'chat',{game,text:'Private'})
 const view=await act(3,'join',{watch:true})
 assert.equal(view.status,'watching')
 assert.equal(view.rev,rev)
 assert.equal(view.rows.length,3)
 assert.deepEqual(view.publicView.names,names.slice(0,3))
 assert.deepEqual(view.publicView.v.hand,[])
 assert.equal(view.publicView.v.question,null)
 assert.equal(view.publicView.v.played,null)
 assert(!JSON.stringify(view).includes('Private'))
 assert.deepEqual(Object.keys(view).sort(),['active','call','code','faces','final','game','names','publicView','rev','round','rows','status','viewer','waiting'])
 assert.deepEqual(await act(3,'watch',{rev}),{unchanged:true})
 for(const action of ['ready','poll','move','chat','reopen'])await act(3,action,{rev,index:0,game,text:'Hi'},401)
 await act(0,'move',{rev,index:0})
 assert.equal((await act(3,'watch')).rev,rev+1)
 await act(4,'join',{watch:true})
 await act(4,'unwatch')
 db.prepare("UPDATE des_rooms SET payload=json_set(payload,'$.status','finished')").run()
 const lobby=await act(0,'reopen',{game,rev:rev+1})
 assert.deepEqual(lobby.names,names.slice(0,4))
 assert.equal((await act(3,'watch')).me,3)
 const deal=await readyDeal(act)
 assert.equal(deal.names.length,4)
 assert.equal((await act(3,'poll')).snapshot.v.hand.length,3)
})

test('six active seats stay intact until a lobby spot opens, and expired viewers stay out',async t=>{
 const {act,start,db}=setup(t)
 const {game,rev}=await start(6)
 const watch=await act(6,'join',{watch:true})
 assert.equal(watch.waiting,true)
 db.prepare("UPDATE des_rooms SET payload=json_set(payload,'$.status','finished')").run()
 const lobby=await act(0,'reopen',{game,rev})
 assert.equal(lobby.names.length,6)
 const next=await act(0,'remove',{seat:2,rev:lobby.rev})
 assert.equal(next.names[5],names[6])
 assert.equal((await act(6,'watch')).me,5)
 await readyDeal(act,1,3,4,5,6)
 await act(2,'join',{watch:true})
 db.prepare("UPDATE des_rooms SET payload=json_set(payload,'$.status','finished','$.watchers[0].until',0)").run()
 const state=await act(0,'reopen',{game:game+1,rev:next.rev+1})
 const smaller=await act(0,'remove',{seat:1,rev:state.rev})
 assert.equal(smaller.names.length,5)
})

test('departing watchers release the next seat and delayed page exits cannot cancel a reload',async t=>{
 const {act,start,db}=setup(t)
 const {game,rev}=await start()
 await act(2,'join',{watch:true,watchSession:token(2)})
 await act(3,'join',{watch:true,watchSession:token(3)})
 await act(3,'watch',{watchSession:token(4)})
 for(const i of [2,3])await act(i,'watch',{away:true,watchSession:token(i)})
 db.prepare("UPDATE des_rooms SET payload=json_set(payload,'$.status','finished')").run()
 const lobby=await act(0,'reopen',{game,rev})
 assert.deepEqual(lobby.names,['Ari','Bea','Des'])
})

test('Christmas Spirit keeps the gift between giver and recipient, including on reconnect and watch',async t=>{
 const {act,start}=setup(t)
 await start(3,789)
 await act(3,'join',{watch:true})
 for(const [seat,type,match] of [
  [0,'play',o=>o.id===16],[0,'place',()=>true],[0,'rival',o=>o.target===1],
  [1,'offer',o=>o.id===3]
 ]){
  const {snapshot:{v:{question:q}},rev}=await act(seat,'poll')
  assert.equal(q.type,type)
  const index=q.options.findIndex(match)
  assert(index>=0)
  await act(seat,'move',{rev,index})
 }
 for(const seat of [0,1,2]){
  const {v}= (await act(seat,'poll')).snapshot
  const receipt=v.log.find(e=>e.offer&&e.delta===1)
  const departure=v.log.find(e=>e.offer&&e.delta===-1)
  assert.equal(departure.hand,seat===1?0:undefined)
  if(seat===2){
   assert.deepEqual(receipt,{i:1,msg:'received a card as a Christmas gift.',delta:1,offer:true})
   assert(!JSON.stringify(v.log).includes('Disney'))
  }else{
   assert.equal(receipt.card.id,3)
   assert.match(receipt.msg,/Disney/)
  }
 }
 const watching=await act(3,'watch')
 assert.equal(watching.call,'Bea gave a card to Ari')
 assert(!JSON.stringify(watching.publicView).includes('Disney'))
 assert.deepEqual(watching.publicView.v.log.find(e=>e.offer&&e.delta===1),
   {i:0,msg:'received a card as a Christmas gift.',delta:1,offer:true})
})

test('Live invites are private, seat-authorized, expiring and independent of game revisions',async t=>{
 const {db,DB,act}=setup(t)
 const live=async(i,mode,fields={},status=200)=>{
  const response=await server.fetch(new Request(site+'/api/live',{method:'POST',
   headers:{Origin:site,'Content-Type':'application/json'},
   body:JSON.stringify({mode,session:token(i).slice(-32),...fields})}),{DB})
  const data=await response.json()
  assert.equal(response.status,status,JSON.stringify(data))
  return data
 }
 const host={code,token:token(0)}
 await act(0,'create')
 await live(4,'ai',{name:'Solo',available:true})
 const target=(await live(1,'home')).groups[0].targets[0]
 assert.notEqual(target,token(4).slice(-32))
 await live(1,'invite',{code,token:token(1),target},403)
 await live(4,'invite',{...host,target},400)
 await live(0,'invite',{...host,target})
 await live(0,'invite',{...host,target},409)
 assert.equal((await live(1,'inbox')).offer,null)
 const {offer}=await live(4,'inbox')
 assert.deepEqual(offer,{name:'Ari',code,id:offer.id,later:0})
 await live(1,'later',{id:offer.id})
 assert.equal((await live(0,'lobby',host)).players[0].later,0)
 await live(4,'later',{id:offer.id})
 assert.equal((await live(0,'lobby',host)).players[0].later,1)
 assert.equal((await act(0,'poll')).rev,1)
 assert(!JSON.stringify(await live(2,'home')).includes(code))
 await live(4,'home')
 assert.equal((await live(0,'lobby',host)).players.length,0)
 await live(4,'results',{name:'Solo'})
 assert.equal((await live(0,'lobby',host)).players[0].later,2)
 assert.equal((await live(2,'home')).count,0)
 await live(4,'ai',{name:'Solo',available:true})
 db.exec('UPDATE des_invites SET expires=0')
 assert.equal((await live(4,'inbox')).offer,null)
 await live(0,'invite',{...host,target})
 await act(1,'join')
 await live(0,'room',host)
 await readyDeal(act)
 assert.equal((await live(4,'inbox')).offer,null)
 await live(0,'invite',{...host,target},403)
 assert.deepEqual(await live(0,'lobby',host),{players:[]})
 const playing=(await live(2,'home')).groups.find(g=>g.watch)
 assert.deepEqual(await live(2,'watch',{target:playing.watch}),{code})
 await live(0,'home')
 await live(2,'watch',{target:playing.watch},409)
})

test('Only an open lobby with space can offer a seat and old invitations cannot follow a rematch',async t=>{
 const {DB,act,db}=setup(t)
 const send=async(mode,extra={},status=200)=>{
  const r=await server.fetch(new Request(site+'/api/live',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({session:token(mode==='ai'||mode==='inbox'?7:0).slice(-32),mode,...extra})}),{DB})
  assert.equal(r.status,status)
  return r.json()
 }
 await act(0,'create')
 await send('ai',{name:'Solo',available:true})
 const target=(await send('home')).groups[0].targets[0]
 const invite={code,token:token(0),target}
 await send('invite',invite)
 for(let i=1;i<6;i++)await act(i,'join')
 assert.equal((await send('inbox')).offer,null)
 await send('invite',invite,409)
 await act(5,'leave',{rev:6})
 db.exec("UPDATE des_rooms SET payload=json_set(payload,'$.game',1)")
 assert.equal((await send('inbox')).offer,null)
 await send('invite',invite)
 assert.equal((await send('inbox')).offer.name,'Ari')
 await act(0,'leave',{rev:7})
 assert.equal((await send('inbox')).offer,null)
})

test('A deferred guest can still spectate if friends deal before solo scoring finishes',async t=>{
 const {DB,act}=setup(t)
 const live=async(i,mode,fields={})=>{
  const response=await server.fetch(new Request(site+'/api/live',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({mode,session:token(i).slice(-32),...fields})}),{DB})
  assert.equal(response.status,200)
  return response.json()
 }
 await act(0,'create')
 await act(1,'join')
 await live(2,'ai',{name:'Cam',available:true})
 const target=(await live(0,'home')).groups[0].targets[0]
 await live(0,'invite',{code,token:token(0),target})
 const {offer}=await live(2,'inbox')
 await live(2,'later',{id:offer.id})
 await readyDeal(act)
 assert.equal((await live(2,'inbox')).offer.code,code)
 const watching=await act(2,'join',{watch:true})
 assert.equal(watching.status,'watching')
 assert.equal(watching.snapshot,undefined)
})

test('a host cannot bypass a late guest or undone Ready, even with concurrent confirmations',async t=>{
 const {act}=setup(t)
 await act(0,'create')
 const room=await act(1,'join')
 await act(0,'start',{rev:room.rev},409)
 const yes={game:0,value:true}
 await act(0,'lobbyReady',yes,403)
 await act(1,'lobbyReady',yes)
 const late=await act(2,'join')
 assert.deepEqual(late.lobbyReady,[true,true,false])
 await act(0,'start',{rev:late.rev},409)
 await Promise.all([act(1,'lobbyReady',{...yes,value:false}),act(2,'lobbyReady',yes)])
 const undone=await act(0,'poll')
 assert.deepEqual(undone.lobbyReady,[true,false,true])
 await act(0,'start',{rev:undone.rev},409)
 const final=await act(1,'lobbyReady',yes)
 const duplicate=await act(1,'lobbyReady',yes)
 assert.equal(duplicate.rev,final.rev)
 await act(0,'start',{rev:final.rev})
 await act(1,'lobbyReady',yes,409)
})

test('Pickle accepts either throw first, keeps locks private and resolves racing submissions once',async t=>{
 const {start,act,db}=setup(t)
 await start(6,3)
 const read=()=>JSON.parse(db.prepare('SELECT payload FROM des_rooms').get().payload)
 const room=read()
 const engine=table(room)
 while(engine.q&&engine.q.type!=='rps'){
  room.moves.push(0)
  engine.advance(0)
 }
 assert.equal(engine.q?.type,'rps')
 db.prepare('UPDATE des_rooms SET payload=?').run(JSON.stringify(room))
 const {i,j}=engine.q,other=room.names.findIndex((_,k)=>k!==i&&k!==j)
 const first=await act(i,'poll'),second=await act(j,'poll')
 const {rev}=first
 for(const state of [first,second])assert.equal(state.snapshot.v.question.type,'rps')
 const before=await act(other,'poll')
 await act(other,'move',{rev,index:0},403)
 await act(j,'move',{rev,index:[1,2]},400)
 const locked=await act(j,'move',{rev,index:2})
 assert.equal(locked.snapshot.v.question,null)
 assert.deepEqual((await act(j,'poll')).snapshot,locked.snapshot)
 assert.deepEqual((await act(i,'poll')).snapshot,first.snapshot)
 assert.deepEqual((await act(other,'poll')).snapshot,before.snapshot)
 assert.deepEqual(read().moves,room.moves)
 await act(j,'move',{rev:locked.rev,index:0},409)
 await act(other,'move',{rev,index:1},403)
 const next=await act(i,'move',{rev,index:0})
 assert.deepEqual(read().moves.slice(-2),[0,2])
 assert.deepEqual(next.snapshot.v.question.wins,[1,0])
 assert.deepEqual((await act(j,'poll')).snapshot.v.question.wins,[0,1])
 await act(j,'move',{rev,index:0},409)
 await Promise.all([i,j].map(k=>act(k,'move',{rev:next.rev,index:1})))
 assert.deepEqual(read().moves.slice(-4),[0,2,1,1])
 const last=await act(j,'poll')
 await act(i,'move',{rev:last.rev,index:0})
 await act(j,'move',{rev:last.rev,index:2})
 assert.equal(read().rpsLock,undefined)
 assert.equal(table(read()).q.type,'target')
})

test('Riff Off · private locks in both orders, free moves, theft and double Solo',async t=>{
 const {start,act,db}=setup(t)
 await start(6)
 const read=()=>JSON.parse(db.prepare('SELECT payload FROM des_rooms').get().payload)
 const room=read()
 let engine
 for(let seed=0;seed<60;seed++){
  room.seed=seed;room.moves=[];engine=table(room)
  while(engine.q&&engine.q.type!=='riff'){
   const q=engine.q
   const pick=q.type==='rps'&&q.i!==engine.g.turn?1:q.type==='block'?q.options.length-1:0
   room.moves.push(pick);engine.advance(pick)
  }
  if(engine.q)break
 }
 assert.equal(engine.q?.type,'riff')
 const {i,j}=engine.q,other=room.names.findIndex((_,k)=>k!==i&&k!==j)
 for(const [left,right] of [[0,0],[1,0],[0,1],[1,1]]){
  db.prepare('UPDATE des_rooms SET payload=?').run(JSON.stringify(room))
  const [first,second]=left?[i,j]:[j,i], index=first===i?left:right
  const a=await act(first,'poll'),b=await act(second,'poll'),{rev}=a
  assert.equal(a.snapshot.v.question.type,'riff')
  assert.equal(b.snapshot.v.question.type,'riff')
  await act(other,'move',{index,rev},403)
  await act(first,'move',{index:2,rev},400)
  const watching=(await act(other,'poll')).snapshot
  assert.deepEqual(watching.watch,{type:'riff',i:(i-other+room.names.length)%room.names.length,j:(j-other+room.names.length)%room.names.length,c:22})
  const lock=await act(first,'move',{index,rev})
  assert.equal(lock.snapshot.v.question,null)
  assert.deepEqual((await act(other,"poll")).snapshot,watching)
  assert.deepEqual((await act(second,'poll')).snapshot,b.snapshot)
  assert.deepEqual(read().moves,room.moves)
  await act(second,'move',{rev,index:second===i?left:right})
  assert.deepEqual(read().moves.slice(-2),[left,right])
  let next=table(read())
  if(!left&&!right){
   assert.equal(next.g.log.find(e=>e.riff)?.riff,'moves')
   assert.equal(next.q.harmony,true)
   for(const seat of [i,j])assert.deepEqual(next.g.hands[seat],engine.g.hands[seat])
  }else{
   const count=g=>g.rows.flat().filter(x=>x!=null).length
   const before=count(next.g)
   for(let n=0;n<left+right;n++){
    assert.equal(next.q.type,'target')
    const seat=n===0?(left?i:j):j
    assert.equal(next.q.i,seat)
    const state=await act(seat,'poll')
    await act(seat,'move',{rev:state.rev,index:0})
    next=table(read())
   }
   assert.equal(count(next.g),before-left-right)
  }
 }
})
