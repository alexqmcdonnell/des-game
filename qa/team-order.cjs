// Compare the same seats before and during a choice. Exercise the whole-team,
// individual card and private hand views with real room snapshots.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  let room
  await page.route('**/api/table*',r=>r.fulfill({json:room}))
  await page.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
  const sizes=[[320,568],[375,667],[390,844],[460,710],[844,390],[1280,720]]
  for(const count of [6,4,5]){
   const names=['Alex','Mia','Tom','Max','Lisa','Beth'].slice(0,count)
   const g=table({names,seed:1})
   const phases=new Set(count===4?['play','rival7','inspect7','rival8','target8','target1','target11','rival16']:['play','target1'])
   const positions=new Map()
   for(let rev=1;g.q&&phases.size;rev++){
    const {i:me,c,type}=g.q
    const key=type==='play'?type:type+c
    if(phases.delete(key)){
     room={code,game:1,names,rev,me,status:'playing',snapshot:g.snapshot(me)}
     await page.goto(new URL('online.html?seats='+count+'&step='+rev+'#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
     await page.waitForSelector('#board[data-phase="'+type+'"]')
     await page.evaluate(()=>document.fonts.ready)
     for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      const seats=await page.locator('.rivals .seat').evaluateAll(els=>els.map(el=>({
       left:el.offsetLeft,width:el.offsetWidth,row:el.offsetTop===els[0].offsetTop?1:2
      })))
      const context=count+' players, '+key+' at '+width
      assert.equal(seats.length,count-1,context)
      if(type==='play')positions.set(width,seats)
      else assert.deepEqual(seats,positions.get(width),context)
      if(count===4)assert(seats.every(s=>s.row===1),context)
      if(type==='target')assert(await page.locator('.seat [data-pick] button').evaluateAll(els=>els.length&&els.every(el=>{
       const b=el.getBoundingClientRect()
       return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')===el
      })),context+' unreachable target')
      if(type==='target'&&width===320){
       const target=page.locator('.seat:has([data-pick])').first()
       const slot=await target.locator('[data-pick]').first().getAttribute('data-slot')
       await target.locator('.rivalName').tap()
       const enlarged=page.locator('[data-rv-slot="'+slot+'"]')
       assert((await enlarged.boundingBox()).width>=44,context+' enlarged slot too narrow')
       await enlarged.tap()
       assert(await page.locator('.rvChoice').isEnabled())
       await page.keyboard.press('Escape')
       await page.waitForSelector('dialog[open]',{state:'hidden'})
      }
      if(process.env.ARTIFACTS&&width<=390)await page.screenshot({path:process.env.ARTIFACTS+'/'+count+key+width+'.jpg'})
     }
     console.log(count,key)
    }
    g.advance(type==='rps'&&me!==g.g.turn?1:type==='guess'?g.g.hands[g.q.target].length:0)
   }
   assert.equal(phases.size,0,[...phases].join())
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
