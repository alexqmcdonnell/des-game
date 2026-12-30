// Real six-seat engine snapshots fed through the room protocol on localhost.
// Verify that every decision control fits, without a page scroll or a clipped card.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const names=['Alex','Jo','Ren','Dave','Mia','Zoe']
const code='ABCDEF2345'
const base=new URL('online.html#'+code,process.env.TABLE_BASE||'http://127.0.0.1:4180/').href
// Sweep directly between cards, including across seats and duplicate Deses.
// Only the hovered card may change its outline. Legal attack targets keep theirs.
async function checkHover(page,phase){
 const cards=page.locator('.rivals .position .playing:visible')
 const outlines=()=>cards.evaluateAll(list=>list.map(el=>getComputedStyle(el).outline))
 await page.mouse.move(1,1)
 const original=await outlines()
 assert(original.length>1)
 for(let i=0;i<original.length;i++){
  const card=cards.nth(i)
  const {x,y,width,height}=await card.boundingBox()
  await page.mouse.move(x+width/2,y+height/2)
  const selected=await outlines()
  const changed=selected.flatMap((value,j)=>value===original[j]?[]:[j])
  const name=await card.locator('.topline span').textContent()
  assert.equal(await page.locator('.zoom.preview .topline span').textContent(),name)
  assert.deepEqual(changed,[i],phase+' · '+name+' · hovered '+i+', outlined '+changed)
 }
 await page.mouse.move(1,1)
 assert.equal(await page.locator('.zoom.preview').count(),0)
 assert.deepEqual(await outlines(),original)
 console.log(phase,'hovered',original.length,'rival cards')
}
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const fixtures={}
 for(let seed=1;seed<24;seed++){
  const g=table({seed,names,peaceful:true})
  for(let rev=8;rev<290&&g.q;rev++){
   const {i,type}=g.q
   const snapshot=g.snapshot(i)
   if(type==='target'&&g.q.trade&&!fixtures.take)fixtures.take={code,game:1,rev,names,me:i,status:'playing',snapshot}
   if(type==='finalSwap'&&snapshot.v.players[0].slots.some(c=>c?.id===18)&&!fixtures.yoga)
    fixtures.yoga={code,game:1,rev,names,me:i,status:'playing',snapshot}
   const phase=type==='play'&&g.q.extra?'extra':type
   const canReselect=type!=='tradeOut'||g.q.options.length>1
   if(canReselect&&snapshot.v.round>3&&!fixtures[phase]&&(type!=='target'||new Set(g.q.options.filter(o=>!o.pass).map(o=>o.target)).size===5))
    fixtures[phase]={code,game:1,rev,names,me:i,status:'playing',snapshot}
   g.advance(type==='rps'&&snapshot.v.turn!==0?1:0)
  }
  if(!g.q&&!fixtures.finished){
   // A two-row hand must not reserve a second row below the finished report.
   const me=g.g.hands.findIndex(hand=>hand.length>5)
   if(me>=0)fixtures.finished={code,game:1,rev:301,names,me,status:'finished',snapshot:g.snapshot(me)}
  }
  if(fixtures.take&&fixtures.yoga&&fixtures.inspect&&fixtures.finished&&fixtures.target&&fixtures.tradeOut&&fixtures.gift&&fixtures.offer&&fixtures.block&&fixtures.guess&&fixtures.extra)break
 }
 // A private reaction takes priority over earlier events in the ticker.
 for(const [seed,role] of [[9,1],[22,11]]){
  const g=table({seed,names,peaceful:true,rules:6})
  for(let rev=1;rev<270&&g.q;rev++){
   const {i,type,c}=g.q
   const snapshot=g.snapshot(i)
   // A resumed rules-6 game still chooses a hand card first.
   if(type==='target'&&g.q.trade&&!fixtures.legacyTake)
    fixtures.legacyTake={code,game:1,rev,names,me:i,status:'playing',snapshot}
   if(type==='block'&&c===role){
    fixtures[role===1?'blockRemix':'blockGift']={code,game:1,rev,names,me:i,status:'playing',snapshot}
    break
   }
   g.advance(type==='rps'&&snapshot.v.turn!==0?1:0)
  }
 }
 // Three rivals stay in the same row when the whole team is the target.
 for(let seed=1;seed<24&&!fixtures.threeRivals;seed++){
  const group=names.slice(0,4),g=table({seed,names:group})
  for(let rev=1;rev<290&&g.q;rev++){
   const {i,type}=g.q
   if(type==='rival'&&g.q.options.length===3){
    fixtures.threeRivals={code,game:1,rev,names:group,me:i,status:'playing',snapshot:g.snapshot(i)}
    break
   }
   g.advance(0)
  }
 }
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 const failures=[]
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(10000)
  page.on('pageerror',e=>failures.push(e.message))
  let state
  await page.route('**/api/table*',r=>r.fulfill({json:state}))
  await page.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
  for(const phase of (process.argv.length>2?process.argv.slice(2):['play','rival','threeRivals','target','block','blockRemix','blockGift','remix','take','tradeOut','legacyTake','inspect','yoga','gift','offer','extra','guess','recoverTo','finalSwap','finished'])){
   state=fixtures[phase]
   assert(state,'No fixture '+phase)
   if(page.url()===base)await page.reload()
   else await page.goto(base)
   await page.waitForSelector('#board[data-phase='+(state.snapshot.v.question?.type||'finished')+']')
   await page.evaluate(()=>document.fonts.ready)
   if(phase==='recoverTo'&&state.snapshot.v.question.options.length>1){
    assert.equal(await page.locator('.cue h2').innerText(),'Place or keep in hand')
    assert.equal(await page.locator('.alternative button').innerText(),'Keep in hand')
   }
   if(phase.startsWith('block')){
    assert.equal(await page.locator('.defendChoice .ui-secondary').innerText(),'Allow')
    const line=await page.locator('.ticker strong').textContent()
    assert.match(line,/ attacks with /)
    if(phase==='blockRemix'){
     assert.match(line,/ attacks with Remix$/)
     assert.match(await page.locator('.cue>span').textContent(),/^Your .+ for their .+/)
    }
   }
   if(['gift','offer'].includes(phase)){
    assert(await page.locator('.pitch').isVisible())
    const source=page.locator('.hand .selectable').first()
    await source.click()
    assert.equal(await source.getAttribute('aria-pressed'),'true')
    await source.click()
    assert.equal(await page.locator('.commitMove').count(),0)
    assert(await page.locator('.pitch').isVisible())
   }
   if(phase==='remix'){
    assert.equal(await page.locator('#lockMix').innerText(),'Confirm')
    assert.equal(await page.locator('.cue>span:visible').count(),0)
    const first=page.locator('[data-mix] .playing').first()
    await first.click()
    assert.equal(await first.getAttribute('aria-pressed'),'true')
    assert.equal(await first.evaluate(b=>getComputedStyle(b.parentElement).rotate),'-4deg')
    assert.match(await page.locator('.cue h2').innerText(),/^Move /)
   }
   if(phase==='take'){
    const q=state.snapshot.v.question
    assert(q.targetFirst&&q.trade&&q.options.at(-1).pass)
    assert.equal(await page.locator('.targetBrief [data-skip]').getAttribute('data-skip'),String(q.options.length-1))
    assert.equal(await page.locator('.seat [data-pick]').count(),q.options.length-1)
    assert.equal(await page.locator('#changeOffer,.swapAttack').count(),0)
   }
   if(phase==='tradeOut'){
    const {target,slot,options,targetFirst}=state.snapshot.v.question
    assert(targetFirst)
    assert(await page.locator('.seat.p'+target+' .lifted[data-slot="'+slot+'"]').isVisible())
    assert(await page.locator('#changeTarget').isVisible())
    assert.equal(await page.locator('[data-skip]').count(),0)
    const hand=page.locator('.hand .selectable')
    assert.equal(await hand.count(),options.length)
    for(const card of [hand.first(),hand.last()]){
     await card.click()
     assert.equal(await card.getAttribute('aria-pressed'),'true')
     const index=Number(await card.getAttribute('data-hand'))
     assert.equal(await page.locator('.swapAttack').innerText(),'Confirm')
     assert.equal(await page.locator('.swapAttack').getAttribute('data-action'),String(options.findIndex(o=>o.hand===index)))
     assert.equal(await page.locator('dialog[open]').count(),0)
    }
   }
   if(phase==='legacyTake'){
    assert.ok(await page.locator('#changeOffer').isVisible())
    await page.locator('[data-focus-rival]').first().click()
    assert.match(await page.locator('.targetBrief').innerText(),/Choose a card to take/)
    assert.equal(await page.locator('.zones[inert]').count(),1)
    assert.ok(await page.locator('#changeRival').isVisible())
    const first=page.locator('.cardTarget [data-pick] button').first()
    await first.click()
    await first.click()
    assert.equal(await page.locator('.swapAttack,.seat .lifted').count(),0)
    for(const choice of ['first','last']){
     const target=page.locator('.cardTarget [data-pick]')[choice]()
     await target.locator('button').click()
     assert.equal(await page.locator('.swapAttack').innerText(),'Confirm')
     assert.equal(await page.locator('.swapAttack').getAttribute('data-action'),await target.getAttribute('data-pick'))
     assert.equal(await page.locator('.seat .lifted').count(),1)
     assert.equal(await page.locator('dialog[open]').count(),0)
    }
   }
   if(phase==='inspect'){
    assert.equal(await page.locator('.rivals .seat:visible').count(),0)
    assert(await page.locator('.inspectHand').isVisible())
    const last=page.locator('[data-inspect] button').last()
    await last.click()
    assert.equal(await page.locator('dialog[open] [data-play-card]').innerText(),'Take')
    await page.locator('dialog[open] [data-return-card]').click()
    await page.waitForSelector('dialog[open]',{state:'detached'})
   }
   if(phase==='yoga')assert.equal(await page.locator('.poseTag').count(),state.snapshot.v.players[0].slots.filter(c=>c?.id===18).length)
   await page.mouse.move(1,1)
   const sizes=[]
   for(const [width,height] of [...(phase==="finished"?[[667,375],[568,320],[1024,550]]:[]),[320,568],[375,667],[390,844],[460,710],[844,390],[1280,720]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(85)
    const result=await page.evaluate(()=>{
     // Small displays scroll through the finished report. Every live
     // decision still fits one screen, and the report must remain reachable.
     const report=document.querySelector('.matchFinal.results')
     const scrollReport=report&&(innerWidth<=790||innerHeight<720)
     const bottom=scrollReport?document.scrollingElement.scrollHeight:innerHeight
     if(report){
      const scores=[...report.querySelectorAll('[data-show-team]:not([hidden]) .scoreStamp b')]
      const total=report.querySelector('[data-show-team]:not([hidden]) .lineupTitle strong')
      if(scores.length!==6||scores.reduce((n,s)=>n+parseInt(s.textContent),0)!==parseInt(total.textContent))throw Error('Incorrect score overlay')
     }
     const overflow=document.scrollingElement.scrollHeight-innerHeight
     const issues=[]
     if((!scrollReport&&overflow>1)||scrollY>0||document.scrollingElement.scrollWidth>innerWidth+1)issues.push('scroll '+overflow)
     for(const el of document.querySelectorAll('.seat,.hand .playing,.position.available,.cue button,.options button,.results,.targetBrief')){
      const b=el.getBoundingClientRect()
      if(b.height===0)continue
      if(b.left< -1||b.right>innerWidth+1||b.top< -1||b.bottom>bottom+1)
       issues.push([el.className,Math.round(b.top),Math.round(b.bottom)])
     }
     // Exercise the cascade, including legacy per-phase styles and narrow viewports.
     // Card lettering, icon-only steppers and the results headline have separate roles.
     const visible=selector=>[...document.querySelectorAll(selector)].filter(el=>el.offsetWidth&&el.offsetHeight)
     for(const tag of visible('.poseTag')){
      const cell=tag.closest('.position'),card=cell.getBoundingClientRect()
      const box=tag.getBoundingClientRect(),stars=cell.querySelector('.topline b').getBoundingClientRect()
      if(tag.textContent!=='+3★ if no change'||tag.scrollWidth>tag.clientWidth+1||
         box.left<card.left-1||box.right>card.right+1||box.bottom>stars.top+1)
       issues.push(['Yoga label',tag.textContent,box.left,box.bottom,stars.top])
      if(getComputedStyle(cell,'::after').animationName!=='none')issues.push('Yoga moving with reduced motion')
     }
     for(const badge of visible('.yours .protectedCard')){
      const cell=badge.closest('.position')
      const stars=cell.querySelector('.topline b')?.getBoundingClientRect()
      if(stars&&badge.getBoundingClientRect().bottom>stars.top+1)issues.push(['lock over team stars',cell.dataset.slot])
     }
     for(const score of visible('.rivals .seat .position .topline b')){
      const cell=score.closest('.position'),r=score.getBoundingClientRect()
      if(parseFloat(getComputedStyle(score).fontSize)<9)issues.push('tiny rival number')
      for(const badge of cell.querySelectorAll('.protectedCard,.chefCount')){
       const b=badge.getBoundingClientRect()
       if(Math.min(b.right,r.right)-Math.max(b.left,r.left)>1&&Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>1)issues.push('badge over rival stars')
      }
      // The first tap targets the whole seat. Check individual touch
      // areas only once the rival fills the upper board.
      if(cell.matches('.cardTarget [data-pick]')&&(cell.offsetWidth<44||cell.offsetHeight<44))
       issues.push(['narrow rival target',cell.offsetWidth,cell.offsetHeight])
     }
     const accent='rgb(32, 225, 210)',ink='rgb(11, 29, 54)',white='rgb(255, 255, 255)'
     const checkType=(el,heading)=>{
      // The narrow placement control renders its close glyph in ::before.
      const icon=el.id==='changeDes'&&getComputedStyle(el).fontSize==='0px'
      const style=getComputedStyle(el,icon?'::before':null)
      if(icon&&!style.content.includes('×'))issues.push('missing close icon')
      const size=parseFloat(style.fontSize)
      const name=el.id||el.innerText.slice(0,32)
      if(!style.fontFamily.startsWith(heading?'Bitter':'Inter')||size<(heading?16:13)||
         (heading?style.fontWeight!=='700':Number(style.fontWeight)<600))
       issues.push([name,style.fontFamily,style.fontWeight,size])
      if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)
       issues.push([name,'clipped text'])
      if(heading){
       if(style.color!==ink)issues.push([name,'heading color',style.color])
       return
      }
      const primary=el.matches('.ui-primary,.action,#lockMix,#again,.swapAttack')
      const secondary=el.matches('.ui-secondary,#changeTarget,#changeOffer,#undoMix,.defendChoice>button')
      if((primary||secondary)&&!el.matches(':hover')&&
         (style.color!==ink||style.backgroundColor!==(primary?accent:white)))
       issues.push([name,style.color,style.backgroundColor])
      if(innerWidth<innerHeight&&el.matches('#lockMix,#undoMix')&&el.offsetHeight<44)issues.push(['small swap control',name])
      if(el.offsetHeight<(el.matches('.skipAction,.ui-quiet')?34:38))issues.push([name,'short button',el.offsetHeight])
     }
     if(!report){
      const titles=visible('.cue h2,.targetBrief b,.moveChoice b')
      if(!titles.length)issues.push('Missing decision title')
      for(const title of titles)checkType(title,true)
     }
     for(const button of visible(':is(.cue,.targetBrief,.options) button:not(.playing)')){
      if(button.innerText.trim())checkType(button,false)
     }
     if(document.querySelector('.seat.canChoose')){
      const panels=visible('.rivals .seat')
      if(panels.length===3&&panels.some(el=>el.offsetTop!==panels[0].offsetTop))issues.push('three rivals split into rows')
      if(!visible('.targetBrief').length&&(!visible('.ticker').length||!visible('.cue h2').length))issues.push('missing in-place team choice')
      for(const e of panels){
       if(!e.querySelector('.rivalMat').inert)issues.push('interactive card during team choice')
       if(Math.abs(e.offsetWidth-panels[0].offsetWidth)>1||Math.abs(e.offsetHeight-panels[0].offsetHeight)>1)issues.push('uneven teams')
      }
     }
     const size=s=>Math.floor(document.querySelector(s)?.getBoundingClientRect().width||0)
     return {issues,hand:size('.hand .playing'),spot:size('.yours .position')}
    })
    if(phase==='finished'){
     if(await page.locator('.foNotice').count())await page.waitForSelector('.foNotice.arrived')
     const again=page.locator('#again')
     const pinned=await again.boundingBox()
     assert.equal((await again.innerText()).trim(),'Play Again')
     assert(pinned.height>=48&&pinned.y+pinned.height<=height&&height-pinned.y-pinned.height<32)
     await page.evaluate(()=>window.scrollTo({top:document.scrollingElement.scrollHeight,behavior:'instant'}))
     assert.equal(await page.locator('#matchReplay,#replayCount,.resultActions').count(),0)
     const team=await page.locator('.lineupColumn .finalTeam:visible').boundingBox()
     const chat=await page.locator('.roomChatTicker:visible').first().boundingBox({timeout:1000}).catch(()=>null)
     if(chat)assert(chat.y+chat.height<=pinned.y,'Chat overlaps Play Again')
     const gap=(chat?.y??pinned.y)-team.y-team.height
     const title=await page.locator('.lineupColumn .lineupTitle:visible').boundingBox()
     assert(title.y>=0,'Team title clipped at '+width+' top '+title.y)
     assert(gap>=12,'Results controls cover team at '+width+' gap '+gap)
     if(width<=680)assert(gap<50,'Empty space below team at '+width+' gap '+gap)
     assert.deepEqual(await again.boundingBox(),pinned)
     await again.click({trial:true})
     if(process.env.ARTIFACTS)await page.screenshot({path:path.join(process.env.ARTIFACTS,'pinned'+width+'.jpg')})
     await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
    }
    if(result.issues.length)failures.push({phase,width,...result})
    sizes.push(result.hand+'/'+result.spot)
    if(process.env.ARTIFACTS)await page.screenshot({path:path.join(process.env.ARTIFACTS,phase+width+'.jpg')})
   }
   if(phase==='yoga'){
    await page.setViewportSize({width:390,height:844})
    await page.emulateMedia({reducedMotion:'no-preference'})
    const yoga=page.locator('.position:has(>.poseTag:visible)').first()
    assert.equal(await yoga.evaluate(cell=>getComputedStyle(cell,'::after').animationName),'bonusOrbit')
    await yoga.locator('button').tap()
    assert.equal(await page.locator('.poseTag:visible').count(),0)
    await page.tap('#undoMix')
    await yoga.waitFor()
    await page.emulateMedia({reducedMotion:'reduce'})
   }
   if(phase.startsWith('block')||['gift','offer','extra'].includes(phase)){
    const block=phase.startsWith('block')
    const guard=page.locator('.hand .defenderReady')
    if(block){
     assert.equal(await guard.locator('.art5').count(),1)
     const orbit=()=>guard.evaluate(el=>getComputedStyle(el,'::after').animationName)
     assert.equal(await orbit(),'none')
     assert(await guard.evaluate(el=>{
      const top=el.getBoundingClientRect().top
      el.classList.remove('defenderReady')
      const resting=el.getBoundingClientRect().top
      el.classList.add('defenderReady')
      return top<resting-3
     }))
     await page.emulateMedia({reducedMotion:'no-preference'})
     assert.equal(await orbit(),'bonusOrbit')
     await page.emulateMedia({reducedMotion:'reduce'})
    }
    if(block){
     assert.equal(await page.locator('.yours [data-pick]').count(),0)
     await page.tap('#denyAttack')
     await page.waitForSelector('.guarded .spot')
     assert.equal(await page.locator('.yours [data-pick]').count(),0)
     await page.waitForSelector('.yours [data-pick]')
     assert.equal(await page.locator('.cue h2').innerText(),'Place Security')
     assert.equal(await page.locator('.defendChoice').count(),0)
    }
    const pick=page.locator(block?'.yours [data-pick] button':phase==='extra'?'.skipAction':'.hand .selectable')
    for(const [width,height] of [[320,568],[390,844]]){
     await page.setViewportSize({width,height})
     await pick.first().tap()
     const cancel=page.locator('.cancelMove'),commit=page.locator('.commitMove')
     const a=await cancel.boundingBox(),b=await commit.boundingBox()
     assert.equal(a.y,b.y,phase+' split the confirmation buttons')
     assert(a.height>=44&&b.height>=44&&a.x+a.width<b.x&&b.x+b.width<=width)
     if(block){
      assert(!await guard.isVisible())
      assert.equal(await page.locator('.yours .finalPreview .art5').count(),1)
      assert.equal(await page.locator('.hand .inPreview .art5').count(),1)
      if(await pick.count()>1)await pick.last().tap()
      assert.equal(await page.locator('.yours .finalPreview .art5').count(),1)
      assert.equal(await commit.getAttribute('data-action'),await page.locator('.yours [data-pick]:has(.finalPreview)').getAttribute('data-pick'))
     }
     if(process.env.ARTIFACTS)await page.screenshot({path:path.join(process.env.ARTIFACTS,'confirm-'+phase+width+'.jpg')})
     await cancel.tap()
     if(block)assert(await guard.isVisible())
     assert.equal(await page.locator('.commitMove,.finalPreview,.inPreview').count(),0)
    }
   }
   if(phase==='target')await page.locator('[data-focus-rival]').first().click()
   if(['play','target'].includes(phase))await checkHover(page,phase)
   if(phase==='take'||phase==='tradeOut'){
    const take=phase==='take'
    if(take)await page.locator('[data-focus-rival]').last().tap()
    const control=page.locator(take?'.cardTarget [data-pick]':'.swapAttack').last()
    const index=Number(await control.getAttribute(take?'data-pick':'data-action'))
    const move=page.waitForRequest(r=>r.url().includes('/api/table')&&r.method()==='POST'&&r.postDataJSON().action==='move')
    await (take?control.locator('button'):control).tap()
    assert.equal((await move).postDataJSON().index,index)
   }
   if(state.snapshot.v.question?.type==='rival'){
    await page.setViewportSize({width:390,height:844})
    const panel=page.locator('.canChoose:has(.playing)').first()
    const index=Number(await panel.locator('[data-choose-rival]').getAttribute('data-choose-rival'))
    const face=await panel.locator('.playing').first().boundingBox()
    const x=face.x+face.width/2,y=face.y+face.height/2
    await page.mouse.move(x,y)
    assert.equal(await page.locator('.zoom.preview').count(),0)
    const move=page.waitForRequest(r=>r.url().includes('/api/table')&&r.method()==='POST'&&r.postDataJSON().action==='move')
    await page.touchscreen.tap(x,y)
    assert.equal((await move).postDataJSON().index,index)
    assert.equal(await page.locator('dialog[open]').count(),0)
   }
   console.log(phase,sizes.join('  '))
  }
 }finally{await browser.close()}
 assert.deepEqual(failures,[])
})().catch(e=>{console.error(e);process.exitCode=1})
