// Reach Optimize with seven real cards and check every tap target in the fan.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [n,width,height] of [[6,390,844],[4,417,720],[4,320,568],[4,430,932],[6,844,390],[6,1280,760]]){
   const names=['Alex','Jo','Ren','Dave','Mia','Zoe'].slice(0,n)
   const game=table({seed:n===6?3:1,names})
   for(let k=0;k<250&&!(game.q.optimize&&game.g.hands[game.q.i].length===7);k++)
    game.advance(game.q.type==='rps'&&game.q.i!==game.g.turn?1:0)
   const me=game.q.i,snapshot=game.snapshot(me)
   const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:true,ignoreHTTPSErrors:true,reducedMotion:'reduce'})
   await p.route('**/api/table*',r=>r.fulfill({json:{code,names,me,game:1,status:'playing',rev:100,snapshot}}))
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html?scores=live#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   await p.waitForSelector('#startSwap')
   assert.equal(await p.locator('#scoring,[data-points],.scoreCount,.peekMath,#tableSettings .viewSettings').count(),0)
   await p.evaluate(()=>document.fonts.ready)
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/fan'+width+'.jpg'})
   const cards=await p.locator('.hand .playing').evaluateAll(els=>els.map(el=>{
    const {left,right,top,bottom}=el.getBoundingClientRect()
    return {left,right,top,bottom,angle:parseFloat(getComputedStyle(el).rotate),
     hit:el.contains(document.elementFromPoint((left+right)/2,(top+bottom)/2))}
   }))
   assert.equal(cards.length,7)
   console.log(width,Math.round(cards[0].left),Math.round(width-cards[6].right),cards[0].angle,cards[6].angle)
   assert(cards.every(c=>c.hit&&c.left>=0&&c.right<=width&&c.bottom<=height))
   if(width<height){
    const team=await p.locator(".pitch .formation").boundingBox()
    const area=await p.locator(".handarea").boundingBox()
    assert(team.height>area.height*1.35,"A single fan should leave most of the space for the team")
    assert(team.y+team.height<Math.min(...cards.map(c=>c.top)))
    assert(cards[0].angle<0&&cards[6].angle>0)
    assert(cards[6].right-cards[0].left>width*.88)
   }
   await p.close()
  }
 }finally{await browser.close()}
})()
