// Play Dining beside Chef. Only the placement triggers the meal.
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
   const surface=button=>button.evaluate(el=>{
    const style=getComputedStyle(el)
    return [style.backgroundColor,style.color,style.borderWidth,style.boxShadow]
   })
   const primary=await surface(page.locator('.withFriends'))
   assert.equal(primary[2],'0px')
   assert.notEqual(primary[3],'none')
   const play=async(id,slot)=>{
    // The next hand is dealt beneath the previous card's landing flight.
    const card='#board[data-phase=play] .hand .playing:has(.art'+id+')'
    await page.waitForSelector(card)
    await page.waitForSelector('.directPlay,.spotlight',{state:'detached'})
    await tap(card)
    if(id===9){
     const face=page.locator('dialog[open] .playFocus .ability').first()
     assert.equal(await face.locator('b').textContent(),'Gluten-Free Menu')
     assert.equal(await face.locator(':scope > span').textContent(),'Eat two adjacent cards. Place them under this card. +1★ per card. A stack counts as one pick. (discard stack if this card moves)')
     assert.equal(await face.locator('.attackTerm').count(),0)
    }
    assert.deepEqual(await surface(page.locator('dialog[open] [data-play-card]')),primary)
    await tap('dialog[open] [data-play-card]')
    await tap('.yours [data-slot="'+slot+'"] button')
    if(id!==9)await tap('.commitMove')
   }
   await tap('.qsStart')
   await tap('.aiDone')
   await play(13,0)
   await play(9,1)
   const commit=page.locator('.diningChoice .commitMove')
   await commit.waitFor()
   assert.deepEqual(await surface(commit),primary)
   const back=await page.locator('.cancelMove').boundingBox(),eat=await commit.boundingBox()
   assert.equal(back.y,eat.y)
   assert.equal(back.height,eat.height)
   assert(eat.height>=44&&eat.x+eat.width<=width)
   assert.equal(await commit.innerText(),'Eat +1★')
   assert.equal(await page.locator('.mealOption [aria-pressed=true]').count(),1)
   await tap('.cancelMove')
   assert.equal(await page.locator('.yours .art13').count(),1)
   await tap('.yours [data-slot="1"] button')
   await commit.tap()
   await page.waitForSelector('.yours .art9 .growthCount')
   assert.equal(await page.locator('.yours .art9 .growthCount').textContent(),'+1')
   assert.equal(await page.locator('.yours .tuckedBack').count(),1)
   assert.equal(await page.locator('.yours .art13,[data-eat]').count(),0)
   assert.equal(await page.locator('.buffetChoice,.mowTag:has-text("Eat?")').count(),0)
   await page.waitForSelector('.directPlay,.spotlight,.tuckFlight',{state:'detached'})
   assert.equal(await page.locator('.yours .art9 .growthCount').textContent(),'+1')
   assert.deepEqual(errors,[])
   await page.close()
   console.log('Gluten-Free Menu touch OK',width,height,reducedMotion)
  }
 }finally{await browser.close()}
})()
