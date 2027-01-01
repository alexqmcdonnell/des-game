// Run against the normal static server or the bundled /testing shell.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.argv[2]||'http://localhost:4180/'
const testing=new URL(base).pathname.startsWith('/testing')
const code='ABCDEF2345', names=['Alex','Des','Ruby','Vera','Jo','Miles']
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const game=table({seed:3,names}),me=game.q.i,snapshot=game.snapshot(me)
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,online] of [[390,844,true],[320,568,false],[430,932,false],[844,390,true],[1366,800,false]]){
   const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:true,reducedMotion:width===390?'no-preference':'reduce'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(9000)
   if(online){
    await p.route('**/api/table*',r=>r.fulfill({json:{code,names,me,game:1,status:'playing',rev:1,snapshot}}))
    await p.addInitScript(key=>localStorage.setItem(key,'1'.repeat(64)),(testing?'testing.':'')+'des.online.seat.'+code)
   }
   await p.goto(new URL(online?'online.html#'+code:'index.html',base).href)
   if(testing)await p.waitForSelector('iframe')
   const f=testing?p.frameLocator('iframe'):p
   const get=sel=>f.locator(sel).first()
   if(!online){
    await get('.qsStart').tap()
    await get('#soloName').fill('Alex')
    await get('.tableSize label:last-child').tap()
    await get('.aiDone').tap()
    await get('.tourSkip').tap()
   }
   const toggle=get('#tableMenu'),panel=get('#tableSettings')
   await get('.personal').waitFor()
   await toggle.tap()
   await panel.waitFor()
   assert.equal(await panel.locator('#rules').count(),0)
   assert.equal(await panel.locator('#speed').count(),online?0:1)
   const rows=await panel.locator('button:visible,a:visible,label:visible').evaluateAll(nodes=>nodes.map(el=>{
    const {x,y,width,height}=el.getBoundingClientRect()
    return {x,y,width,height,id:el.id}
   }))
   assert(rows.length>=3)
   assert.equal(rows.at(-1).id,'reset')
   for(const [i,r] of rows.entries()){
    assert(r.height>=44&&r.x===rows[0].x&&r.width===rows[0].width)
    if(i)assert(rows[i-1].y+rows[i-1].height<=r.y)
   }
   assert(await panel.evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
   if(process.env.ARTIFACTS)await panel.screenshot({path:process.env.ARTIFACTS+'/settings'+width+'.png'})
   if(!online)await get('#speed').selectOption('Fast')
   await get('#sound').tap()
   assert(!await get('#testSound').isVisible())
   await get('#sound').tap()
   assert(await get('#testSound').isVisible())
   await p.keyboard.press('Escape')
   assert.equal(await toggle.getAttribute('aria-expanded'),'false')
   await toggle.tap()
   await get(".roundInfo").tap()
   await panel.waitFor({state:'hidden'})
   if(!online)assert.equal(await get('#speed').inputValue(),'Fast')
   await toggle.tap()
   await get('#welcome').tap()
   await panel.waitFor({state:'hidden'})
   await get('.tourClose').tap()
   assert.equal(await get('#reset').textContent(),online?'Game':'Leave game')
   if(!online){
    await toggle.tap()
    await get('#reset').tap()
    assert.equal(await get('#modal h2').innerText(),'Leave game?')
    assert.match(await get('#modal p').innerText(),/return to the main menu/)
    await get('#modal .close').tap()
    assert(await get('.personal').isVisible())
    await toggle.tap()
    await get('#reset').tap()
    assert.equal(await get('#deal').innerText(),'Leave game')
    await get('#deal').tap()
    await get('.playModes .qsStart').waitFor()
    assert(await get('.playModes .withFriends').isVisible())
   }
   assert.deepEqual(errors,[])
   console.log('PASS',width,online?'friends':'solo',rows.length)
   await p.close()
  }
 }finally{await browser.close()}
})()
