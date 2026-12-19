// A public play can change two hands in one engine step. Follow the cards
// through the actual table, including the pause between the play and landing.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=process.argv[2]||'http://127.0.0.1:4180/'

async function play(browser,width,players,reduce){
 const touch=width<700
 const p=await browser.newPage({viewport:{width,height:844},isMobile:touch,hasTouch:touch,
  reducedMotion:reduce?'reduce':'no-preference',ignoreHTTPSErrors:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(10000)
 const hit=s=>p.locator(s)[touch?'tap':'click']()
 const reveal=async()=>{
  const button=p.locator('.spotlight button')
  await button.waitFor()
  await hit('.spotlight button')
  await button.waitFor({state:'detached'})
 }
 const ruby=p.locator('.p1 .hiddenCards')
 const assertShut=async()=>{
  assert.deepEqual(await p.locator('.seat .hiddenCards').evaluateAll(els=>
   els.map(el=>[el.children.length,el.getAttribute('aria-label'),el.getAttribute('aria-hidden')])),
   Array(players-1).fill([0,null,'true']))
 }
 const count=async n=>{
  assert.equal(await ruby.locator('i').count(),n)
  assert.equal(await ruby.getAttribute('aria-label'),'Ruby holds '+n+' cards')
  if(reduce)assert.equal(await ruby.evaluate(el=>el.getAnimations({subtree:true}).length),0)
  await p.waitForFunction(n=>{
   const fan=document.querySelector('.p1 .hiddenCards')
   const header=fan.closest('.profile')
   const row=header.getBoundingClientRect()
   const name=header.querySelector('h3').getBoundingClientRect()
   if(!fan.firstElementChild||!getComputedStyle(fan.firstElementChild).backgroundImage.includes('team-back.svg'))return false
   const team=fan.closest('.seat').querySelector('.formation').getBoundingClientRect()
   const backs=[...fan.children].map(b=>b.getBoundingClientRect())
   return backs.length===n&&backs.every((b,k)=>b.width>0&&b.left>=name.right&&b.right<=row.right&&
    b.top>=row.top&&b.bottom<=Math.min(row.bottom,team.top)&&(!k||b.left-backs[k-1].left>5))
  },n)
 }
 try{
  await p.addInitScript(seed=>{
   const orig=Math.random
   Math.random=()=>{Math.random=orig;return seed/4294967296}
   localStorage.setItem('des.tour.v1','done')
   localStorage.setItem('des.pace','Step');localStorage.setItem('des.qa','1')
  },players===2?5371:96)
  const url=new URL(base)
  url.searchParams.set('players',players)
  await p.goto(url.href)
  await hit('.qsStart')
  await hit('.aiDone')
  // Closing the welcome dialog queues the initial render. Wait for the
  // seats before asserting that the first deal keeps rival hands closed.
  await ruby.waitFor({state:'attached'})
  await assertShut()
  await hit('.hand .art13')
  await hit('dialog[open][data-kind=read] [data-play-card]')
  await hit('.yours [data-slot="0"] button')
  await hit('.commitMove')
  await reveal()
  await count(4)
  await hit('#step')
  await count(4)
  await hit('#step')
  await reveal()
  await count(5)
  assert.equal(await p.locator('.p1 .formation .art2').count(),1)
  if(!reduce)assert(await ruby.evaluate(el=>el.getAnimations({subtree:true}).some(a=>a.effect.getTiming().delay>=1000)))
  if(players===6){
   assert.equal(await p.locator('.p2 .hiddenCards i').count(),4)
   assert.equal(await p.locator('.p3 .hiddenCards i').count(),0)
   await hit('#jump')
  }else{
   await p.waitForSelector('.p1 .hiddenCards.spread',{state:'detached',timeout:3400})
   await assertShut()
   // Hiker on the second peaceful turn. Investor goes live in round 3.
   await hit('.hand .art15')
   await hit('dialog[open][data-kind=read] [data-play-card]')
   await hit('.yours [data-slot="1"] button')
   await hit('.commitMove')
   await reveal()
   await count(6)
   await hit('#step')
   await hit('#step')
   await reveal()
   await count(5)
   await hit('.hand .art12')
   await hit('dialog[open][data-kind=read] [data-play-card]')
   await hit('.yours [data-slot="2"] button')
   await hit('.commitMove')
   await reveal()
   await p.waitForSelector('#guessForm')
   await assertShut()
   const guess=p.locator('#guessForm input')
   assert.equal(await guess.inputValue(),'3')
   for(const n of [4,3,4,5]){
    const up=n>Number(await guess.inputValue())
    await hit('#guessForm [data-adjust="'+(up?1:-1)+'"]')
    assert.equal(await guess.inputValue(),String(n))
   }
   await hit('#guessForm button[type=submit]')
   // A hit opens the rival team at full size and hides the personal table.
   // Check the public result in the same log a player can still open.
   await p.waitForSelector('[data-phase=target] .seat [data-pick]')
   await hit('#tableMenu')
   await hit('#history')
   const slip=p.locator('#modal .logPage:not([inert]) .auditSlip').first()
   await slip.waitFor()
   assert.match(await slip.innerText(),/Due Diligence 1\/1/)
  }
  assert.deepEqual(errors,[])
  console.log('PASS',width,players,'seats',reduce?'reduced motion':'animated')
 }finally{await p.close()}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const args of [[390,2,false],[1280,2,true],[390,6,true],[1024,6,false]])await play(browser,...args)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
