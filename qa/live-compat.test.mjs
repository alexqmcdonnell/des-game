import test from 'node:test'
import assert from 'node:assert/strict'
import * as game from '../lineup.mjs'
import {resumeGame,storedTeam,restoredTeam,verifiedFinish} from '../checkpoint.mjs'
import server from '../online/server.mjs'

// Captured by the 90-card engine. Do not regenerate with the new scorer.
// Includes a double stack, a mowed Lawn Care, and Dining in the same game.
const fixture={"v":2,"time":1700000000000,"seed":1,"players":5,"first":3,"six":false,"moves":[3,0,2,4,1,1,0,0,0,4,1,1,3,1,2,0,1,2,0,0,3,1,1,3,0,2,2,2,0,0,0,3,1,3,4,1,3,1,1,0,0,3,0,0,0,3,1,2,4,3,2,1,0,0,0,0,3,0,1,3,2,0,1,3,4,1,0,1,1,2,1,1,0,3,0,0,0,1,1,0,3,0,1,1,3,2,1,0,0,0,1,1,1,1,0,2,0,1,0,0,1,0,0,4,0,2,1,3,1,1,0,16,0,0,0,0,0,1,4,0,4,4,0,1],"mixed":true,"policy":3,"peaceful":true,"rules":28,"check":2376220567}
test('live v28 save resumes, can save again, and verifies its original final scores',t=>{
 t.mock.method(Date,'now',()=>fixture.time+1000)
 let raw=JSON.stringify(fixture)
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:()=>raw,setItem:(_,value)=>raw=value,removeItem:()=>raw=null
 }})
 t.after(()=>{if(previous)Object.defineProperty(globalThis,'localStorage',previous)
  else delete globalThis.localStorage})
 let s=resumeGame(game)
 assert.equal(s.g.rows[3][1],game.pancakeId(2))
 assert.equal(s.g.rows[1][1],game.lawnId(3))
 s.advance(s.pending??0)
 s=resumeGame(game)
 while(s.q)s.advance(s.pending??0)
 const g=verifiedFinish(game,s.finish())
 assert.deepEqual(g.finalPositions.map(p=>p.actual),[14,24,16,19,20])
 assert.throws(()=>verifiedFinish(game,{...s.finish(),rules:29}))
})

test('leaderboard reads classic stack IDs without reinterpreting expansion roles',async()=>{
 const old=[6,8,14,10,17,22]
 const current=[6,8,14,10,17,game.pancakeId(4)]
 assert.deepEqual(storedTeam(current,28),old)
 const fresh=[20,21,22,23,game.lawnId(3),game.stillId]
 assert.deepEqual(restoredTeam(storedTeam(fresh,game.RULES),game.RULES),fresh)
 const DB={prepare:()=>({bind:()=>({all:()=>({results:[{id:'one',name:'Alex',score:32,team:JSON.stringify(old),rules:28}]})})})}
 for(const classic of [false,true]){
  const response=await server.fetch(new Request('https://game.example/api/leaderboard'),{DB},classic)
  const list=await response.json()
  assert.deepEqual(list.find(p=>p.name==='Alex').team,classic?old:current)
 }
})

test('existing friends deal is stable in old and new tabs and an old tab cannot enter a new deal',async()=>{
 const token='1'.repeat(64),code='ABCDEFGHJK'
 const key=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code+':'+token))).toString('hex')
 const room={status:'playing',game:1,keys:[key,'other'],names:['Des','Alex'],rules:28,peaceful:true,first:0,seed:5,moves:Array(18).fill(0)}
 const DB={prepare:()=>({bind:()=>({first:()=>({rev:23,payload:JSON.stringify(room)})})})}
 const poll=classic=>server.fetch(new Request('https://game.example/api/table',{method:'POST',
  headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'poll',token,code})}),{DB},classic)
 for(const classic of [true,false,true]){
  const response=await poll(classic)
  const {snapshot}=await response.json()
  assert.equal(snapshot.v.players[0].slots[0].id,classic?20:game.pancakeId(2))
  assert.equal(snapshot.v.question.type,'play')
 }
 room.rules=game.RULES
 room.moves=[]
 assert.equal((await poll(true)).status,409)
 assert.equal((await poll(false)).status,200)
})
