// Process-level check of the persistent deployment, using only a fresh temporary database.
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:net'
import {fileURLToPath} from 'node:url'
import {randomBytes} from 'node:crypto'

test('Node host preserves the current deal across a restart and serves only game assets',async t=>{
 const probe=createServer().listen(0,'127.0.0.1')
 await once(probe,'listening')
 const port=probe.address().port
 await new Promise(resolve=>probe.close(resolve))
 const data=await mkdtemp(join(tmpdir(),'des-node-'))
 const origin='http://127.0.0.1:'+port
 let child
 async function start(){
  child=spawn(process.execPath,[fileURLToPath(new URL('./node.mjs',import.meta.url))],{
   env:{...process.env,HOST:'127.0.0.1',PORT:String(port),DATA_DIR:data,PUBLIC_ORIGIN:origin},
   stdio:['ignore','pipe','inherit']})
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Server exited')})])
 }
 async function stop(){
  if(!child||child.exitCode!==null||child.signalCode)return
  const exited=once(child,'exit')
  child.kill('SIGTERM')
  await exited
 }
 t.after(async()=>{await stop();await rm(data,{recursive:true,force:true})})
 await start()
 assert.match(await (await fetch(origin)).text(),/data-online/)
 for(const path of ['/index.html','/online/lobby.mjs','/arcade.mjs?v=34','/dream/1.webp','/sounds/0.mp3','/expansion/20.webp','/expansion/23.mp3']){
  const res=await fetch(origin+path)
  assert.equal(res.status,200,path)
  await res.arrayBuffer()
 }
 for(const path of ['/online/node.mjs','/online/server.mjs','/.git/config','/tables.sqlite','/.des-data/tables.sqlite','/lineup-test.mjs']){
  assert.equal((await fetch(origin+path)).status,404,path)
 }
 assert.equal((await fetch(origin+'/api/table',{method:'POST',headers:{origin:'https://other.example'}})).status,403)
 const keys=[randomBytes(32).toString('hex'),randomBytes(32).toString('hex')]
 async function call(i,action,extra={}){
  const res=await fetch(origin+'/api/table',{method:'POST',headers:{'Content-Type':'application/json',origin},
   body:JSON.stringify({action,code:'ABCDEFGHJK',token:keys[i],...extra})})
  assert.equal(res.status,200)
  return res.json()
 }
 await call(0,'create',{name:'Alex'})
 const guest=await call(1,'join',{name:'Jo'})
 const ready=await call(1,'lobbyReady',{game:guest.game,value:true})
 const first=await call(0,'start',{rev:ready.rev})
 const index=first.snapshot.v.question.options[0].hand==null?0:[0,0]
 const played=await call(0,'move',{rev:first.rev,index})
 const seen=await call(1,'poll')
 await stop()
 await start()
 assert.deepEqual(await call(0,'poll'),played)
 assert.deepEqual(await call(1,'poll'),seen)
})
