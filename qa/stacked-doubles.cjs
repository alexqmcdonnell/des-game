// Render a finished fixture through the multiplayer client without contacting any room.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const names=['Alex','Ruby','Miles','Vera'],code='ABCDEF2345'
 const game=table({seed:1,names})
 for(let i=0;game.q&&i<500;i++)game.advance(game.q.type==='rps'&&game.q.i!==game.g.turn?1:0)
 assert.ok(!game.q)
 game.g.rows=[[4,8,4,7,4,18],[14,7,8,6,10,16],[16,17,10,0,11,1],[4,15,2,10,17,14]]
 game.g.log=[]
 game.g.winners=[0]
 const snapshot=game.snapshot(0)
 assert.deepEqual(snapshot.v.players.map(p=>parseInt(p.score)),[29,16,15,20])
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[390,844],[320,568],[1280,760]]){
   const page=await browser.newPage({viewport:{width,height},ignoreHTTPSErrors:true,isMobile:width<900,hasTouch:true,reducedMotion:width===320?'reduce':'no-preference'})
   page.setDefaultTimeout(7000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.route('**/api/table*',r=>r.fulfill({json:{code,names,me:0,status:'finished',ready:[0,1,2,3],game:1,rev:100,snapshot}}))
   await page.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await page.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4182/').href,{waitUntil:'domcontentloaded'})
   const team=page.locator('#lineup-0')
   await team.waitFor({timeout:10000})
   assert.equal(await team.locator('.lineupTitle strong').innerText(),'29 ★')
   assert.equal(await team.locator('#result-0-1 b').innerText(),'24 ★')
   for(const side of ['right','left','up'])assert.equal(await team.locator('.scoreMark.'+side).innerText(),'×2')
   await page.locator('[data-team="3"]').tap()
   await page.locator('[data-team="0"]').tap()
   await page.waitForTimeout(1200)
   await team.evaluate(el=>{for(let p=el.parentElement;p;p=p.parentElement)if(p.scrollHeight>p.clientHeight)p.scrollTop=p.scrollHeight})
   await page.waitForTimeout(500)
   if(process.env.ARTIFACTS)await team.screenshot({path:process.env.ARTIFACTS+'/pickle-'+width+'.png'})
   assert.deepEqual(errors,[])
   console.log(width,'Pickle 24, team 29, all three multipliers')
   await page.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
