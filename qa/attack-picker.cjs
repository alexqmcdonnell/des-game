// Exercise legal six-seat snapshots with a short team and a long Contractor hand.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Jo','Ren','Mia','Zoe','Dave'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 function deal(seed,steps){
  const g=table({seed,names})
  for(let i=0;i<steps;i++)g.advance(g.q.type==='rps'&&g.q.i!==g.g.turn?1:0)
  return g
 }
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]]){
   const touch=width<1000
   const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:width===320?'reduce':'no-preference'})
   p.setDefaultTimeout(8000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const hit=s=>touch?p.tap(s):p.click(s)
   const shot=async name=>{if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/'+name+width+'.png'})}
   let g,me,rev=100
   await p.route('**/api/table*',async route=>{
    const {action,index}=route.request().postDataJSON()
    if(action==='move'){for(const i of [index].flat())g.advance(i);rev++}
    await route.fulfill({json:{code,me,names,rev,game:1,status:'playing',snapshot:g.snapshot(me)}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   async function load(seed,n){
    g=deal(seed,n)
    me=g.q.i
    rev++
    await p.goto(new URL('online.html?step='+n+'#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
    await p.waitForSelector('#board[data-phase="'+g.q.type+'"]')
    await p.evaluate(()=>document.fonts.ready)
   }
   for(const [seed,n] of [[9,42],[3,32]]){
    await load(seed,n)
    const seat=p.locator('.seat.belowMinimum')
    assert.equal(await seat.count(),1)
    assert.equal(await seat.locator('.attackMinimum').innerText(),'No attacks on teams of less than 2.')
    assert(await seat.locator('.rivalName').isDisabled())
    assert.equal(await seat.locator('[data-pick],[data-choose-rival]').count(),0)
    assert(await seat.locator('.rivalMat').evaluate(el=>el.inert))
    assert.equal(await seat.evaluate(el=>getComputedStyle(el).opacity),'1')
    assert(await seat.locator('.attackMinimum').evaluate(el=>{
     const a=el.getBoundingClientRect(),s=el.closest('.seat').getBoundingClientRect()
     return a.left>=s.left&&a.right<=s.right&&a.bottom<=s.bottom
    }))
    const prev=rev
    await seat.click()
    assert.equal(rev,prev)
    assert(await p.locator('.seat [data-pick],.seat [data-choose-rival]').count())
    if(n===32)await shot('minimum')
   }
   await load(39,130)
   const cards=p.locator('[data-inspect]')
   assert.equal(await cards.count(),6)
   await cards.evaluateAll(els=>Promise.all(els.flatMap(el=>el.getAnimations().map(animation=>animation.finished))))
   assert(await cards.evaluateAll(els=>{
    const boxes=els.map(e=>e.getBoundingClientRect())
    return boxes.every((b,i)=>!i||b.x>boxes[i-1].x&&b.x<boxes[i-1].right&&Math.abs(b.top-boxes[0].top)<b.height*.25)
   }))
   await shot('fan')
   const hand=p.locator('.inspectHand')
   if(touch&&await hand.evaluate(el=>el.scrollWidth>el.clientWidth+5)){
    const session=await p.context().newCDPSession(p)
    const b=await hand.boundingBox()
    const swipe=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x:b.x+b.width*x,y:b.y+b.height/2}]:[]})
    await swipe('touchStart',.8)
    for(let x=.75;x>.15;x-=.05){
     await swipe('touchMove',x)
     await p.waitForTimeout(20)
    }
    await swipe('touchEnd')
    await p.waitForTimeout(400)
    assert(await hand.evaluate(el=>el.scrollLeft>60),'Swipe the hand horizontally')
    assert(await p.locator('.takeInspected').isDisabled(),'Swiping must not pick a card')
    await session.detach()
    await hand.evaluate(el=>el.scrollLeft=0)
   }
   const select=i=>hit('[data-inspect="'+i+'"] button')
   await select(0)
   const take=p.locator('.takeInspected')
   assert.equal(await take.getAttribute('data-action'),'0')
   await select(0)
   assert(await take.isDisabled())
   await select(1)
   await select(5)
   assert.equal(await take.getAttribute('data-action'),'5')
   await p.waitForTimeout(250)
   await shot('take')
   const card=g.q.options[5].id
   await hit('.takeInspected')
   await p.waitForSelector('[data-phase=inspect]',{state:'detached'})
   assert.equal(g.g.hands[me].at(-1),card)
   assert.deepEqual(errors,[])
   console.log('PASS small-team targets and Contractor fan',width)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
