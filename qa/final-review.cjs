// Finished games only. Stub transport so the review cannot write to a real room.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Ruby','Miles','Vera','Zoe','Kai'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const {reviewFinal}=await import('../lineup.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,seed,me,kind] of [[390,844,1,0,'replace'],[320,568,27,4,'stack'],[844,390,1,3,'swap'],[1280,760,1,1,'perfect'],[390,660,2,1,'keep']]){
   const game=table({seed,names})
   for(let i=0;game.q&&i<500;i++)game.advance(game.q.type==='rps'&&game.q.i!==game.g.turn?1:
    kind==='keep'&&game.q.type==='finalSwap'&&game.q.i===me?1:0)
   const snapshot=game.snapshot(me)
   const {finalPosition,rules}=snapshot.v
   const {perfect,best,move}=reviewFinal(finalPosition,rules)
   assert.equal(perfect?'perfect':move.pass?'keep':move.stack?'stack':move.hand!=null?'replace':'swap',kind)
   const errors=[],moves=[]
   const p=await browser.newPage({viewport:{width,height},ignoreHTTPSErrors:true,hasTouch:true,isMobile:width<900,reducedMotion:width===320?'reduce':'no-preference'})
   p.setDefaultTimeout(20000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/api/table*',r=>{
    const {action}=r.request().postDataJSON()
    if(action==='move')moves.push(action)
    return r.fulfill({json:{code,names,me,status:'finished',ready:[0,1,2,3,4,5],game:1,rev:100,snapshot}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   const shot=async label=>{if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/'+kind+label+'.jpg'})}
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href,{waitUntil:'domcontentloaded'})
   await p.waitForSelector('.foNotice',{state:'attached'})
   await p.waitForSelector('.foNotice .thinking')
   const started=Date.now()
   assert.equal(await p.locator('.foNotice .thinking').evaluate(el=>getComputedStyle(el).animationName),width===320?'none':'desThinkingSweep')
   await p.waitForSelector('.foNotice .thinking',{state:'detached'})
   assert(Date.now()-started>=1750)
   await p.waitForTimeout(530)
   await shot('feedback')
   const style=await p.locator('.foNotice > *').evaluate(el=>{
    const s=getComputedStyle(el)
    return [s.fontWeight,s.fontFamily.split(',')[0],s.backgroundColor,el.offsetHeight]
   })
   assert.deepEqual(style,['400','system-ui','rgba(0, 0, 0, 0)',44])
   if(perfect){
    assert.equal(await p.innerText('.foNotice'),'✅ Your final move was perfect')
    assert.equal(await p.locator('.foNotice button').count(),0)
   }else{
    const row=p.locator('.teamSelect[data-team="1"]')
    await row.tap()
    const open=p.locator('.foNotice button')
    assert.equal(await open.textContent(),'👀 You had a better final move available')
    assert.equal(await open.locator('svg').count(),1)
    await open.evaluate(el=>el.scrollIntoView({block:'center'}))
    await open.tap()
    const dialog=p.locator('.foReview[open]')
    await dialog.waitFor()
    if(width===390)await shot('start')
    await dialog.locator('.foAgain:enabled').waitFor()
    await p.waitForTimeout(550)
    await shot('end')
    assert.equal(await dialog.locator('.finalSlot .scoreStamp b').evaluateAll(a=>a.reduce((n,el)=>n+parseInt(el.innerText),0)),best)
    assert.equal(await dialog.locator('.foHand .finalSlot').count(),finalPosition.hand.length-Number(move.hand!=null))
    assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1),'fit '+width)
    await dialog.locator('.foAgain').tap()
    await dialog.locator('.foBar button').tap()
    assert.equal(await row.getAttribute('aria-pressed'),'true')
    assert.equal(await p.locator('.foReview[open]').count(),0)
   }
   assert.deepEqual(moves,[])
   assert.deepEqual(errors,[])
   console.log('PASS',width,kind,best)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
