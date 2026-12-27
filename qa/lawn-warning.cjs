// Use six-seat deals with real tucks. Stop before committing any preview.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const names=['Alex','Jo','Ren','Dave','Mia','Zoe'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const {growth}=await import('../lineup-cards.mjs')
 function fixture(seed,phase){
  const game=table({seed,names})
  for(let rev=1;game.q&&rev<360;rev++){
   const {type,i,options}=game.q
   const row=game.g.rows[i],slot=row.findIndex(growth)
   if(type===phase&&slot>=0&&(type!=='place'||options.some(o=>o.slot===slot))){
    return {slot,stars:growth(row[slot]),state:{code,game:1,rev,names,me:i,status:'playing',snapshot:game.snapshot(i)}}
   }
   const mow=options.findIndex(o=>o.mow!=null)
   const lawn=options.findIndex(o=>o.id===19),dj=options.findIndex(o=>o.id===1)
   game.advance(mow>=0?mow:type==='play'&&lawn>=0?lawn:type==='play'&&dj>=0?dj:type==='rps'&&i!==game.g.turn?1:0)
  }
  if(seed<100)return fixture(seed+1,phase)
  throw Error('No fixture for '+phase)
 }
 const cases=[fixture(3,'finalSwap'),fixture(2,'remix'),fixture(2,'place')]
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[390,844],[320,568],[844,390],[1280,760]]){
   const touch=width<900,errors=[]
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:width===320?'reduce':'no-preference'})
   p.setDefaultTimeout(6500)
   p.on('pageerror',e=>errors.push(e.message))
   let room,moves=0
   await p.route('**/api/table*',r=>{
    if(r.request().postDataJSON().action==='move')moves++
    return r.fulfill({json:room})
   })
   await p.addInitScript(code=>{
    if(location.protocol!=='about:')localStorage.setItem('des.online.seat.'+code,'1'.repeat(64))
   },code)
   const hit=s=>p.locator(s)[touch?'tap':'click']()
   // Measure and interact with the actual landing spots after a swap or Undo.
   const settle=()=>p.locator('.formation.yours').evaluate(el=>Promise.allSettled(
    el.getAnimations({subtree:true}).filter(a=>a.id.startsWith('team-')).map(a=>a.finished)))
   const cell=s=>'.yours [data-slot="'+s+'"] button'
   const warning=stars=>'Lawn Care loses '+stars+'★ if it moves.'
   const check=async(label,stars)=>{
    await settle()
    const confirm=p.locator('.cue #lockMix,.cue .commitMove')
    const id=await confirm.getAttribute('aria-describedby')
    assert.ok(id,label+' missing warning at '+width)
    const helper=p.locator('#'+id)
    assert.equal(await helper.innerText(),warning(stars))
    assert(await helper.evaluate(el=>{
     const a=el.getBoundingClientRect(),b=document.querySelector('.cue #lockMix,.cue .commitMove').getBoundingClientRect()
     return a.width>0&&a.height>0&&a.left>=0&&a.right<=innerWidth+1&&a.top>=0&&a.bottom<=innerHeight&&
      (a.right<=b.left||a.bottom<=b.top||a.top>=b.bottom)
    }),label+' warning overlaps the control or clips at '+width)
    if(process.env.ARTIFACTS){
     await p.waitForTimeout(520)
     await p.screenshot({path:process.env.ARTIFACTS+'/lawn-'+label+width+'.png'})
    }
   }
   for(const {slot,stars,state} of cases){
    room=state
    const {phase,question}=state.snapshot.v
    await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
    await p.waitForSelector('#board[data-phase="'+phase+'"]')
    if(phase==='place'){
     await hit(cell(slot))
     await check('place',stars)
     await hit('.cancelMove')
    }else{
     await hit(cell(slot))
     assert.equal(await p.locator('.cue .lawnWarning').innerText(),warning(stars))
     await hit(cell(0))
     await check(phase,stars)
     await hit("#lockMix")
     assert.match(await p.innerText(".stackDecision + p, dialog:has(.stackDecision) p"),/Lawn Care loses its stack/)
     await hit(".stackDecision .ui-secondary")
     assert.equal(moves,0)
     await hit('#undoMix')
     await settle()
     assert.equal(await p.locator('.cue .lawnWarning').count(),0)
     if(phase==='finalSwap'){
      // A player can disturb the lawn without picking up Lawn Care itself.
      if(width===390){
       const finger=await p.context().newCDPSession(p)
       const center=async s=>{
        const {x,y,width,height}=await p.locator(cell(s)).boundingBox()
        return {x:x+width/2,y:y+height/2}
       }
       const from=await center(0),to=await center(slot)
       const send=(type,touchPoints)=>finger.send('Input.dispatchTouchEvent',{type,touchPoints})
       await send('touchStart',[from])
       for(let k=1;k<=10;k++)await send('touchMove',[{x:from.x+(to.x-from.x)*k/10,y:from.y+(to.y-from.y)*k/10}])
       await send('touchEnd',[])
       await check('drag',stars)
       await hit('#undoMix')
       await settle()
       assert.equal(await p.locator('.cue .lawnWarning').count(),0)
       await finger.detach()
      }
      await hit('.hand [data-hand="'+question.options.find(o=>o.hand!=null).hand+'"]')
      await hit(cell(slot))
      await check('replace',stars)
      await hit(cell(0))
      assert.equal(await p.locator('.cue .lawnWarning').count(),0)
      assert.equal(await p.locator('#lockMix').getAttribute('aria-describedby'),null)
      await hit('#undoMix')
     }
    }
    assert.equal(await p.locator('.yours [data-slot="'+slot+'"] .growthCount').innerText(),'+'+stars)
    assert.equal(moves,0)
    await p.goto('about:blank')
   }
   assert.deepEqual(errors,[])
   await p.close()
   console.log('PASS Lawn Care warnings and cancel',width)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
