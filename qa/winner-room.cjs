// A completed room from a guest's perspective. Only the transport is mocked.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const code='ABCDEF2345',me=2
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [n,width,height] of [[6,320,568],[4,390,680],[6,844,390]]){
   const names=['Alexandria','Christophe','Wilhelmina','Anastasiya','Alessandro','Maximilian'].slice(0,n)
   const g=table({names,seed:5})
   for(let k=0;g.q&&k<400;k++)g.advance(g.q.type==='rps'&&g.q.i!==g.g.turn?1:0)
   assert(!g.q)
   const snapshot=g.snapshot(me)
   const p=await browser.newPage({viewport:{width,height},ignoreHTTPSErrors:true,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(10000)
   const ready=[0]
   let rev=123
   await p.route('**/api/leaderboard*',r=>r.fulfill({json:[{seat:null},{seat:width===320?me:0,name:names[0]}]}))
   await p.route('**/api/table*',r=>{
    if(r.request().postDataJSON().action==='ready'){
     ready.splice(0,1,...names.map((_,i)=>i))
     rev++
    }
    return r.fulfill({json:{finishId:'test',code,me,names,snapshot,rev,game:1,status:'finished',ready}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   const button=p.locator('#readyCount')
   await button.waitFor()

   await button.tap()
   await p.waitForSelector('.winnerShow')
   const title=await p.innerText('#winnerName')
   const winner=(snapshot.v.winners[0]+me)%n
   assert.equal(title,names[winner]+' wins!')
   const total=await p.innerText('#winnerTotal')
   const cards=p.locator('.winnerShow .winnerCard')
   assert.equal(await cards.count(),6)
   const points=await cards.evaluateAll(cards=>cards.map(card=>{
    const face=card.querySelector('.fullArt'),box=face.getBoundingClientRect()
    const title=face.querySelector('.topline span'),score=face.querySelector('.topline b')
    if(!title.innerText.trim()||title.getBoundingClientRect().bottom>box.top+box.height*.25||
       score.getBoundingClientRect().top<box.top+box.height*.7||!score.querySelector('svg').getClientRects().length||
       face.querySelector('.ability').getClientRects().length)throw Error('Expected compact hand face')
    return parseInt(score.innerText)
   }))
   assert.equal(points.reduce((a,b)=>a+b,0),parseInt(total))
   assert.equal(await p.locator('.winnerBurst i').count(),0)
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/guest'+width+'.png'})
   await p.tap('.winnerShow')
   await p.waitForSelector('.matchFinal')
   assert.equal(await p.innerText('.victor .score'),total)
   await p.waitForSelector('.hofAward')
   assert.equal(await p.innerText('.hofAward span span'),(width===320?'You':names[0])+' played the')
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/score'+width+'.png'})
   await p.tap('.hofAward')
   await p.tap('.hofModal button')
   await p.tap('.roomChatTicker')
   assert(await p.locator('.chatHistory [role=log] p').count()>1)
   await p.fill('.chatHistory input','Well played!')
   await p.tap('[aria-label="Close chat"]')
   await p.tap('.roomChatTicker')
   assert.equal(await p.inputValue('.chatHistory input'),'Well played!')
   await p.tap('[aria-label="Close chat"]')
   assert.deepEqual(errors,[])
   console.log('Guest PASS',width,title,total)
   await p.close()
  }
 }finally{await browser.close()}
})()
