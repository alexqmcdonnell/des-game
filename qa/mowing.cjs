// Two real turns with hand-only sacrifices, including the first turn's
// optional action after placing Lawn Care. No mocked game state.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({viewport:{width:Number(process.argv[3]||390),height:Number(process.argv[4]||844)},hasTouch:true,isMobile:true})
  page.setDefaultTimeout(12000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   // Identify the real mower buffer even if the play and both tucks share it.
   window.mowerStarts=0
   const bytes=new WeakSet(),clips=new WeakSet()
   const read=Response.prototype.arrayBuffer,decode=AudioContext.prototype.decodeAudioData
   const start=AudioBufferSourceNode.prototype.start
   Response.prototype.arrayBuffer=async function(){
    const data=await read.call(this)
    if(this.url.includes('/sounds/19.mp3'))bytes.add(data)
    return data
   }
   AudioContext.prototype.decodeAudioData=async function(data){
    const clip=await decode.call(this,data)
    if(bytes.has(data))clips.add(clip)
    return clip
   }
   AudioBufferSourceNode.prototype.start=function(...args){
    if(clips.has(this.buffer))window.mowerStarts++
    return start.apply(this,args)
   }
   const original=Math.random
   // Jockey, Costco, Hiker, Lawn Care. The bot plays Ref without a reaction.
   Math.random=()=>{Math.random=original;return 159/4294967296}
   localStorage.setItem('des.tour.v1','done')
   localStorage.setItem('des.pace','Fast')
  })
  await page.goto((process.argv[2]||'http://127.0.0.1:4180/')+'index.html?players=2')
  const tap=s=>page.locator(s).first().tap()
  const play=async(id,slot)=>{
   await tap('#board[data-phase=play] .hand .playing:has(.art'+id+')')
   await tap('dialog[open] [data-play-card]')
   await tap('.yours [data-slot="'+slot+'"] button')
   if(id===19){
    assert.equal(await page.locator('.finalPreview .art19').count(),1)
    await tap('.cancelMove')
    assert.equal(await page.locator('.finalPreview').count(),0)
    assert(await page.locator('.hand .playing:has(.art19)').first().isVisible())
    await tap('.yours [data-slot="'+slot+'"] button')
   }
   await tap('.commitMove')
   await page.waitForSelector('#board[data-phase=endTurn] [data-mow]')
   await page.waitForSelector('.directPlay,.spotlight',{state:'detached'})
  }
  await tap('.qsStart')
  await tap('.aiDone')
  const session=await page.context().newCDPSession(page)
  async function drag(){
   const touch=(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
   const start=await page.locator('.hand .playing').first().boundingBox()
   const end=await page.locator('[data-mow]').boundingBox()
   const point=t=>({x:(1-t)*(start.x+start.width/2)+t*(end.x+end.width/2),y:(1-t)*(start.y+start.height/2)+t*(end.y+end.height/2)})
   await touch('touchStart',point(0))
   for(let i=1;i<=10;i++){
    await touch('touchMove',point(i/10))
    await page.waitForTimeout(23)
   }
   await touch('touchEnd')
   await page.waitForSelector('.tuckChoice')
  }
  await play(19,0)
  assert.equal(await page.locator('.mowTag').textContent(),'Mow?')
  const glow=()=>page.locator('[data-mow]').evaluate(el=>getComputedStyle(el,'::after').animationName)
  assert.equal(await glow(),'bonusOrbit')
  assert(!await page.locator('#reset').isVisible())
  await tap('[data-mow] button')
  assert.equal(await glow(),'none')
  await tap('#cancelMow')
  assert.equal(await glow(),'bonusOrbit')
  assert.equal(await page.locator('[data-tuck]').count(),0)
  for(let i=0;i<2;i++){
   if(i){
    await page.waitForSelector('#board[data-phase=play] [data-mow]')
    await page.waitForSelector('.spotlight,.directPlay',{state:'detached'})
    await page.waitForTimeout(450)
    await drag()
    await tap('.cancelMove')
    await play(2,1)
   }
   const centered=await page.locator('[data-mow]').evaluate(cell=>{
    const card=cell.querySelector('button').getBoundingClientRect()
    const tag=cell.querySelector('.mowTag'),label=tag.getBoundingClientRect()
    const growth=cell.querySelector('.growthCount')?.getBoundingClientRect()
    return Math.abs(label.x+label.width/2-card.x-card.width/2)<1&&
     Math.abs(label.y+label.height/2-card.y-card.height/2)<1&&
     (!growth||label.bottom<growth.top)&&getComputedStyle(tag).fontFamily.includes('Bitter')&&
     getComputedStyle(tag).fontWeight==='400'
   })
   assert(centered,'Mow? should be centered in regular Bitter and clear of the growth badge')
   await tap('[data-mow] button')
   assert.equal(await page.locator('dialog[open]').count(),0)
   if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/mow'+i+'.jpg'})
   const handSize=await page.locator('.hand .playing').count()
   assert.equal(await page.locator('.hand [data-tuck]').count(),handSize)
   assert.equal(await page.locator('.yours [data-tuck]').count(),0)
   assert.equal(await page.locator('.mowDestination [data-tuck]').count(),0)
   await tap('.hand [data-tuck]')
   assert.match(await page.locator('.tuckChoice').innerText(),/Give up/)
   assert.equal(await page.locator('.tuckChoice .commitMove').textContent(),'Mow +1★')
   await page.waitForSelector('.tuckFlight',{state:'detached'})
   await tap('.cancelMove')
   assert.equal(await page.locator('.hand .playing:visible').count(),handSize)
   assert.equal(await page.locator('.yours .tuckedBack').count(),i)
   if(!i)await tap('[data-mow] button')
   await drag()
   await page.waitForSelector('.tuckFlight')
   await page.waitForSelector('.tuckFlight',{state:'detached'})
   if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/preview'+page.viewportSize().width+'-'+i+'.png'})
   assert.equal(await page.locator('.hand .playing:visible').count(),handSize-1)
   assert.equal(await page.locator('.yours .tuckedBack').count(),i+1)
   assert.equal(await page.evaluate(()=>mowerStarts),1+i,'Previews and cancellations must be silent')
   await tap('.tuckChoice .commitMove')
   await page.waitForFunction(n=>mowerStarts===n,2+i)
   await page.waitForSelector('.tuckChoice',{state:'detached'})
   assert.equal(await page.locator('.yours .growthCount').textContent(),'+'+(i+1))
   assert.equal(await page.locator('.yours .playing').count(),i+1)
   if(!i)assert.equal(await page.locator('.hand .art6').count(),0,'Jockey must leave the hand')
   assert.equal(await page.locator('.yours .tuckedBack').count(),i+1)
   const lawn=page.locator('.yours .fullArt.art19')
   assert(await lawn.evaluate(face=>{
    const bounds=face.getBoundingClientRect()
    return [...face.querySelectorAll('.topline span,.topline b,.growthCount')].every(label=>{
     const r=label.getBoundingClientRect()
     return r.top>=bounds.top-.5&&r.bottom<=bounds.bottom+.5&&r.left>=bounds.left-.5&&r.right<=bounds.right+.5
    })
   }),'A stacked title or score left the visible face')
   if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/stack'+(i+1)+'.jpg'})
   assert.equal(await page.locator('[data-tuck]').count(),0)
  }
  assert.deepEqual(errors,[])
  console.log('PASS cancel, hand only, face-down tuck and growth')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
