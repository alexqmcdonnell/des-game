const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
 for(const [width,height] of [[320,568],[390,844],[430,932],[1280,800]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:width<500,hasTouch:true,reducedMotion:'reduce'})
  const reports=[],errors=[]
  page.setDefaultTimeout(9000)
  await page.addInitScript(()=>localStorage.setItem('des.tour.v1','done'))
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/api/solo-stats',r=>{
   reports.push(r.request().postDataJSON())
   return r.fulfill({status:204})
  })
  const home=process.argv[2]||'http://127.0.0.1:4296/'
  const box=page.locator('label.statsPreference input:visible').last()
  const sharing=page.locator('.connectionPreference input').last()
  if(width===390)await page.addInitScript(()=>localStorage.setItem('des.online.name','Sample'))
  await page.goto(home+'index.html?players=6')
  await page.locator('.qsStart').tap()
  await box.waitFor()
  await page.screenshot({path:'/tmp/ai-'+width+'.png'})
  assert.equal(await sharing.isChecked(),false)
  if(width===390)await sharing.check()
  if(width===320){
   await box.uncheck()
   assert(!await sharing.isVisible())
  }
  await page.locator('.aiDone').tap()
  await page.locator('.hand .playing').first().waitFor()
  assert.equal(reports.length,width===320?0:1)
  if(width!==320){
   assert.equal(reports[0].seats,6)
   if(width===390){
    assert.equal(reports[0].shareIP,true)
    assert.equal(reports[0].name,'Sample')
   }else assert.deepEqual(Object.keys(reports[0]).sort(),['device','finished','id','rematch','seats','started'])
  }
  await page.goto(home+'online.html')
  await page.locator('#roomName').waitFor()
  assert.equal(await box.isChecked(),width!==320)
  await page.screenshot({path:'/tmp/friends-'+width+'.png'})
  assert.equal(await sharing.isChecked(),false)
  await page.locator('#roomJoinTab').tap()
  const bounds=await page.locator('#roomSubmit').boundingBox()
  assert(bounds.y+bounds.height<=height+1)
  assert.deepEqual(errors,[])
  console.log('PASS',width)
  await page.close()
 }
 }finally{await browser.close()}
})()
