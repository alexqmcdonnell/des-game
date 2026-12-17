// Start online/local.mjs, then node qa/room-recovery.cjs [http://127.0.0.1:4193/online.html]
// Two independent browser profiles. Drop packets on the browser side only.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {setTimeout:sleep}=require('node:timers/promises')
const url=new URL(process.argv[2]||'http://127.0.0.1:4193/online.html')
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname),'Local test servers only')
const api=new URL('/api/table',url).href
async function until(test,reason){
 const end=Date.now()+20000
 while(!test()){
  assert(Date.now()<end,reason)
  await sleep(50)
 }
}
async function device(browser,errors,mobile){
 const p=await browser.newPage({reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile,
  viewport:mobile?{width:390,height:844}:{width:1280,height:800}})
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>errors.push(e.message))
 const c={p,data:null,intercept:{},moves:0}
 await p.route('**/api/table*',async route=>{
  const req=route.request()
  if(req.url()!==api){
   errors.push('Unexpected API endpoint')
   return route.abort()
  }
  const body=req.postDataJSON()
  if(body.action==='move')c.moves++
  const handler=c.intercept[body.action]
  if(!handler)return route.continue()
  delete c.intercept[body.action]
  try{await handler(route,body)}catch(e){
   errors.push(e.message)
   await route.abort().catch(()=>{})
  }
 })
 p.on('response',async r=>{
  if(r.url()!==api||!r.ok())return
  try{
   const data=await r.json()
   if(data.snapshot)c.data=data
  }catch{} // A superseded poll may have already been cancelled.
 })
 return c
}
async function enter(c,link,name,action){
 const {p}=c
 await p.goto(link)
 await p.fill('#roomName',name)
 let created
 c.intercept[action]=async route=>{
  created=await (await route.fetch()).json()
  await route.abort()
 }
 await p.click('#roomSubmit')
 // No tour before a confirmed seat. Retrying must still use the original seat key.
 await p.locator('.tourSkip:visible, #roomNote:has-text("connection")').first().waitFor()
 if(await p.locator('.tourSkip').isVisible())await p.click('.tourSkip')
 await p.waitForFunction(()=>document.querySelector('#roomNote')?.textContent.includes('connection'))
 await p.click('#roomSubmit')
 await p.waitForSelector('#roomInvite')
 if(await p.locator(".tourSkip").isVisible())await p.click(".tourSkip")
 assert.equal(new URL(p.url()).hash,'#'+created.code)
 assert.equal(await p.locator('#roomSeats li').count(),created.names.length)
}
async function ready(c,rev){
 await until(()=>c.data?.rev===rev,'Missing room revision '+rev)
 const phase=c.data.snapshot.v.question?.type||'waiting'
 await c.p.waitForFunction(phase=>{
  const b=document.querySelector('#board')
  return b.dataset.phase===phase&&!b.hasAttribute('aria-busy')&&!document.querySelector('.spotlight')
 },phase)
}
async function place(p){
 await p.locator('.hand .selectable').first().click()
 await p.locator('dialog[open][data-kind=read] [data-play-card]').click()
 await p.locator('[data-pick] button.vacant').first().click()
 const confirm=p.locator('#modal[open][data-kind=act] [data-action]').first()
 if(await confirm.isVisible())await confirm.click()
}
async function test(browser){
 const errors=[]
 const [host,guest]=await Promise.all([false,true].map(m=>device(browser,errors,m)))
 const {p}=host
 await enter(host,url.href,'Alex','create')
 await enter(guest,p.url(),'Jo','join')
 await p.waitForSelector('#roomSeats li:nth-child(2)')
 await p.click('#roomStart')
 await until(()=>host.data,'Missing first deal')
 const rev=host.data.rev
 await Promise.all([ready(host,rev),ready(guest,rev)])
 assert.equal(host.data.snapshot.v.question.type,'play')
 assert.equal(guest.data.snapshot.v.question,null)
 console.log('PASS lost create and join responses preserve the original seats')
 const opening=host.data.snapshot.v.hand
 host.intercept.move=route=>route.abort()
 await place(p)
 await p.waitForSelector('#roomBanner button')
 await p.click('#roomBanner button')
 await p.waitForFunction(()=>document.querySelector('#roomBanner')?.textContent.includes('again'))
 await ready(host,rev)
 assert.deepEqual(host.data.snapshot.v.hand,opening)
 console.log('PASS move lost before arrival returns control and preserves hand')
 // Both polls are stalled. The host should still play, and the guest should
 // catch up after the normal timeout without any manual input.
 let release
 const gate=new Promise(resolve=>{release=resolve})
 let stalled=0,committed,request
 const stall=async route=>{
  stalled++
  await gate
  await route.abort()
 }
 host.intercept.poll=guest.intercept.poll=stall
 await until(()=>stalled===2,'Polling stopped unexpectedly')
 host.intercept.move=async(route,body)=>{
  request=body
  committed=await (await route.fetch()).json()
  await route.abort()
 }
 await place(p)
 await p.waitForSelector('#roomBanner button')
 assert.equal(committed.rev,rev+1)
 const duplicate=await p.request.post(api,{data:request})
 assert.equal(duplicate.status(),409)
 await ready(host,rev+1)
 assert.deepEqual(host.data.snapshot.v,committed.snapshot.v)
 assert.equal(host.moves,2,'The browser must never replay an uncertain move')
 console.log('PASS stalled poll superseded, lost response reconciled and duplicate rejected')
 await guest.p.waitForSelector('#roomBanner button')
 await ready(guest,rev+1)
 release()
 const hv=host.data.snapshot.v,gv=guest.data.snapshot.v
 assert.deepEqual(hv.players,[gv.players[1],gv.players[0]])
 assert.equal(Number(!!hv.question)+Number(!!gv.question),1)
 console.log('PASS stalled guest reconnects automatically to the same board and current turn')
 for(const c of [host,guest]){
  const before=c.data
  c.data=null
  await c.p.reload()
  await ready(c,rev+1)
  assert.deepEqual(c.data.snapshot.v,before.snapshot.v)
  // Restoring a seat must also restore its settings and Table controls.
  const menu=c.p.locator('#tableMenu')
  const toggle=()=>menu[c===guest?'tap':'click']()
  assert(await c.p.locator('#reset').isVisible(),'Table control missing after reconnect')
  assert(!await c.p.locator('#scoring').isVisible(),'Settings opened on reconnect')
  await toggle()
  assert.equal(await menu.getAttribute('aria-expanded'),'true')
  assert.equal(await c.p.locator('#speed').count(),0,'Bot pacing in a human game')
  for(const selector of ['#scoring','#rules','#welcome','#history','#sound'])
   await c.p.locator(selector).waitFor({state:'visible'})
  if(c===guest)await toggle()
  else await c.p.keyboard.press('Escape')
  await c.p.locator('#scoring').waitFor({state:'hidden'})
  assert.equal(await menu.getAttribute('aria-expanded'),'false')
  assert.equal(c.data.rev,before.rev,'Opening settings should not commit a move')
 }
 assert.deepEqual(errors,[])
 console.log('PASS both devices resume with correct hands and prompts after reload')
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
