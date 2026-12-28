// Two real mobile clients on a six-seat deal, with the defender throwing first.
const {chromium}=require('playwright')
const {DatabaseSync}=require('node:sqlite')
const assert=require('node:assert/strict')
const {mkdtempSync,rmSync}=require('node:fs')
const {tmpdir}=require('node:os')
const base='http://127.0.0.1:18599',code='ABCDEF2345'
;(async()=>{
 const {tableServer}=await import('../online/node-server.mjs')
 const {table}=await import('../online/engine.mjs')
 const dir=mkdtempSync(tmpdir()+'/rally-'),filename=dir+'/db'
 const server=tableServer({origins:[base],filename}).listen(18599,'127.0.0.1')
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 const db=new DatabaseSync(filename),errors=[]
 const token=i=>String(i+1).repeat(64)
 async function act(i,action,extra={}){
  const res=await fetch(base+'/api/table',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action,code,token:token(i),name:'Player'+i,...extra})})
  assert.equal(res.status,200)
  return res.json()
 }
 try{
  await act(0,'create')
  let state
  for(let i=1;i<6;i++){
   await act(i,'join')
   state=await act(i,'lobbyReady',{game:0,value:true})
  }
  await act(0,'start',{rev:state.rev})
  const room=JSON.parse(db.prepare('SELECT payload FROM des_rooms').get().payload)
  room.seed=3
  const g=table(room)
  while(g.q.type!=='rps'){room.moves.push(0);g.advance(0)}
  db.prepare('UPDATE des_rooms SET payload=?').run(JSON.stringify(room))
  const pages=await Promise.all([g.q.i,g.q.j].map(async(i,n)=>{
   const p=await b.newPage({viewport:n?{width:320,height:568}:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:n?'reduce':'no-preference'})
   p.setDefaultTimeout(8000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(({code,key})=>{
    localStorage.setItem('des.online.seat.'+code,key)
    localStorage.setItem('des.tour.v1','done')
   },{code,key:token(i)})
   await p.goto(base+'/online.html#'+code)
   return p
  }))
  const stage=(p,name)=>p.waitForSelector('.rallyChoice[open][data-stage="'+name+'"]')
  const both=name=>Promise.all(pages.map(p=>stage(p,name)))
  const pick=(seat,index)=>pages[seat].locator('.rallyThrows button').nth(index).tap()
  await both('choose')
  await pick(1,1)
  await stage(pages[1],'waiting')
  await pages[1].reload()
  await stage(pages[1],'waiting')
  await stage(pages[0],'choose')
  const start=Date.now()
  await pick(0,1)
  await both('result')
  console.log('Both see draw after',Date.now()-start,'ms')
  for(let i=1;i<=2;i++){
   await both('choose')
   await Promise.all([pick(0,0),pick(1,2)])
   await both('result')
   assert.equal(await pages[0].locator('.duelRow strong').innerText(),i+'–0')
   assert.equal(await pages[1].locator('.duelRow strong').innerText(),'0–'+i)
  }
  await Promise.all(pages.map(p=>p.waitForSelector('.rallyChoice',{state:'detached'})))
  assert.deepEqual(errors,[])
  console.log('PASS defender first, reload, tie, simultaneous throws and prize')
 }finally{await b.close();db.close();server.close(()=>rmSync(dir,{recursive:true}))}
})().catch(e=>{console.error(e);process.exitCode=1})
