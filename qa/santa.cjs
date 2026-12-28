// Reproduce a gift from the recipient, giver and uninvolved seats without opening a room.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const names=['Alex','Jo','Ren','Max','Ruby','Mia'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [me,width,height] of [[0,320,568],[1,390,844],[2,390,844],[0,1280,720]]){
   const g=table({names,seed:7})
   g.advance(g.q.options.findIndex(o=>o.id===16))
   g.advance(0)
   g.advance(0)
   assert.equal(g.q.type,'offer')
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<900,ignoreHTTPSErrors:!!process.env.QA_INSECURE})
   p.setDefaultTimeout(10000)
   let sent=false
   await p.route('**/api/table*',route=>route.fulfill({json:{
    code,me,rev:sent?101:100,names,game:1,status:'playing',snapshot:g.snapshot(me)
   }}))
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   await p.waitForSelector('.yours [data-slot]')
   const giver=g.q.i
   await p.evaluate(()=>{
    window.spotted=false
    new MutationObserver(()=>{if(document.querySelector('.spotlight .spot'))window.spotted=true}).observe(document.body,{childList:true,subtree:true})
   })
   g.advance(0)
   sent=true
   if(me!==0&&me!==giver){
    await p.waitForFunction(()=>document.querySelector('.ticker')?.textContent.includes('gave a card'))
    assert.equal(await p.evaluate(()=>window.spotted),false)
    console.log('PASS private gift, public hand transfer')
    await p.close()
    continue
   }
   const title=await p.locator('.spotlight .spot > b').textContent()
   assert.equal(title,'Christmas Spirit → '+(me?'Alex’s':'Your')+' hand')
   const style=await p.locator('.spotlight .spot > b').evaluate(el=>{
    const type=node=>{
     const s=getComputedStyle(node)
     return [s.fontFamily,s.fontSize,s.fontWeight,s.lineHeight,s.letterSpacing]
    }
    return {caption:type(el),ticker:type(document.querySelector('#board .ticker')),color:getComputedStyle(el).color}
   })
   assert.deepEqual(style.caption,style.ticker)
   assert.equal(style.caption[2],'400')
   assert.equal(style.color,'rgb(255, 255, 255)')
   if(process.env.ARTIFACTS){
    await p.waitForTimeout(450)
    await p.screenshot({path:process.env.ARTIFACTS+'/Santa-'+width+'.png'})
   }
   console.log('PASS',width,title)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
