// Run real deals through the same HTTP handler used in production.
// Use a temporary local room database to start at the last decision.
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {mkdtempSync,rmSync}=require('node:fs')
const {tmpdir}=require('node:os')
const {chromium}=require('playwright')
const base='http://127.0.0.1:4786'
const code='ABCDEF2345'
const names=['Alex','Jo','Ren','Dave','Mia','Zoe']
const token=i=>String(i+1).repeat(64)
async function act(i,action,extra={}){
 const r=await fetch(base+'/api/table',{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({code,token:token(i),name:names[i],action,...extra})})
 assert(r.ok,action+' '+r.status)
 return r.json()
}
async function deal(db,table,n,seed){
 db.exec('DELETE FROM des_rooms')
 for(let i=0;i<n;i++)await act(i,i?'join':'create')
 for(let i=1;i<n;i++)await act(i,'lobbyReady',{game:0,value:true})
 const {rev}=await act(0,'start',{rev:2*n-1})
 const room=JSON.parse(db.prepare('SELECT payload FROM des_rooms').get().payload)
 room.seed=seed
 const g=table(room)
 let actor
 while(g.q){
  actor=g.q.i
  const index=g.q.type==='rps'&&actor!==g.g.turn?1:0
  room.moves.push(index)
  g.advance(index)
  assert(room.moves.length<500)
 }
 const index=room.moves.pop()
 db.prepare('UPDATE des_rooms SET payload=?').run(JSON.stringify(room))
 await act(actor,'move',{index,rev})
 for(let i=0;i<n;i++)await act(i,'ready')
}
const errors=[]
async function device(browser,i,width,height,reduce){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:reduce?'reduce':'no-preference'})
 p.setDefaultTimeout(13000)
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(([code,key])=>localStorage.setItem('des.online.seat.'+code,key),[code,token(i)])
 await p.goto(base+'/online.html#'+code)
 return p
}
const capture=async(p,id)=>{
 if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/'+id+'.png'})
}
;(async()=>{
 const {tableServer}=await import('../online/node-server.mjs')
 const {table}=await import('../online/engine.mjs')
 const dir=mkdtempSync(tmpdir()+'/des-showdown-')
 const filename=dir+'/room.db'
 const server=tableServer({origins:[base],filename}).listen(4786,'127.0.0.1')
 const db=new DatabaseSync(filename)
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  await deal(db,table,3,62)
  const pages=await Promise.all([device(browser,0,320,568,false),device(browser,1,390,844,true),device(browser,2,844,390,true)])
  const [a,b,c]=pages
  await a.waitForSelector('.scoreShow[open]')
  const pick=(p,i)=>p.tap('.lastRally [data-action="'+i+'"]:enabled')
  await pick(b,0)
  await c.waitForSelector('.lastRally')
  assert(!await c.locator('.lastRally button').first().isVisible())
  assert.equal(await a.locator('.lastRally,.results').count(),0)
  await a.keyboard.press('Escape')
  await a.waitForSelector('.lastRally')
  await capture(a,'rally')
  await capture(c,'watch')
  await pick(a,0)
  for(const p of pages)await p.waitForSelector('.lastRally[data-stage=result]')
  await capture(b,'draw')
  for(let k=0;k<2;k++){
   await Promise.all([pick(a,2),pick(b,0)])
   await b.waitForSelector('.lastRally[data-stage=result]')
  }
  await Promise.all(pages.map(p=>p.waitForSelector('.results')))
  for(const [i,p] of pages.entries()){
   assert.equal(await p.locator('.victor').count(),1)
   assert.equal(await p.locator('tbody tr:first-child').getAttribute('data-standing'),String((4-i)%3))
   assert.deepEqual(await p.locator('.finalRank').allTextContents(),['1','2','3'])
   await p.close()
  }
  console.log('PASS simultaneous throws, draw, spectator and single champion')
  await deal(db,table,6,5)
  for(const [w,h,reduce] of [[390,844,false],[320,568,true],[844,390,true]]){
   const p=await device(browser,0,w,h,reduce)
   // Reopening an already completed room lands directly on the standings.
   const button=p.locator('#playOfGame')
   await button.waitFor()
   assert.match(await button.innerText(),/9★ swing/)
   await button.tap()
   await p.waitForSelector('.playFilm[open]')
   if(!reduce){
    await p.waitForTimeout(570)
    await capture(p,'feature')
   }
   await p.waitForTimeout(reduce?350:1740)
   await capture(p,'film'+w)
   assert(await p.locator('.playFilm').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1))
   await p.waitForSelector('.filmScore strong:text("+9★")')
   assert.equal(await p.locator('.filmSeat[data-seat="2"] [data-total]').textContent(),'9★')
   assert.equal(await p.locator('.filmSeat[data-seat="0"] [data-total]').textContent(),'8★')
   await capture(p,'filmEnd'+w)
   await p.tap('.playFilm footer button')
   assert.equal(await p.locator('.filmSeat[data-seat="2"] [data-total]').textContent(),'5★')
   await p.tap('[aria-label="Close replay"]')
   await p.waitForSelector('.playFilm',{state:'detached'})
   assert.equal(await p.locator('tr.victor').count(),1)
   await p.close()
   console.log('PASS replay, restart and close',w,h)
  }
  assert.deepEqual(errors,[])
 }catch(error){
  console.error(errors)
  for(const [i,context] of browser.contexts().entries())for(const p of context.pages())await capture(p,'error'+i)
  throw error
 }finally{
  await browser.close()
  db.close()
  server.close()
  rmSync(dir,{recursive:true,force:true})
 }
})().catch(e=>{console.error(e);process.exitCode=1})
