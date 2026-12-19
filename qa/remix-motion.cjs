// Seed 4 reaches an unblocked DJ swap on turn 3. Exercise the real game at Normal speed.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
async function run(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},isMobile:width<700,hasTouch:width<700,reducedMotion:'no-preference'})
 page.setDefaultTimeout(14000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{
  const original=Math.random
  Math.random=()=>{Math.random=original;return 4/4294967296}
  localStorage.setItem('des.tour.v1','done')
  localStorage.setItem('des.pace','Normal')
 })
 const hit=s=>page.locator(s).first()[width<700?'tap':'click']()
 const capture=async label=>{
  if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/dj'+width+'-'+label+'.jpg'})
 }
 try{
  await page.goto((process.argv[2]||'http://127.0.0.1:4180/')+'index.html?players=2')
  await hit('.qsStart')
  await hit('.aiDone')
  for(const [slot,id] of [18,5,1].entries()){
   await page.waitForSelector('#board[data-phase=play] .hand .selectable')
   await page.waitForSelector('.spotlight,.directPlay',{state:'detached'})
   if(id===1)await hit('.attackIntro[open] button')
   await hit('.hand .playing:has(.art'+id+')')
   await hit('dialog[open] [data-play-card]')
   await hit('.yours [data-slot="'+slot+'"] button')
  }
  await page.waitForSelector('#lockMix')
  await page.waitForSelector('.spotlight,.directPlay',{state:'detached'})
  assert.equal(await page.locator('#lockMix').innerText(),'Confirm')
  assert.equal(await page.locator('.cue>span:visible').count(),0)
  await capture('rearrange')
  async function chooseTeam(){
   assert.equal(await page.locator('.targetBrief b').innerText(),'Choose who to take from.')
   await hit('[data-focus-rival]')
   assert.equal(await page.locator('.seat:visible').count(),1)
   assert.equal(await page.locator('.targetBrief b').innerText(),'Choose a card to take')
  }
  await hit('#lockMix')
  const target='#board[data-phase=target] .seat [data-pick] .playing:has(.art17)'
  const give='#board[data-phase=tradeOut] .hand .selectable:has(.art5)'
  await page.waitForSelector(target)
  assert(await page.locator('[data-skip]').isVisible())
  assert.equal(await page.locator('.swapAttack').count(),0)
  await capture('choose-rival')
  await chooseTeam()
  const slot=await page.locator('.cardTarget [data-pick]:has(.art17)').first().getAttribute('data-slot')
  await hit(target)
  await page.waitForSelector(give)
  assert.equal(await page.locator('.seat .lifted .art17').count(),1)
  assert.equal(await page.locator('[data-skip]').count(),0)
  await capture('choose-hand')
  // Reconsider a staged swap. Both cards must stay in their original hands
  // and teams until the attack is confirmed.
  await hit(give)
  await page.waitForSelector('.swapAttack:enabled')
  assert.equal(await page.locator(give).first().getAttribute('aria-pressed'),'true')
  await hit('#changeTarget')
  await page.waitForSelector(target)
  assert.equal(await page.locator('.swapAttack,.seat .lifted').count(),0)
  await chooseTeam()
  await hit(target)
  await hit(give)
  await page.waitForSelector('.swapAttack:enabled')
  assert.equal(await page.locator('dialog[open]').count(),0)
  assert.equal(await page.locator('.seat .lifted .art17').count(),1)
  assert.equal(await page.locator('.swapAttack').innerText(),'Confirm')
  await capture('ready')
  await page.evaluate(()=>{
   window.swaps=[]
   new MutationObserver(list=>{
    for(const {addedNodes} of list)for(const el of addedNodes)if(el.matches?.('.directPlay,.spotlight'))
     swaps.push([el.className,...[...el.querySelectorAll('.zoom .topline span')].map(e=>e.textContent.trim())])
   }).observe(document.body,{childList:true})
  })
  await hit('.swapAttack')
  await page.waitForSelector('.directPlay .zoom:nth-child(2)',{timeout:1600})
  await capture('flight')
  await page.waitForSelector('.directPlay',{state:'detached'})
  await capture('landed')
  const swaps=await page.evaluate(()=>swaps)
  console.log(width,swaps,errors)
  assert.match(swaps[0][0],/directPlay/)
  assert.deepEqual(swaps[0].slice(1),['Concert Des','Security Des'])
  assert.equal(await page.locator('.hand [data-hand="0"] .art17').count(),1)
  assert.equal(await page.locator('.seat [data-slot="'+slot+'"] .art5').count(),1)
  assert.deepEqual(errors,[])
  console.log('PASS',width,'DJ inline attack, two-card flight, hand and team outcomes')
 }catch(e){
  console.log(width,errors,(await page.locator('body').innerText()).slice(-540),await page.evaluate(()=>window.swaps))
  await capture('error')
  throw e
 }finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const results=await Promise.allSettled([run(browser,390,844),run(browser,1280,800)])
  for(const r of results)if(r.status==='rejected')throw r.reason
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
