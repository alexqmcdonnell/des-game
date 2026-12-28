// Capture the real landing sequence at reproducible times, without a room or a deal.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=process.argv[2]||'http://127.0.0.1:4180/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
 for(const [width,height] of [[390,844],[320,568],[430,932],[375,667],[1280,800]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<700,hasTouch:true,reducedMotion:width===375?'reduce':'no-preference'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(9000)
  await page.addInitScript(()=>{
   const animate=Element.prototype.animate
   window.opening=[]
   Element.prototype.animate=function(...args){
    const f=animate.apply(this,args)
    if(f.id==='des-opening'){f.pause();opening.push(f)}
    return f
   }
  })
  const shot=async label=>{if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/'+label+width+'.jpg'})}
  await page.goto(base)
  await page.waitForSelector('.dreamWelcome[open]')
  await page.evaluate(()=>document.fonts.ready)
  if(width!==375){
   await page.waitForFunction(()=>opening.length>0)
   for(const t of width===390?[250,550,680,820,970,1130]:[220]){
    await page.evaluate(t=>opening.forEach(a=>a.currentTime=t),t)
    if(t<400)assert.equal(await page.locator('.dreamWelcome').evaluate(el=>getComputedStyle(el).opacity),'0')
    await shot('frame'+t+'-')
   }
   if(width===320)await page.touchscreen.tap(90,120)
   else await page.evaluate(()=>opening.forEach(a=>a.finish()))
  }else assert.equal(await page.evaluate(()=>opening.length),0)
  const menu=page.locator('.coverMenu')
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.dreamWelcome')).opacity==='1')
  await shot('home')
  assert.equal(await menu.locator('a:visible').count(),0)
  const button=menu.locator('summary')
  const target=await button.boundingBox()
  assert(target.width>=44&&target.height>=44)
  await button.tap()
  assert.equal(await menu.locator('a:visible').count(),3)
  assert.deepEqual(await menu.locator('a').evaluateAll(links=>links.map(a=>new URL(a.href).pathname.split('/').pop()+a.search)),['cards.html','index.html?leaderboard','about.html'])
  await page.waitForTimeout(220)
  await shot('menu')
  assert(await menu.locator('nav').evaluate(nav=>{
   const rect=nav.getBoundingClientRect()
   return rect.left>=0&&rect.right<=innerWidth&&nav.scrollWidth<=nav.clientWidth+1&&
    [...nav.children].every(a=>{
     const r=a.getBoundingClientRect()
     return r.height>=44&&r.left>=rect.left&&r.right<=rect.right&&a.contains(document.elementFromPoint(r.left+12,r.top+r.height/2))
    })
  }),'menu items must fit and receive input')

  await page.keyboard.press('Escape')
  assert.equal(await menu.locator('a:visible').count(),0)
  await button.tap()
  await page.locator('.purpose').tap()
  assert.equal(await menu.locator('a:visible').count(),0)
  assert(await page.locator('.qsStart').isVisible())
  const learn=page.locator('.qsTeach')
  assert.equal(await page.locator('#configureAI,.qsTeach svg').count(),0)
  const link=await learn.boundingBox()
  const panel=await page.locator('.teach').boundingBox()
  assert(Math.abs(link.x+link.width/2-panel.x-panel.width/2)<1)
  if(process.env.MENU_ONLY){assert.deepEqual(errors,[]);console.log("Menu passed",width);await page.close();continue}
  const cover=await page.locator('.lid').boundingBox()
  await page.tap('.qsStart')
  await page.waitForTimeout(225)
  assert.deepEqual(await page.locator('.lid').boundingBox(),cover)
  assert.equal(await page.locator('.qsStart').isVisible(),false)
  assert.equal(await page.locator('.tableSize legend').innerText(),'AI opponents')
  assert.deepEqual(await page.locator('.tableSize label').allInnerTexts(),['1','2','3','4','5'])
  await page.tap('.tableSize label:last-child')
  assert.equal(await page.locator('.tableSize input:checked').inputValue(),'6')
  const begin=await page.locator('.aiDone').boundingBox()
  assert(begin.height>=44&&begin.y+begin.height<=height)
  await shot('setup')
  if(width===320)await page.keyboard.press('Escape')
  else await page.tap('.aiBack')
  await learn.waitFor({state:"visible"})
  assert.equal(await page.locator('.aiDone').isVisible(),false)
  const menuSize=await page.locator('.dreamWelcome').evaluate(el=>[el.scrollHeight,el.clientHeight])
  console.log(width,menuSize,errors)
  assert(menuSize[0]<=menuSize[1]+1)
  assert.deepEqual(errors,[])
  if(width!==375){
   await page.reload()
   await page.waitForSelector('.qsStart')
   assert.equal(await page.locator('.waitingArt').count(),0)
   assert.equal(await page.evaluate(()=>opening.length),0)
  }
  await page.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
