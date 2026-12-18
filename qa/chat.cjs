// Two real browser seats, one isolated local room and no external messages.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const code='ABCDEFGHJK',key=i=>String(i+1).repeat(64)
;(async()=>{
 const {tableServer}=await import('../online/node-server.mjs')
 const base='http://127.0.0.1:18534'
 const server=tableServer({origins:[base]}).listen(18534,'127.0.0.1')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 const errors=[]
 const capture=async (page,name)=>{
  if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/'+name+'.png'})
 }
 async function act(i,action,extra={}){
  const r=await fetch(base+'/api/table',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({code,token:key(i),name:['Alex','Mia','Kai','Vera','Ruby','Jo'][i],action,...extra})})
  assert.equal(r.status,200)
  return r.json()
 }
 async function device(i,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(8500)
  await p.addInitScript(([code,token])=>localStorage.setItem('des.online.seat.'+code,token),[code,key(i)])
  await p.goto(base+'/online.html#'+code)
  await p.waitForSelector('#tableChat')
  await p.evaluate(()=>document.fonts.ready)
  assert.equal(await p.locator('.roundInfo').innerText(),'Round 1 · No attacks')
  assert(await p.locator('.roundInfo').evaluate(el=>{
   const style=getComputedStyle(el)
   return style.color==='rgb(255, 255, 255)'&&el.clientHeight<=Math.ceil(parseFloat(style.lineHeight))&&el.scrollWidth<=el.clientWidth
  }))
  assert(await p.evaluate(()=>{
   const elements=['header .bar>a','.roundInfo','#tableMenu'].map(s=>document.querySelector(s).getBoundingClientRect())
   const icon=document.querySelector('.shared #tableChat').getBoundingClientRect()
   const ticker=document.querySelector('.ticker').getBoundingClientRect()
   return elements.every((r,k)=>r.x>=0&&r.right<=innerWidth&&(!k||elements[k-1].right<=r.left+.1))&&
    icon.width>=44&&icon.x>=ticker.right-1&&icon.right<=innerWidth&&Math.abs(icon.y-ticker.y)<1
  }))
  return p
 }
 try{
  const solo=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  solo.setDefaultTimeout(10000)
  solo.on('pageerror',e=>errors.push(e.message))
  solo.on('request',r=>{if(r.url().includes('/api/table'))errors.push('Solo sent a room request')})
  await solo.addInitScript(()=>localStorage.setItem('des.tour.v1','done'))
  await solo.goto(base+'/index.html?players=6')
  await solo.tap('.qsStart')
  await solo.tap('.aiDone')
  await solo.waitForSelector('.ticker strong.yourTurn')
  const bubble=solo.locator('#tableChat svg')
  const stroke=()=>bubble.evaluate(el=>getComputedStyle(el).stroke)
  assert.equal(await stroke(),'rgb(255, 255, 255)')
  await bubble.hover()
  assert.equal(await stroke(),'rgb(255, 255, 255)')
  await solo.tap('#tableChat')
  await solo.fill('#chatEntry input','What a play!')
  await solo.tap('#chatEntry [type=submit]')
  await solo.waitForSelector('.chatCall')
  assert.equal((await solo.locator('.chatCall').textContent()).trim(),'YouWhat a play!')
  // Record both animations at creation, even on a slow test runner.
  await solo.evaluate(()=>{
   window.exits=[]
   new MutationObserver(()=>{
    const out=document.querySelector('.chatCall.leaving')
    if(!out)return
    const ticker=document.querySelector('.ticker')
    window.exits.push([out,ticker].map(el=>{
     const effect=el.getAnimations()[0].effect
     return [effect.getTiming().duration,...effect.getKeyframes().map(f=>f.transform)]
    }))
   }).observe(document.querySelector('.shared'),{subtree:true,attributes:true,attributeFilter:['class']})
  })
  await solo.waitForTimeout(300)
  await capture(solo,'solo-chat')
  await solo.waitForSelector('.chatCall',{state:'detached'})
  assert(await solo.locator('.ticker strong.yourTurn').isVisible())
  await solo.tap('#tableChat')
  await solo.fill('#chatEntry input','Tap to dismiss')
  await solo.tap('#chatEntry [type=submit]')
  await solo.tap('.chatCall')
  await solo.waitForSelector('.chatCall',{state:'detached'})
  const roll=[[205,'translateY(0px)','translateY(-100%)'],[205,'translateY(100%)','translateY(0px)']]
  assert.deepEqual(await solo.evaluate(()=>window.exits),[roll,roll])
  assert.deepEqual(errors,[])
  await solo.close()
  console.log('PASS local AI ticker chat and turn restoration with no room request')
  await act(0,'create')
  for(let i=1;i<6;i++)await act(i,'join')
  await act(0,'start',{rev:6})
  const host=await device(0,320,568),guest=await device(1,390,844)
  await capture(host,'counter')
  await host.tap('.hand .selectable')
  await host.tap('[data-play-card]')
  await host.waitForSelector('[data-phase=place]')
  const original=await host.locator('.formation.yours').boundingBox()
  await guest.tap('#tableChat')
  const sample='Great play! 🎉'
  await guest.fill('#chatEntry input',sample)
  await capture(guest,'entry')
  await guest.tap('#chatEntry [type=submit]')
  await guest.waitForSelector('.chatCall')
  await host.waitForSelector('.chatCall')
  assert.equal(await host.locator('.chatCall b').textContent(),'Mia')
  assert.equal(await host.locator('.chatCall span:last-child').textContent(),sample)
  assert.deepEqual(await host.locator('.formation.yours').boundingBox(),original)
  await capture(host,'chat')
  await host.waitForSelector('.chatCall',{state:'detached'})
  assert(await host.locator('.ticker strong').isVisible())
  await host.tap('#tableChat')
  await host.fill('#chatEntry input','Changing my mind')
  await host.keyboard.press('Escape')
  assert.equal(await host.locator('#chatEntry').count(),0)
  assert(await host.locator('[data-phase=place]').isVisible())
  await host.tap('#tableChat')
  await host.fill('#chatEntry input','<b>Thanks!</b>')
  await host.press('#chatEntry input','Enter')
  await guest.waitForSelector('.chatCall')
  assert.equal(await guest.locator('.chatCall span:last-child').textContent(),'<b>Thanks!</b>')
  assert.equal(await guest.locator('.chatCall b').count(),1)
  await host.tap('.yours [data-pick] .vacant')
  await host.waitForSelector('.commitMove,.yours .playing')
  if(await host.locator('.commitMove').count())await host.tap('.commitMove')
  await host.waitForFunction(()=>document.querySelector('.yours .playing')!==null)
  await guest.reload()
  await guest.waitForSelector('#tableChat')
  assert.equal(await guest.locator('.chatCall').count(),0)
  assert.deepEqual(errors,[])
  console.log('PASS six seats, two mobile clients, ticker chat, expiry, Escape, placement and reconnect')
 }catch(e){
  for(const [i,ctx] of browser.contexts().entries())await capture(ctx.pages()[0],'error'+i)
  throw e
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
