// node qa/keyboard.cjs [base URL]
// Uses Chromium and Playwright. All navigation is via real keypresses.
// Never move focus via JS or choose a game action through an app hook.
const assert=require('node:assert/strict')
const {existsSync}=require('node:fs')
const {chromium}=require('playwright')

async function test(browser){
 const p=await browser.newPage({viewport:{width:1366,height:800},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6000)
 await p.addInitScript(()=>{
  // Dining, Disney, Jockey, Jockey. FastPass lets us test a second placement
  // and its score without any intervening bot move.
  const original=Math.random
  Math.random=()=>{Math.random=original;return 1191/4294967296}
  localStorage.setItem('des.tour.v1','done')
  localStorage.setItem('des.pace','Step');localStorage.setItem('des.qa','1')
 })
 const url=new URL(process.argv[2]||'http://127.0.0.1:4180/')
 url.searchParams.set('players','2')
 url.searchParams.set('scores','live')
 await p.goto(url.href)
 const press=k=>p.keyboard.press(k)
 const active=s=>p.waitForFunction(selector=>document.activeElement.matches(selector),s)
 const move=async(k,s)=>{await press(k);await active(s)}
 const tabTo=async(s,back=false)=>{
  for(let i=0;i<30;i++){
   if(await p.evaluate(selector=>document.activeElement.matches(selector),s))return
   await press(back?'Shift+Tab':'Tab')
  }
  assert.fail('Unreachable using Tab: '+s)
 }
 const spot=i=>'.yours [data-slot="'+i+'"] button'
 const hand=i=>'.hand [data-hand="'+i+'"]'
 try{
  await p.locator('.qsStart').waitFor()
  await tabTo('.qsStart')
  await press('Enter')
  await p.locator('.aiDone').waitFor()
  await tabTo('.aiDone')
  await move('Enter',hand(0))
  await move('ArrowRight',hand(1))
  await move('Enter',spot(0))
  await move('ArrowRight',spot(1))
  await move('ArrowDown',spot(4))
  await move('ArrowLeft',spot(3))
  await move('ArrowUp',spot(0))
  await move('Escape',hand(0))
  assert.equal(await p.locator('.yours .playing').count(),0)
  await move('2',spot(0))
  await move('Enter','.stagedCard')
  await tabTo('.commitMove',true)
  await move('Enter','.spot')
  await move('Enter',hand(0))
  await move('3',spot(1))
  await move('Enter','.stagedCard')
  await tabTo('.commitMove',true)
  await move('Enter','.spot')
  await move('Enter','#step')
  const label=()=>p.locator(spot(1)).getAttribute('aria-label')
  assert.match(await label(),/Your team, top center.*Jockey Des.*1 printed stars/)
  assert.doesNotMatch(await label(),/1 stars?\./)
  await tabTo('#tableMenu',true)
  await press('Enter')
  await p.locator('#speed').waitFor()
  assert.equal(await p.locator('#scoring').count(),0)
  await tabTo('#speed')
  await move('Escape','#tableMenu')
  await p.locator('#tableSettings').waitFor({state:'hidden'})
  assert.doesNotMatch(await label(),/1 stars?\./)
  await tabTo(spot(0))
  await move('ArrowRight',spot(1))
  await move('Enter','#modal .close')
  assert.equal(await p.locator('#modal').getAttribute('aria-label'),'Jockey Des')
  await move('Escape',spot(1))
  await tabTo('.rivalName',true)
  await move('Enter','#modal .close')
  assert.match(await p.locator('#modal').getAttribute('aria-label'),/Ruby.*team/)
  await move('Escape','.rivalName')
  await tabTo('#step')
  await press('Enter')
  await p.waitForFunction(()=>!!document.querySelector('.spotlight')||document.activeElement.id==='step')
  assert.deepEqual(errors,[])
  console.log('PASS keyboard navigation, Step, score privacy, card and rival dialogs')
 }catch(e){
  console.error(await p.evaluate(()=>[document.querySelector('#board').dataset.phase,document.activeElement.outerHTML.slice(0,240)]),errors)
  throw e
 }
}
;(async()=>{
 const executablePath=process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
