// Only the room transport is mocked. Seed 1 crosses the peaceful-round boundary
// after exactly two normal plays per seat with no extra choices.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const code='ABCDEF2345',names=['Alex','Jo','Ren','Dave','Mia','Zoe']
const url=new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href

async function checkBounds(p){
 const check=()=>p.evaluate(()=>{
  const [popup,area,b]=['.attackIntro[open]','.rivals','.attackIntro button'].map(s=>document.querySelector(s)?.getBoundingClientRect())
  return popup&&area&&b&&['left','top','right','bottom'].every(side=>Math.abs(popup[side]-area[side])<3)
   &&b.left>=popup.left&&b.right<=popup.right&&b.top>=popup.top&&b.bottom<=popup.bottom
   &&b.left>=0&&b.top>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1
   &&document.documentElement.scrollWidth<=innerWidth+1
 })
 for(let i=0;i<16;i++){
  if(await check())return
  await p.waitForTimeout(80)
 }
 assert.fail('Round 3 alert or button outside opponent area '+JSON.stringify(await p.evaluate(()=>
  ['.attackIntro[open]','.rivals','.attackIntro button'].map(s=>document.querySelector(s)?.getBoundingClientRect()))))
}

;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,n,me,reduced,mute] of [
   [320,568,6,0,true,false],[390,844,4,1,false,false],[1280,800,2,0,false,true]
  ]){
   const g=table({seed:1,names:names.slice(0,n),peaceful:true})
   for(let i=0;i<4*n-1;i++)g.advance(0)
   assert.equal(g.g.round,2)
   let room={code,me,game:1,rev:4*n,names:names.slice(0,n),status:'playing',snapshot:g.snapshot(me)}
   let moves=0
   const advance=()=>{
    g.advance(0)
    room={...room,rev:room.rev+1,snapshot:g.snapshot(me)}
   }
   const touch=width<900
   const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:reduced?'reduce':'no-preference'})
   const errors=[]
   p.setDefaultTimeout(12000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/api/table*',r=>{
    if(r.request().postDataJSON().action==='move')moves++
    return r.fulfill({json:room})
   })
   await p.addInitScript(({code,mute})=>{
    localStorage.setItem('des.online.seat.'+code,'1'.repeat(64))
    if(mute)localStorage.setItem('des.dreamTeam.sound','off')
    window.cues=0
    window.animated=false
    document.addEventListener('animationstart',e=>{
     if(e.target.closest('.attackIntro'))window.animated=true
    })
    const set=AudioParam.prototype.setValueAtTime
    AudioParam.prototype.setValueAtTime=function(hz,t){
     if(hz===1318.51)cues++
     return set.call(this,hz,t)
    }
   },{code,mute})
   await p.goto(url)
   const popup=p.locator('.attackIntro[open]')
   const ok=popup.getByRole('button',{name:/got it/i})
   await p.locator('.shared')[touch?'tap':'click']()
   assert.match(await p.locator('.roundInfo').innerText(),/Round 2/)
   assert.equal(await popup.count(),0)
   advance()
   assert.equal(g.g.round,3)
   await ok.waitFor()
   await p.evaluate(()=>document.fonts.ready)
   await popup.evaluate(el=>Promise.allSettled(el.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished)))
   await checkBounds(p)
   assert.equal(await p.evaluate(()=>animated),!reduced)
   assert.match(await popup.textContent(),/attacks are live/i)
   assert(await ok.evaluate(el=>el===document.activeElement))
   assert.equal(await p.locator('.roundInfo').innerText(),'Round 3')
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/attack-intro-'+width+'.png'})
   // A background tap, Escape, or the first-card shortcut cannot play or acknowledge.
   const hand=await p.locator('.hand .playing').first().boundingBox()
   await p.mouse.click(hand.x+hand.width/2,hand.y+hand.height/2)
   await p.keyboard.press('Escape')
   await p.keyboard.press('1')
   if(width===390){
    await p.setViewportSize({width:844,height:390})
    await checkBounds(p)
    if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/attack-intro-844.png'})
    await p.setViewportSize({width,height})
    await checkBounds(p)
    // The online table advances while this device is reading the announcement.
    advance()
    advance()
    await p.waitForTimeout(3200)
    assert.equal(await popup.count(),1)
    assert.equal(await p.locator('.rivals .art7').count(),0)
   }
   assert.equal(await popup.count(),1)
   assert.equal(await p.locator('dialog[open]').count(),1)
   assert.equal(moves,0)
   if(touch)await ok.tap()
   else{
    // A click on the backdrop can move keyboard focus to the dialog itself.
    if(!await ok.evaluate(el=>el===document.activeElement))await p.keyboard.press('Tab')
    assert(await ok.evaluate(el=>el===document.activeElement))
    await p.keyboard.press('Enter')
   }
   await popup.waitFor({state:'detached'})
   if(me===0){
    await p.locator('.hand .selectable').first()[touch?'tap':'click']()
    await p.waitForSelector('[data-play-card]')
   }else{
    // Apply the queued placement once acknowledged.
    await p.waitForFunction(()=>document.querySelectorAll('.rivals .art7').length>0)
   }
   assert.equal(await popup.count(),0)
   assert.equal(await p.evaluate(()=>cues),mute?0:1)
   assert.equal(moves,0)
   assert.deepEqual(errors,[])
   console.log('PASS round 3 takeover',width,n,'seats',me?'spectator':'active')
   await p.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
