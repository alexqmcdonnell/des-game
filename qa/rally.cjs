const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const names=['Alex','Jo','Ren','Dave','Mia','Zoe']
 let setup
 for(let seed=0;seed<60&&!setup;seed++){
  const moves=[],game=table({seed,names})
  while(game.q&&moves.length<300){
   if(game.q.type==='rps'){
    setup={seed,names,moves,peaceful:true,rules:game.g.rules}
    break
   }
   game.advance(0)
   moves.push(0)
  }
 }
 assert(setup)
 console.log('fixture',setup.seed,setup.moves.length)
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
  const runs=await Promise.allSettled([[320,568,false],[390,844,true],[844,390,false],[1280,720,true]].map(async ([width,height,reduce])=>{
   const p=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width,height},hasTouch:true,isMobile:width<900,reducedMotion:reduce?'reduce':'no-preference'})
   p.setDefaultTimeout(15000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const g=table(setup),me=g.q.i
   let rev=90,calls=0
   const state=()=>({code,game:1,rev,names,me,status:'playing',snapshot:g.snapshot(me)})
   await p.route('**/api/table*',async r=>{
    const {action,index}=r.request().postDataJSON()
    if(action==='move'){
     assert.equal(index,0)
     g.advance(index)
     calls++;rev++
     if(calls>=2){g.advance(2);rev++}
    }
    await r.fulfill({json:state()})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   const dlg=p.locator('dialog.rallyChoice[open]')
   await dlg.waitFor()
   await p.evaluate(()=>document.fonts.ready)
   await p.waitForTimeout(390)
   const board=()=>p.evaluate(()=>['.personal .pitch','.personal .hand','.personal .playing'].map(s=>{
    const r=document.querySelector(s)?.getBoundingClientRect()
    return r&&[r.x,r.y,r.width,r.height]
   }))
   const baseline=await board()
   assert(!await p.locator('.openRally').isVisible())
   await p.keyboard.press('Escape')
   await dlg.waitFor({state:'hidden'})
   assert.deepEqual(await board(),baseline)
   await p.locator('.openRally').tap()
   await dlg.waitFor()
   await p.waitForTimeout(360)
   const fixed=await dlg.boundingBox()
   assert.ok(fixed.y>=0&&fixed.y+fixed.height<=height)
   assert(await dlg.evaluate(el=>el.scrollHeight<=el.clientHeight+1))
   if(reduce)assert.equal(await dlg.evaluate(el=>el.getAnimations({subtree:true}).length),0)
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/rally'+width+'.jpg'})
   assert.doesNotMatch(await dlg.innerText(),/Hidden|Choose your throw|Both players reveal|Beats /i)
   assert.equal(await dlg.locator('.duelSide .playerIcon').count(),2)
   assert.equal(await dlg.locator('.rallyHeading img').count(),0)
   const buttons=dlg.locator('.rallyThrows button')
   assert.deepEqual(await buttons.allTextContents(),['','',''])
   assert.deepEqual(await buttons.evaluateAll(els=>els.map(el=>el.getAttribute('aria-label'))),['Rock','Paper','Scissors'])
   assert(await buttons.evaluateAll(els=>els.every(el=>el.querySelector('svg')&&el.clientHeight>=44)))
   const rock=buttons.first()
   await p.keyboard.press('ArrowRight')
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'1')
   await p.keyboard.press('1')
   await p.waitForSelector('.rallyChoice[data-stage="waiting"]')
   assert.deepEqual(await p.locator('.duelSign').evaluateAll(els=>els.map(el=>el.getAttribute('aria-label'))),['Locked in','Choosing'])
   assert.equal(await p.locator('.rallyThrows button:disabled').count(),3)
   assert(!await p.locator('.openRally').isVisible())
   assert.deepEqual(await board(),baseline)
   assert.equal(calls,1)
   assert.equal(await p.locator('#rallyGoal').innerText(),'Throw locked in')
   assert.deepEqual(await dlg.boundingBox(),fixed)
   assert.equal(await p.locator('.duelSide:last-child .duelSign svg').count(),0)
   await p.waitForTimeout(200)
   if(width===390){
    g.advance(0);rev++
    await p.waitForSelector('.rallyChoice[data-stage="result"]')
    assert.equal(await p.locator('#rallyGoal').innerText(),'Draw!')
    assert.equal(await p.locator('.duelRow strong').innerText(),'0–0')
    await p.waitForSelector('.rallyChoice[data-stage="choose"]')
    await rock.tap()
   }else{g.advance(2);rev++}
   await p.waitForSelector('.rallyChoice[data-stage="result"]')
   await p.waitForTimeout(330)
   assert.equal(await p.locator('.duelRow strong').innerText(),'1–0')
   assert.deepEqual(await dlg.boundingBox(),fixed)
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/rallyPoint'+width+'.jpg'})
   await p.waitForSelector('.rallyChoice[data-stage="choose"]')
   await rock.tap()
   await p.waitForSelector('.rallyChoice[data-stage="result"]')
   assert.equal(await p.locator('.duelRow strong').innerText(),'2–0')
   await p.waitForSelector('.rallyChoice',{state:'detached'})
   assert.equal(calls,width===390?3:2)
   assert.deepEqual(errors,[])
   console.log('PASS',width)
   await p.close()
  }))
  for(const n of runs)if(n.reason)console.log(n.reason)
  assert(runs.every(n=>n.status==='fulfilled'))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
