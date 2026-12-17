// node --test online/server.test.mjs (Node 22.13+)
// Exercise the actual migration, SQL and HTTP handler, without a cloud account.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import server from './server.mjs'

const endpoint='https://game.example/api/table'
const github='https://alexqmcdonnell.github.io'
const code='ABCDEFGHIJ'
const names=['Ari','Bea','Cam','Des','Éli','Fox','Greg']
const token=i=>(i+10).toString(16).padStart(64,'0')
function setup(t){
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(readFileSync(new URL('./drizzle/0000_rooms.sql',import.meta.url),'utf8'))
 const DB={
  prepare(sql){return {bind(...args){
   const stmt=db.prepare(sql)
   return {
    async first(){return stmt.get(...args)},
    async run(){return {meta:stmt.run(...args)}}
   }
  }}},
  async batch(stmts){return Promise.all(stmts.map(s=>s.run()))}
 }
 async function send(body,options={}){
  const request=new Request(endpoint,{
   method:'POST',headers:{'Content-Type':'application/json',Origin:github},body:JSON.stringify(body),...options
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
 async function start(n=2){
  await act(0,'create')
  for(let i=1;i<n;i++)await act(i,'join')
  await act(0,'start',{rev:n})
  // Choose a repeatable deal in the database, never through a client command.
  db.exec("UPDATE des_rooms SET payload=json_set(payload,'$.seed',187)")
  return act(0,'poll')
 }
 return {db,send,act,start}
}

test('JSON, CORS and room credentials are required',async t=>{
 const {act,send,db}=setup(t)
 const pre=await server.fetch(new Request(endpoint,{method:'OPTIONS',headers:{Origin:github}}),{})
 assert.equal(pre.status,204)
 assert.equal(pre.headers.get('Access-Control-Allow-Origin'),github)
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
 const {rev,snapshot}=await start()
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

for(const n of [2,4,6])test(n+' devices can play all the way to a fresh rematch',async t=>{
 const {act,start}=setup(t)
 let current=await start(n)
 const phases=new Set()
 for(let count=0;current.status==='playing';count++){
  assert(count<350)
  // Every device polls independently. The actual decision may be a
  // private Defender prompt rather than a move for the turn owner.
  const devices=await Promise.all(names.slice(0,n).map((_,i)=>act(i,'poll')))
  const prompted=devices.filter(d=>d.snapshot.v.question)
  assert.equal(prompted.length,1)
  const [{me:actor,snapshot,rev}]=prompted
  const q=snapshot.v.question
  assert.equal(q.i,0)
  phases.add(q.type)
  const index=q.type==='rps'&&snapshot.v.turn!==0?1:0
  current=await act(actor,'move',{rev,index})
 }
 assert.equal(current.status,'finished')
 assert.equal(current.game,1)
 for(const phase of ['rps','guess','block','inspect','finalSwap'])assert(phases.has(phase),phase)
 const host=await act(0,'poll')
 assert(host.snapshot.v.winners.length)
 for(let i=1;i<n;i++){
  const guest=await act(i,'poll')
  assert.deepEqual(guest.snapshot.v.winners.map(j=>(j+i)%n),host.snapshot.v.winners)
 }
 await act(1,'rematch',{rev:current.rev},403)
 const next=await act(0,'rematch',{rev:current.rev})
 assert.equal(next.game,2)
 assert.equal(next.status,'playing')
 assert.equal(next.snapshot.v.turn,1)
 assert.equal((await act(1,'poll')).snapshot.v.question.type,'play')
})
