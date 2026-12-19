// Real decisions from a reproducible deal. Intercept only the room transport.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const code='ABCDEF2345'
const players=['Alex','Gaspare','Mia','Dave'],faces=[7,3,0,8]
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 function fixture(seed,rev,me,names=players){
  const game=table({seed,names,moves:Array(rev-1).fill(0),peaceful:true,rules:6})
  return {code,rev,names,faces,me,game:1,status:'playing',snapshot:game.snapshot(me)}
 }
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce',ignoreHTTPSErrors:true})
  const url=new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/')
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(15000)
  await page.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
  // Observe actual Web Audio scheduling. Keep the context and sound
  // controls intact so muted players and spectators exercise production code.
  await page.addInitScript(()=>{
   window.notes=[]
   const set=AudioParam.prototype.setValueAtTime
   AudioParam.prototype.setValueAtTime=function(hz,time){
    if(hz>1)notes.push([hz,time,document.querySelector('.ticker .yourTurn')?.textContent.trim()])
    return set.call(this,hz,time)
   }
  })
  let state
  await page.route('**/api/table*',r=>r.fulfill({json:state}))
  async function load(seed,rev,me,names){
   state=fixture(seed,rev,me,names)
   if(page.url()===url.href)await page.reload()
   else await page.goto(url.href)
   await page.waitForSelector('.ticker strong')
   await page.evaluate(()=>document.fonts.ready)
   assert.equal(await page.locator('#deckView,.middleCards,.shared .backcard').count(),0)
   const v=state.snapshot.v
   if(v.phase!=='finalSwap')assert.equal(await page.locator('.roundInfo').innerText(),
    'Round '+v.round+(v.round<3?' · No attacks':''))
  }
  // Cross the opening boundary by polling the next legal move in this deal.
  await load(1,16,0)
  assert.equal(await page.locator('.roundInfo').innerText(),'Round 2 · No attacks')
  state=fixture(1,17,0)
  await page.waitForSelector('.attackIntro[open]')
  assert.equal(await page.locator('.roundInfo').innerText(),'Round 3')
  assert.equal(await page.locator('#attackIntroTitle').innerText(),'Attacks are live!')
  assert.equal(await page.locator('.attackNotice').count(),0)
  if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/round-three.png'})
  await page.tap('.attackIntro button')
  await page.waitForSelector('.attackIntro',{state:'detached'})
  assert.equal(await page.locator('.roundInfo').innerText(),'Round 3')
  const title=page.locator('.ticker strong')
  const checkTickerType=async()=>{
   const consistent=await page.locator('.ticker').evaluate(ticker=>{
    const base=getComputedStyle(ticker)
    return [...ticker.querySelectorAll('strong,small,b,span:not(.playerIcon)')].every(el=>{
     const style=getComputedStyle(el)
     return style.fontWeight==='400'&&style.fontFamily.includes('system-ui')&&
      style.fontSize===base.fontSize&&style.lineHeight===base.lineHeight
    })
   })
   assert(consistent,'Ticker text including player names stays regular sans')
  }
  // Same decision, seen first by its owner, then a spectator. During
  // defense the owner is different from the player whose turn it is.
  for(const [rev,local] of [[24,'Gaspare attacks with Contractor'],[25,'Your turn!']]){
   await load(1,rev,rev===24?0:2)
   assert.equal((await title.textContent()).trim(),local)
   assert.equal(await title.locator('.thinking').count(),0)
   if(rev===25){
    assert.equal(await title.locator('svg').count(),0)
    assert.equal(await page.locator('#tableIdentity svg').getAttribute('aria-label'),'Sunny Circle')
    assert.equal(await page.locator('#tableIdentity bdi').textContent(),'Mia')
   }
   await checkTickerType()
   const band=await title.evaluate(el=>{
    const style=getComputedStyle(el)
    return [style.backgroundColor,style.color]
   })
   if(rev===24)assert.deepEqual(band,['rgba(0, 0, 0, 0)','rgb(255, 255, 255)'])
   else{
    assert.notEqual(band[0],'rgba(0, 0, 0, 0)')
    for(const motion of ['no-preference','reduce']){
     await page.emulateMedia({reducedMotion:motion})
     const effects=await page.evaluate(()=>['.yourTurn','#tableIdentity'].flatMap(s=>document.querySelector(s).getAnimations({subtree:true}).map(a=>a.animationName)))
     assert.deepEqual(effects,motion==='reduce'?[]:['desThinkingSweep','ponderTilt','ponderLook','ponderPout'])
    }
    if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/turn.png'})
   }
   const type=await page.evaluate(()=>{
    const status=getComputedStyle(document.querySelector('.ticker strong'))
    const action=getComputedStyle(document.querySelector('.cue h2'))
    return [status.fontFamily,action.fontFamily,parseFloat(status.fontSize)<parseFloat(action.fontSize)]
   })
   assert.match(type[0],/system-ui/)
   assert.match(type[1],/Bitter/)
   assert(type[2],'The action should be larger than the status')
   await load(1,rev,1)
   assert.equal((await title.textContent()).trim(),rev===24?'Alex is thinking...':'Mia is thinking...')
   assert.equal(await title.locator('.playerIcon svg').getAttribute('aria-label'),rev===24?'Dizzy Tilt':'Sunny Circle')
   assert.equal(await title.locator('[aria-label="Considering defense"]').count(),rev===24?1:0)
   if(rev===24){
    assert.equal(await page.locator('.yourTurn,.seat.lit').count(),0)
    if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/response.png'})
    await load(1,rev,2)
    assert.equal((await title.textContent()).trim(),'Alex is thinking...')
    assert.equal(await page.locator('.seat.lit .playerName').innerText(),'Gaspare')
   }
  }
  const long='W'.repeat(10)
  await load(1,25,0,['Alex','Gaspare',long,'Dave'])
  await checkTickerType()
  const thinking=title.locator(':scope > .thinking')
  assert.equal((await title.textContent()).trim(),long+' is thinking...')
  for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]]){
   await page.setViewportSize({width,height})
   const name=page.locator('#tableIdentity')
   assert(await name.isVisible())
   assert.equal(await name.locator('bdi').innerText(),'Alex')
   assert(await name.evaluate(el=>{
    const rect=el.getBoundingClientRect(),panel=el.closest('.personal').getBoundingClientRect()
    const slots=[...document.querySelectorAll('.personal .position')].map(x=>x.getBoundingClientRect())
    return rect.left-panel.left<24 && rect.top-panel.top<24 && slots.every(s=>s.top>=rect.bottom-1)
     && !el.classList.contains('onTurn') && getComputedStyle(el,'::before').content==='none'
   }),'Name pill stays clear of the team while waiting at '+width)
   let baseline
   for(const reducedMotion of ['reduce','no-preference']){
    await page.emulateMedia({reducedMotion})
    const result=await thinking.evaluate(async(line,long)=>{
     const rect=e=>e.getBoundingClientRect()
     const frame=()=>new Promise(done=>requestAnimationFrame(done))
     await frame()
     const actor=line.querySelector('b > span:last-child')
     const after=getComputedStyle(line,'::after')
     const animations=line.getAnimations({subtree:true}).filter(a=>a.effect.getTiming().iterations===Infinity)
     const positions=()=>[...document.querySelectorAll('.shared,.ticker strong,.ticker small,.personal,.yours .position,.hand .playing')].map(e=>{
      const {x,y,width,height}=rect(e)
      return [x,y,width,height]
     })
     const initial=positions()
     for(const a of animations)a.currentTime=a.effect.getTiming().duration/2
     await frame()
     return {initial,after:positions(),actor:actor?.textContent===long&&rect(actor).width,
      ellipsis:actor&&getComputedStyle(actor).textOverflow==='ellipsis',
      fit:[line,line.parentElement].every(e=>e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1),
      throbber:after.content!=='none'&&after.display!=='none'&&parseFloat(after.width)>0&&parseFloat(after.height)>0,
      effects:animations.map(a=>a.animationName).sort()}
    },long)
    if(process.env.ARTIFACTS)await page.locator('.shared').screenshot({path:process.env.ARTIFACTS+'/ticker-'+width+'-'+reducedMotion+'.png'})
    const label=width+' '+reducedMotion
    assert(result.actor>=16,'Missing actor '+label)
    if(width===320)assert(result.ellipsis,'Long actor must truncate '+label)
    assert(result.fit,'Clipped status '+label)
    assert(!result.throbber,'Unexpected throbber '+label)
    assert.deepEqual(result.effects,reducedMotion==='reduce'?[]:['desThinkingSweep','ponderLook','ponderPout','ponderTilt'],label)
    baseline??=result.initial
    assert.deepEqual(result.initial,baseline,'Motion preference shifted layout '+label)
    assert.deepEqual(result.after,baseline,'Animation shifted layout '+label)
   }
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:844})
  for(const [i,text] of ['You blocked Gaspare’s attack!','Alex blocked your attack!','Alex blocked Gaspare’s attack!'].entries()){
   const width=[320,390,844][i]
   await page.setViewportSize({width,height:[568,844,390][i]})
   await page.emulateMedia({reducedMotion:i===1?'no-preference':'reduce'})
   await load(1,24,i)
   const before=await page.locator('.shared').boundingBox()
   if(i===0){
    assert.equal((await title.textContent()).trim(),'Gaspare attacks with Contractor')
    assert.equal(await page.locator('.cue h2').innerText(),'Block with Security?')
    assert.equal(await title.locator('svg').getAttribute('aria-label'),'Wink Hex')
   }
   await page.locator('.shared').tap()
   state=fixture(1,25,i)
   const defense=page.locator('.guarded .spot')
   await defense.waitFor()
   assert.equal((await defense.innerText()).trim(),'DEFENDED')
   assert.equal(await defense.locator('.art5').count(),1)
   assert.equal(await defense.locator('.guardShield').count(),1)
   await page.waitForTimeout(i===1?610:80)
   assert(await defense.evaluate(el=>[el.querySelector('b'),el.querySelector('.guardShield')].every(node=>{
    const r=node.getBoundingClientRect()
    return r.width>0&&r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight
   })))
   assert(await defense.locator('b').first().evaluate(node=>{
    const r=node.getBoundingClientRect()
    return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===node
   }),'DEFENDED must be in front of the card')
   if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/defended'+width+'.jpg'})
   await page.waitForSelector('.ticker small')
   await title.waitFor({state:'detached'})
   const after=await page.locator('.shared').boundingBox()
   await checkTickerType()
   assert.equal(await page.locator('.shared').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)')
   assert.equal(before.height,after.height)
   assert.ok(after.height<=46)
   assert.equal((await page.locator('.ticker small').textContent()).trim().replace(/\s+/g,' '),text)
   assert.deepEqual(await page.locator('.ticker small svg').evaluateAll(icons=>icons.map(e=>e.getAttribute('aria-label'))),['Dizzy Tilt','Wink Hex'])
   if(i===1&&process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/block-event.jpg'})
   await title.waitFor()
   await page.locator('.ticker small').waitFor({state:'detached'})
   assert.deepEqual(await page.locator('.shared').boundingBox(),after)
   assert.equal((await title.textContent()).trim(),i===2?'Your turn!':'Mia is thinking...')
   if(i===2){
    // Re-render the same turn in placement mode.
    state=fixture(1,26,i)
    await page.waitForSelector('#board[data-phase=place]')
   }
   const tones=await page.evaluate(()=>notes.filter(([hz])=>[587.33,880,1174.66].includes(hz)))
   assert.deepEqual(tones.map(([hz,,label])=>[hz,label]),i===2?
    [[587.33,'Your turn!'],[880,'Your turn!'],[1174.66,'Your turn!']]:[])

  }
  await page.setViewportSize({width:390,height:844})
  await page.emulateMedia({reducedMotion:'reduce'})
  await load(78,73,0)
  assert.equal(await page.locator('.cue h2').innerText(),'Play Security')
  assert(await page.locator('#passTurn').isVisible())
  for(const [seed,rev,me,label] of [[2,12,1,'Alex played Santa'],[2,37,0,'Mia asked for Doctor'],[1,29,0,'Mia challenged you']]){
   await load(seed,rev,me)
   assert.equal((await title.textContent()).trim(),label)
   assert.equal(await page.locator('.ticker .yourTurn').count(),0)
   await checkTickerType()
  }
  await load(2,51,1)
  assert(state.snapshot.trash.length>0)
  assert.deepEqual(fixture(2,51,0).snapshot.trash,[])
  await page.waitForSelector('.fanConfirm')
  assert.match(await page.locator('.fanConfirm').innerText(),/^Recover /)
  await page.locator('#modal .close').tap()
  await page.locator('#browseChoices').tap()
  await page.waitForSelector('.fanConfirm')
  assert.deepEqual(errors,[])
  console.log('PASS narrator, private turn chime, motion, response prompts, rotated avatars, blocked attack and Doctor-only recovery')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
