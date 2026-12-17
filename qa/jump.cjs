// node qa/jump.cjs [base URL] [phone width or "desktop"]
// Same deal and final move as resume.cjs, with all skipped choices taken by bots.
const assert=require('node:assert/strict')
const {existsSync}=require('node:fs')
const {chromium}=require('playwright')
const {legacyRally}=require('./resume.cjs')

async function test(browser,seed,pace){
 const width=process.argv[3]||'390',phone=width!=='desktop'
 const viewport=phone?{width:Number(width),height:width==='320'?568:844}:{width:1366,height:800}
 const p=await browser.newPage({viewport,hasTouch:phone,isMobile:phone,reducedMotion:'no-preference'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(8500)
 const url=new URL(process.argv[2]||'http://127.0.0.1:4180/')
 url.searchParams.set('players','2')
 if(seed===1835)await legacyRally(p)
 await p.addInitScript(({seed,pace})=>{
  if(sessionStorage.getItem('qa.seeded'))return
  sessionStorage.setItem('qa.seeded','1')
  if(seed!==1835){
   const original=Math.random
   Math.random=()=>{Math.random=original;return seed/4294967296}
  }
  localStorage.setItem('des.tour.v1','done')
  localStorage.setItem('des.pace',pace)
 },{seed,pace})
 const first=s=>p.locator(s).first()
 const tap=async s=>phone?first(s).tap():first(s).click()
 const phase=()=>p.locator('#board').getAttribute('data-phase')
 async function ready(expected){
  // In Step, manually dismiss the player's own public card reveal.
  await p.waitForFunction(t=>document.querySelector('.spotlight')||
   document.querySelector('#board')?.dataset.phase===t,expected)
  if(await first('.spotlight').isVisible()){
   await tap('.spotlight button')
   await first('.spotlight').waitFor({state:'detached'})
  }
  assert.equal(await phase(),expected)
  assert.equal(await p.locator('#jump').count(),Number(expected==='waiting'))
  assert.deepEqual(errors,[])
 }
 async function jump(expected,duplicate=false){
  await ready('waiting')
  const button=first('#jump')
  const [next,b]=await Promise.all([first('#step').boundingBox(),button.boundingBox()])
  assert(Math.abs(next.y-b.y)<3,'The two controls wrapped')
  assert(b.height>=32&&b.x>=0&&b.x+b.width<=viewport.width,'Button clipped')
  assert.equal(await button.innerText(),'To my move')
  const old=await button.elementHandle()
  await tap('#jump')
  if(duplicate){
   // An event queued on the old button must not resolve the new question.
   await old.evaluate(el=>el.click())
  }
  assert.equal(await phase(),expected)
  assert.equal(await p.locator('.spotlight,#jump').count(),0)
  if(expected!=='finished'){
   assert.equal(await first('#speed').inputValue(),pace)
   assert.equal(await first('#scoring').inputValue(),'end')
   assert.equal(await p.locator('[data-points],.peekMath').count(),0)
  }
  console.log('To my move →',expected)
 }
 async function play(id){
  await ready('play')
  await tap('.hand .selectable .art'+id)
  await tap('dialog[open][data-kind=read] [data-play-card]')
  await ready('place')
  await tap('.yours [data-pick] .vacant')
 }
 try{
  await p.goto(url.href)
  await tap(seed===1835?'.resumeTable':'.qsStart')
  if(seed!==1835){
   // Build through the peaceful opening. Jump must land on the next
   // decision even when Ruby uses Disney for an extra opening play.
   await play(6)
   await jump('play')
   assert.equal(await first('.roundInfo b').innerText(),'Round 2')
  }
  if(seed===59){
   await play(4) // Ruby asks for a card you don't have.
   await jump('offer')
   assert(await first('.hand .selectable').isVisible())
   console.log('PASS',pace,'Dinner choice')
   return
  }
  if(seed===7){
   // Ruby removes Captain. The public discard must still be recoverable.
   await play(14)
   await jump('play')
   await play(0)
   await ready('recover')
   assert.match(await first('.fanConfirm').innerText(),/Captain Des/)
   await tap('.fanConfirm')
   await ready('recoverTo')
   await tap('.yours [data-pick] .vacant')
   await ready('waiting')
   assert.equal(await p.locator('.yours .art14').count(),1)
   console.log('PASS',pace,'Doctor recovered Captain')
   return
  }
  await ready('rival')
  await tap('.seat button[data-choose-rival]')
  await ready('rps')
  const rock='.rallyThrows [data-action="0"]'
  await tap(rock)
  await jump('rps',true)
  assert.deepEqual(await p.locator('.winDots').evaluateAll(a=>a.map(e=>e.getAttribute('aria-label'))),['1 of 2 wins','0 of 2 wins'])
  await tap(rock)
  await ready('waiting')
  await tap('#step')
  // Ruby finishes the throw. Her regular turn must still be pending.
  await ready('waiting')
  await jump('block',true)
  const before=await first('.cue h2').innerText()
  await p.reload()
  await tap('.resumeTable')
  await ready('block')
  assert.equal(await first('.cue h2').innerText(),before)
  await tap('.yours [data-pick] .vacant')
  await tap('#modal[open] [data-action]')
  await play(6)
  await jump('play')
  await play(3)
  await ready('play')
  await tap('.options [data-action]')
  await jump('play')
  await play(13)
  await jump('play')
  await play(9)
  await ready('rival')
  await tap('.seat button[data-choose-rival]')
  await ready('request')
  await tap('#modal[open] .fanConfirm')
  await jump('finalSwap')
  await tap('#tableMenu')
  await tap('#history')
  const pages=[]
  const log=first('#modal')
  const total=await log.locator('.logPage').count()
  if(!total)pages.push(await log.innerText())
  for(let n=0;n<total;n++){
   if(n)await tap('.logOlder')
   assert.equal(await log.locator('.logNav output').textContent(),(n+1)+' / '+total)
   pages.push(await log.locator('.logPage:not([inert])').innerText())
  }
  const history=pages.join('\n')
  assert.match(history,/Pickle Des/)
  assert.match(history,/Blocked Dinner Des/i)
  assert.match(history,/inspected your hand/i)
  assert.equal((history.match(/Threw Rock/gi)??[]).length,2)
  assert.doesNotMatch(history,/save Defender|let the attack through/)
  await tap('#modal .close')
  await tap('[data-mix="1"] button')
  await tap('[data-mix="2"] button')
  await tap('#lockMix')
  await jump('finished')
  await tap('.scoreShow[open] .countSkip')
  assert.deepEqual((await p.locator('.results [data-points]').allTextContents()).map(Number.parseFloat),[17,13])
  assert.deepEqual(errors,[])
  console.log('PASS',width,'reaction, saved game, public history and final count')
 }catch(e){
  console.error(await phase(),await first('.cue').innerText().catch(()=>''),errors)
  throw e
 }finally{await p.close()}
}
;(async()=>{
 const executablePath=process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{
  await test(browser,1835,'Step')
  await test(browser,59,'Learn')
  await test(browser,7,'Normal')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
