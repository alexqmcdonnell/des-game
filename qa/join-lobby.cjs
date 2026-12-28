// Join a listed lobby, then switch hosts without losing the first group.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base='http://127.0.0.1:18595'
;(async()=>{
 const {tableServer}=await import('../online/node-server.mjs')
 const server=tableServer({origins:[base]}).listen(18595,'127.0.0.1')
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 const errors=[]
 async function page(width,height,name){
  const p=await b.newPage({viewport:{width,height},isMobile:width<700,hasTouch:true,reducedMotion:width===320?'reduce':'no-preference'})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(16000)
  if(name)await p.addInitScript(n=>{
   localStorage.setItem('des.tour.v1','done')
   localStorage.setItem('des.online.name',n)
  },name)
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>window.link=v}}))
  return p
 }
 async function shot(p,label){
  await p.waitForTimeout(460)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.roomPanel').scrollWidth<=document.querySelector('.roomPanel').clientWidth+1),label)
  if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/'+label+'.jpg'})
 }
 try{
  const a=await page(390,844,'Alex'),d=await page(320,568,'Des')
  const guest=await page(375,812,'Emma')
  // Enter through the home menu's embedded friends panel. The switch
  // must navigate even when only the room fragment changes.
  await a.goto(base+'/index.html')
  await a.tap('.withFriends')
  await a.tap('#roomSubmit')
  await a.waitForSelector('#roomCopy')
  await guest.goto(base+'/index.html')
  await guest.tap('.openLive')
  await guest.tap('.liveNow [data-join]')
  await guest.waitForSelector('#roomReady')
  await a.waitForSelector('#roomSeats li:nth-child(2)')
  await d.goto(base+'/online.html')
  await d.tap('#roomSubmit')
  await d.waitForSelector('#roomCopy')
  await a.tap('#onlineTrigger')
  await a.tap('#onlineGuests [data-join]')
  await a.tap('.gameOffer button:first-child')
  await d.waitForSelector('#roomSeats li:nth-child(2)')
  await guest.waitForSelector('#roomStart')
  await a.waitForSelector('#roomReady')
  assert.equal(new URL(a.url()).hash,new URL(d.url()).hash)
  assert.match(await d.innerText('#roomSeats'),/Alex/)
  console.log('PASS direct join from home, lobby switch, automatic host handoff')
  // The incoming prompt and the directory must both retain the current
  // seat if the destination refuses a claim, including a duplicate name.
  const other=await page(320,568,'Alex')
  await other.goto(base+'/online.html')
  await other.tap('#roomSubmit')
  await other.waitForSelector('#roomCopy')
  const original=other.url()
  await d.tap('#onlineTrigger')
  await d.locator('#onlineGuests .liveRow').filter({hasText:'Alex'}).locator('[data-target]').tap()
  await other.tap('.gameOffer button:first-child')
  await other.locator('.gameOffer small').filter({hasText:'name is taken'}).waitFor()
  assert.equal(other.url(),original)
  const destKey='des.online.seat.'+new URL(d.url()).hash.slice(1)
  assert.equal(await other.evaluate(k=>localStorage.getItem(k),destKey),null)
  await other.reload()
  await other.waitForSelector('#roomStart')
  assert.equal(other.url(),original)
  assert.match(await other.innerText('#roomSeats'),/Alex/)
  console.log('PASS duplicate name on invitation leaves prior lobby and host intact')
 }finally{
  console.log(errors)
  await b.close();server.close()
 }
 assert.deepEqual(errors,[])
})().catch(e=>{console.error(e);process.exitCode=1})
