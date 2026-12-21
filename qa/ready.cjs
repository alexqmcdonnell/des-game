// Resume a real game on the last human decision. The browser plays the
// final move, checks in and reaches the results without any engine hooks.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

async function checkpoint(players,tie){
 const game=await import('../lineup.mjs')
 const {newGame}=await import('../checkpoint.mjs')
 const storage=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key)
 }})
 const table=newGame(game,{seed:tie?157:players===6?1:123,players})
 while(table.q&&(table.q.i!==0||table.q.type!=='finalSwap'))table.advance(table.pending??0)
 assert.equal(table.q?.finalIndex,players-1)
 assert.equal(storage.size,1)
 return [...storage]
}

async function run(browser,players,width,height,first,reduce,tie=false){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,ignoreHTTPSErrors:true,
  reducedMotion:reduce?'reduce':'no-preference'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const capture=async step=>{
  if(process.env.ARTIFACTS&&step==='results')await page.waitForTimeout(900)
  if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/ready-'+players+'-'+width+'-'+step+'.png'})
 }
 page.setDefaultTimeout(15000)
 try{
  await page.addInitScript(data=>{
   for(const [key,value] of data)localStorage.setItem(key,value)
   localStorage.setItem('des.tour.v1','done')
   localStorage.setItem('des.pace','Normal')
  },await checkpoint(players,tie))
  const url=new URL('index.html?players='+players,process.argv[2]||'http://127.0.0.1:4180/')
  await page.goto(url.href,{waitUntil:'domcontentloaded'})
  await page.tap('.resumeTable')
  await page.waitForSelector('#board[data-phase=finalSwap] #lockMix')
  await page.evaluate(()=>{
   window.layoutMoves=[]
   const animate=Element.prototype.animate
   Element.prototype.animate=function(frames,options){
    if(options?.id&&['cue-enter','paper-shift','results-enter'].includes(options.id))
     layoutMoves.push([options.id,options.duration,options.easing])
    return animate.call(this,frames,options)
   }
   window.readyTrace={counts:[],shows:0,leak:false,tiles:[]}
   new MutationObserver(records=>{
    for(const record of records)for(const el of record.addedNodes)
     if(el.matches?.('.scoreShow'))readyTrace.shows++
    // A slow device can reach the last card naturally while tapping.
    // Record the actual order so a jump to it cannot go unnoticed.
    const tile=document.querySelector('.scoreShow .countActive')
    if(tile){
     const slot=[...tile.parentElement.children].indexOf(tile)
     if(readyTrace.tiles.at(-1)!==slot)readyTrace.tiles.push(slot)
    }
    if(!document.querySelector('.readyGate')||document.querySelector('.scoreShow'))return
    const n=document.querySelectorAll('.seatStatus.isReady,.readyGate .isReady').length
    if(readyTrace.counts.at(-1)!==n)readyTrace.counts.push(n)
    if(document.querySelector('.matchFinal,[data-points],.scoreStamp'))readyTrace.leak=true
   }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})
  })
  await page.tap('#lockMix')
  const ready=page.locator('#readyCount')
  await ready.waitFor()
  assert.equal(await ready.evaluate(el=>getComputedStyle(el,'::before').animationName),reduce?'none':'readyShine')
  if(first)await ready.tap()
  const status=page.locator('.rivals .seat .profile .seatStatus')
  assert.equal(await status.count(),players-1)
  assert.equal(await page.locator('.readyList,.readyGate .playerIcon').count(),0)
  assert.equal(await page.locator('.rivals .profile .playerIcon').count(),players-1)
  if(first){
   await page.waitForSelector('.readyWait.isReady')
   assert.equal(await ready.count(),0)
   assert.deepEqual(await status.allTextContents(),Array(players-1).fill('Waiting'))
  }else{
   await page.waitForFunction(n=>document.querySelectorAll('.seatStatus.isReady').length===n,players-1)
   assert(await ready.isEnabled())
   assert.deepEqual(await status.allTextContents(),Array(players-1).fill('Ready'))
  }
  assert(await status.evaluateAll(items=>items.every(el=>{
   const label=el.getBoundingClientRect(),seat=el.closest('.seat')
   const box=seat.getBoundingClientRect(),card=seat.querySelector('.position').getBoundingClientRect()
   return label.left>=box.left&&label.right<=box.right&&label.bottom<=card.top+1&&card.height>12
  })),'Ready states should fit above the cards within each seat')
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).backgroundColor),'rgb(11, 29, 54)')
  await capture(first?'waiting':'last')
  assert.equal(await page.locator('.matchFinal,.scoreShow,[data-points],.scoreStamp').count(),0)
  assert(await page.locator('.readyGate').evaluate(el=>{
   const r=el.getBoundingClientRect()
   return r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1
  }),'Ready controls must fit on screen')
  if(width<height)await page.waitForFunction(()=>{
   const gate=document.querySelector('.readyGate'),panel=gate.closest('.personal')
   const r=gate.getBoundingClientRect(),box=panel.getBoundingClientRect()
   const team=panel.querySelector('.formation').getBoundingClientRect()
   const top=r.top-box.top
   return Math.abs(top-(r.left-box.left))<1&&Math.abs(top-(box.right-r.right))<1&&
    team.top>r.bottom&&team.bottom<=box.bottom
  },null,{timeout:2500})
  if(!first)await ready.tap()
  if(!reduce){
   await page.waitForSelector('.scoreShow[open]')
   assert.equal(await page.locator('.countPause,.countSpeed').count(),0)
   assert.match(await page.locator('.countTile span').first().evaluate(el=>getComputedStyle(el).fontFamily),/Bungee/)
   await page.hover('.countTile')
   await page.waitForSelector('.scoreShow .scoringPeek .ability')
   const counting=await page.locator('.countHead h2').innerText()
   await page.locator('.countTeams > :last-child').tap()
   await page.locator('.countTile').last().tap()
   assert.equal(await page.locator('.countHead h2').innerText(),counting)
   const tiles=await page.evaluate(()=>readyTrace.tiles)
   assert.ok(tiles.length)
   assert.deepEqual(tiles,tiles.map((_,i)=>i%6))
   await page.keyboard.press('Escape')
  }
  if(tie){
   await page.waitForSelector('.lastRally')
   assert.deepEqual(await page.locator('.lastRally .rallyThrows button').allTextContents(),['','',''])
   await capture('last-rally')
   for(let i=0;i<25;i++){
    const target=page.locator('.lastRally button:enabled,.winnerShow').first()
    await target.waitFor()
    if(await page.locator('.winnerShow').count())break
    await target.tap()
    await page.waitForSelector('.lastRally[data-stage=result]')
   }

  }
  await page.waitForSelector('.winnerShow[open]')
  assert.equal(await page.locator('.winnerShow .winnerCard').count(),6)
  assert.equal(await page.locator('.winnerBurst i').count(),reduce?0:80)
  assert.equal(await page.locator('.matchFinal,.lastRally').count(),0)
  const total=await page.innerText('#winnerTotal')
  const title=await page.innerText('#winnerName')
  await page.waitForTimeout(940)
  await capture('winner')
  assert(await page.locator('.winnerShow .winnerCard').evaluateAll(cards=>cards.every(card=>{
   const r=card.getBoundingClientRect()
   return r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth
  })))
  await page.waitForSelector('.winnerShow',{state:'detached'})
  await page.waitForSelector('#board[data-phase=finished] .matchFinal')
  assert.equal(await page.locator('.victor').count(),1)
  assert.equal(await page.innerText('.victor .score'),total)
  const name=await page.innerText('.victor .teamSelect span:nth-child(2)')
  assert.equal(title,name==='You'?'You win!':name+' wins!')
  assert.equal(await page.locator('.scoreShow,.readyGate').count(),0)
  assert.equal(await page.locator('.matchFinal tbody tr').count(),players)
  assert(await page.evaluate(()=>getComputedStyle(document.body).position!=='fixed'&&
   getComputedStyle(document.documentElement).overflowY!=='hidden'),'Release the page for results')
  for(const selector of ['.finalSlot .topline span','.scoreStamp b']){
   assert.match(await page.locator(selector).first().evaluate(el=>getComputedStyle(el).fontFamily),/Bungee/)
  }
  const firstCard=page.locator('.finalSlot .playing:visible').first()
  await firstCard.evaluate(el=>Promise.all(el.closest('.finalTeam').getAnimations({subtree:true}).map(a=>a.finished)))
  assert(await firstCard.evaluate(el=>Array.from(el.closest('.finalTeam').querySelectorAll('.topline span')).every(name=>{
   // Stacks offset the front card within the button. Centre on that face.
   const slot=name.closest('.fullArt').getBoundingClientRect(),text=name.getBoundingClientRect()
   return Math.abs(slot.left+slot.width/2-text.left-text.width/2)<1&&text.width<slot.width
  })),'Keep result card titles centred')
  if(width>=1200){
   await firstCard.hover()
   const preview=page.locator('.preview:has(.ability)')
   await preview.waitFor()
   const face=await preview.boundingBox(),team=await page.locator('.finalTeam:visible').first().boundingBox()
   assert(face.x+face.width<=team.x||face.x>=team.x+team.width)
   await page.mouse.move(1,1)
  }
  const again=page.locator('#again')
  await again.waitFor()
  for(const top of [0,9999]){
   await page.evaluate(y=>window.scrollTo({top:y,behavior:'instant'}),top)
   const box=await again.boundingBox()
   assert(box.height>=56&&box.width>=Math.min(260,width*.8),JSON.stringify(box))
   assert(Math.abs(box.y+box.height-height+16)<2,JSON.stringify(box))
   assert(await again.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))
  }
  await capture('results')
  const moves=await page.evaluate(()=>layoutMoves)
  if(reduce)assert.deepEqual(moves,[])
  else{
   for(const id of ['cue-enter','results-enter'])assert(moves.some(([name])=>name===id),JSON.stringify(moves))
   assert(moves.every(([,duration,easing])=>duration===500&&easing==='ease-in-out'))
  }
  const trace=await page.evaluate(()=>readyTrace)
  assert.equal(trace.leak,false)
  assert.equal(trace.shows,reduce?0:1)
  assert.deepEqual(trace.counts,Array.from({length:players},(_,i)=>i))
  await again.tap()
  await page.waitForSelector('.dreamWelcome.setup .aiDone')
  assert.equal(await page.locator('.tableSize input:checked').inputValue(),String(players))
  assert.equal(await page.locator('button.resumeTable').count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS',players,'seats',width,height,first?'first':'last',reduce?'reduced':'animated',trace)
 }catch(error){
  await capture('error')
  throw error
 }finally{await page.close()}
}

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const scenario of [[6,390,844,true,false],[6,320,568,false,true],[6,844,390,false,false],[2,390,844,true,true],[2,375,667,true,true,true],[6,1280,720,true,false]])
   await run(browser,...scenario)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
