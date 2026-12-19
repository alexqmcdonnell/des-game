// Same center spot, three neighbors. Use real legal turns and fake only the
// room transport so a provisional meal can never advance the shared table.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['A','B'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const stacked=[0,0,0,0,0,0,0,1,2,1,1,2,3,2,2,1]
  for(const [width,height,seed,moves,mode,rules=14] of [
   [1280,720,292,stacked,'keyboard',17],
   [390,844,292,stacked,'saved',16],
   [320,568,17,[0,0,0,0,2,1,0,0,2,2,0,0],'tap'],
   [390,844,17,[0,0,0,0,2,1,0,0,2,2,0,0],'drag'],
   [390,844,12,[0,0,1,0,0,1,3,0,0,2],'FastPass'],
   [360,640,2471,[0,0,0,0,0,1,3,0,0,2,0,1,1,0,0,0,3,0,2,0,3,0,2,0],'replace']
  ]){
   const t=table({seed,names,moves,rules,peaceful:true})
   const before=t.snapshot(0)
   assert.equal(!!t.q.extra,mode==='FastPass')
   assert.equal(!t.g.rows[0].includes(null),mode==='replace')
   const hand=t.q.options.findIndex(o=>o.id===9)
   t.advance(hand)
   const keep=s=>t.q.options.findIndex(o=>o.slot===1&&o.spare===s)
   const touch=mode!=='keyboard'
   const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
   const activate=button=>touch?button.tap():button.press('Enter')
   const errors=[],sent=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(15000)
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
   }else if(!touch){
    await activate(card)
    await activate(spot(1))
   }else{
    await card.tap()
    await page.locator('dialog[open] [data-play-card]').tap()
    await spot(1).tap()
   }
   const commit=page.locator('.diningChoice .commitMove')
   await commit.waitFor()
   assert(await commit.isDisabled())
   assert.equal(await page.locator('.mealOption').count(),3)
   await activate(spot(0))
   assert.equal(+await commit.getAttribute('data-action'),keep(0))
   if(moves===stacked)assert.equal(await commit.textContent(),'Play +2★')
   if(mode==='tap'){
    await page.locator('.cancelMove').tap()
    assert.equal(await page.locator('.finalPreview').count(),0)
    await spot(1).tap()
    assert(await commit.isDisabled())
   }
   await activate(spot(4))
   const pick=keep(4)
   assert.equal(+await commit.getAttribute('data-action'),pick)
   const expected=rules===16?3:2
   if(moves===stacked)assert.equal(await commit.textContent(),'Play +'+expected+'★')
   assert.deepEqual(sent,[])
   await activate(commit)
   await page.waitForSelector('.yours [data-slot="1"] .art9 .growthCount')
   if(moves===stacked){
    assert.equal(await page.locator('.yours [data-slot="1"] .art9 .growthCount').textContent(),'+'+expected)
    assert.equal(t.g.tucked[0][1].length,3)
   }
   assert.deepEqual(sent,[[hand,pick]])
   assert.deepEqual(errors,[])
   await page.close()
   console.log('Dining choice OK',mode,width)
  }
 }finally{await browser.close()}
})()
