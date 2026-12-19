const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Rose','Kai'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
 for(const [width,height,rules] of [[320,568,14],[390,844,14],[390,844,13]]){
 const t=table({seed:124,names,rules,peaceful:true,moves:[0,0,2,0,1,0,3,1,1,4,1,1,3]})
 const before=t.snapshot(1),k=t.q.options.findIndex(o=>o.card.meal)
 assert(k>=0)
 t.advance(k)
 const after=t.snapshot(1)
 const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'no-preference'})
 p.setDefaultTimeout(10000)
 let moved=false
 p.on('pageerror',e=>console.log(e))
 await p.route('**/api/table*',r=>{
 const q=r.request().postDataJSON()
 if(q.action==='move')moved=true
 return r.fulfill({json:{code,me:1,game:1,names,status:'playing',rev:14+Number(moved),snapshot:moved?after:before}})
 })
 await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
 await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
 await p.waitForSelector('.art9 .growthCount')
 await p.locator('[data-pick="'+k+'"] button:has(.art9)').first().tap()
 await p.waitForSelector('.commitMove')
 assert((await p.locator('body').innerText()).includes('Meal discarded. Take at '+(rules===14?2:0)+'★.'))
 await p.evaluate(()=>{window.moves=[];new MutationObserver(records=>{
  for(const rec of records)for(const el of rec.addedNodes)if(el.matches?.('.directPlay'))moves.push([el.querySelectorAll('.art9').length,el.querySelectorAll('.growthCount,.tuckedBack').length])
 }).observe(document.body,{childList:true})})
 await p.locator('.commitMove').first().tap()
 await p.waitForSelector('.hand .art9')
 assert.equal(await p.locator('.hand .growthCount,.hand .tuckedBack').count(),0)
 const moves=await p.evaluate(()=>window.moves)
 assert.deepEqual(moves,[[1,0]])
 console.log(width,'confirmed Dining, bare in flight and in hand')
 await p.close()
 }
 }finally{await b.close()}
})()
