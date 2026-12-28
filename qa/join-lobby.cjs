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
  await a.goto(base+'/online.html')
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
 }finally{
  console.log(errors)
  await b.close();server.close()
 }
 assert.deepEqual(errors,[])
})().catch(e=>{console.error(e);process.exitCode=1})
