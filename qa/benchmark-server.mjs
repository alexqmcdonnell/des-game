// node qa/benchmark-server.mjs (Node 22.13+). Entirely local. Compare the old
// full-row read with the current SQL from the actual HTTP handler. Row sizes
// are JSON bytes, excluding D1 protocol framing, not browser payload sizes.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {table} from '../online/engine.mjs'
import server from '../online/server.mjs'

const hash=text=>createHash('sha256').update(text).digest('hex')
const bytes=value=>Buffer.byteLength(JSON.stringify(value))
const code='ABCDEFGHIJ',key=hash(code)
const token=i=>String(i+1).padStart(64,'0')
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('../online/drizzle/0000_rooms.sql',import.meta.url),'utf8'))
const previous=db.prepare('SELECT rev,payload FROM des_rooms WHERE room_key=? AND expires>?')
const insert=db.prepare('INSERT OR REPLACE INTO des_rooms(room_key,rev,expires,payload) VALUES(?,?,?,?)')

function deal(n){
 const names=['Ari','Bea','Cam','Des','Éli','Fox'].slice(0,n)
 const keys=names.map((_,i)=>hash(code+':'+token(i)))
 const room={game:1,rules:3,peaceful:true,status:'playing',names,keys,seed:187,first:0,moves:[]}
 const game=table(room)
 while(game.q){
  assert(room.moves.length<350)
  const move=game.q.type==='rps'&&game.q.i!==game.g.turn?1:0
  game.advance(move)
  room.moves.push(move)
 }
 room.status='finished'
 return room
}

// Reuse prepared statements for both paths. Include serialization of the row
// and the handler's JSON parsing and membership check on the former path.
// No network, scheduling, HTTP overhead or shared cloud service is timed.
function measure(read){
 const runs=[]
 for(let batch=0;batch<8;batch++){
  const start=process.cpuUsage()
  for(let i=0;i<1000;i++)read()
  const elapsed=process.cpuUsage(start)
  if(batch)runs.push((elapsed.user+elapsed.system)/1000)
 }
 return runs.sort((a,b)=>a-b)[3].toFixed(2)
}
async function compare(n,finished,phase){
 const count=phase==='opening'?0:phase==='midgame'?Math.floor(finished.moves.length/2):finished.moves.length
 const room={...finished,status:phase==='finished'?'finished':'playing',moves:finished.moves.slice(0,count)}
 const rev=count+n+1
 insert.run(key,rev,Date.now()+86400000,JSON.stringify(room))
 const reads=[]
 const DB={prepare(sql){
  const stmt=db.prepare(sql)
  return {bind(...args){
   const read=()=>stmt.get(...args)
   return {first(){
    reads.push(read)
    return read()
   }}
  }}
 }}
 const request=revision=>new Request('https://game.example/api/table',{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({action:'poll',code,token:token(n-1),rev:revision})
 })
 const response=await server.fetch(request(rev),{DB})
 assert.equal(response.status,200)
 const browser=await response.json()
 assert.deepEqual(browser,{unchanged:true})
 assert.equal(reads.length,1)
 const now=Date.now()
 const oldRead=()=>previous.get(key,now),newRead=reads[0]
 const oldBytes=bytes(oldRead()),newBytes=bytes(newRead())
 assert.equal(newRead().payload,1)
 const credential=room.keys.at(-1)
 const oldTime=measure(()=>{
  const row=JSON.parse(JSON.stringify(oldRead()))
  assert.equal(JSON.parse(row.payload).keys.indexOf(credential),n-1)
 })
 const newTime=measure(()=>{
  const row=JSON.parse(JSON.stringify(newRead()))
  assert.equal(row.payload,1)
 })
 const oldLocal=measure(()=>assert.equal(JSON.parse(oldRead().payload).keys.indexOf(credential),n-1))
 const newLocal=measure(()=>assert.equal(newRead().payload,1))
 const changed=await server.fetch(request(rev-1),{DB})
 assert.equal(changed.status,200)
 assert.equal(reads.length,2)
 const snapshot=await changed.json()
 assert.equal(snapshot.rev,rev)
 assert.equal(snapshot.me,n-1)
 return {seats:n,phase,moves:room.moves.length,oldBytes,newBytes,
  ratio:(oldBytes/newBytes).toFixed(1)+'×',idleBrowser:bytes(browser),updatedBrowser:bytes(snapshot),
  oldUs:oldTime,newUs:newTime,oldLocal,newLocal}
}
try{
 const rows=[]
 for(const count of [2,4,6]){
  const finished=deal(count)
  for(const phase of ['opening','midgame','finished'])rows.push(await compare(count,finished,phase))
 }
 console.log('Unchanged poll · local SQLite · one read per request')
 console.log('Median CPU µs per poll: oldUs/newUs include simulated JSON transport, oldLocal/newLocal use direct SQLite results.')
 console.table(rows)
 console.log('Browser columns are JSON bytes for unchanged and changed revisions, respectively.')
}finally{db.close()}
