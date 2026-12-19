// A completed room from a guest's perspective. Only the transport is mocked.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const code='ABCDEF2345',me=2
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [n,width,height] of [[6,320,568],[4,390,680],[6,844,390]]){
   const names=['Alexandria','Christophe','Wilhelmina','Anastasiya','Alessandro','Maximilian'].slice(0,n)
   const g=table({names,seed:5})
   for(let k=0;g.q&&k<400;k++)g.advance(g.q.type==='rps'&&g.q.i!==g.g.turn?1:0)
   assert(!g.q)
   const snapshot=g.snapshot(me)
   const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(10000)
   const ready=[0]
   let rev=123
   await p.route('**/api/table*',r=>{
    if(r.request().postDataJSON().action==='ready'){
     ready.push(me)
     rev++
    }
    return r.fulfill({json:{code,me,names,snapshot,rev,game:1,status:'finished',ready}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   const button=p.locator('#readyCount')
   await button.waitFor()
   await p.evaluate(()=>document.fonts.ready)
   assert.equal(await button.textContent(),'Ready')
   await p.locator('.ticker').getByText('Ready for final scoring?',{exact:true}).waitFor()
   if(width<height)assert(await button.evaluate(el=>{
    const {left,right,top,bottom}=el.getBoundingClientRect(),paper=el.closest('.personal')
    const cards=Array.from(paper.querySelectorAll('.pitch .position'),card=>card.getBoundingClientRect())
    const gap=cards[0].top-bottom,box=paper.getBoundingClientRect()
    return Math.abs(cards[0].left-left)<1&&Math.abs(cards[2].right-right)<1&&gap>=9&&gap<=20
     &&top>box.top&&cards[5].bottom<box.bottom
   }),'Ready button and team should line up and fit together')
   const seats=p.locator('.seat .seatStatus')
   const check=async()=>{
    const actual=await seats.evaluateAll(rows=>rows.map(row=>{
     const seat=row.closest('.seat'),b=seat.getBoundingClientRect(),s=row.getBoundingClientRect()
     return [seat.querySelector('.playerName').textContent,row.textContent,s.x>=b.x&&s.right<=b.right]
    }))
    assert.deepEqual(actual,snapshot.names.slice(1).map(name=>[name,ready.includes(names.indexOf(name))?'Ready':'Waiting',true]))
   }
   await check()
   const original=await button.elementHandle()
   ready.push(1)
   rev++
   await p.waitForSelector('.seat.p'+(n-1)+' .seatStatus.isReady')
   await check()
   assert(await original.evaluate(el=>el.isConnected),'A remote vote must not detach the local button')
   await button.tap()
   await p.waitForSelector('.readyWait')
   await check()
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/room-'+width+'.png'})
   assert.equal(await p.locator('.scoreShow,.matchFinal').count(),0)
   ready.push(...names.map((_,i)=>i).filter(i=>!ready.includes(i)))
   rev++
   await p.waitForSelector('.matchFinal')
   const selected=p.locator('.teamSelect[aria-pressed=true]')
   assert.equal(await selected.getAttribute('data-team'),'0')
   const tint=()=>selected.evaluate(el=>getComputedStyle(el.closest('tr')).backgroundColor)
   const initialTint=await tint()
   for(const [seat,cell] of [[1,'.score'],[2,'.swapDelta'],[0,'.teamSelect']]){
    const row=p.locator('[data-standing="'+seat+'"]')
    await row.locator(cell).tap()
    assert.equal(await selected.getAttribute('data-team'),String(seat))
    assert.equal(await tint(),initialTint)
    assert.equal(await p.locator('.lineupColumn section:not([hidden])').getAttribute('id'),'lineup-'+seat)
    assert.equal(await p.locator('dialog[open]').count(),0)
    assert.equal(await row.locator('.score').evaluate(el=>getComputedStyle(el,'::after').content),'none')
   }
   if(n===4){
    const size=()=>p.evaluate(()=>['.lineupTitle','.finalTeam','.finalSlot'].map(selector=>{
     const r=document.querySelector('.lineupColumn section:not([hidden]) '+selector).getBoundingClientRect()
     return [r.left,r.width,r.height]
    }))
    await p.evaluate(()=>document.fonts.ready)
    const initial=await size()
    const c=await p.context().newCDPSession(p)
    // Emulate the mobile address bar collapsing during scroll. 100dvh
    // grows by 118px while the small viewport stays at its original size.
    await p.evaluate(()=>window.scrollBy(0,260))
    await p.setViewportSize({width,height:height+118})
    await c.send('Emulation.setSmallViewportHeightDifferenceOverride',{difference:118})
    await p.waitForTimeout(250)
    assert.deepEqual(await size(),initial)
    assert(await p.locator('#again').evaluate(el=>Math.abs(el.getBoundingClientRect().bottom-innerHeight+16)<2))
    await p.locator('.teamSelect[aria-pressed=false]').first().tap()
    assert.deepEqual(await size(),initial)
    console.log('Stable lineup',initial)
   }
   assert.deepEqual(errors,[])
   console.log('PASS rotated votes and check-in',width)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
