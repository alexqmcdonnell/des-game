// Reproduce a gift from the recipient and spectator seats without opening a room.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const names=['Alex','Jo','Ren','Max','Ruby','Mia'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const me of [0,2]){
   const g=table({names,seed:7})
   g.advance(g.q.options.findIndex(o=>o.id===16))
   g.advance(0)
   g.advance(0)
   assert.equal(g.q.type,'offer')
   const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true})
   p.setDefaultTimeout(10000)
   let sent=false
   await p.route('**/api/table*',route=>route.fulfill({json:{
    code,me,rev:sent?101:100,names,game:1,status:'playing',snapshot:g.snapshot(me)
   }}))
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   await p.waitForSelector('.yours [data-slot]')
   g.advance(0)
   sent=true
   const title=await p.locator('.spotlight .spot > b').textContent()
   assert.equal(title,'Christmas Spirit → '+(me?'Alex’s':'Your')+' hand')
   console.log('PASS',title)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
