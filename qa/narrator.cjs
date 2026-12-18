// Real decisions from a reproducible deal. Intercept only the room transport.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const code='ABCDEF2345'
const names=['Alex','Gaspare','Mia','Dave'],faces=[7,3,0,8]
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 function fixture(seed,rev,me){
  const game=table({seed,names,moves:Array(rev-1).fill(0),peaceful:true,rules:6})
  return {code,rev,names,faces,me,game:1,status:'playing',snapshot:game.snapshot(me)}
 }
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',ignoreHTTPSErrors:true})
  const url=new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/')
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(15000)
  await page.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
  let state
  await page.route('**/api/table*',r=>r.fulfill({json:state}))
  async function load(seed,rev,me){
   state=fixture(seed,rev,me)
   if(page.url()===url.href)await page.reload()
   else await page.goto(url.href)
   await page.waitForSelector('.ticker strong')
   await page.evaluate(()=>document.fonts.ready)
   assert.equal(await page.locator('#deckView,.middleCards,.shared .backcard').count(),0)
   if(state.snapshot.v.round>3)assert.equal(await page.locator('.roundInfo').innerText(),'')
  }
  for(const [i,text] of ['You blocked Gaspare’s attack!','Alex blocked your attack!','Alex blocked Gaspare’s attack!'].entries()){
   await load(1,25,i)
   assert.equal((await page.locator('.ticker small').textContent()).trim().replace(/\s+/g,' '),text)
   assert.deepEqual(await page.locator('.ticker svg').evaluateAll(icons=>icons.map(e=>e.getAttribute('aria-label'))),['Delighted','Surprise'])
   if(i===2&&process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/block-event.jpg'})
  }
  await load(2,51,1)
  assert(state.snapshot.trash.length>0)
  assert.deepEqual(fixture(2,51,0).snapshot.trash,[])
  await page.waitForSelector('.fanConfirm')
  assert.match(await page.locator('.fanConfirm').innerText(),/^Recover /)
  await page.locator('#modal .close').tap()
  await page.locator('#browseChoices').tap()
  await page.waitForSelector('.fanConfirm')
  assert.deepEqual(errors,[])
  console.log('PASS narrator, rotated expressions, blocked attack and Doctor-only recovery')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
