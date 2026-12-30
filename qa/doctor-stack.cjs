// Run with node qa/doctor-stack.cjs <Testing origin>. All table traffic is local.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const {stackSize}=await import('../lineup.mjs')
 const base=new URL(process.argv[2]).origin
 const names=['Alex','Des','Jo','A','B','C'],code='ABCDEF2345'
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[390,844],[320,568],[1200,800]]){
   const t=table({seed:6,names}),me=t.q.i
   t.g.rows[me].splice(0,6,null,13,4,8,7,2)
   t.g.trash.push(13)
   for(const select of [o=>o.id===0,o=>o.slot===0,o=>o.id===13])t.advance(t.q.options.findIndex(select))
   assert.equal(t.q.type,'recoverTo')
   const k=t.q.options.findIndex(o=>o.slot===1)
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<600,reducedMotion:width===320?'reduce':'no-preference'})
   let rev=1
   await p.route('**/testing/api/table*',r=>{
    const {action,index}=r.request().postDataJSON()
    if(action==='move'){assert.equal(index,k);t.advance(index);rev++}
    return r.fulfill({json:{code,game:1,rev,names,me,chat:[],status:'playing',snapshot:t.snapshot(me,true)}})
   })
   await p.addInitScript(code=>localStorage.setItem('testing.des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(base+'/testing/online.html#'+code)
   const f=p.frames()[1]||p.mainFrame()
   const dest=f.locator('.yours [data-pick="'+k+'"] button').first()
   await dest.tap()
   assert.equal(await f.innerText('.commitMove'),'Stack')
   await f.locator('.cancelMove').tap()
   assert.equal(rev,1)
   await dest.tap()
   const move=p.waitForResponse(r=>r.url().includes('/testing/api/table')&&r.request().postDataJSON()?.action==='move')
   await f.locator('.commitMove').tap()
   await move
   assert.equal(stackSize(t.g.rows[me][1]),2)
   assert.deepEqual(t.g.trash,[])
   await p.close()
  }
 }finally{await browser.close()}
})()
