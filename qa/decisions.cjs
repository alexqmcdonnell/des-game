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
   const g=table({seed:1,names})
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
    for(let i=1;i<=10;i++)await send('touchMove',[{x:x+(b.x+b.width/2-x)*i/10,y:y+(b.y+b.height/2-y)*i/10}])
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
   await shot('replace')
   await hit('.cancelMove')
   await hand.waitFor({state:"visible"})
   assert.equal(await p.locator('.finalPreview').count(),0)
   assert.equal(rev,1)
   until(q=>q.type==='guess')
   rev++
   await p.reload()
   // Record each visible beat independently of how long a screen capture takes.
   await p.evaluate(()=>{
    window.reveals=[]
    new MutationObserver(()=>{
     const d=document.querySelector('.guessReveal')
     if(!d||reveals.at(-1)?.index===d.dataset.index)return
     reveals.push({index:d.dataset.index,title:d.querySelector('strong').textContent,
      targets:d.querySelectorAll('.guessTarget').length,motion:d.getAnimations({subtree:true}).length})
    }).observe(document.body,{childList:true,subtree:true})
   })
   for(let k=0;k<5;k++){
    await p.waitForSelector('#guessForm')
    const n=g.g.hands[g.q.target].length+(k%2)
    const num=p.locator('#guessForm input')
    await hit('[data-adjust="1"]')
    assert.equal(await num.inputValue(),'4')
    await hit('[data-adjust="-1"]')
    assert.equal(await num.inputValue(),'3')
    await num.fill(String(n))
    assert.equal(await p.locator('.guessReveal').count(),0)
    await hit('#guessForm button[type=submit]')
    await p.waitForFunction(k=>!!document.querySelector(k===4?'.guessReveal':'.auditProgress .now:nth-child('+(k+2)+')'),k)
   }
   if(touch){
    for(let k=0;k<5;k++){
     const button=p.locator('.guessReveal[data-index="'+k+'"] button')
     if(k<2&&process.env.ARTIFACTS){await p.waitForTimeout(420);await shot('guess'+k)}
     if(await button.count())await button.tap()
    }
   }
   await p.waitForSelector('[data-phase="target"]',{timeout:11000})
   const reports=await p.evaluate(()=>reveals)
   assert.deepEqual(reports.map(r=>r.index),['0','1','2','3','4'])
   for(const [k,r] of reports.entries()){
    assert.equal(r.title,k%2?'Miss!':'Correct!')
    assert.equal(r.targets,1)
    if(width===320)assert.equal(r.motion,0)
   }
   assert.deepEqual(errors,[])
   await p.close()
   console.log('PASS full team, drop, cancel, one-step guesses, 5 reveals',width)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
