// Inspect real initial hands and a FastPass before submitting an online move.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const code='ABCDEF2345',names=['Alex','Jo','Ren','Dave','Mia','Zoe']
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 function deal(id,extra){
  for(let seed=1;seed<500;seed++){
   const g=table({seed,names})
   if(extra){
    const disney=g.q.options.findIndex(o=>o.id===3)
    if(disney<0)continue
    g.advance(disney)
    g.advance(0)
   }
   if(g.q.options.some(o=>o.id===id))return g
  }
  throw Error('No deal for '+id)
 }
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const p=await browser.newPage({hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  p.setDefaultTimeout(8000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  let g,moves
  await p.route('**/api/table*',r=>{
   const {action,index}=r.request().postDataJSON()
   if(action==='move'){
    moves++
    for(const k of index)g.advance(k)
   }
   return r.fulfill({json:{code,names,game:1,rev:10+moves,me:0,status:'playing',snapshot:g.snapshot(0)}})
  })
  await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
  for(const [id,width,height,mode] of [[7,390,844,'tap'],[12,320,568,'tap'],[8,390,844,'tap'],[1,375,667,'tap'],[12,390,844,'extra'],[10,844,390,'drag'],[7,1280,720,'drag'],[11,390,844,'tap'],[11,320,568,'last']]){
   // Round six. The player has only Bartender left and a legal vacant spot.
   if(mode==='last'){
    g=table({seed:12,names,rules:14})
    for(let i=0;i<85;i++){
     const {type,options,i:player}=g.q
     let k=options.findIndex(o=>o.mow!=null)
     if(k<0&&type==='play')k=options.findIndex(o=>[19,11].includes(o.id))
     if(type==='rps'&&player!==g.g.turn)k=1
     g.advance(Math.max(k,0))
    }
    assert.deepEqual(g.g.hands[0],[11])
    assert.equal(g.g.round,6)
   }else g=deal(id,mode==='extra')
   moves=0
   await p.setViewportSize({width,height})
   const url=new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/')
   if(p.url()===url.href)await p.reload()
   else await p.goto(url.href)
   const card=p.locator('.hand .selectable:has(.art'+id+')').first()
   await card.waitFor()
   await p.evaluate(()=>document.fonts.ready)
   const capture=async key=>{
    if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/'+key+'-'+width+'-'+id+'.png'})
   }
   if(mode==='drag'){
    const r=await card.boundingBox()
    await p.mouse.move(r.x+r.width/2,r.y+r.height/2)
    await p.mouse.down()
    await p.mouse.move(r.x+r.width/2,r.y-15,{steps:5})
    const d=await p.locator('.yours .vacant').first().boundingBox()
    await p.mouse.move(d.x+d.width/2,d.y+d.height/2,{steps:8})
    await p.mouse.up()
   }else{
    await card.tap()
    await p.waitForSelector('[data-play-card]')
    await capture('read')
    await p.locator('[data-destination]').first().tap()
   }
   const notice=p.locator('.openingChoice #attackWarning')
   await notice.waitFor()
   assert.equal(await notice.evaluate(el=>getComputedStyle(el).color),'rgb(179, 38, 30)')
   assert(await notice.evaluate(el=>getComputedStyle(el).fontFamily.includes('Bitter')&&getComputedStyle(el).fontWeight==='400'))
   await capture('confirm')
   if(mode==='last')assert.equal(await notice.innerText(),'Bartender won’t attack. You have no other card to give.')
   else assert.match(await notice.innerText(),/won’t (carry over|trigger)/)
   if(id===1)assert.match(await notice.innerText(),/rearrange/)
   assert(await notice.evaluate(el=>{
    const r=el.getBoundingClientRect()
    return el.scrollHeight<=el.clientHeight+1&&r.bottom<=innerHeight&&document.scrollingElement.scrollWidth<=innerWidth+1
   }))
   assert.equal(moves,0)
   await p.tap('.cancelMove')
   assert.equal(moves,0)
   await p.locator('.yours [data-pick] button').first().tap()
   await p.tap('.openingChoice .commitMove')
   await p.waitForSelector('.openingChoice',{state:'detached'})
   assert.equal(moves,1)
   assert.equal(g.q.type,id===1?'remix':'play')
   assert.deepEqual(errors,[])
   console.log('PASS',id,mode,width)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
