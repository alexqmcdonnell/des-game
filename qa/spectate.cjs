// A real late arrival follows a deal and is seated for the rematch.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base='http://127.0.0.1:18182',code='ABCDEFGHJK'
;(async()=>{
 const {tableServer}=await import('../online/node-server.mjs')
 const server=tableServer({origins:[base]}).listen(18182,'127.0.0.1')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 async function act(i,action,extra={}){
  const response=await fetch(base+'/api/table',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action,code,name:['Alex','Des'][i],token:String(i+1).repeat(64),...extra})})
  const json=await response.json()
  assert.equal(response.status,200,action+' '+json.error)
  return json
 }
 try{
  await act(0,'create')
  await act(1,'join')
  await act(1,'lobbyReady',{game:0,value:true})
  let state=await act(0,'start',{rev:3})
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:process.env.MOTION?'no-preference':'reduce'})
  const errors=[]
  page.on('pageerror',e=>{console.error(e.stack);errors.push(e.stack)})
  page.setDefaultTimeout(process.env.MOTION?60000:10000)
  await page.addInitScript(()=>localStorage.setItem('des.tour.v1','done'))
  await page.goto(base+'/online.html#'+code)
  await page.fill('#roomName','Sam')
  await page.tap('#roomSubmit')
  await page.waitForSelector('body.spectating .ticker')
  for(let n=0;state.status==='playing';n++){
   assert(n<400)
   const {snapshot,me,rev}=state.snapshot.v.question?state:await act(1-state.me,'poll')
   const q=snapshot.v.question
   state=await act(me,'move',{rev,index:q.type==='rps'&&snapshot.v.turn!==0?1:0})
   if(process.env.MOTION)await page.waitForTimeout(510)
   if(n===10){
    await page.reload()
    await page.waitForSelector('body.spectating .position .playing')
    assert.equal(await page.locator('.hand,.spectatorWinner,#readyCount').count(),0)
    if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/watch.png'})
   }
  }
  await act(0,'ready')
  state=await act(1,'ready')
  while(state.tie&&state.tie.champion==null){
   for(const i of [0,1])state=await act(i,'rally',{game:state.game,point:state.tie.point,index:i})
  }
  await page.waitForSelector('.spectatorWinner').catch(async e=>{console.log((await page.locator('body').innerText()).slice(-360));throw e})
  const lobby=await act(0,'reopen',{game:state.game,rev:state.rev})
  assert.deepEqual(lobby.names,['Alex','Des','Sam'])
  await page.waitForSelector('#roomSeats .ownSeat')
  await page.tap('#roomReady')
  await page.waitForSelector('#roomReady[aria-pressed=true]')
  const ready=await act(1,'lobbyReady',{game:lobby.game,value:true})
  await act(0,'start',{rev:ready.rev})
  await page.waitForSelector('.hand .playing')
  assert.deepEqual(errors,[])
  console.log('PASS late invite, reload, watch finish, automatic seat and playable rematch')
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
