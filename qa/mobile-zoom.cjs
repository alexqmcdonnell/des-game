// Exercise real two-finger touch input. The guide is the zoomable control.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  const cdp=await page.context().newCDPSession(page)
  await page.addInitScript(()=>localStorage.setItem('des.tour.v1','done'))
  const touch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:195-d,y:201,id:1},{x:195+d,y:201,id:2}]:[]})
  async function pinch(){
   await touch('touchStart',30)
   for(let d=40;d<=140;d+=10)await touch('touchMove',d)
   await touch('touchEnd')
   await page.waitForTimeout(350)
   return page.evaluate(()=>visualViewport.scale)
  }
  for(const file of ['guide.html','index.html','online.html']){
   await page.goto(new URL(file,process.argv[2]||'http://127.0.0.1:4180/').href)
   if(file==='index.html'){
    await page.tap('.qsStart')
    await page.tap('.aiDone')
    await page.waitForSelector('.hand .playing')
   }
   const scale=await pinch()
   console.log(file,scale)
   if(file==='guide.html')assert(scale>1)
   else{
    assert.equal(scale,1)
    await page.touchscreen.tap(4,45)
    await page.touchscreen.tap(4,45)
    await page.waitForTimeout(350)
    assert.equal(await page.evaluate(()=>visualViewport.scale),1)
    assert(await page.evaluate(()=>!document.dispatchEvent(new Event('gesturestart',{cancelable:true}))))
   }
  }
 }finally{await browser.close()}
})()
