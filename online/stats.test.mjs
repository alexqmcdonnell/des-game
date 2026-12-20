import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {soloStats,purge} from './stats.mjs'

test('solo reports are write-only, bounded, idempotent and expire',async t=>{
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 db.exec(readFileSync(new URL('./drizzle/0001_game_stats.sql',import.meta.url),'utf8'))
 db.exec(readFileSync(new URL('./drizzle/0002_player_connections.sql',import.meta.url),'utf8'))
 const DB={prepare:sql=>({bind:(...args)=>({run:()=>db.prepare(sql).run(...args)})})}
 const origin='https://desgame.ca',started=Date.now()-120000
 const initial={id:'a'.repeat(32),device:'b'.repeat(32),started,seats:4,rematch:false,finished:null}
 const post=(extra={},site=origin)=>soloStats(new Request(origin+'/api/solo-stats',{method:'POST',
   headers:{Origin:site,'Content-Type':'application/json','Content-Length':'300','CF-Connecting-IP':'2001:db8::1'},
   body:JSON.stringify({...initial,...extra})}),DB)
 assert.equal((await post({},'https://example.org')).status,403)
 assert.equal((await post({seats:7})).status,400)
 assert.equal((await post({finished:started-100})).status,400)
 assert.equal((await post({finished:started+120000,name:'secret'})).status,204)
 await post()
 await post({finished:started+5000})
 await post({id:'c'.repeat(32),rematch:true})
 const stats=db.prepare('SELECT * FROM game_daily').get()
 assert.deepEqual([stats.starts,stats.completions,stats.devices,stats.rematches,stats.avg_minutes],[2,1,1,1,2])
 assert(!JSON.stringify(db.prepare('SELECT * FROM game_stats').all()).includes('secret'))
 assert.equal(db.prepare('SELECT count(*) n FROM player_connections').get().n,0)
 await post({id:'d'.repeat(32),started:Date.now(),shareIP:true,name:'Example',ip:'invalid'})
 const player=db.prepare('SELECT * FROM game_players WHERE ip IS NOT NULL').get()
 assert.equal(player.ip,'2001:db8::1')
 assert.equal(player.display_name,'Example')
 db.exec('UPDATE player_connections SET expires=0')
 assert.equal(db.prepare('SELECT count(*) n FROM game_players WHERE ip IS NOT NULL').get().n,0)
 db.exec('UPDATE game_stats SET started=0')
 await purge(DB)
 assert.equal(db.prepare('SELECT count(*) n FROM player_connections').get().n,0)
 assert.equal(db.prepare('SELECT count(*) n FROM game_stats').get().n,0)
})

test('airplane mode queues a single completed match across resume, including after a lost start',async t=>{
 const data=new Map(),posted=[],events={}
 const fake=(name,value)=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,name)
  Object.defineProperty(globalThis,name,{configurable:true,value})
  t.after(()=>{if(original)Object.defineProperty(globalThis,name,original);else delete globalThis[name]})
 }
 fake('window',{addEventListener:(name,fn)=>events[name]=fn})
 fake('localStorage',{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)})
 fake('navigator',{onLine:false})
 fake('fetch',async(url,opts)=>{posted.push(JSON.parse(opts.body));return {ok:true}})
 const {trackDeal}=await import('../game-stats.mjs')
 trackDeal(45,6,false,false)
 const finish=trackDeal(45,6,true,false)
 finish()
 finish()
 assert.equal(posted.length,0)
 navigator.onLine=true
 await events.online()
 await events.pageshow()
 assert.equal(posted.length,1)
 assert(posted[0].finished)
 assert(!('seed' in posted[0]))
 assert(!('name' in posted[0]))
 data.set('des.stats.off','true')
 assert.equal(trackDeal(46,2,false,true),undefined)
 assert.equal(posted.length,1)
})

test('the private dashboard strips device IDs and encodes display text',async()=>{
 const {report}=await import('./report.mjs')
 const html=report([{roster:'[{"device":"sensitive"}]',host:'</script><script>unexpected()'}])
 assert(!html.includes('sensitive'))
 assert(!html.includes('<script>unexpected()'))
 assert(html.includes('"devices":[1]'))
})
