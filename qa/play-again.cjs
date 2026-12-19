// Check completed-game links and a guest opening the lobby first. Local server only.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const base=new URL('index.html',process.argv[2]||'http://127.0.0.1:4193/')
assert(['localhost','127.0.0.1'].includes(base.hostname))
const code=Array.from(randomBytes(10),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('')
const tokens=[0,1].map(()=>randomBytes(32).toString('hex'))
async function act(i,action,extra={}){
 const r=await fetch(new URL('/api/table',base),{method:'POST',headers:{'Content-Type':'application/json',Origin:base.origin},
  body:JSON.stringify({action,code,token:tokens[i],...extra})})
 const data=await r.json()
 assert(r.ok,data.error)
 return data
}

async function finish(){
 await act(0,'create',{name:'Alex'})
 const lobby=await act(1,'join',{name:'Ren'})
 let data=await act(0,'start',{rev:lobby.rev})
 for(let step=0;data.status==='playing';step++){
  assert(step<400)
  if(!data.snapshot.v.question)data=await act(1-data.me,'poll')
  const v=data.snapshot.v
  data=await act(data.me,'move',{rev:data.rev,index:v.question.type==='rps'&&v.turn!==0?1:0})
 }
 await act(0,'ready')
 data=await act(1,'ready')
 while(data.tie&&data.tie.champion==null){
  const {game,tie:{point}}=data
  await act(0,'rally',{point,game,index:0})
  data=await act(1,'rally',{point,game,index:1})
 }
}

;(async()=>{
 await finish()
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const errors=[]
  async function phone(i){
   const p=await browser.newPage({viewport:i?{width:320,height:568}:{width:390,height:844},isMobile:true,hasTouch:true})
   p.setDefaultTimeout(10000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(({code,token})=>{
    localStorage.setItem('des.online.seat.'+code,token)
    localStorage.setItem('des.tour.v1','done')
    localStorage.setItem('des.opening.v1','seen')
   },{code,token:tokens[i]})
   await p.goto(base.href)
   // Simulate a completed game still saved by the previous release.
   await p.evaluate(code=>localStorage.setItem('des.online.last',code),code)
   await p.reload()
   await p.waitForSelector('.qsStart')
   await p.waitForFunction(()=>!localStorage.getItem('des.online.last'))
   assert.equal(await p.locator('.resumeTable').count(),0)
   await p.goto(new URL('online.html#'+code,base).href)
   await p.waitForSelector('.matchFinal')
   assert.equal(await p.locator('.scoreShow').count(),0)
   assert.equal(await p.evaluate(()=>localStorage.getItem('des.online.last')),null)
   return p
  }
  const [host,guest]=await Promise.all([phone(0),phone(1)])
  await guest.tap('#again')
  await guest.waitForSelector('#roomInvite')
  assert.equal(await guest.locator('#roomStart').count(),0)
  await host.waitForResponse(r=>r.url().endsWith('/api/table')&&r.request().postDataJSON().action==='poll')
  await host.tap('#again')
  await host.waitForSelector('#roomStart:enabled')
  assert.equal(await host.locator('#roomStart span').textContent(),'Start game')
  assert.equal(await host.locator('#roomSeats li').count(),2)
  await host.tap('#roomAddBot')
  await host.waitForSelector('#roomSeats li:nth-child(3)')
  await guest.tap('.menuBack')
  await guest.waitForSelector('.onlineReturn')
  assert.match(await guest.innerText('.onlineReturn'),/Return to lobby/)
  await guest.tap('.onlineReturn')
  await guest.waitForSelector('#roomSeats li:nth-child(3)')
  await host.tap('#roomStart')
  for(const p of [host,guest]){
   await p.waitForSelector('.hand .playing')
   assert.equal(await p.getAttribute('#board','data-phase'),p===host?'waiting':'play')
   assert.equal(await p.locator('.matchFinal,.scoreShow').count(),0)
   assert.equal(await p.evaluate(()=>localStorage.getItem('des.online.last')),code)
  }
  assert.deepEqual(errors,[])
  console.log('PASS old menu link, direct results, guest-first lobby, changed roster and fresh hands')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
