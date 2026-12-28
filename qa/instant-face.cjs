// node qa/instant-face.cjs http://127.0.0.1:4204/online.html
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const url=new URL(process.argv[2])
assert(['localhost','127.0.0.1'].includes(url.hostname))
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  await p.addInitScript(()=>localStorage.setItem('des.tour.v1','done'))
  let release,requests=0
  const hold=new Promise(resolve=>release=resolve)
  await p.route('**/api/table*',async r=>{
   if(r.request().postDataJSON().action==='face'&&++requests===1)await hold
   await r.continue()
  })
  await p.goto(url.href)
  await p.fill('#roomName','Alex')
  if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/host.jpg'})
  await p.click('#roomSubmit')
  const seat=p.locator('.ownSeat')
  await seat.waitFor()
  assert.equal(await p.locator("#roomHeading").innerText(),"Lobby")
  assert.equal(await p.locator("#roomShare").count(),0)
  assert.equal(await p.locator('#roomToggleQR,#roomScan,#roomQR').count(),0)
  assert(await p.locator('#roomCopy').isVisible())
  assert.equal(await p.locator('dialog#onlineGuests[open]').count(),0)
  if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/lobby.jpg'})
  const choices=await seat.evaluate(el=>{
   const result=[el.dataset.face]
   for(let k=0;k<5;k++){
    el.querySelector('.seatPortrait').click()
    result.push(el.dataset.face)
   }
   return result
  })
  assert.equal(new Set(choices).size,6)
  const done=p.waitForResponse(r=>r.request().postData()?.includes('"expression":'+choices.at(-1)+'}'))
  release()
  assert.equal((await (await done).json()).faces[0],Number(choices.at(-1)))
  assert.equal(requests,2)
  await p.reload()
  assert.equal(await seat.getAttribute('data-face'),choices.at(-1))
  console.log('PASS five immediate taps, two requests, final choice survives reload')
  const guest=await browser.newPage({viewport:{width:960,height:740}})
  await guest.addInitScript(()=>localStorage.setItem('des.tour.v1','done'))
  await guest.goto(p.url())
  await guest.fill('#roomName','Ren')
  await guest.click('#roomSubmit')
  for(const page of [p,guest]){
   await page.waitForSelector('#roomSeats li:nth-child(2)')
   await page.evaluate(()=>{
    window.bounces=[]
    document.addEventListener('animationstart',e=>{
     if(e.animationName==='faceBounce')bounces.push(e.target.closest('li').dataset.face)
    })
   })
  }
  const avatar=guest.locator('.ownSeat .seatPortrait')
  async function checkInk(page){
   const faces=await page.locator('#roomSeats .faceShape').evaluateAll(nodes=>nodes.map(el=>{
    const head=getComputedStyle(el),svg=getComputedStyle(el.ownerSVGElement)
    return [head.stroke,head.strokeWidth,head.fill,svg.stroke,svg.strokeWidth]
   }))
   assert.equal(faces.length,2)
   assert.deepEqual(faces[0],faces[1])
   assert.equal(faces[0][0],'rgb(23, 23, 23)')
   assert.equal(faces[0][1],'2.4px')
  }
  await checkInk(p)
  await checkInk(guest)
  await avatar.hover()
  await checkInk(guest)
  await guest.mouse.down()
  await checkInk(guest)
  await guest.mouse.up()
  const next=await guest.locator('.ownSeat').getAttribute('data-face')
  for(const page of [p,guest]){
   await page.waitForFunction(id=>bounces.includes(id),next)
   await checkInk(page)
   assert.deepEqual(await page.evaluate(()=>bounces),[next])
   assert.equal(await page.locator('#roomSeats li:nth-child(2)').getAttribute('data-face'),next)
  }
  await guest.click('#roomReady')
  await p.waitForSelector('#roomStart:enabled')
  await guest.emulateMedia({reducedMotion:'reduce'})
  await avatar.click()
  assert.deepEqual(await avatar.evaluate(el=>el.getAnimations({subtree:true}).map(a=>a.animationName)),[])
  console.log('PASS monochrome hover and press, matching local and remote bounce, reduced motion')
  let resume
  const delayed=new Promise(resolve=>resume=resolve)
  await p.route('**/api/table*',async route=>{
   if(route.request().postDataJSON().action==='face')await delayed
   await route.continue()
  })
  for(let i=0;i<3;i++)await seat.locator('.seatPortrait').tap()
  const picked=await seat.locator('svg').first().getAttribute('aria-label')
  await p.tap('#roomStart')
  resume()
  await guest.waitForSelector('.hand .playing')
  assert.equal(await guest.locator('.seat .playerIcon svg').first().getAttribute('aria-label'),picked)
  console.log('PASS dealing during a burst of avatar changes keeps the last face')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
