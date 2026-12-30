// Exercise real phone taps, including a webview that omits the compatibility click.
// node qa/menu-links.cjs [base URL]    BROWSER=webkit runs the iPhone profile.
const assert=require('node:assert/strict')
const {chromium,webkit,devices}=require('playwright')
const base=process.argv[2]||'http://127.0.0.1:4180/'
const safari=process.env.BROWSER==='webkit'
;(async()=>{
 const browser=await (safari?webkit:chromium).launch({executablePath:safari?undefined:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({...devices[safari?'iPhone 13':'Pixel 5'],ignoreHTTPSErrors:true})
  page.setDefaultTimeout(22000)
  await page.addInitScript(()=>{
   localStorage.setItem('des.opening.v1','seen')
   // Reproduce focus falling back to the dialog during touch before activation.
   document.addEventListener('touchstart',e=>{
    if(window.dropClick&&e.target.closest('.coverMenu a'))document.querySelector('.dreamWelcome').focus()
   },{passive:true})
   document.addEventListener('click',e=>{
    if(window.dropClick&&e.isTrusted&&e.detail&&e.target.closest('.coverMenu a'))e.preventDefault()
   },true)
  })
  await page.goto(base,{waitUntil:'domcontentloaded'})
  const checkMenuIcon=async()=>{
   const button=page.locator('.coverMenu summary')
   const ring=await button.boundingBox(), bars=await button.locator('path').boundingBox()
   assert(ring.width>=44&&ring.height>=44)
   assert(Math.abs(ring.x+ring.width/2-bars.x-bars.width/2)<0.5,'Menu bars centred horizontally')
   assert(Math.abs(ring.y+ring.height/2-bars.y-bars.height/2)<0.5,'Menu bars centred vertically')
  }
  for(const name of ['about','cards']){
   await page.waitForSelector('.coverMenu summary')
   assert.equal(await page.locator('.coverMenu a[href="guide.html"]').count(),0)
   assert.equal(await page.locator('.qsTeach').count(),1)
   await checkMenuIcon()
   await page.evaluate(()=>{window.dropClick=true})
   if(!await page.locator('.coverMenu[open]').count())await page.tap('.coverMenu summary')
   const link=page.locator('.coverMenu a[href="'+name+'.html"]')
   await link.waitFor()
   await checkMenuIcon()
   const r=await link.boundingBox()
   assert(r.height>=44)
   const popup=(await link.getAttribute('target'))==='_blank'?page.waitForEvent('popup'):null
   await page.touchscreen.tap(r.x+12,r.y+r.height/2)
   if(popup){
    const destination=await popup
    await destination.waitForURL('**/'+name+'.html',{waitUntil:'domcontentloaded'})
    await destination.close()
    continue
   }
   await page.waitForURL('**/'+name+'.html',{waitUntil:'domcontentloaded'})
   console.log('PASS tap',name,page.url())
   await page.goBack({waitUntil:'domcontentloaded'})
   await page.waitForSelector('.qsStart')
  }
  const menu=page.locator('.coverMenu')
  if(await menu.getAttribute('open')===null)await page.tap('.coverMenu summary')
  if(!safari){
   // Starting a scroll on a menu link must not follow it.
   const cdp=await page.context().newCDPSession(page)
   const r=await menu.locator('a').first().boundingBox()
   const touch=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:
    dy==null?[]:[{x:r.x+20,y:r.y+18+dy}]})
   await touch('touchStart',0)
   await touch('touchMove',50)
   await touch('touchEnd')
   await page.waitForTimeout(240)
   assert.equal(page.url(),base)
   console.log('PASS drag cancellation')
  }
  await page.locator('.coverMenu a').first().focus()
  await page.keyboard.press('Enter')
  await page.waitForURL('**/cards.html',{waitUntil:'commit'})
  console.log('PASS Back and keyboard activation')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
