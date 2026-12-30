// Run against a local Testing shell. Stub the table API with a seeded Riff Off.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),pause=n=>new Promise(r=>setTimeout(r,n))
;(async()=>{
 const {table}=await import('../online/engine.mjs'),M=await import('../lineup.mjs'),{botView}=await import('../checkpoint.mjs')
 const base=new URL(process.argv[2]).origin
 const names=['Alex','Des','Jo'],code='ABCDEF2345'
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
 for(const [seat,a,b] of [[0,0,1],[1,1,1],[2,1,0],[3,0,0]]){
 let g,rev=1,lock=null,chat=[{seat:0,id:1,text:'Old message'}]
 for(let seed=0;seed<100;seed++){
 g=table({seed,names})
 while(g.q&&g.q.type!=='riff')g.advance(M.bot(botView(g.g,g.q.i),g.q))
 if(g.q)break
 }
 const {i,j}=g.q,me=[i,j,names.findIndex((_,k)=>k!==i&&k!==j),null][seat]
 const p=await browser.newPage({viewport:{width:[390,320,844,1280][seat],height:[844,568,390,720][seat]},isMobile:true,hasTouch:true,reducedMotion:seat!==1?'no-preference':'reduce'})
 const errors=[];p.on('pageerror',err=>errors.push(err.message));p.setDefaultTimeout(12000)
 await p.route('**/testing/api/table*',r=>{
 const {action,index,text}=r.request().postDataJSON()
 if(action==='move'){assert.equal(index,seat===0?a:b);lock=me;rev++}
 if(action==='chat')chat.push({seat:me,id:2,text})
 return r.fulfill({json:{code,game:1,rev,names,me,chat,publicView:me===null?g.publicView():undefined,status:me===null?'watching':'playing',snapshot:me===null?g.publicView():g.snapshot(me,true,lock)}})})
 await p.addInitScript(code=>localStorage.setItem('testing.des.online.seat.'+code,'1'.repeat(64)),code)
 await p.goto(base + '/testing/online.html#'+code)
 let f=p.frames()[1]
 try{
 await f.waitForSelector('.riffPanel');await pause(480)
 if(me!=null){
 assert.equal(await f.innerText('.riffPill'),'Chat')
 await f.tap('.riffPill')
 // Simulate a keyboard opening and panning the outer Testing viewport.
 for(const offsetTop of [0,38]){
  await p.evaluate(offset=>{
   const view=window.visualViewport
   Object.defineProperties(view,{height:{configurable:true,value:innerHeight*.54},offsetTop:{configurable:true,value:offset}})
   view.dispatchEvent(new Event(offset?'scroll':'resize'))
  },offsetTop)
  const keyboard=await p.evaluate(()=>visualViewport.offsetTop+visualViewport.height)
  const box=await f.locator('.riffChat form').boundingBox()
  assert(Math.abs(keyboard-box.y-box.height-6)<2,'Composer sits just above the keyboard')
 }
 await p.evaluate(()=>{
  delete visualViewport.height
  delete visualViewport.offsetTop
  visualViewport.dispatchEvent(new Event('resize'))
 })
 await f.tap('.riffChat [aria-label="Cancel message"]')
 assert.equal(await f.locator('.riffPanel.keyboardUp').count(),0)
 await f.tap('.riffPill')
 await f.fill('.riffChat input','Trust me!')
 await f.press('.riffChat input','Enter')
 await f.waitForSelector('.riffPill:has-text("Trust me!")')
 }
 assert.equal(await f.locator('.riffGuide svg').count(),6)
 assert.deepEqual(await f.locator('.riffGuide>div').allTextContents(),M.cards[22].condition.split(/ (?=Both Harmony:|Both Solo:|One Solo:)/).slice(1))
 assert.equal(await f.locator('.riffChat [role=log]').count(),0)
 assert(await f.locator('.riffPanel').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 if(me===null)assert.equal(await f.locator('.riffPill').count(),0)
 if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/riff'+seat+'.jpg'})
 if(seat<2){
 await f.locator('.riffActions button').nth(seat?b:a).tap()
 await f.waitForSelector('.riffActions',{state:'detached'})
 }else assert.equal(await f.locator('.riffActions').count(),0)
 g.advance(a);g.advance(b);lock=null;rev++
 await f.waitForSelector('.riffResult.pop')
 const result=await f.innerText('.riffResult strong')
 assert.equal(result,a!==b?'Betrayal!':a?'Double Solo!':'Perfect harmony!')
 console.log(seat,await f.locator('.riffResult').innerText())
 await f.waitForSelector('.riffPanel',{state:'detached'})
 if(me!==null)await f.waitForSelector('.personal')
 if(me!==null){
 await f.locator('.ticker').first().tap()
 await f.waitForSelector('.chatHistory[open]')
 assert.equal(await f.locator('.chatDetails').count(),0)
 assert((await f.innerText('.chatHistory')).includes('Trust me!'))
 }
 assert.deepEqual(errors,[])
 console.log('PASS',seat)
 }finally{await p.close()}
 }
 }finally{await browser.close()}
})()
