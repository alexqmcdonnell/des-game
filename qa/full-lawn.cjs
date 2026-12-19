// Six real seats, transport stubbed to catch any premature submission.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Jo','Ren','Dave','Mia','Zoe'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[320,568],[390,844],[1280,760]]){
   const game=table({seed:2,names})
   for(let n=0;n<131;n++)game.advance(game.q.type==='rps'&&game.q.i!==game.g.turn?1:0)
   const me=game.q.i,hand=0,slot=3,sent=[]
   const mow=game.q.options.findIndex(o=>o.reserve===hand&&o.mow===slot)
   assert(mow>=0&&game.g.rows[me].every(c=>c!==null))
   const touch=width<680
   const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:width===320?'reduce':'no-preference',ignoreHTTPSErrors:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(12000)
   await p.route('**/api/table*',r=>{
    const {action,index}=r.request().postDataJSON()
    if(action==='move'){
     sent.push(index)
     for(const i of [index].flat())game.advance(i)
    }
    return r.fulfill({json:{code,names,me,game:1,status:'playing',rev:132+sent.length,snapshot:game.snapshot(me)}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href,{waitUntil:'domcontentloaded'})
   const hit=s=>p.locator(s)[touch?'tap':'click']()
   const card='.hand [data-hand="0"]',lawn='.yours [data-slot="3"]'
   await p.waitForSelector('[data-mow="3"]')
   await p.evaluate(()=>document.fonts.ready)
   const a=await p.locator(card).boundingBox(),b=await p.locator(lawn).boundingBox()
   const point=t=>({x:(a.x+a.width*.3)*(1-t)+(b.x+b.width/2)*t,y:(a.y+a.height/2)*(1-t)+(b.y+b.height/2)*t})
   if(touch){
    const cd=await p.context().newCDPSession(p)
    const send=(type,touchPoints)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[point(0)])
    for(let i=1;i<=12;i++)await send('touchMove',[point(i/12)])
    await send('touchEnd',[])
   }else{
    await p.mouse.move(point(0).x,point(0).y)
    await p.mouse.down()
    await p.mouse.move(point(1).x,point(1).y,{steps:12})
    await p.mouse.up()
    await p.mouse.move(1,1)
   }
   await p.waitForSelector('.tuckChoice .replaceLawn')
   assert.equal(await p.innerText('.commitMove'),'Mow +1★')
   assert.equal(await p.locator(lawn+' .tuckedBack').count(),1)
   assert.deepEqual(sent,[])
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/full'+width+'.jpg'})
   await p.waitForSelector('.tuckFlight',{state:'detached'})
   await p.waitForTimeout(350)
   await hit('.replaceLawn')
   await p.waitForSelector(lawn+' .finalPreview .art1')
   assert.equal(await p.innerText('.commitMove'),'Replace')
   assert.deepEqual(sent,[])
   await hit('.cancelMove')
   await hit('#changeDes')
   await hit(card)
   await hit('[data-play-card]')
   await hit(lawn+' button')
   await hit('.tuckChoice .cancelMove')
   assert(await p.locator(card).isVisible())
   assert.deepEqual(sent,[])
   await hit(lawn+' button')
   await hit(card)
   await hit('.tuckChoice .commitMove')
   await p.waitForSelector('[data-mow]',{state:'detached'})
   assert.deepEqual(sent,[mow])
   assert.deepEqual(game.g.tucked[me][slot],[1])
   await hit(card)
   await hit('[data-play-card]')
   await hit(lawn+' button')
   assert.match(await p.innerText('.cue'),/Lawn Care loses 1★/)
   assert.deepEqual(sent,[mow])
   await hit('.commitMove')
   await p.waitForSelector('.commitMove',{state:'detached'})
   assert.equal(sent.length,2)
   assert.equal(game.g.rows[me][slot],8)
   assert.deepEqual(game.g.tucked[me][slot],[])
   assert.deepEqual(errors,[])
   console.log('PASS full-team drag, switch, cancel, mow, loss warning and confirmed replacement',width)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
