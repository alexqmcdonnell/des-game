const {chromium}=require('playwright'),assert=require('node:assert/strict')
const base=process.argv[2]||'http://localhost:4180/'
const expected='Ref Pickle DJ Doctor Skipper Contractor Dining Bartender Chef Costco Disney Security Jockey Captain Hiker Investor Santa Concert Yoga'.split(' ').concat('Lawn Care')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{for(const width of [390,320,768,1280]){
 const touch=width<=768
 const p=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width,height:width===320?568:844},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
 p.setDefaultTimeout(10000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 const hit=async s=>p.locator(s)[touch?'tap':'click']()
 await p.goto(new URL('swipe.html?v=32.3',base).href)
 await p.waitForSelector('#stage .slide')
 await p.evaluate(()=>document.fonts.ready)
 const check=async i=>{
  await p.waitForFunction(i=>document.querySelector('#count').textContent===(i+1)+' / 20',i)
  const el=p.locator('#stage img').nth(i)
  await el.evaluate(im=>im.decode())
  const r=await el.boundingBox()
  assert(Math.abs(r.x+r.width/2-width/2)<2,'not centered '+JSON.stringify(r))
  assert((await el.getAttribute('alt')).startsWith(expected[i]+' Des'))
 }
 const shot=async mode=>{if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/'+mode+width+'.jpg'})}
 await check(0)
 await shot('first')
 await hit('#toggle')
 const pos=await p.locator('#grid button').evaluateAll(bs=>bs.map(b=>b.offsetTop))
 assert.equal(pos.length,expected.length)
 assert.equal(new Set(pos).size,touch?10:5)
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('#grid img')].slice(0,6).map(el=>el.decode())))
 await shot('grid')
 await hit('#grid button:nth-child(7)')
 await check(6)
 await hit('#read')
 assert.match(await p.locator('#rule').innerText(),/Eat two adjacent cards\. Place them under this card\. \+1★ per card\. A stack counts as one pick\./)
 await hit('#done')
 await hit('#stage .slide:nth-child(7) img')
 await p.waitForSelector('#zoom:not([hidden])')
 await hit('#closeZoom')
 await p.keyboard.press('Home')
 await check(0)
 if(touch){
  const session=await p.context().newCDPSession(p)
  const send=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:300}]:[]})
  await send('touchStart',width*.78)
  for(let n=1;n<=12;n++){
   await send('touchMove',width*(.78-.62*n/12))
   await p.waitForTimeout(16)
  }
  await send('touchEnd')
  await p.waitForFunction(()=>Math.abs(document.querySelector('#stage').scrollLeft-innerWidth)<1)
  await check(1)
  await hit('#prev')
  await check(0)
 }
 for(let i=1;i<expected.length;i++){await hit('#next');await check(i)}
 await hit('#toggle')
 await hit('#grid button:first-child')
 await check(0)
 assert.deepEqual(errors,[])
 console.log('OK',width)
 await p.close()
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
