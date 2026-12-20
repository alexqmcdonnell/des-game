// node qa/hand-gestures.cjs [base URL] [width height]
// Use CDP touch input without Playwright auto-scrolling offscreen elements.
// Real Costco draws exercise both compact and two-row hands.
const assert=require('node:assert/strict')
const {existsSync}=require('node:fs')
const {chromium}=require('playwright')
const [base='http://127.0.0.1:4180/',width='390',height='844']=process.argv.slice(2)

async function play(browser){
 const p=await browser.newPage({
  viewport:{width:+width,height:+height},hasTouch:true,isMobile:true,reducedMotion:'reduce'
 })
 p.setDefaultTimeout(8500)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  const original=Math.random
  Math.random=()=>{Math.random=original;return 13221/4294967296}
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
 const cards=hand.locator('.playing')
 async function fitted(size){
  if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/hand'+width+'-'+size+'.jpg'})
  const state=await hand.evaluate(el=>{
   const items=[...el.querySelectorAll('.playing')]
   const misses=[]
   items.forEach((card,i)=>{
    const r=card.getBoundingClientRect()
    const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    if(!card.contains(hit)||r.left< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1)
     misses.push({i,x:r.x,y:r.y,right:r.right,bottom:r.bottom})
   })
   return {size:items.length,misses,scrollLeft:el.scrollLeft,scrollTop:el.scrollTop,
    pageX:scrollX,pageY:scrollY}
  })
  assert.deepEqual(state,{size,misses:[],scrollLeft:0,scrollTop:0,pageX:0,pageY:0},'Hand must fit and accept taps: '+JSON.stringify(state))
 }
 async function tap(el){
  const {x,y}=await center(el)
  await p.touchscreen.tap(x,y)
 }
 const reader=p.locator('dialog[open][data-kind=read]')
 async function focusCard(el){
  await tap(el)
  await reader.waitFor()
  assert.equal(await phase(),'play','Previewing a card should not select a spot')
  assert.equal(await reader.locator('[data-play-card]').innerText(),'Play')
 }
 async function confirmPlacement(){
  // Let the post-drop layout settle before measuring the touch coordinates.
  await p.waitForTimeout(550)
  await tap(p.locator('.commitMove'))
 }
 async function bulk(slot,size){
  await focusCard(hand.locator('.art2').first())
  assert.equal(await reader.locator('.art2').count(),1)
  const target=p.locator('.yours [data-slot="'+slot+'"] button')
  if(slot===0){
   await swipe(await center(reader.locator('.zoom')),await center(target))
   await reader.waitFor({state:'hidden'})
   await p.locator('.finalPreview .art2').waitFor()
   assert.equal(await p.locator('.desDragGhost,.dragOrigin,.dragTarget').count(),0)
  }else{
   await tap(reader.locator('[data-play-card]'))
   await p.waitForSelector('#board[data-phase=place]')
   await tap(target)
  }
  await confirmPlacement()
  await p.waitForFunction(()=>['play','endTurn','waiting'].includes(document.querySelector('#board').dataset.phase))
  if(await phase()==='endTurn')await tap(p.locator('#passTurn'))
  await p.waitForFunction(size=>document.querySelector('#board').dataset.phase==='play'
   &&document.querySelectorAll('.hand .playing').length===size&&!document.querySelector('.spotlight'),size)
  if(size===8)await p.tap(".attackIntro button")
  await fitted(size)
 }
 async function hold(card){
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
 await p.tap('.aiDone')
 await p.waitForSelector('#board[data-phase=play] .hand .selectable')
 await fitted(4)
 await focusCard(hand.locator('.art2').first())
 await tap(reader.locator('[data-return-card]'))
 await reader.waitFor({state:'hidden'})
 assert.equal(await phase(),'play')
 assert.equal(await p.locator('.yours .playing,.hand .held').count(),0)
 await fitted(4)
 await bulk(0,6)
 await hold(p.locator('.rivals .playing').first())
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
 const start=await center(cards.last())
 await touch('touchStart',start)
 await touch('touchMove',{x:start.x,y:start.y-52})
 await p.locator('.draggingCard').waitFor({timeout:3500})
 await touch('touchCancel')
 await p.locator('.draggingCard').waitFor({state:'detached'})
 assert.equal(await p.locator('.dragOrigin,.dragTarget').count(),0)
 if(await phase()==='place')await tap(p.locator('#changeDes'))
 assert.equal(await phase(),'play')
 await focusCard(cards.last())
 assert.equal(await reader.locator('.art2').count(),1)
 await tap(reader.locator('[data-play-card]'))
 await p.waitForSelector('#board[data-phase=place]')
 assert.equal(await phase(),'place')
 assert.equal(await hand.locator('.held .art2').count(),1)
 await fitted(6)
 await tap(p.locator('#changeDes'))
 await bulk(1,8)
 await bulk(2,10)
 await hold(cards.last())
 const destination=p.locator('.yours [data-slot="3"] button')
 await swipe(await center(cards.last()),await center(destination))
 await confirmPlacement()
 // Rival selection shifts focus to the other seat. The committed card
 // must be in its slot, even while the player's zone is out of view.
 await p.locator('#board[data-phase=rival] .yours [data-slot="3"] .art7').waitFor({state:'attached',timeout:10000})
 await p.locator('.spotlight,.directPlay,.landingEdge').first().waitFor({state:'detached'})
 await tap(p.locator('.seat button[data-choose-rival]').first())
 await p.waitForSelector('#board[data-phase=inspect]')
 assert(await p.locator('.yours [data-slot="3"] .art7').isVisible())
 assert.deepEqual(errors,[])
 console.log('PASS',width+'×'+height,'4/6/8/10 cards fit, hold, preview, cancel, play, drag from preview or hand and choose rival')
}

;(async()=>{
 const executablePath=process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{await play(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
