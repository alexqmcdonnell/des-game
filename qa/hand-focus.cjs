// node qa/hand-focus.cjs — real browser gestures, local game files, no server.
const assert=require('node:assert/strict')
const path=require('node:path')
const {existsSync}=require('node:fs')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'..')
const site='https://offline.invalid/'

async function test(browser,touch){
 const viewport=touch?{width:390,height:844}:{width:1366,height:800}
 const page=await browser.newPage({viewport,offline:true,hasTouch:touch,isMobile:touch,
  reducedMotion:touch?'reduce':'no-preference'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(4500)
 await page.route(site+'**',r=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(r.request().url()).pathname))
  if(!file.startsWith(root+path.sep))return r.abort()
  return r.fulfill({path:file,contentType:file.endsWith('.mjs')?'text/javascript':undefined})
 })
 await page.addInitScript(()=>{
  localStorage.setItem('des.tour.v1','done')
  localStorage.setItem('des.pace','Step');localStorage.setItem('des.qa','1')
 })
 const find=s=>page.locator(s)
 const reader=find('dialog#modal[open][data-kind=read]')
 const face=reader.locator('.zoom')
 const play=reader.locator('[data-play-card]')
 const back=reader.locator('[data-return-card]')
 const jockey=find('.hand .playing:has(.art6)')
 const guard=find('.hand .playing:has(.art5)')
 const tap=el=>touch?el.tap():el.click()
 const ready=async()=>{
  await reader.waitFor({state:'hidden'})
  await find('#board[data-phase=play] .hand .selectable').first().waitFor()
  assert.equal(await find('.readingSource,.yours .playing,.hand .held').count(),0)
 }
 async function open(){
  await tap(jockey)
  await face.waitFor()
  assert.equal(await face.locator('.topline span').textContent(),'Jockey Des')
  assert(await play.isVisible()&&await back.isVisible(),'Missing Play or return control')
  assert.equal(await find('#board').getAttribute('data-phase'),'play','Inspection committed selection')
  assert.equal(await find('.preview').count(),0,'Duplicate hover preview')
 }
 try{
  await page.goto(site+'index.html?players=2')
  await tap(find('.qsStart'))
  // Seed the actual deal after opening the menu, which can also draw randomness.
  await page.evaluate(()=>{
   const random=Math.random
   Math.random=()=>{Math.random=random;return 60/4294967296}
  })
  await tap(find('.aiDone'))
  await ready()
  await page.evaluate(()=>document.fonts.ready)
  // Enter still selects a card immediately, bypassing the pointer reader.
  if(!touch){
   await jockey.press('Enter')
   await find('#board[data-phase=place] .held .art6').waitFor()
   assert.equal(await reader.count(),0)
   await page.keyboard.press('Escape')
   await ready()
  }
  await tap(guard)
  await face.locator('.art5').waitFor()
  // Defender can also be played normally, but tapping the face never commits.
  assert(await play.isVisible())
  await tap(face)
  assert(await back.isVisible())
  await tap(back)
  await ready()
  await open()
  await tap(back)
  await ready()
  await open()
  if(touch)await page.touchscreen.tap(5,5)
  else await page.mouse.click(5,5)
  await ready()
  await open()
  await tap(play)
  await find('#board[data-phase=place] .held .art6').waitFor()
  assert.equal(await reader.count(),0)
  await tap(find('#changeDes'))
  await ready()
  await open()
  // Drag from the full-size face. Stay below threshold first, then cross
  // it without releasing and find the destination on the reflowed board.
  const session=await page.context().newCDPSession(page)
  const point=async el=>{
   const b=await el.boundingBox()
   return {x:Math.round(b.x+b.width/2),y:Math.round(b.y+b.height/2)}
  }
  const send=(type,pos)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pos?[pos]:[]})
  const move=pos=>touch?send('touchMove',pos):page.mouse.move(pos.x,pos.y)
  await face.evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)))
  const start=await point(face)
  if(touch)await send('touchStart',start)
  else{await move(start);await page.mouse.down()}
  await move({...start,x:start.x+6})
  assert(await reader.isVisible(),'Small pointer jitter started a drag')
  await move({...start,x:start.x+14})
  await find('#board.draggingCard[data-phase=place]').waitFor()
  assert.equal(await reader.count(),0,'Drag left the reader open')
  const slot=find('.yours [data-slot="0"]')
  await move(await point(slot))
  await find('.yours [data-slot="0"].dragTarget').waitFor()
  if(touch)await send('touchEnd')
  else await page.mouse.up()
  await tap(find('.commitMove'))
  // Step mode pauses the placement reveal before accepting the next move.
  await tap(find('.spotlight button'))
  await slot.locator('.art6').waitFor()
  assert.equal(await find('.yours .playing').count(),1)
  assert.equal(await jockey.count(),0)
  assert.equal(await find('.dragOrigin,.dragTarget,.readingSource,.draggingCard').count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS',touch?'touch':'desktop','read, return, outside tap, Play and drop from focus')
 }catch(e){
  console.error({touch,errors,phase:await find('#board').getAttribute('data-phase'),
   hand:await find('.hand .topline span').allTextContents()})
  throw e
 }finally{await page.close()}
}

;(async()=>{
 const executablePath=process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{for(const touch of [false,true])await test(browser,touch)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
