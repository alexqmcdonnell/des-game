const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:4180/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[390,844],[320,568],[844,390],[1280,720]]){
   const touch=width<1000,errors=[]
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:width===390?'no-preference':'reduce'})
   p.setDefaultTimeout(4500)
   p.on('pageerror',e=>errors.push(e.message))
   const hit=sel=>p.locator(sel)[touch?'tap':'click']()
   const draw=n=>hit('[data-draw="'+n+'"]')
   const spot=n=>hit('[data-spot="'+n+'"]')
   const action=name=>hit('[data-do="'+name+'"]')
   const check=async score=>{
    assert.equal(await p.locator('.explorer output').textContent(),score+' ★')
    assert(await p.locator('.explorer').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1&&
     Array.from(el.querySelectorAll('.labCard')).every(c=>c.clientHeight>=44&&c.clientWidth>=44&&c.scrollWidth<=c.clientWidth+1)))
   }
   await p.addInitScript(()=>localStorage.setItem('des.opening.v1','seen'))
   await p.goto(base)
   await hit('.coverMenu summary')
   await p.evaluate(()=>document.fonts.ready)
   const menu=await p.locator('.coverMenu nav > *').evaluateAll(items=>items.map(item=>{
    const range=document.createRange()
    range.selectNodeContents(item)
    const text=range.getBoundingClientRect(),row=item.getBoundingClientRect()
    return [getComputedStyle(item).font,text.left,text.top-row.top,row.height]
   }))
   for(const link of menu.slice(1))assert.deepEqual(menu[0],link,'Explore should match the other menu rows at '+width)
   await hit('.tryTeam')
   await p.waitForSelector('.explorer[open]')
   await p.evaluate(()=>document.fonts.ready)
   await check(0)
   assert.equal(await p.locator('.labDeck button').count(),20)
   const first=await p.locator('[data-spot="0"]').boundingBox()
   for(const n of [5,15,0,17,14,17])await draw(n)
   await check(21)
   assert.deepEqual(await p.locator('[data-spot="0"]').boundingBox(),first)
   await spot(1)
   assert.match(await p.locator('.labCue').innerText(),/1 \+ 4/)
   await spot(4)
   await check(13)
   await action('undo')
   await check(21)
   await draw(8)
   await spot(1)
   await check(17)
   await action('clear')
   await spot(5);await draw(18);await draw(18);await spot(0);await action('hold')
   await check(8)
   await action('remove');await check(4)
   await draw(13);await spot(0);await action('more');await check(8)
   await action('less');await check(6)
   await draw(19);await spot(0);await action('more');await check(6)
   await action('clear')
   await draw(12);await draw(12)
   assert(await p.locator('[data-draw="12"]').isDisabled())
   const finger=touch&&await p.context().newCDPSession(p)
   const drag=async(sel,s)=>{
    const a=await p.locator(sel).boundingBox(),b=await p.locator('[data-spot="'+s+'"]').boundingBox()
    const x=a.x+a.width/2,y=a.y+a.height/2,endX=b.x+b.width/2,endY=b.y+b.height/2
    if(touch){
     const send=(type,touchPoints)=>finger.send('Input.dispatchTouchEvent',{type,touchPoints})
     await send('touchStart',[{x,y}])
     for(let k=1;k<=5;k++)await send('touchMove',[{x:x+(endX-x)*k/5,y:y+(endY-y)*k/5}])
     await send('touchEnd',[])
    }else{
     await p.mouse.move(x,y)
     await p.mouse.down()
     await p.mouse.move(endX,endY,{steps:5})
     await p.mouse.up()
    }
    await p.locator('[data-spot="'+s+'"]').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
   }
   await drag('[data-draw="8"]',5)
   await check(5)
   await drag('[data-spot="5"]',1)
   await check(5)
   assert.equal(await p.locator('[data-spot="1"]').getAttribute('data-art'),'8')
   await action('back')
   await p.waitForFunction(()=>!history.state?.explore)
   await hit('.coverMenu summary');await hit('.tryTeam')
   await check(5)
   await p.goBack()
   await p.waitForSelector('.explorer',{state:'hidden'})
   assert(await p.locator('.qsStart').isVisible())
   assert.deepEqual(errors,[])
   await p.close()
   console.log('PASS Explore',width,height)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
