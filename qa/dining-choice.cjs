// Same center spot, three neighbors. Use real legal turns and fake only the
// room transport so a provisional meal can never advance the shared table.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['A','B'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,seed,moves,mode] of [
   [320,568,11,[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0],'sixth'],
   [390,844,18,[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,1,0,1,0,0],'full'],
   [320,568,17,[0,0,0,0,2,1,0,0,2,2,0,0],'tap'],
   [390,844,17,[0,0,0,0,2,1,0,0,2,2,0,0],'drag'],
   [390,844,12,[0,0,1,0,0,1,3,0,0,2],'FastPass'],
   [360,640,2471,[0,0,0,0,0,1,3,0,0,2,0,1,1,0,0,0,3,0,2,0,3,0,2,0],'replace']
  ]){
   const t=table({seed,names,moves,rules:['sixth','full','tap'].includes(mode)?18:14,peaceful:true})
   const before=t.snapshot(0)
   assert.equal(!!t.q.extra,mode==='FastPass')
   assert.equal(!t.g.rows[0].includes(null),mode==='replace'||mode==='full')
   const hand=t.q.options.findIndex(o=>o.id===9)
   t.advance(hand)
   const keep=s=>t.q.options.findIndex(o=>o.slot===1&&o.spare===s)
   const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true})
   const errors=[],sent=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(15000)
   await page.addInitScript(()=>{
    // Count the decoded two-bite clip, not downloads or generic taps.
    window.chomps=0
    const bytes=new WeakSet(),clips=new WeakSet()
    const read=Response.prototype.arrayBuffer,decode=AudioContext.prototype.decodeAudioData
    const start=AudioBufferSourceNode.prototype.start
    Response.prototype.arrayBuffer=async function(){
     const data=await read.call(this)
     if(this.url.includes('/sounds/9.mp3'))bytes.add(data)
     return data
    }
    AudioContext.prototype.decodeAudioData=async function(data){
     const clip=await decode.call(this,data)
     if(bytes.has(data))clips.add(clip)
     return clip
    }
    AudioBufferSourceNode.prototype.start=function(...args){
     if(clips.has(this.buffer))window.chomps++
     return start.apply(this,args)
    }
   })
   await page.route('**/api/table*',r=>{
    const q=r.request().postDataJSON()
    if(q.action==='move'){
     sent.push(q.index)
     t.advance(q.index[1])
    }
    return r.fulfill({json:{code,me:0,game:1,names,status:'playing',rev:moves.length+sent.length,snapshot:sent.length?t.snapshot(0):before}})
   })
   await page.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await page.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href,{waitUntil:'domcontentloaded'})
   const card=page.locator('.hand button:has(.art9)').first()
   const spot=s=>page.locator('.yours [data-slot="'+s+'"] button')
   await card.waitFor()
   if(mode==='drag'){
    const session=await page.context().newCDPSession(page)
    const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    const a=await card.boundingBox(),b=await spot(1).boundingBox()
    const x=a.x+a.width*.3,y=a.y+a.height*.5
    await send('touchStart',[{x,y}])
    for(let i=1;i<=8;i++){
     await send('touchMove',[{x:x+(b.x+b.width/2-x)*i/8,y:y+(b.y+b.height/2-y)*i/8}])
     await page.waitForTimeout(35)
    }
    await send('touchEnd',[])
   }else{
    await card.tap()
    await page.locator('dialog[open] [data-play-card]').tap()
    if(mode==='sixth'||mode==='full'){
     const slot=mode==='sixth'?0:1
     await spot(slot).tap()
     const commit=page.locator('.openingChoice .commitMove')
     await commit.waitFor()
     assert.match(await page.locator('.openingChoice').innerText(),/Dining won’t eat/)
     assert.equal(await page.locator('.mealOption').count(),0)
     await page.locator('.cancelMove').tap()
     assert.deepEqual(sent,[])
     await spot(slot).tap()
     if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/meal-'+mode+'.png'})
     await commit.tap()
     await page.waitForSelector('.yours [data-slot="'+slot+'"] .art9')
     assert.equal(await page.evaluate(()=>window.chomps),0)
     assert.equal(sent.length,1)
     assert(t.g.rows[0].every(id=>id!=null))
     assert.deepEqual(t.g.tucked[0][slot],[])
     assert.deepEqual(errors,[])
     console.log('Dining no meal OK',mode,width)
     await page.close()
     continue
    }
    if(mode==='tap'){
     await spot(3).tap()
     const forced=page.locator('.diningChoice .commitMove')
     assert.equal(await forced.innerText(),'Eat +2★')
     assert.equal(await page.locator('.diningChoice b').first().innerText(),'Eat 2 cards?')
     assert.equal(await page.locator('.mealOption [aria-pressed=true]').count(),2)
     assert.deepEqual(sent,[])
     await page.locator('.cancelMove').tap()
    }
    await spot(1).tap()
   }
   const commit=page.locator('.diningChoice .commitMove')
   await commit.waitFor()
   assert(await commit.isDisabled())
   assert.equal(await page.locator('.mealOption').count(),3)
   await spot(0).tap()
   assert(await commit.isDisabled())
   await spot(4).tap()
   assert.equal(+await commit.getAttribute('data-action'),keep(2))
   await spot(4).tap()
   assert(await commit.isDisabled())
   if(mode==='tap'){
    await page.locator('.cancelMove').tap()
    assert.equal(await page.locator('.finalPreview').count(),0)
    await spot(1).tap()
    assert(await commit.isDisabled())
    await spot(0).tap()
   }
   await spot(2).tap()
   const pick=keep(4)
   assert.equal(+await commit.getAttribute('data-action'),pick)
   assert.deepEqual(sent,[])
   if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/meal-'+mode+'.png'})
   assert.equal(await page.evaluate(()=>window.chomps),0)
   await commit.tap()
   await page.waitForFunction(()=>window.chomps>0)
   assert.equal(await page.evaluate(()=>window.chomps),1)
   await page.waitForSelector('.yours [data-slot="1"] .art9 .growthCount')
   assert.deepEqual(sent,[[hand,pick]])
   assert.deepEqual(errors,[])
   await page.close()
   console.log('Dining choice OK',mode,width)
  }
 }finally{await browser.close()}
})()
