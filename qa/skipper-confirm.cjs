// The browser receives Sam's rotated view. The server keeps its original seat IDs.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Maximilian','Tom','Moe','Sam','Ren'],code='ABCDEF2345'
const url=new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href

async function checkFocus(panel,card,caption){
 await panel.waitFor()
 await panel.evaluate(el=>Promise.allSettled(el.getAnimations({subtree:true})
  .filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)))
 assert.equal(await panel.locator('.takeoutOwner').innerText(),caption)
 assert.equal(await panel.locator('#readingFace .topline span').textContent(),card.name)
 assert.equal(await panel.locator('#readingFace .ability b').textContent(),card.power)
 assert.equal(await panel.locator('button.commitMove').innerText(),'Take out')
 assert.equal(await panel.locator('button[data-return-card]').getAttribute('aria-label'),'Cancel takeout')
 const fits=await panel.evaluate(el=>{
  const rects=['.takeoutOwner','#readingFace','[data-return-card]','.commitMove'].map(s=>el.querySelector(s).getBoundingClientRect())
  return rects.every((b,k)=>b.height>0&&b.width>0&&b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&
   rects.slice(0,k).every(o=>b.right<=o.left||b.left>=o.right||b.bottom<=o.top||b.top>=o.bottom))
   &&['.takeoutOwner','.commitMove'].every(s=>{const t=el.querySelector(s);return t.scrollWidth<=t.clientWidth+1})
 })
 assert(fits,'Owner, card and buttons must fit without overlapping')
}

;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,reduced,meal] of [[320,568,true,false],[390,844,false,true],[844,390,false,false],[1280,800,false,false]]){
   const g=table({seed:meal?2:26,names})
   for(let i=0;i<(meal?37:39);i++)g.advance(0)
   assert.equal(g.q.type,'target')
   assert.equal(g.q.c,10)
   const {i:me,options}=g.q
   const index=meal?7:4,chosen=options[index],first=options[0]
   assert.equal(first.target,0)
   assert.equal(chosen.target,meal?2:1)
   assert.equal(meal?chosen.card.meal:chosen.card.height,meal?1:2)
   const touch=width<1000
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:reduced?'reduce':'no-preference'})
   p.setDefaultTimeout(9500)
   const errors=[],moves=[]
   let rev=100
   p.on('pageerror',err=>errors.push(err.message))
   await p.route('**/api/table*',r=>{
    const req=r.request().postDataJSON()
    if(req.action==='move'){
     moves.push(req.index)
     g.advance(req.index)
     rev++
    }
    return r.fulfill({json:{code,me,names,rev,game:1,status:'playing',snapshot:g.snapshot(me)}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(url)
   await p.waitForSelector('#board[data-phase=target]')
   await p.evaluate(()=>document.fonts.ready)
   const panel=p.locator('dialog[open][data-kind=read] .takeoutFocus')
   const slot=k=>p.locator('.rivals [data-pick="'+k+'"] button')
   const pick=k=>touch?slot(k).tap():slot(k).press('Enter')
   const focus=async k=>{
    const team=p.locator('.seat:has([data-pick="'+k+'"]) [data-focus-rival]')
    if(touch)await team.tap()
    else await team.press('Enter')
    assert.equal(await p.locator('.seat:visible').count(),1)
    await p.waitForTimeout(reduced?10:540)
    if(width<500)assert((await slot(k).boundingBox()).width>=width*.27)
    assert.deepEqual(moves,[])
   }
   await focus(0)
   await pick(0)
   await checkFocus(panel,first.card,'Alex · Top left')
   if(touch)await panel.locator('[data-return-card]').tap()
   else await p.keyboard.press('Escape')
   await panel.waitFor({state:'detached'})
   assert.deepEqual(moves,[])
   assert.equal(await p.locator('.readingSource').count(),0)
   await p.locator('#changeRival').click()
   assert.equal(await p.locator('.seat:visible').count(),5)
   await focus(index)
   await pick(index)
   await checkFocus(panel,chosen.card,meal?'Tom · Top right · Stack of 2':'Maximilian · Top center · Stack of 2')
   assert.equal(await panel.locator('#readingFace .chefCount').textContent(),meal?'+1':'2')
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/skipper-confirm-'+width+'.png'})
   assert.deepEqual(moves,[])
   const confirm=panel.locator('.commitMove')
   assert(await confirm.evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=20))
   assert.equal(await confirm.evaluate(el=>getComputedStyle(el,'::before').animationName),reduced?'none':'readyShine')
   if(meal)assert(await panel.locator('.chefCount').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=el.offsetWidth*.39))
   if(touch)await confirm.tap()
   else{
    assert(await confirm.evaluate(el=>el===document.activeElement))
    await p.keyboard.press('Enter')
   }
   await panel.waitFor({state:'detached'})
   await p.waitForSelector('#board[data-phase=target]',{state:'detached'})
   assert.deepEqual(moves,[index])
   assert.equal(g.snapshot(chosen.target).v.players[0].slots[chosen.slot],null)
   assert.equal(g.snapshot(first.target).v.players[0].slots[first.slot].id,first.id)
   assert.deepEqual(errors,[])
   console.log('PASS Skipper cancel and confirm',width,chosen.label)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
