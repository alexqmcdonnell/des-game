// Finished games only. Stub transport so the review cannot write to a real room.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Ruby','Miles','Vera','Zoe','Kai'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const {reviewFinal}=await import('../lineup.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,seed,me,kind] of [[390,844,1,5,'perfect'],[320,568,1,5,'perfect'],[390,844,1,4,'replace'],[320,568,18,3,'stack'],[844,390,2,1,'swap'],[1280,760,1,5,'perfect'],[390,660,2,0,'keep']]){
   // Only archived matches allow a stack as a final move.
   const game=table({seed,names,rules:kind==='stack'?25:undefined})
   for(let i=0;game.q&&i<500;i++)game.advance(game.q.type==='rps'&&game.q.i!==game.g.turn?1:
    game.q.type==='finalSwap'&&game.q.i===me?1:0)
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
   // Measure the UI itself, independent of the browser driver's polling interval.
   await p.addInitScript(()=>{
    new MutationObserver(()=>{
     if(document.querySelector('.foNotice .thinking'))window.checkStart??=performance.now()
     else if(window.checkStart)window.checkDuration??=performance.now()-window.checkStart
    }).observe(document,{subtree:true,childList:true})
   })
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href,{waitUntil:'domcontentloaded'})
   await p.waitForSelector('.foNotice',{state:'attached'})
   await p.waitForSelector('.foNotice .thinking',{state:'attached'})
   assert.equal(await p.locator('.foNotice .thinking').evaluate(el=>getComputedStyle(el).animationName),width===320?'none':'desThinkingSweep')
   await p.waitForTimeout(550)
   const panel=p.locator('.foNotice')
   const checkingHeight=await panel.evaluate(async el=>{
    await Promise.allSettled(el.getAnimations().map(a=>a.finished))
    return el.offsetHeight
   })
   assert.equal(await panel.locator('svg,button').count(),0)
   await shot('checking')
   await p.waitForSelector('.foNotice .thinking',{state:'detached'})
   assert(await p.evaluate(()=>window.checkDuration>=2950))
   await p.waitForTimeout(530)
   await p.locator('.foNotice').scrollIntoViewIfNeeded()
   assert.equal(await panel.locator('svg:not(button svg)').count(),perfect?1:0)
   assert.equal(await panel.evaluate(el=>el.offsetHeight),checkingHeight)
   const order=await p.locator('.matchFinal').evaluate(el=>Array.from(el.querySelectorAll('#playOfGame,.foNotice,table,.lineupColumn'),n=>n.id||n.classList[0]||n.tagName))
   assert.deepEqual(order,['playOfGame','foNotice','TABLE','lineupColumn'])
   assert.equal(await p.locator('.personal .cue:visible').count(),0)
   const insets=await p.locator('#playOfGame').evaluate(el=>{
    const panel=el.getBoundingClientRect()
    const column=el.closest('.scoreColumn')
    const parent=(column.offsetWidth?column:el.closest('.matchFinal')).getBoundingClientRect()
    return [panel.left-parent.left,panel.top-parent.top,parent.right-panel.right]
   })
   assert(insets[0]>0&&Math.max(...insets)-Math.min(...insets)<1,JSON.stringify(insets))
   await shot('feedback')
   for(const label of await p.locator('#playOfGame small,.coachCall').all()){
    const metrics=await label.evaluate(el=>{
     const style=getComputedStyle(el)
     return [style.fontWeight,el.clientHeight,parseFloat(style.lineHeight),el.scrollWidth-el.clientWidth]
    })
    assert.equal(metrics[0],'400')
    assert(metrics[1]<=metrics[2]+5&&metrics[3]<=1,'Detail must fit one line at '+width+' '+metrics)
   }
   for(const label of await p.locator('#playOfGame small,.coachCall span').all())
    assert.equal(await label.evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)')
   assert.equal(await p.locator('.lineupTitle h3:visible').innerText(),'Your team')
   assert.equal(await p.innerText('.foNotice b'),'Coach Des')
   assert.equal(await p.locator('.finalHighlight').count(),0)
   assert(await p.evaluate(()=>document.fonts.check('400 14px Inter')&&
    getComputedStyle(document.querySelector('.coachCall')).fontFamily.startsWith('Inter')))
   assert.equal(await panel.locator('img').evaluate(el=>getComputedStyle(el).objectPosition),'45% 0%')
   assert(await p.locator('.foNotice').evaluate(el=>{
    const img=el.querySelector('img')
    return img.naturalWidth>0&&img.offsetLeft===0&&img.offsetTop===0&&img.offsetHeight===el.offsetHeight&&el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1
   }),'Coach layout '+width)
   if(perfect){
    assert.equal(await p.innerText('.coachCall'),'Perfect final move!')
    assert.equal(await p.locator('.foNotice button').count(),0)
    const mark=panel.locator('.perfectMark')
    assert.deepEqual(await mark.evaluate(el=>{
     const style=getComputedStyle(el)
     return [style.stroke,style.fill,style.pointerEvents,style.animationName]
    }),['rgb(255, 255, 255)','none','none',width===320?'none':'foSealIn'])
    const bounds=await p.locator('#playOfGame>svg,.perfectMark').evaluateAll(nodes=>nodes.map(el=>{
     const box=el.getBoundingClientRect(),parent=el.parentElement.getBoundingClientRect()
     return [box.width,box.height,parent.right-box.right,box.top-parent.top]
    }))
    assert.deepEqual(bounds[0],bounds[1])
    await panel.tap()
    assert.equal(await p.locator('.foReview[open]').count(),0)
   }else{
    const row=p.locator('.teamSelect[data-team="1"]')
    await row.tap()
    const open=p.locator('.foNotice button')
    assert.equal(await open.textContent(),'Better final move available!')
    assert.equal(await open.locator('svg').count(),1)
    await open.evaluate(el=>el.scrollIntoView({block:'center'}))
    const icon=open.locator('svg')
    const arrowBox=await icon.boundingBox()
    assert.equal(arrowBox.width,30)
    const film=p.locator('#playOfGame>svg')
    if(await film.count()){
     const features=await p.locator('#playOfGame,.foNotice').evaluateAll(nodes=>nodes.map(el=>{
      const title=getComputedStyle(el.querySelector('b'))
      const sub=getComputedStyle(el.querySelector('small,.coachCall'))
      return [el.offsetHeight,title.fontFamily,title.fontSize,title.color,sub.fontFamily,sub.fontSize,sub.color]
     }))
     assert.deepEqual(features[0],features[1])
     const masks=await p.locator('#playOfGame>img,.foNotice>img').evaluateAll(images=>images.map(el=>getComputedStyle(el).maskImage))
     assert(masks[0].includes('linear-gradient')&&masks[0]===masks[1])
     const playBox=await film.boundingBox()
     assert(Math.abs(arrowBox.x+15-playBox.x-playBox.width/2)<1)
     const titles=await p.locator('#playOfGame b,.foNotice b').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().left))
     assert(Math.abs(titles[0]-titles[1])<1)
    }
    if(kind==='replace')await p.touchscreen.tap(...await panel.evaluate(el=>{
     const r=el.getBoundingClientRect()
     return [r.left+30,r.top+r.height/2]
    }))
    else await icon.tap()
    const dialog=p.locator('.foReview[open]')
    await dialog.waitFor()
    if(width===390)await shot('start')
    await dialog.locator('.foAgain:enabled').waitFor()
    await p.waitForTimeout(550)
    await shot('end')
    assert.equal(await dialog.locator('.finalSlot .scoreStamp b').evaluateAll(a=>a.reduce((n,el)=>n+parseInt(el.innerText),0)),best)
    assert.equal(await dialog.locator('.foHand .finalSlot').count(),finalPosition.hand.length-Number(move.hand!=null))
    assert(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1),'fit '+width)
    assert(await dialog.locator('.foBar button').evaluate(el=>{
     const button=el.getBoundingClientRect(),icon=el.querySelector('svg').getBoundingClientRect()
     return Math.abs(button.left+button.right-icon.left-icon.right)<1&&Math.abs(button.top+button.bottom-icon.top-icon.bottom)<1
    }))
    await dialog.locator('.foAgain').tap()
    await dialog.locator('.foBar button').tap()
    await dialog.waitFor({state:'hidden'})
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
