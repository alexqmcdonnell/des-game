// Run against a local site on port 4180. Drive the real six-seat engine to a Chef choice.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const names=['Alex','Jo','Ren','Dave','Mia','Zoe'],code='ABCDEF2345'
 let state
 for(let seed=1;seed<80&&!state;seed++){
  // Replay the last ruleset that allowed a stack during Final Optimization.
  const g=table({seed,names,peaceful:true,rules:25})
  for(let rev=8;rev<290&&g.q;rev++){
   const {i,type}=g.q
   if(type==='finalSwap'&&g.q.options.some(o=>o.stack)){
    state={code,game:1,rev,names,me:i,status:'playing',snapshot:g.snapshot(i)};break
   }
   g.advance(type==='rps'&&g.snapshot(i).v.turn!==0?1:0)
  }
 }
 assert(state)
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[390,844],[320,568],[1280,820]]){
   const errors=[]
   const p=await browser.newPage({viewport:{width,height},isMobile:width<680,hasTouch:width<680})
   p.setDefaultTimeout(15000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/api/table*',r=>r.fulfill({json:state}))
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   await p.waitForSelector('#board[data-phase=finalSwap]')
   const opts=state.snapshot.v.question.options
   const stack=opts.find(o=>o.stack)
   await p.click('.hand [data-hand="'+stack.hand+'"]')
   for(const o of [stack,opts.find(o=>o.hand===stack.hand&&!o.stack)]){
    await p.click('.yours [data-slot="'+o.slot+'"] button')
    if(width<680)assert(await p.locator('#lockMix,#undoMix').evaluateAll(btns=>btns.length===2&&btns.every(b=>b.offsetHeight>=44)))
    assert.equal(await p.locator('#lockMix').innerText(),o.stack?'Add to stack':'Replace')
    assert.equal(await p.locator('#lockMix').getAttribute('data-action'),String(opts.indexOf(o)))
    assert.equal(await p.locator('.finalPreview').count(),1)
    assert.equal(await p.locator('dialog[open]').count(),0)
    assert.ok(await p.locator('.finalPreview').evaluate(el=>el.closest('[data-pick]').querySelector('button').ariaPressed==='true'))
   }
   await p.click('#undoMix')
   assert.equal(await p.locator('.finalPreview').count(),0)
   await p.click('.yours [data-slot="'+stack.slot+'"] button')
   await p.click('.hand [data-hand="'+stack.hand+'"]')
   assert.equal(await p.locator('#lockMix').getAttribute('data-action'),String(opts.indexOf(stack)))
   assert.deepEqual(errors,[])
   console.log('PASS stack, replacement, cancel, teammate-first',width,height)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
