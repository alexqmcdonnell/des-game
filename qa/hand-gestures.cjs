// node qa/hand-gestures.cjs [base URL] [width height]
// Requires Playwright and Chromium. Use CDP for real touch scrolling, which
// JavaScript dispatchEvent() cannot simulate. No fixture injection.
const assert=require('node:assert/strict')
const {existsSync}=require('node:fs')
const {chromium}=require('playwright')
const [base='http://127.0.0.1:4180/',width='390',height='844']=process.argv.slice(2)

async function play(browser){
 const p=await browser.newPage({
  viewport:{width:+width,height:+height},hasTouch:true,isMobile:true,reducedMotion:'reduce'
 })
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  // With this shuffle, Costco opens a two-seat game and the rival has
  // only scoring cards. Six hand cards reach past the phone's right edge.
  const original=Math.random
  Math.random=()=>{Math.random=original;return 9046/4294967296}
  localStorage.setItem('des.tour.v1','done')
  localStorage.setItem('des.pace','Fast')
 })
 const session=await p.context().newCDPSession(p)
 const touch=(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
 const center=async el=>{
  const box=await el.boundingBox()
  return {x:box.x+box.width/2,y:box.y+box.height/2}
 }
 async function swipe(start,end){
  await touch('touchStart',start)
  for(let t=1;t<=12;t++){
   await touch('touchMove',{x:start.x+(end.x-start.x)*t/12,y:start.y+(end.y-start.y)*t/12})
   await p.waitForTimeout(17)
  }
  await touch('touchEnd')
 }
 const phase=()=>p.locator('#board').getAttribute('data-phase')
 const hand=p.locator('.hand')
 const scroll=()=>hand.evaluate(el=>el.scrollLeft)
 async function hold(card){
  await card.scrollIntoViewIfNeeded()
  const point=await center(card)
  const name=await card.locator('.topline span').textContent()
  await touch('touchStart',point)
  const reader=p.locator('.cardReader .zoom')
  await reader.waitFor({timeout:3000})
  const b=await reader.boundingBox()
  assert.equal(await reader.locator('.topline span').textContent(),name)
  assert(b.x>=0&&b.y>=0&&b.x+b.width<=width&&b.y+b.height<=height,'reader clipped')
  assert(point.x<b.x||point.x>b.x+b.width||point.y<b.y||point.y>b.y+b.height,'reader under fingertip')
  await touch('touchEnd')
  await reader.waitFor({state:'detached'})
  assert.equal(await phase(),'play','release selected a card')
  assert.equal(await p.locator('dialog[open]').count(),0,'release opened a modal')
 }
 const url=new URL(base)
 url.searchParams.set('players','2')
 await p.goto(url.href)
 await p.locator('.qsStart').waitFor()
 await p.evaluate(()=>document.fonts.ready)
 assert.equal(await p.locator('.quickStart').evaluate(el=>el.scrollTop),0)
 await p.tap('.qsStart')
 await p.locator('.touchHint').waitFor()
 await p.tap('.hand .art2')
 await p.tap('.yours [data-slot="0"] button')
 await p.waitForFunction(()=>document.querySelector('#board').dataset.phase==='play'
  &&document.querySelectorAll('.hand .playing').length===6&&!document.querySelector('.spotlight'))
 await hold(p.locator('.rivals .playing').first())
 await hand.scrollIntoViewIfNeeded()
 assert(await hand.evaluate(el=>el.scrollWidth>el.clientWidth))
 // Swipe both ways so this works even when newly drawn cards auto-scroll.
 const {x,y}=await center(hand)
 await swipe({x:x-60,y},{x:x+130,y})
 await p.waitForFunction(()=>document.querySelector('.hand').scrollLeft<2)
 assert.equal(await phase(),'play')
 await swipe({x:x+35,y},{x:24,y})
 await p.waitForFunction(()=>document.querySelector('.hand').scrollLeft>40)
 assert.equal(await phase(),'play')
 const cards=hand.locator('.playing')
 await hold(cards.last())
 // An interrupted hold and an OS-cancelled drag must both leave
 // the original hand available. An interrupted drag may keep selection.
 const point=await center(cards.last())
 await touch('touchStart',point)
 await p.locator('.cardReader').waitFor({timeout:3500})
 await touch('touchMove',{x:point.x-40,y:point.y-22})
 await touch('touchCancel')
 await p.locator('.cardReader').waitFor({state:'detached'})
 assert.equal(await phase(),'play')
 await cards.last().scrollIntoViewIfNeeded()
 const start=await center(cards.last())
 await touch('touchStart',start)
 await touch('touchMove',{x:start.x,y:start.y-52})
 await p.locator('.draggingCard').waitFor({timeout:3500})
 await touch('touchCancel')
 await p.locator('.draggingCard').waitFor({state:'detached'})
 assert.equal(await p.locator('.dragOrigin,.dragTarget').count(),0)
 if(await phase()==='place')await p.tap('#changeDes')
 assert.equal(await phase(),'play')
 await cards.last().scrollIntoViewIfNeeded()
 const before=await scroll()
 await cards.last().tap()
 assert.equal(await phase(),'place')
 assert(Math.abs(await scroll()-before)<3,'selecting a card jumped back to the first card')
 await p.tap('#changeDes')
 const first=cards.first()
 await first.scrollIntoViewIfNeeded()
 const destination=p.locator('.yours [data-slot="3"] button')
 await swipe(await center(first),await center(destination))
 await p.locator('.yours [data-slot="3"] .art0').waitFor({timeout:6000})
 assert.deepEqual(errors,[])
 console.log('PASS',width+'×'+height,'swipe, hold, release, interruptions, select, cancel and drag')
}

;(async()=>{
 const executablePath=process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{await play(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
