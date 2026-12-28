// Drive two six-seat decisions using the same snapshots as an online room.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Jo','Ren','Dave','Mia','Zoe'],code='ABCDEF2345'
const base=process.argv[2]||'http://127.0.0.1:4180/'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[390,844],[320,568],[1280,720]]){
   const touch=width<680,errors=[]
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:width===320?'reduce':'no-preference'})
   p.setDefaultTimeout(6500)
   p.on('pageerror',e=>errors.push(e.message))
   const hit=sel=>p.locator(sel)[touch?'tap':'click']()
   const shot=async name=>{if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/'+name+width+'.png'})}
   let g=table({seed:1,names})
   let me,rev=1
   function until(check){
    while(g.q&&!check(g.q))g.advance(g.q.type==='rps'&&g.q.i!==g.g.turn?1:0)
    assert(g.q)
    me=g.q.i
   }
   until(q=>q.type==='play'&&!q.extra&&q.options.some(o=>o.pass)&&q.options.some(o=>o.id===15)&&g.g.rows[q.i].every(id=>id!==null))
   await p.route('**/api/table*',r=>{
    const {action,index}=r.request().postDataJSON()
    if(action==='move'){for(const k of [index].flat())g.advance(k);rev++}
    return r.fulfill({json:{code,game:1,rev,names,me,status:'playing',snapshot:g.snapshot(me)}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,base).href)
   await p.waitForSelector('#passTurn')
   assert.equal(await p.locator('.cue h2').innerText(),'Your team is full')
   assert.equal(await p.locator('.cue > span').innerText(),'Replace a teammate or pass.')
   await shot('full')
   const hand=p.locator('.hand [data-hand]:has(.art15)').first()
   const spot='.yours [data-slot="1"]'
   const a=await hand.boundingBox(),b=await p.locator(spot).boundingBox()
   if(touch){
    const finger=await p.context().newCDPSession(p)
    const send=(type,touchPoints)=>finger.send('Input.dispatchTouchEvent',{type,touchPoints})
    const x=a.x+a.width/2,y=a.y+a.height/2
    await send('touchStart',[{x,y}])
    for(let i=1;i<=10;i++){
     await send('touchMove',[{x:x+(b.x+b.width/2-x)*i/10,y:y+(b.y+b.height/2-y)*i/10}])
     await p.waitForTimeout(23)
    }
    await send('touchEnd',[])
   }else{
    await p.mouse.move(a.x+a.width/2,a.y+a.height/2)
    await p.mouse.down()
    await p.mouse.move(a.x+a.width/2,a.y-15,{steps:5})
    await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:8})
    await p.mouse.up()
    await p.mouse.move(1,1)
   }
   await p.waitForSelector(spot+' .finalPreview .art15')
   assert(!await hand.isVisible())
   await p.waitForTimeout(320)
   if(touch){
    const cancel=await p.locator('.cancelMove').boundingBox(),play=await p.locator('.commitMove').boundingBox()
    assert.equal(play.y,cancel.y)
    assert(Math.abs(play.width-cancel.width)<1&&play.width>=width*.4&&play.height>=44)
   }
   await shot('replace')
   await hit('.cancelMove')
   await hand.waitFor({state:"visible"})
   assert.equal(await p.locator('.finalPreview').count(),0)
   assert.equal(rev,1)
   g=table({seed:1,names})
   until(q=>q.type==='guess')
   rev++
   await p.reload()
   for(let k=0;k<5;k++){
    await p.waitForSelector('.auditProgress .now:nth-child('+(k+1)+')',{state:'attached'})
    if(!k){
     const thinking=p.locator('.ticker .thinking:has(.attackBolt)')
     await thinking.waitFor()
     assert.equal((await thinking.textContent()).trim(),'You are calculating…')
    }
    assert.equal(await p.locator('.rivals .seat:visible').count(),5)
    const target=g.q.target,actual=g.g.hands[target].length
    const n=actual+(k%2)
    const team=await p.locator('.personal .pitch').boundingBox()
    for(const selector of ['.personal .cue h2','#guessForm']){
     const box=await p.locator(selector).boundingBox()
     assert(box.y+box.height<=team.y,selector+' must sit above your team during Investor')
    }
    const num=p.locator('#guessForm input')
    await hit('[data-adjust="1"]')
    assert.equal(await num.inputValue(),'4')
    await hit('[data-adjust="-1"]')
    assert.equal(await num.inputValue(),'3')
    await num.fill(String(n))
    assert.equal(await p.locator('.guessReveal').count(),0)
    await hit('#guessForm button[type=submit]')
    const dialog=p.locator('.guessReveal[open]')
    await dialog.waitFor().catch(async error=>{
     console.log({width,k,rev,phase:g.q?.type,errors},await p.locator('body').innerText().then(s=>s.slice(-420)))
     await shot('failedGuess')
     throw error
    })
    assert.equal(await dialog.locator('strong').innerText(),k%2?'Miss!':'Correct!')
    assert.equal(await dialog.locator('.guessTarget b').innerText(),names[target]+'’s hand')
    assert.deepEqual(await dialog.locator('.guessVs b').allTextContents(),[String(n),String(actual)])
    assert.equal(g.g.log.filter(e=>e.audit).length,k+1)
    if(width===320)assert.equal(await dialog.evaluate(el=>el.getAnimations({subtree:true}).length),0)
    if(k<2&&process.env.ARTIFACTS){await p.waitForTimeout(420);await shot('guess'+k)}
    if(touch)await dialog.locator('button').tap()
    await dialog.waitFor({state:'detached'})
    // A hit takes the guesser directly to the team picker, which hides the ticker.
    if(k%2){
     const call=p.locator('.ticker small:not([aria-hidden])').last()
     await call.waitFor()
     assert.match(await call.textContent(),/wrong$/)
    }else{
     assert.equal(g.q.type,'target')
     assert.equal(g.q.j,target)
     assert(g.q.options.every(o=>o.target===target))
     const {slot}=g.q.options[0]
     await p.waitForSelector('[data-phase="target"]')
     const seats=p.locator('.rivals .seat:visible')
     assert.equal(await seats.count(),1)
     assert.equal(await seats.locator('.playerName').innerText(),names[target])
     assert.equal(await seats.locator('[data-pick]').count(),g.q.options.length)
     if(!k){
      await p.waitForTimeout(550)
      await shot('investor-take')
      const area=await p.locator('.rivals').boundingBox()
      const card=await seats.locator('[data-pick="0"] button').boundingBox()
      assert((await seats.boundingBox()).width>=area.width-1)
      if(touch)assert(card.width>=width*.27)
      await hit('.rivals [data-pick="0"] button')
      await hit('.cancelMove')
      assert.equal(await seats.count(),1)
      assert.equal(g.q.type,'target')
     }
     await hit('.rivals [data-pick="0"] button')
     await hit('.commitMove')
     await p.waitForFunction(()=>!document.querySelector('.commitMove'))
     assert.equal(g.g.rows[target][slot],null)
    }
   }
   assert.deepEqual(errors,[])
   await p.close()
   console.log('PASS full team, drop, cancel, 5 immediate reveals and 3 interleaved steals',width)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
