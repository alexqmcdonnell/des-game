const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const code='ABCDEF2345',names=['A','B','C','D','E','F']
 let t
 for(let seed=1;seed<100;seed++){
  t=table({seed,names})
  if(t.g.hands[0].includes(0))break
 }
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[320,568],[390,844],[430,932]]){
   const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:width===320?'reduce':'no-preference'})
   page.setDefaultTimeout(8000)
   const moves=[]
   await page.route('**/api/table*',r=>{
    const q=r.request().postDataJSON()
    if(q.action==='move')moves.push(q.index)
    return r.fulfill({json:{code,me:0,game:1,names,status:'playing',rev:1,snapshot:t.snapshot(0)}})
   })
   await page.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await page.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   const choose=async()=>{
    await page.locator('.hand button:has(.art0)').first().tap()
    await page.locator('dialog[open] [data-play-card]').tap()
   }
   await choose()
   const close=page.locator('#changeDes')
   await close.waitFor()
   await page.waitForTimeout(600)
   assert.match(await page.locator('.personal .cue').innerText(),/No cards to recover/)
   await close.screenshot({path:'/tmp/close-'+width+'.png'})
   await close.tap()
   await close.waitFor({state:'hidden'})
   await choose()
   await page.locator('.yours .vacant').first().tap()
   assert.match(await page.locator('.openingChoice').innerText(),/Doctor can still join your team/)
   const client=await page.context().newCDPSession(page)
   const center=async el=>{
    const {x,y,width,height}=await el.boundingBox()
    return {x:x+width/2,y:y+height/2}
   }
   const drag=async(slot,end)=>{
    await page.waitForTimeout(600)
    const a=await center(page.locator('.finalPreview'))
    const b=await center(page.locator('.yours [data-slot="'+slot+'"]'))
    const send=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[a])
    await send('touchMove',[{x:(a.x+b.x)/2,y:(a.y+b.y)/2}])
    await send('touchMove',[b])
    await page.locator('.desDragGhost').waitFor()
    await send(end,[])
   }
   await drag(2,'touchEnd')
   await drag(5,'touchCancel')
   await page.locator('.yours [data-slot="2"] .finalPreview').waitFor()
   await drag(5,'touchEnd')
   await page.locator('.yours [data-slot="5"] .finalPreview').waitFor()
   assert.equal(await page.locator('.commitMove').getAttribute('data-action'),
    await page.locator('.yours [data-slot="5"]').getAttribute('data-pick'))
   await page.locator('.cancelMove').tap()
   assert.deepEqual(moves,[])
   console.log('PASS Doctor',width)
   await page.close()
  }
 }finally{await browser.close()}
})()
