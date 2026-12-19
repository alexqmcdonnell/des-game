// A normal move, then the next turn on the same six-player board.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const names=['Alex','Mia','Tom','Moe','Sam','Max'],code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,reduce] of [[320,568,false],[390,844,false],[390,844,true]]){
   const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:reduce?'reduce':'no-preference'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(14000)
   const g=table({names,seed:1})
   let rev=100
   await p.route('**/api/table*',route=>{
    const {action,index}=route.request().postDataJSON()
    if(action==='move'){for(const i of index)g.advance(i);rev++}
    return route.fulfill({json:{code,me:0,rev,names,game:1,status:'playing',snapshot:g.snapshot(0)}})
   })
   await p.addInitScript(code=>{
    localStorage.setItem('des.online.seat.'+code,'1'.repeat(64))
    window.shifts=[]
    const animate=Element.prototype.animate
    Element.prototype.animate=function(frames,options){
     if(options?.id==='cue-shift')shifts.push({duration:options.duration,easing:options.easing,phase:document.querySelector('#board').dataset.phase,frames})
     return animate.call(this,frames,options)
    }
   },code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   await p.tap('.hand .playing:has(.art6)')
   await p.tap('[data-play-card]')
   await p.tap('.yours [data-slot="0"] button')
   await p.tap('.commitMove')
   await p.waitForSelector('#board[data-phase=waiting]')
   await p.waitForTimeout(550)
   const layout=()=>p.evaluate(()=>{
    const r=s=>document.querySelector(s).getBoundingClientRect()
    const hand=r('.personal .hand'),cards=r('.formation.yours')
    return {top:cards.y,bottom:cards.bottom,hand:hand.y,center:hand.x+hand.width/2}
   })
   const resting=await layout()
   for(let i=0;g.q.i!==0&&i<50;i++)g.advance(0)
   assert.equal(g.q.type,'play')
   rev++
   await p.waitForSelector('#board[data-phase=play]')
   await p.waitForTimeout(500)
   const active=await layout()
   const moves=await p.evaluate(()=>shifts)
   assert(active.top>resting.top,JSON.stringify({resting,active}))
   for(const pos of [active,resting]){
    assert(Math.abs(pos.center-width/2)<4&&pos.hand>pos.top)
   }
   if(reduce)assert.equal(moves.length,0)
   else for(const phase of ['play','waiting']){
    const movement=moves.filter(m=>m.phase===phase)
    assert(movement.length>=5&&movement.every(m=>m.duration===500&&m.easing==='ease-in-out'&&m.frames.at(-1).scale===1),JSON.stringify(moves))
   }
   assert.deepEqual(errors,[])
   console.log('PASS',width,reduce?'reduced':'both shifts',moves.length)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
