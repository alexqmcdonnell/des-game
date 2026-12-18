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
  assert.equal(await p.locator("#roomHeading").innerText(),"Your game")
  assert.equal(await p.locator("#roomShare").count(),0)
  await p.click("#roomToggleQR")
  assert.ok(await p.locator("#roomScan[open] #roomQR svg").isVisible())
  await p.click("#roomScan button")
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
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
