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
  await solo.fill('#soloName','Alex')
  await solo.tap('.aiDone')
  await solo.waitForSelector('.ticker strong.yourTurn')
  const bubble=solo.locator('#tableChat svg')
  const stroke=()=>bubble.evaluate(el=>getComputedStyle(el).stroke)
  assert.equal(await stroke(),'rgb(255, 255, 255)')
  await bubble.hover()
  assert.equal(await stroke(),'rgb(255, 255, 255)')
  const team=await solo.locator('.formation.yours').boundingBox()
  await solo.tap('#tableChat')
  await solo.fill('#chatEntry input','What a play!')
  assert(await solo.locator('.ticker strong.yourTurn').isVisible())
  assert(await solo.locator('.personal > .cue').isHidden())
  assert(await solo.locator('#tableIdentity').isHidden())
  assert.deepEqual(await solo.locator('.formation.yours').boundingBox(),team)
  assert(await solo.locator('.personal > #chatEntry').evaluate(el=>{
   const area=el.parentElement.getBoundingClientRect(),pill=el.getBoundingClientRect()
   return pill.width>=area.width-20&&pill.top>=area.top&&pill.top<=area.top+10&&
    document.activeElement===el.querySelector('input')
  }))
  const anchored=await solo.locator('#chatEntry').boundingBox()
  // A phone can pan the visual viewport again after the keyboard appears.
  await solo.evaluate(()=>{
   window.keyboard=(height,offsetTop,event)=>{
    Object.defineProperties(visualViewport,{height:{value:height,configurable:true},offsetTop:{value:offsetTop,configurable:true}})
    visualViewport.dispatchEvent(new Event(event))
   }
  })
  for(const [height,offset,event] of [[440,0,'resize'],[440,132,'scroll'],[355,56,'resize']]){
   await solo.evaluate(args=>window.keyboard(...args),[height,offset,event])
   const rect=await solo.locator('#chatEntry').boundingBox()
   assert.deepEqual(rect,anchored,'Quick reply should stay tucked into the play area')
   assert.deepEqual(await solo.locator('.formation.yours').boundingBox(),team)
   assert.equal(await solo.inputValue('#chatEntry input'),'What a play!')
  }
  await solo.evaluate(()=>window.keyboard(innerHeight,0,'resize'))
  assert.deepEqual(await solo.locator('.formation.yours').boundingBox(),team)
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
  await solo.fill('#chatEntry input','Open history')
  await solo.tap('#chatEntry [type=submit]')
  await solo.tap('.chatCall')
  assert.deepEqual(await solo.locator('.chatHistory [role=log] span').allTextContents(),['What a play!','Open history'])
  await solo.tap('[aria-label="Close chat"]')
  await solo.waitForSelector('.chatHistory',{state:'detached'})
  await solo.waitForSelector('.chatCall',{state:'detached'})
  const roll=[[205,'translateY(0px)','translateY(-100%)'],[205,'translateY(100%)','translateY(0px)']]
  assert.deepEqual(await solo.evaluate(()=>window.exits),[roll,roll])
  assert.deepEqual(errors,[])
  // Simulate multiple public calls during a single message, including
  // a board redraw and a new decision. Neither should restart its timer.
  await solo.emulateMedia({reducedMotion:'reduce'})
  const result=await solo.evaluate(async()=>{
   const {tableChat}=await import('./table-chat.mjs')
   const {updateTicker}=await import('./turn.mjs?v=83')
   const chat=tableChat(()=>{}),names=['You','Mia','Kai']
   const board=document.querySelector('#board'),log=[]
   function draw(event){
    const old=board.querySelector('.ticker')
    if(event)log.unshift(event)
    board.innerHTML='<div class="shared"><div class="ticker"></div></div><div class="cue" data-signal="bot"></div>'
    chat.mount(board.querySelector('.shared'))
    updateTicker(board,old,event?[event]:[],i=>names[i],[0,1,2],{active:2,turn:2,log})
   }
   const read=()=>board.querySelector('.chatCall:not(.leaving)')?.innerText||
    board.querySelector('.ticker').innerText
   draw({i:1,count:1,placed:13})
   const start=performance.now()
   chat.update({names,me:0},[{seat:1,text:'Great play!',id:1}])
   const first=read()
   const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
   await wait(700)
   draw({i:2,count:1,placed:15})
   await wait(600)
   draw()
   await wait(3450)
   const final=read()
   while(board.querySelector('.chatCall')&&performance.now()-start<6000)await wait(20)
   const duration=performance.now()-start
   const a=read()
   await wait(930)
   const b=read()
   await wait(1200)
   const live=read()
   chat.dispose()
   return {first,final,duration,a,b,live}
  })
  assert.match(result.first,/Great play!/)
  assert.equal(result.final,result.first)
  assert(result.duration>=4950&&result.duration<5400,JSON.stringify(result))
  assert.match(result.a,/played Chef/)
  assert.match(result.b,/played Hiker/)
  assert.match(result.live,/thinking/)
  console.log('PASS five-second priority and ordered catch-up',result.duration)
  await solo.close()
  console.log('PASS local AI ticker chat and turn restoration with no room request')
  await act(0,'create')
  const lobby=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true})
  lobby.setDefaultTimeout(7000)
  lobby.on('pageerror',e=>errors.push(e.message))
  await lobby.addInitScript(([code,token])=>{
   localStorage.setItem('des.tour.v1','done')
   localStorage.setItem('des.online.seat.'+code,token)
  },[code,key(0)])
  await lobby.goto(base+'/online.html#'+code)
  await lobby.waitForSelector('.roomChatTicker svg')
  assert.equal(await lobby.locator('#roomSeats li').count(),1)
  assert(await lobby.locator('.roomChatTicker').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
  assert.equal(await lobby.innerText('.chatRoll'),'Chat')
  await lobby.tap('.roomChatTicker svg')
  assert.equal(await lobby.innerText('.chatHistory h2'),'Chat')
  // A mobile keyboard can both shorten the viewport and shift its origin.
  await lobby.evaluate(()=>{
   Object.defineProperties(visualViewport,{height:{value:300,configurable:true},offsetTop:{value:75,configurable:true}})
   visualViewport.dispatchEvent(new Event('resize'))
  })
  await lobby.waitForFunction(()=>{
   const d=document.querySelector('.chatHistory'),r=d.getBoundingClientRect()
   return r.top>75&&r.bottom<375&&r.left>=16&&r.right<=innerWidth-16&&
    getComputedStyle(d.querySelector('h2')).fontFamily.includes('Bitter')
  })
  assert(await lobby.locator('.chatHistory').evaluate(el=>
   el.querySelector('.chatHead').getBoundingClientRect().top>=75&&el.querySelector('form').getBoundingClientRect().bottom<=375))
  let releaseSend
  const delayed=new Promise(resolve=>{releaseSend=resolve})
  await lobby.route('**/api/table',async route=>{
   if(route.request().postDataJSON()?.action==='chat')await delayed
   await route.continue()
  })
  await lobby.fill('#chatEntry input','Ready?')
  await lobby.tap('#chatEntry [type=submit]')
  await lobby.waitForSelector('.chatHistory .own')
  assert.equal(await lobby.inputValue('#chatEntry input'),'')
  releaseSend()
  await lobby.waitForSelector('.chatRoll span:text("Ready?")',{state:'attached'})
  assert.equal(await lobby.locator('.chatHistory .own').count(),1)
  assert(await lobby.locator('.chatHistory input:focus').count())
  await lobby.touchscreen.tap(6,180)
  await lobby.waitForSelector('.chatHistory',{state:'detached'})
  await lobby.evaluate(()=>{
   delete visualViewport.height
   delete visualViewport.offsetTop
   visualViewport.dispatchEvent(new Event('resize'))
  })
  await lobby.waitForSelector('.chatRoll span:text("Ready?")')
  for(let i=1;i<6;i++)await act(i,'join')
  await act(1,'chat',{game:0,text:'Yes!'})
  await lobby.waitForSelector('.chatRoll span:text("Yes!")')
  await lobby.tap('.roomChatTicker')
  await lobby.waitForSelector('.chatHistory input:focus')
  await lobby.waitForSelector('.chatHistory span:text("Yes!")')
  await capture(lobby,'lobby-chat')
  await lobby.touchscreen.tap(6,180)
  await lobby.waitForSelector('.chatHistory',{state:'detached'})
  await lobby.tap('.roomChatTicker')
  await lobby.waitForSelector('.chatHistory input:focus')
  await lobby.tap('[aria-label="Close chat"]')
  await lobby.close()
  for(let i=1;i<6;i++)await act(i,'lobbyReady',{game:0,value:true})
  await act(0,'start',{rev:11})
  const host=await device(0,320,568),guest=await device(1,390,844)
  await capture(host,'counter')
  await host.tap('.hand .selectable')
  await host.tap('[data-play-card]')
  await host.waitForSelector('[data-phase=place]')
  const original=await host.locator('.formation.yours').boundingBox()
  await host.tap('#tableChat')
  await host.fill('#chatEntry input','Still typing')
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
  assert.equal(await host.inputValue('.personal #chatEntry input'),'Still typing')
  assert(await host.locator('#chatEntry input:focus').count())
  await host.waitForSelector('.chatCall',{state:'detached'})
  assert(await host.locator('.ticker strong').isVisible())
  assert.equal(await host.inputValue('.personal #chatEntry input'),'Still typing')
  await host.keyboard.press('Escape')
  assert.equal(await host.locator('#chatEntry').count(),0)
  assert(await host.locator('[data-phase=place]').isVisible())
  // Delay the response after the server saves it. The next poll can
  // acknowledge the send first, even while a second reply is queued.
  let acknowledge,seen
  const hold=new Promise(resolve=>{acknowledge=resolve})
  const saved=new Promise(resolve=>{seen=resolve})
  let first=true,throttled=false
  await host.route('**/api/table',async route=>{
   const body=route.request().postDataJSON()
   if(body.action!=='chat')return route.continue()
   if(body.text==='Next one'&&!throttled){
    throttled=true
    return route.fulfill({status:429,json:{error:'Wait a moment before sending again.'}})
   }
   if(body.text==='Unsent')return route.abort()
   if(!first)return route.continue()
   first=false
   const response=await route.fetch()
   seen()
   await Promise.race([hold,new Promise(resolve=>setTimeout(resolve,4000))])
   await route.fulfill({response})
  })
  await host.tap('#tableChat')
  await host.fill('#chatEntry input','<b>Thanks!</b>')
  await host.press('#chatEntry input','Enter')
  assert.equal(await host.locator('.chatCall span:last-child').textContent({timeout:450}),'<b>Thanks!</b>')
  await saved
  await host.tap('.chatCall')
  await host.fill('#chatEntry input','Next one')
  await host.press('#chatEntry input','Enter')
  assert.deepEqual((await host.locator('.chatHistory .own span').allTextContents()).slice(-2),['<b>Thanks!</b>','Next one'])
  await guest.waitForSelector('.chatCall')
  assert.equal(await guest.locator('.chatCall span:last-child').textContent(),'<b>Thanks!</b>')
  acknowledge()
  await host.waitForFunction(()=>document.querySelectorAll('.chatHistory .own[aria-busy]').length===0)
  assert(throttled)
  await host.fill('#chatEntry input','Unsent')
  await host.press('#chatEntry input','Enter')
  await host.waitForSelector('.chatHistory small:not(:empty)')
  assert.equal(await host.inputValue('#chatEntry input'),'Unsent')
  assert(! (await host.innerText('.chatHistory [role=log]')).includes('Unsent'))
  await host.fill('#chatEntry input','')
  await host.tap('[aria-label="Close chat"]')
  await host.waitForSelector('.chatHistory',{state:'detached'})
  assert.equal(await guest.locator('.chatCall b').count(),1)
  await guest.tap('#tableChat')
  assert(await guest.locator('.chatCall').isVisible())
  await guest.fill('#chatEntry input','My reply')
  await host.tap('.yours [data-pick] .vacant')
  await host.waitForSelector('.commitMove,.yours .playing')
  if(await host.locator('.commitMove').count())await host.tap('.commitMove')
  await host.waitForFunction(()=>document.querySelector('.yours .playing')!==null)
  await guest.waitForSelector('.rivals .playing')
  assert.equal(await guest.inputValue('.personal #chatEntry input'),'My reply')
  assert(await guest.locator('#chatEntry input:focus').count())
  await guest.tap('#chatEntry [aria-label="Cancel message"]')
  assert.equal(await guest.locator('#chatEntry').count(),0)
  await guest.reload()
  await guest.waitForSelector('#tableChat')
  assert.equal(await guest.locator('.chatCall').count(),0)
  await guest.tap('.shared .ticker')
  await guest.waitForSelector('.chatHistory [role=log] p')
  const history=await guest.innerText('.chatHistory [role=log]')
  assert.equal(history.split('Next one').length,2,history)
  assert.equal(history.split('<b>Thanks!</b>').length,2,history)
  assert(history.includes('Ready?')&&history.includes(sample)&&!history.includes('thinking'),history)
  await capture(guest,'play-history')
  assert(await guest.locator('.chatHistory').evaluate(d=>{
   const r=d.getBoundingClientRect()
   return r.left>=16&&r.top>=12&&r.bottom<innerHeight&&
    getComputedStyle(d.querySelector('h2')).fontFamily.includes('Bitter')
  }))
  await guest.touchscreen.tap(5,100)
  await guest.waitForSelector('.chatHistory',{state:'detached'})
  assert.deepEqual(errors,[])
  console.log('PASS six seats, two mobile clients, ticker chat, expiry, Escape, placement and reconnect')
 }catch(e){
  for(const [i,ctx] of browser.contexts().entries())await capture(ctx.pages()[0],'error'+i)
  throw e
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
