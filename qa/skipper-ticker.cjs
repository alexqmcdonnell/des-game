// Replay a six-player deal with Skipper targeting the first seat's Yoga.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Mia','Tom','Moe','Sam','Max'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [me,width,height,reduce,chatFirst] of [[0,320,568,false,true],[0,390,844,true,false],[2,390,844,false,false],[5,1120,800,false,false]]){
   const g=table({seed:3,names})
   for(let k=0;k<45;k++)g.advance(0)
   assert.equal(g.q.type,'target')
   assert.equal(g.q.c,10)
   assert.equal(g.q.options[0].card.name,'Yoga Des')
   const p=await b.newPage({viewport:{width,height},isMobile:width<700,hasTouch:width<700,reducedMotion:reduce?'reduce':'no-preference'})
   p.setDefaultTimeout(10500)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   let rev=99,chat=[]
   await p.route('**/api/table*',r=>r.fulfill({json:{code,me,game:1,names,status:'playing',rev,chat,snapshot:g.snapshot(me)}}))
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   await p.waitForSelector('#board .art18, #board .art20')
   if(chatFirst){
    chat=[{id:1,seat:2,text:'Nice shot!'}]
    await p.waitForSelector('.chatCall')
   }
   const start=Date.now()
   g.advance(0)
   rev++
   if(!reduce){
    await p.waitForSelector('.iceShot')
    const duration=await p.locator('.icePiece').first().evaluate(el=>el.getAnimations()[0].effect.getTiming().duration)
    assert(me===0?duration>=800:duration<800,'Skipper has a longer wind-up only for the owner')
    assert.equal(await p.locator('.iceShot button:visible').count(),0)
    if(chatFirst)assert.equal(await p.locator('.chatCall').isVisible(),true)
   }
   const row=p.locator('.ticker small:not([aria-hidden])')
   if(chatFirst)await p.waitForSelector('.chatCall',{state:'detached'})
   await row.waitFor()
   if(chatFirst)assert(Date.now()-start>=2850)
   const text=(await row.textContent()).replace(/\s+/g,' ').trim()
   assert.match(text,new RegExp('^'+(me===5?'You':'Max')+' (knocked out|removed) '+(me===0?'your':'Alex’s')+' Yoga$'))
   assert(await row.evaluate(el=>el.firstChild.scrollWidth<=el.firstChild.clientWidth+1))
   assert.equal(await p.locator('.personal,.spotlight').getByText(/knocks|knocked out|removed/).count(),0)
   if(reduce)assert.equal(await p.locator('.spotlight').count(),0)
   await row.waitFor({state:'detached'})
   assert.deepEqual(errors,[])
   console.log('PASS',width,me,reduce,chatFirst,text)
   await p.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
