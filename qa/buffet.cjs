// Play a real Chef and Diner side by side, cancel the preview, then eat.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,reducedMotion,players,seed] of [
   [320,568,'reduce',6,31],[390,844,'no-preference',2,10],[430,932,'reduce',2,10]
  ]){
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion})
   page.setDefaultTimeout(18000)
   const errors=[]
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
   await page.addInitScript(seed=>{
    const original=Math.random
    Math.random=()=>{Math.random=original;return seed/4294967296}
    localStorage.setItem('des.tour.v1','done')
    localStorage.setItem('des.pace','Fast')
   },seed)
   await page.goto(new URL('index.html?players='+players,process.argv[2]||'http://127.0.0.1:4180/').href)
   const tap=s=>page.locator(s).first().tap()
   const play=async(id,slot)=>{
    // The next hand is dealt beneath the previous card's landing flight.
    const card='#board[data-phase=play] .hand .playing:has(.art'+id+')'
    await page.waitForSelector(card)
    await page.waitForSelector('.directPlay,.spotlight',{state:'detached'})
    await tap(card)
    await tap('dialog[open] [data-play-card]')
    await tap('.yours [data-slot="'+slot+'"] button')
   }
   await tap('.qsStart')
   await tap('.aiDone')
   await play(13,0)
   await play(9,1)
   await page.waitForSelector('#board[data-phase=endTurn] [data-eat]')
   await page.waitForSelector('.directPlay,.spotlight',{state:'detached'})
   const label=page.locator('[data-eat] .mowTag')
   assert.equal(await label.textContent(),'Eat?')
   await tap('[data-eat] button')
   assert.match(await page.locator('.buffetChoice').innerText(),/Eat 1 card for \+2★/)
   assert.equal(await page.locator('.onMenu .art13').count(),1)
   assert.equal(await label.isVisible(),false)
   await tap('.cancelMove')
   assert.equal(await label.isVisible(),true)
   assert.equal(await page.locator('.onMenu,.buffetChoice,.stagedCard').count(),0)
   assert.equal(await page.locator('.yours .art13').count(),1)
   await tap('[data-eat] button')
   await tap('.buffetChoice .commitMove')
   await page.waitForSelector('.yours .art9 .growthCount')
   assert.equal(await page.locator('.yours .art9 .growthCount').textContent(),'+2')
   assert.equal(await page.locator('.yours .tuckedBack').count(),1)
   assert.equal(await page.locator('.yours .art13,[data-eat]').count(),0)
   assert.deepEqual(errors,[])
   await page.close()
   console.log('Buffet touch OK',width,height,reducedMotion)
  }
 }finally{await browser.close()}
})()
