// Practice and warmup, one isolated local room and no external messages.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const code='ABCDEFGHJK',key=i=>String(i+1).repeat(64)
;(async()=>{
 const {tableServer}=await import('../online/node-server.mjs')
 const base='http://127.0.0.1:18539'
 const server=tableServer({origins:[base]}).listen(18539,'127.0.0.1')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 const errors=[]
 async function act(i,action,extra={}){
  const r=await fetch(base+'/api/table',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({code,token:key(i),name:['Alex','Mia','Kai','Vera','Ruby','Jo'][i],action,...extra})})
  assert.equal(r.status,200)
  return r.json()
 }
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(9000)
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('des.practice.v1')))
  await p.goto(base+'/index.html')
  assert.equal(await p.locator('.playModes > *').count(),2)
  assert.equal(await p.locator('.learnRow .practiceStart svg').count(),0)
  await p.tap('.qsTeach')
  await p.waitForSelector('.desTour[open]')
  assert.equal(await p.textContent('.tourCount'),'How to play')
  await p.tap('.tourClose')
  await p.waitForSelector('.desTour',{state:'detached'})
  await p.evaluate(()=>localStorage.setItem('des.practice.v1',JSON.stringify({
   row:[11,18,12,14,10,17],hand:[16,8,7],streak:0,best:0
  })))
  await p.tap('.practiceStart')
  for(const [step,button] of [[1,'Next'],[2,'Next'],[3,'Back'],[2,'Next'],[3,'Next']]){
   await p.waitForSelector('.desTour[data-step="'+step+'"]')
   assert(await p.locator('.tourStage').evaluate(stage=>{
    const style=getComputedStyle(stage)
    return style.opacity==='1'&&style.translate==='none'&&
     !stage.getAnimations().some(a=>a.effect.getKeyframes().some(frame=>frame.opacity<1))
   }),'The navy stage must remain opaque throughout slide changes')
   await p.tap('.tour'+button)
  }
  const initial=await read()
  await p.tap('[data-exit]')
  await p.tap('.practiceStart')
  assert.deepEqual(await read(),initial)
  for(const [width,height] of [[320,568],[390,788],[844,390],[1280,760]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(350)
   assert.equal(await p.locator('.practice .playing').count(),9)
   assert.equal(await p.locator('.practiceCoach').isVisible(),false)
   assert(await p.locator('.practice .playing').evaluateAll(cards=>cards.every(c=>{
    const r=c.getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.width>44
   })))
  }
  await p.setViewportSize({width:390,height:844})
  const touch=await p.context().newCDPSession(p)
  async function drag(from,to,mouse=false){
   const center=async s=>{
    const {x,y,width,height}=await p.locator(s).boundingBox()
    return {x:x+width/2,y:y+height/2}
   }
   await p.waitForTimeout(450)
   const a=await center(from),b=await center(to)
   const send=(type,point)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
   if(mouse){await p.mouse.move(a.x,a.y);await p.mouse.down()}
   else await send('touchStart',a)
   for(let i=1;i<=6;i++){
    const point={x:a.x+(b.x-a.x)*i/6,y:a.y+(b.y-a.y)*i/6}
    if(mouse)await p.mouse.move(point.x,point.y)
    else {await p.waitForTimeout(32);await send('touchMove',point)}
   }
   await p.waitForSelector('.practice .desDragGhost')
   await p.waitForSelector('.practice .dragTarget')
   if(!mouse)await p.waitForTimeout(100) // Release at rest so Chromium does not suppress the next tap as a fling stop.
   if(mouse)await p.mouse.up()
   else await send('touchEnd')
   await p.waitForSelector('.practice #lockMix:not([data-action="0"])')
  }
  const type=selector=>p.locator(selector).first().evaluate(el=>{
   const style=getComputedStyle(el)
   return [style.fontFamily.split(',')[0],style.fontWeight]
  })
  assert.equal(await p.textContent('.practiceCue h2'),'Find the best move.')
  assert.deepEqual(await type('.practiceCue h2'),['Bitter','700'])
  assert.deepEqual(await type('.puzzleRun strong'),['Bungee','400'])
  assert.equal(await p.locator('.practice [data-exit][aria-label=Back] svg').count(),1)
  const pose=p.locator('.practice [data-slot="1"] .poseTag')
  assert.equal(await pose.innerText(),'+3★ if no change')
  await drag('[data-index="0"]','[data-index="3"]')
  assert.equal(await pose.count(),0)
  assert.deepEqual(await type('.practiceCue h2'),['Bitter','700'])
  assert.equal(await p.innerText('#lockMix'),'Confirm swap')
  await p.waitForTimeout(350)
  await p.tap('#undoMix')
  assert(await pose.isVisible())
  await drag('[data-index="7"]','[data-index="1"]')
  assert.equal(await pose.count(),0)
  await p.waitForSelector('[data-slot="1"] .finalPreview')
  await p.waitForTimeout(350)
  await p.tap('#undoMix')
  await p.tap('[data-index="7"]')
  await drag('#readingFace','[data-slot="5"]')
  await p.waitForSelector('[data-slot="5"] .finalPreview')
  await p.waitForTimeout(350)
  await p.tap('#undoMix')
  await p.setViewportSize({width:1280,height:760})
  await drag('[data-index="3"]','[data-index="2"]',true)
  await p.click('#undoMix')
  await p.setViewportSize({width:390,height:844})
  await p.tap('[data-index="6"]')
  await p.tap('[data-play-card]')
  await p.tap('[data-index="2"]')
  await p.waitForTimeout(350)
  await p.tap('#undoMix')
  const {restorePuzzle}=await import('../practice-puzzles.mjs')
  const {score}=await import('../lineup.mjs')
  let nextSize
  for(const win of [true,true,false]){
   const {moves}=restorePuzzle(await read())
   moves.sort((a,b)=>score(b.row)-score(a.row))
   const m=win?moves[0]:moves.at(-1)
   if(!m.pass){
    await p.tap('[data-index="'+(m.a??6+m.hand)+'"]')
    await p.tap('[data-play-card]')
    await p.tap('[data-index="'+(m.b??m.slot)+'"]')
   }
   await p.tap('#lockMix')
   if(await p.locator('.stackDecision .ui-danger').isVisible())await p.tap('.stackDecision .ui-danger')
   await p.waitForSelector('.practiceCoach .thinking')
   assert.equal(await p.textContent('.practiceCoach .thinking'),'Checking your move…')
   assert.equal(await p.locator('.practiceCue:visible,.practiceBottom:visible').count(),0)
   assert.equal(await p.locator('.practiceField .finalSlot:visible').count(),6)
   await p.waitForSelector('[data-next]')
   const response=p.locator('.practiceCoach .coachCall')
   assert.match(await response.innerText(),win?/^Perfect move! .+/:/^Better move available! .+/)
   assert.equal(await p.locator('.practiceCoach>p').count(),0)
   assert.deepEqual(await type('.practiceCoach .coachCall'),['Inter','400'])
   assert.equal(await p.locator('.practice .finalSlot').first().evaluate(el=>getComputedStyle(el).animationName),'none')
   assert.equal(await p.locator('.practiceBottom').evaluate(el=>el.childElementCount),1)
   const next=await p.locator('[data-next]').boundingBox()
   assert.equal(next.height,56)
   nextSize??=next
   assert.deepEqual(next,nextSize)
   if(!win){
    await p.waitForSelector('.practice:not([data-replaying]) [data-view=best][aria-pressed=true]')
    assert.equal(await p.locator('.foReview,.practiceCoach button').count(),0)
    assert.deepEqual(await p.locator('[data-next]').boundingBox(),next)
    const ids=()=>p.locator('.practiceField .finalTeam [data-face]').evaluateAll(els=>els.map(el=>+el.dataset.face))
    const hand=()=>p.locator('.replayHand [data-hand]').evaluateAll(els=>els.map(el=>+el.dataset.hand))
    assert.deepEqual(await hand(),[0,1,2].filter(i=>i!==moves[0].hand))
    assert.deepEqual(await ids(),[...moves[0].row])
    await p.tap('[data-view=mine]')
    await p.waitForSelector('.practice:not([data-replaying]) [data-view=mine][aria-pressed=true]')
    assert.deepEqual(await hand(),[0,1,2].filter(i=>i!==m.hand))
    assert.deepEqual(await ids(),[...m.row])
    await p.tap('[data-view=best]')
    await p.waitForSelector('.practice[data-replaying]')
    assert.deepEqual(await read(),{best:2,streak:0})
   }
   await p.tap('[data-next]'); await p.waitForSelector('.practiceHand');await p.waitForTimeout(450)
  }
  const saved=await read()
  await act(0,'create')
  await act(1,'join')
  await p.evaluate(([code,token])=>{
   localStorage.setItem('des.tour.v1','done')
   localStorage.setItem('des.online.seat.'+code,token)
  },[code,key(1)])
  await p.goto(base+'/online.html#'+code)
  await p.tap('#roomReady')
  await p.waitForSelector('#roomReady[aria-pressed=true]')
  await p.tap('#roomPractice')
  await p.waitForSelector('.practice[open]')
  assert.deepEqual(await read(),saved)
  await p.tap('.practiceHand .playing')
  await p.waitForSelector('[data-play-card]')
  await act(0,'start',{rev:3})
  await p.waitForSelector('#tableChat')
  assert.equal(await p.locator('.practice[open]').count(),0)
  assert.deepEqual(await read(),saved)
  assert.deepEqual(errors,[])
  console.log('Practice, streaks and lobby interruption passed')
 }finally{await browser.close();server.close()}
})()
