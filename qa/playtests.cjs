const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=process.argv[2]||'http://127.0.0.1:4180/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const width of [320,390,768,1366]){
   const p=await browser.newPage({viewport:{width,height:800},hasTouch:width<500,isMobile:width<500,ignoreHTTPSErrors:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   const check=async()=>{
    assert.doesNotMatch(await p.locator('main').innerText(),/NaN|undefined|Infinity/)
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
   }
   for(const page of ['playtest','jockey']){
    await p.goto(new URL(page+'.html',base).href)
    await p.waitForSelector('#filters button')
    await p.evaluate(()=>document.fonts.ready)
    if(page==='playtest'){
     assert.match(await p.locator('.curveKey').innerText(),/48,000 scores/)
     await p.selectOption('#sample','winningScores')
     assert.match(await p.locator('.curveKey').innerText(),/12,000 scores/)
     await p.focus('#scoreInput')
     await p.keyboard.press('ArrowRight')
     assert.match(await p.locator('#readout').innerText(),/at or above/)
     await p.selectOption('#sample','distribution')
     await p.click('#more')
     assert.equal(await p.locator('.rank').count(),20)
     for(const v of ['winning','winWith','win','lift','winPlayed','points','played','final']){
      await p.selectOption('#cardsort',v)
      await check()
     }
     await p.click('[data-role="9"]')
     assert.match(await p.locator('#detail').innerText(),/Dining Des/)
     for(const v of ['points','win','winning'])await p.selectOption('#pairsort',v)
    }else{
     for(const i of [0,1,3,2]){
      await p.click('[data-model="'+i+'"]')
      assert.equal(await p.locator('#focus h3').innerText(),['Photo Finish','3–2–1','Left +2','Left +3'][i])
     }
    }
    for(const size of [2,3,4,5,6,'all']){
     await p.click('[data-size="'+size+'"]')
     await check()
     if(page==='playtest'){
      assert.equal(await p.locator('.pair').count(),3)
      assert.equal(await p.locator('#six .metric').count(),size===6||size==='all'?10:0)
     }
     else assert.equal(await p.locator('.positions').count(),4)
    }
    console.log('PASS',page,width)
   }
   assert.deepEqual(errors,[])
   await p.close()
  }
 }finally{await browser.close()}
})()
