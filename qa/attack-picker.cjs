// Exercise legal six-seat snapshots with a short team and a long Contractor hand.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Jo','Ren','Mia','Zoe','Dave'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 function deal(seed,steps,players=names.length){
  // The move offsets below replay deals recorded under rules 22.
  const g=table({seed,rules:22,names:names.slice(0,players)})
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
    await route.fulfill({json:{code,me,names:names.slice(0,g.g.seats.length),rev,game:1,status:'playing',snapshot:g.snapshot(me)}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   async function load(seed,n,players){
    g=deal(seed,n,players)
    me=g.q.i
    rev++
    await p.goto(new URL('online.html?step='+n+'#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
    await p.waitForSelector('#board[data-phase="'+g.q.type+'"]')
    await p.evaluate(()=>document.fonts.ready)
   }
   for(const [seed,n] of [[12,35],[3,32]]){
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
   for(const [seed,n,count,players] of [[5,120,1],[1,29,5],[21,92,5,4],[26,189,9],[36,177,6]]){
    await load(seed,n,players)
    const cards=p.locator('[data-inspect]')
    assert.equal(await cards.count(),count)
    assert.equal(await p.locator('.rivals .seat:visible').count(),0)
    const first=await cards.first().boundingBox()
    assert(first.width>=Math.min(width*.65,height*.31)&&first.x>=0&&first.y>=0)
    assert.equal(await p.locator('.inspectStep').count(),count===1?0:2)
    if(count>1){
     const previous=p.locator('.inspectStep[aria-label="Previous card"]')
     assert(await previous.isDisabled())
     // A malformed negative delta can leave only the upper stroke visible.
     assert.deepEqual(await p.locator('.inspectStep path').evaluateAll(paths=>paths.map(path=>path.getBBox().height)),[14,14])
     await hit('[aria-label="Next card"].inspectStep')
     await p.waitForFunction(()=>document.querySelector('.targetBrief span').textContent.startsWith('2 of'))
     await p.waitForTimeout(450)
     assert.equal(await p.locator('dialog[open]').count(),0)
     assert(await previous.isEnabled())
     await hit('[aria-label="Previous card"].inspectStep')
     await p.waitForTimeout(500)
    }
    assert.equal(await p.locator('dialog[open]').count(),0)
    await shot('inspect'+count+'-')
    if(players===4&&width===390){
     const client=await p.context().newCDPSession(p),y=first.y+first.height/2
     const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
     await touch('touchStart',315)
     for(let x=295;x>=75;x-=20){
      await touch('touchMove',x)
      await p.waitForTimeout(22)
     }
     await touch('touchEnd')
     await p.waitForTimeout(600)
     const position=await p.locator('.targetBrief span').innerText()
     assert(!position.startsWith('1 of'))
     assert.equal(await p.locator('dialog[open]').count(),0)
     await shot('scroll-')
     const at=parseInt(position)-1
     await hit('[data-inspect="'+at+'"] button')
     await hit('dialog[open] [data-return-card]')
     await p.waitForSelector('dialog[open]',{state:'detached'})
     assert.equal(await p.locator('.targetBrief span').innerText(),position)
    }
   }
   const select=i=>hit('[data-inspect="'+i+'"] button')
   const panel=p.locator('dialog[open] .takeoutFocus'),before=rev
   for(const i of [0,5]){
    if(i){
     await p.locator('.inspectHand').evaluate(el=>el.scrollLeft=el.scrollWidth)
     await p.waitForFunction(()=>document.querySelector('.targetBrief span').textContent.startsWith('6 of'))
    }
    await select(i)
    await panel.waitFor()
    await panel.evaluate(el=>Promise.all(el.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)))
    assert.equal(await panel.locator('#readingFace .topline span').textContent(),g.q.options[i].card.name)
    assert.equal(await panel.locator('[data-play-card]').innerText(),'Take')
    assert.equal(rev,before)
    const face=await panel.locator('#readingFace').boundingBox()
    assert(face.width>(await p.locator('[data-inspect="'+i+'"] button').boundingBox()).width)
    assert(face.y>=0&&face.y+face.height<=height)
    if(i===0){
     await hit('dialog[open] [data-return-card]')
     await p.waitForSelector('dialog[open]',{state:'detached'})
     assert.equal(rev,before)
    }
   }
   await shot('take')
   const card=g.q.options[5].id
   await hit('dialog[open] [data-play-card]')
   await p.waitForSelector('[data-phase=inspect]',{state:'detached'})
   assert.equal(g.g.hands[me].at(-1),card)
   assert.deepEqual(errors,[])
   console.log('PASS small-team targets and Contractor scrolling',width)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
