// Reproduce actual locked targets in each picker. Intercept all room traffic.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const names=['Alex','Ruby','Miles','Vera','Jo','Kai'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [role,seed,step,seat,slot,width,height] of [
   [8,0,97,1,1,390,844],[10,2,64,5,1,320,568],[11,0,35,0,1,844,390],
   [1,0,64,2,1,1280,760],[12,6,89,0,0,390,844]
  ]){
   const g=table({seed,names})
   for(let i=0;i<step;i++)g.advance(g.q.type==='rps'&&g.q.i!==g.g.turn?1:0)
   const {i:me,c,type}=g.q
   assert.equal(type,'target')
   assert.equal(c,role)
   const snapshot=g.snapshot(me),rival=(seat+6-me)%6
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<900,ignoreHTTPSErrors:true,reducedMotion:width===320?'reduce':'no-preference'})
   const errors=[],moves=[]
   p.setDefaultTimeout(8000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/api/table*',r=>{
    const data=r.request().postDataJSON()
    if(data.action==='move')moves.push(data.index)
    return r.fulfill({json:{code,game:1,rev:step,names,me,status:'playing',snapshot}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   if(snapshot.v.question.j==null)await p.tap('[data-focus-rival="'+rival+'"]')
   const cell=p.locator('.cardTarget [data-slot="'+slot+'"]')
   await cell.waitFor()
   await p.waitForTimeout(550) // Finish the team focus transition before measuring.
   if(role!==12){
    assert.equal(await cell.locator('.protectedCard').count(),1)
    const bounds=await cell.boundingBox()
    await cell.locator('button').tap()
    const badge=cell.locator('.targetDenied')
    await badge.waitFor()
    assert.equal(await badge.innerText(),'DENIED')
    assert.equal(await p.locator('dialog[open],.commitMove').count(),0)
    assert.deepEqual(await cell.boundingBox(),bounds)
    assert.deepEqual(moves,[])
    if(width===320)assert.equal(await badge.evaluate(el=>el.getAnimations().length),0)
    if(process.env.ARTIFACTS){
     await p.waitForTimeout(260)
     await p.screenshot({path:process.env.ARTIFACTS+'/denied'+width+'.jpg'})
    }
    if(role===8)await badge.waitFor({state:'detached'})
    await p.locator('.cardTarget [data-pick] button').first().tap()
   }else{
    assert.equal(await cell.locator('.protectedCard').count(),0)
    await cell.locator('button').tap()
    assert.equal(await p.locator('.targetDenied').count(),0)
   }
   if(role===1)await p.waitForTimeout(150)
   else await p.waitForSelector(role===10?'[data-play-card]':'.commitMove')
   assert.equal(moves.length,role===1?1:0)
   assert.deepEqual(errors,[])
   console.log('PASS',role,width)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
