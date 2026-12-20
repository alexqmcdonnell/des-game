// Replay real choices in a single six-seat deal. Only the wire is stubbed.
// Normal motion should hold the lost card at the victim's slot before it goes.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Mia','Tom','Moe','Sam','Max'],code='ABCDEF2345'
const url=new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href

function fixture(table,steps,c){
 const game=table({seed:1,names})
 for(let k=0;k<steps;k++){
  const {q,g}=game
  game.advance(q.type==='rps'&&q.i!==g.turn?1:q.type==='guess'?g.hands[q.target].length:0)
 }
 assert.equal(game.q.c,c)
 const before=game.g.seats.map(i=>game.snapshot(i))
 const length=game.g.log.length
 game.advance(0)
 const event=game.g.log.slice(0,game.g.log.length-length).find(e=>e.target!=null&&e.slot!=null)
 assert(event)
 return {before,game,event}
}

async function check(browser,table,steps,c,width,height,mode='victim'){
 const {before,game,event}=fixture(table,steps,c)
 const me=mode==='spectator'?3:event.target
 const seat=(event.target-me+names.length)%names.length
 const slot='.formation[data-owner="'+seat+'"] [data-slot="'+event.slot+'"] '
 const card=before[me].v.players[seat].slots[event.slot]
 const after=game.snapshot(me)
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,
  reducedMotion:mode==='reduce'?'reduce':'no-preference'})
 page.setDefaultTimeout(9000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 try{
  let advance=false
  await page.route('**/api/table*',r=>r.fulfill({json:{code,me,game:1,names,status:'playing',
   rev:steps+1+Number(advance),snapshot:advance?after:before[me]}}))
  await page.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
  await page.goto(url)
  await page.waitForSelector(slot+'.art'+card.id)
  await page.evaluate(()=>document.fonts.ready)
  const start=await page.locator(slot+'.playing').boundingBox()
  await page.evaluate(()=>{
   window.losses=[]
   new MutationObserver(changes=>{
    for(const {addedNodes} of changes)for(const el of addedNodes){
     if(el.matches?.('.directPlay.localLoss'))losses.push(+el.dataset.travel)
    }
   }).observe(document.body,{childList:true})
  })
  advance=true
  if(mode==='victim'){
   const loss=page.locator('.directPlay.localLoss .zoom:first-child')
   await loss.waitFor()
   const lift=await loss.evaluate(el=>{
    const flight=el.getAnimations().find(a=>a.effect.getTiming().duration>=900)
    if(!flight)return null
    // Sample the held pose deterministically even on slow CI machines.
    flight.currentTime=flight.effect.getTiming().duration*.34
    const b=el.getBoundingClientRect()
    return {name:el.querySelector('.topline span').textContent.trim(),x:b.x,y:b.y,w:b.width,h:b.height}
   })
   assert(lift,'missing extended departure')
   assert.equal(lift.name,card.name)
   assert(lift.w>start.width&&lift.y<start.y,'lost card should lift before leaving')
   assert(Math.abs(lift.x+lift.w/2-start.x-start.width/2)<start.width/2,'lost card moved too soon')
  }
  await page.waitForSelector(slot+(event.gift!=null?'.art'+event.gift:'.vacant'))
  const receiver=(event.i-me+names.length)%names.length
  if(receiver&&(event.trade||event.delta>0)){
   const panel=page.locator('.seat.p'+receiver)
   assert.equal(await panel.locator(':scope > .motionNote').first().textContent({timeout:1800}),'+1')
  }
  assert.equal(await page.locator('.seat .profile h3').evaluateAll(names=>names.some(el=>
   el.getAnimations().some(a=>a.effect.getKeyframes().some(k=>k.boxShadow||k.backgroundColor)))),false)
  await page.locator('.directPlay').waitFor({state:'detached'})
  const losses=await page.evaluate(()=>losses)
  assert.equal(losses.length,mode==='victim'?1:0)
  if(losses.length)assert(losses[0]>=900)
  assert.deepEqual(errors,[])
  console.log('PASS',width,mode,card.name,event.msg,losses)
 }finally{await page.close()}
}

;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  // Investor, Pickle, DJ and Bartender. Also check instant reduced motion
  // and an uninvolved observer, who should never get the personal cue.
  for(const args of [[72,12,390,844],[90,8,320,568],[46,1,390,844],[52,11,375,667],
   [72,12,390,844,'reduce'],[46,1,390,844,'spectator']])await check(browser,table,...args)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
