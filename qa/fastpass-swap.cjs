// Six real seats, transport stubbed to catch any premature submission.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Jo','Ren','Dave','Mia','Zoe'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[320,568],[390,844],[1280,760]]){
   const game=table({seed:5,names})
   for(let n=0;n<99;n++)game.advance(game.q.type==='rps'&&game.q.i!==game.g.turn?1:0)
   const me=game.q.i,sent=[]
   const touch=width<680
   const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:width===320?'reduce':'no-preference',ignoreHTTPSErrors:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(12000)
   await p.route('**/api/table*',r=>{
    const {action,index}=r.request().postDataJSON()
    if(action==='move'){
     sent.push(index)
     for(const i of [index].flat())game.advance(i)
    }
    return r.fulfill({json:{code,names,me,game:1,status:'playing',rev:100+sent.length,snapshot:game.snapshot(me)}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href,{waitUntil:'domcontentloaded'})
   const hit=s=>p.locator(s)[touch?'tap':'click']()
   const spot=n=>'.yours [data-slot="'+n+'"] button'
   await p.waitForSelector('#startSwap')
   assert.equal(await p.innerText('.cue h2'),'FastPass')
   assert.equal(await p.innerText('#passTurn'),'Keep')
   assert.equal(await p.locator('.hand .selectable').count(),0)
   assert.equal(await p.locator('.personal > .options button').count(),0)
   const prior=game.g.hands[me].slice()
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/swap'+width+'.jpg'})
   await hit('#startSwap')
   await hit(spot(0))
   await hit(spot(5))
   assert.equal(await p.innerText('#lockMix'),'Confirm swap')
   await hit('#undoMix')
   assert.deepEqual(sent,[])
   const keep=width===320
   const choice=game.q.options.findIndex(o=>keep?o.pass:o.a===0&&o.b===5)
   if(keep)await hit('#passTurn')
   else{
    await hit('#startSwap')
    await hit(spot(0))
    await hit(spot(5))
    await hit('#lockMix')
   }
   await p.waitForSelector('.optimizing',{state:'detached'})
   assert.deepEqual(sent,[choice])
   assert.deepEqual(game.g.hands[me].slice(0,-1),prior)
   assert.equal(game.g.rows[me][keep?5:0],3)
   assert.deepEqual(errors,[])
   console.log('PASS sixth Disney',width,keep?'keep':'swap')
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
