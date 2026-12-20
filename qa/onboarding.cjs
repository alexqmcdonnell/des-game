// node qa/onboarding.cjs [local base URL]. No room or network service needed.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base=process.argv[2]||'http://127.0.0.1:4180/'
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[390,844],[320,568],[844,390],[1280,760]]){
   const p=await b.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1000,reducedMotion:width===320?'reduce':'no-preference'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   // Simulate images taking longer than the entire introduction.
   if(width===320)await p.route('**/*.webp*',async route=>{
    await new Promise(r=>setTimeout(r,2200))
    await route.abort().catch(()=>{})
   })
   await p.goto(base,{waitUntil:'domcontentloaded'})
   assert.match(await p.locator('.qsStart').innerText(),/Play vs AI/i)
   assert.match(await p.locator('.withFriends').innerText(),/Play vs friends/i)
   await p.locator('.qsStart').tap()
   assert.equal(await p.locator('.tableSize legend').innerText(),'AI opponents')
   assert.deepEqual(await p.locator('.tableSize input').evaluateAll(radios=>radios.map(r=>
    [Number(r.value),r.labels[0].innerText.trim()])),[[2,'1'],[3,'2'],[4,'3'],[5,'4'],[6,'5']])
   await p.locator('.aiDone').tap()
   for(let i=1;i<=6;i++){
    const tour=p.locator('.desTour[data-step="'+i+'"]')
    await tour.waitFor({timeout:3000})
    if(i===1){
     assert.equal(await tour.locator('#tourTitle').innerText(),'Build the optimal team')
     assert.deepEqual(await tour.locator('.tourStars').allTextContents(),['1','3','1','2','2','1'])
     assert.equal(await tour.locator('.tourStars svg:visible').count(),6)
    }
    if(i===1||i===5)assert.equal(await tour.locator('.tourSlot .tourCard').count(),6)
    if(i===3){
     assert.equal(await tour.locator('#tourText').textContent(),'Powers activate when the card is played.')
     const powers=tour.locator('.tourPower .ability')
     assert.deepEqual(await powers.locator('b').allTextContents(),['Buy in Bulk','FastPass'])
     assert.deepEqual(await powers.locator('span').allTextContents(),['Draw 2 cards.','Play another Des, then draw 1 card.'])
     await p.evaluate(()=>document.fonts.ready)
     assert(await powers.evaluateAll(panels=>panels.every(panel=>{
      const stage=panel.closest('.tourStage').getBoundingClientRect()
      const rect=panel.getBoundingClientRect()
      return rect.top>=stage.top && rect.bottom<=stage.bottom && rect.left>=stage.left && rect.right<=stage.right &&
       parseFloat(getComputedStyle(panel.querySelector('span')).fontSize)>=12
     })),'Power text must fit at '+width)
    }
    if(i===4){
     const duo=tour.locator('.tourDuo')
     assert.deepEqual(await duo.locator('.tourCard b').allTextContents(),['Skipper','Security'])
     assert.equal(await duo.locator(':scope > *').count(),2)
     assert(await duo.evaluate(async el=>{
      await Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished))
      const center=node=>{const r=node.getBoundingClientRect();return r.top+r.height/2}
      const mid=center(el.closest('.tourStage'))
      return [...el.children].every(card=>Math.abs(center(card)-mid)<1)
     }),'Center both attack cards at '+width)
     assert.equal(await tour.locator('#tourText').textContent(),'Starting in round 3, some cards can attack. Some attacks can be blocked.')
    }
    if(i===6){
     if(width!==320){
      assert.equal(await tour.locator('.scoreMark').count(),1)
      assert.equal(await tour.locator('.tourTotal').textContent(),'13 ★')
     }
     await tour.locator('.tourScored').waitFor({timeout:4000})
     assert.equal(await tour.locator('.scoreMark').count(),2)
     assert.equal(await tour.locator('.scoreMark.right').count(),1)
     assert.equal(await tour.locator('.scoreMark.down').count(),1)
     assert.equal(await tour.locator('.tourTotal').textContent(),'13 ★ → 16 ★')
     assert.deepEqual(await tour.locator('.tourStars').allTextContents(),['1','6','1','4','2','2'])
     assert.equal(await tour.locator('#tourTitle').textContent(),'Make every star count.')
     assert.equal(await tour.locator('#tourText').textContent(),'Find the best way to position your team for maximum score. May the best Des win!')
    }
    if(i===2){
     const hand=tour.locator('.tourFan .tourCard')
     if(width!==320){
      assert.equal(await hand.count(),3)
      assert.equal(await tour.locator('.tourSlot:empty').count(),6)
     }
     const played=tour.locator('.tourSlot .tourCard')
     await played.waitFor()
     await played.evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
     assert.equal(await played.locator('b').textContent(),'Jockey')
     assert.equal(await tour.locator('.tourSlot:first-child .tourCard').count(),1)
     assert.equal(await hand.count(),2)
     assert.equal(await tour.locator('.tourSlot:empty').count(),5)
    }
    const ok=await tour.evaluate(el=>{
     const b=el.querySelector('.tourNext').getBoundingClientRect()
     return b.bottom<=innerHeight&&b.top>=0&&el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1
    })
    assert(ok,'tour fit at '+width+' × '+height+', step '+i)
    if(width===320)assert.match(await tour.locator('img').first().evaluate(el=>getComputedStyle(el).backgroundImage),/^url\("data:image/)
    if(process.env.ARTIFACTS&&width===390){
     await p.waitForTimeout(i===5?1500:1080)
     await p.screenshot({path:process.env.ARTIFACTS+'/tour'+i+'.png'})
    }
    await tour.locator('.tourNext').tap()
   }
   await p.waitForSelector('.cue')
   assert.equal(await p.evaluate(()=>localStorage.getItem('des.tour.v1')),'done')
   await p.reload({waitUntil:'domcontentloaded'})
   await p.locator('.qsTeach').tap()
   await p.locator('.tourNext').tap()
   assert.equal(await p.locator('.tourTop button').innerText(),'')
   assert.ok(await p.locator('.tourClose svg').isVisible())
   await p.locator('.tourBack').tap()
   assert.equal(await p.locator('.desTour').getAttribute('data-step'),'1')
   assert.ok(await p.locator('.tourBack').isHidden())
   await p.getByRole('button',{name:'Close How to play'}).tap()
   await p.waitForSelector('.desTour',{state:'detached'})
   await p.locator('.qsStart').tap()
   await p.locator('.aiDone').tap()
   await p.waitForSelector('.cue',{timeout:4500})
   await p.goto(base,{waitUntil:'domcontentloaded'})
   await p.locator('.withFriends').tap()
   await p.waitForSelector('#roomForm')
   assert.equal(await p.locator('#roomHeading').textContent(),'Play vs friends')
   assert.equal(await p.locator('.roomPanel .roomLinks').count(),0)
   await p.tap('.menuBack')
   await p.tap('.qsStart')
   await p.waitForSelector('.aiDone')
   await p.tap('.aiBack')
   await p.waitForSelector('.qsStart')
   assert.deepEqual(errors,[])
   await p.close()
   console.log('PASS',width,height)
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
