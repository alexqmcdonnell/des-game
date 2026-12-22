// Actual six-seat game. Only the network transport is simulated.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const code='ABCDEF2345',names=['Alex','Des','Vera','Eli','Ruby','Kim']
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,solo,merge] of [[390,844,false,true],[320,568,false,true],[1280,800,false,true],[390,844],[320,568],[1280,800],[390,844,true]]){
   const game=table({seed:365,names}),errors=[],moves=[]
   if(merge){
    // Leave the first Chef unstacked. After a lap, play a second one across the board.
    for(let seat=0;seat<7;seat++){
     game.advance(0)
     game.advance(game.q.options.findIndex(o=>o.slot===(seat===6?5:0)))
     if(seat<6&&game.q.type==='endTurn')game.advance(0)
    }
    assert.equal(game.q.type,'endTurn')
   }
   const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:true,ignoreHTTPSErrors:true,reducedMotion:width===390?'no-preference':'reduce'})
   p.setDefaultTimeout(6000)
   p.on('pageerror',e=>errors.push(e.message))
   await p.route('**/api/table*',async r=>{
    const {action,index}=r.request().postDataJSON()
    if(action==='move'){
     for(const i of [index].flat()){game.advance(i);moves.push(i)}
    }
    await r.fulfill({json:{code,names,me:0,game:1,status:'playing',rev:100+moves.length,snapshot:game.snapshot(0)}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   if(solo){
    await p.addInitScript(()=>{
     localStorage.setItem('des.tour.v1','done')
    })
    await p.goto(new URL('index.html?players=6',process.argv[2]||'http://127.0.0.1:4182/').href)
    await p.tap('.qsStart')
    await p.evaluate(()=>{
     const random=Math.random
     Math.random=()=>{Math.random=random;return 365/4294967296}
    })
    await p.tap('.aiDone')
   }else await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4182/').href)
   try{
    const chef=p.locator('.hand .playing:has(.art13)').first()
    const slot=p.locator('.yours [data-slot="0"] button')
    if(merge){
     const other=p.locator('.yours [data-slot="5"] button')
     await slot.tap()
     await p.waitForSelector('#stackFromHand')
     await other.tap()
     assert.equal(await p.innerText('.commitMove'),'Stack')
     await p.tap('.cancelMove')
     assert.deepEqual(moves,[])
     await slot.tap()
     if(width===320){
      await p.tap('#stackFromHand')
      await p.tap('.commitMove')
      await p.waitForSelector('.yours [data-slot="0"] .chefCount')
      await slot.tap()
     }else await other.tap()
     await p.tap('.commitMove')
     await p.waitForSelector('.yours [data-slot="5"] .vacant')
     assert.equal(game.snapshot(0).v.players[0].slots[0].height,width===320?3:2)
     assert.equal(game.g.hands[0].length,width===320?2:3)
     assert.deepEqual(errors,[])
     console.log('PASS team stacking',width)
     await p.close()
     continue
    }
    async function drag(){
     const a=await chef.boundingBox(),b=await slot.boundingBox()
     await p.mouse.move(a.x+a.width/2,a.y+a.height/2)
     await p.mouse.down()
     await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:12})
     await p.mouse.up()
    }
    await chef.waitFor()
    const copy=chef.locator('.ability>span')
    assert.equal((await copy.textContent()).replaceAll('\u00a0',' '),'Stack Chefs in this slot for +2★ each. Stacking doesn’t count as a move.')
    assert.equal(await copy.locator('small').textContent(),'Stacking doesn’t count as a move.')
    await p.evaluate(()=>document.fonts.ready)
    await drag()
    await p.tap('.commitMove')
    await p.waitForSelector('#board[data-phase=endTurn] #passTurn')
    await p.waitForTimeout(700)
    const badge=p.locator('.yours [data-stack-hand] .mowTag')
    assert.equal(await badge.innerText(),'Stack?')
    await slot.tap()
    assert.equal(await p.innerText('.commitMove'),'Stack')
    assert.equal(await p.innerText('.moveChoice b'),'Add to Chef’s stack?')
    assert.equal(await p.innerText('.moveChoice small'),'Stacking doesn’t count as a move.')
    assert(await p.locator('.moveChoice small').isVisible())
    if(process.env.ARTIFACTS){await p.waitForTimeout(600);await p.locator('.personal').screenshot({path:process.env.ARTIFACTS+'/confirm-stack'+width+'.png'})}
    await p.tap('.cancelMove')
    await p.tap('#changeDes')
    if(!solo)assert.equal(moves.length,2)
    await drag()
    assert.equal(await p.innerText('.commitMove'),'Stack')
    assert.equal(await p.innerText('.moveChoice b'),'Add to Chef’s stack?')
    assert.equal(await p.innerText('.moveChoice small'),'Stacking doesn’t count as a move.')
    await p.tap('.commitMove')
    await p.waitForSelector('#board[data-phase=endTurn] #passTurn')
    await p.waitForTimeout(700)
    const labelBox=await badge.boundingBox(),countBox=await slot.locator('.chefCount').boundingBox()
    assert(labelBox.y+labelBox.height<=countBox.y,'Stack prompt overlaps the count')
    if(process.env.ARTIFACTS)await p.locator('.personal').screenshot({path:process.env.ARTIFACTS+'/stack'+width+'.png'})
    assert.equal(await badge.innerText(),'Stack?')
    await slot.tap()
    await p.tap('.commitMove')
    await p.waitForSelector('#board[data-phase=waiting]')
    assert.equal(await badge.count(),0)
    if(solo){
     assert.equal(await slot.locator('.chefCount').innerText(),'3')
    }else{
     assert.equal(moves.length,6)
     assert.equal(game.snapshot(0).v.players[0].slots[0].height,3)
     assert.equal(game.g.turn,1)
    }
    assert.deepEqual(errors,[])
    console.log('PASS three chefs',width,solo?'solo':'online')
   }catch(e){console.error(errors,await p.locator('#board').getAttribute('data-phase'),await p.locator('.cue').allTextContents(),moves);throw e}
   await p.close()
  }
 }finally{await browser.close()}
})()
