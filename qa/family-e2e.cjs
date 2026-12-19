// Serve the repository using python3 -m http.server 4180. Requires Playwright + Chromium.
// node qa/family-e2e.cjs [base URL] [mouse:2 touch:6 keyboard:4 ...]
// Other profiles: small:2, landscape:5, tablet:3. Screenshots on failure go to the system temp folder.
// Reproduce deals via SEED=0. Set REDUCE=1 for reduced motion, LIVE=1 to test live scoring.
// PACE=Fast (default), Normal or Learn. TRACE=1 logs every choice.
// No app hooks. Actions and assertions use the same visible controls as players.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {chromium,devices}=require('playwright')
const [base='http://127.0.0.1:4180/',...cases]=process.argv.slice(2)
const reduce=process.env.REDUCE==='1',live=process.env.LIVE==='1'
const checkRecap=process.env.RECAP==='1'
const pace=process.env.PACE||'Fast'
assert(['Fast','Normal','Learn'].includes(pace),'PACE must be Fast, Normal or Learn')
const seed=Number(process.env.SEED??0)
assert(Number.isInteger(seed)&&seed>=0&&seed<4294967296,'SEED must be an unsigned 32-bit integer')
const out=process.env.ARTIFACTS||os.tmpdir()
const devicesByName={touch:'iPhone 13',small:'iPhone SE',tablet:'iPad Mini',landscape:'iPhone 13 landscape'}
async function test(browser,scenario){
 const [device,n]=scenario.split(':'),players=Number(n)
 assert(Number.isInteger(players)&&players>=2&&players<=6)
 const preset=devices[devicesByName[device]]
 const touch=!!preset,keyboard=device==='keyboard'
 assert(touch||keyboard||device==='mouse','Unknown device '+device)
 const tag=scenario.replace(':','-')+'-'+seed+'-'+pace
 const viewport=preset?.viewport??{width:1366,height:800}
 const page=await browser.newPage({...preset,viewport,deviceScaleFactor:1,reducedMotion:reduce?'reduce':'no-preference'})
 const errors=[],events={}
 page.setDefaultTimeout(12000)
 page.on('pageerror',e=>errors.push(e.stack))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 await page.addInitScript(({seed,pace})=>{
  // Control only the initial game seed, never the later UI or bot choices.
  const original=Math.random
  Math.random=()=>{Math.random=original;return seed/4294967296}
  localStorage.setItem('des.tour.v1','done')
  localStorage.setItem('des.pace',pace)
  window.__resultsBeforeCount=false
  let counted=false
  new MutationObserver(()=>{
   if(document.querySelector('.scoreShow'))counted=true
   else if(!counted&&document.querySelector('#board[data-phase=finished],.results,#again'))window.__resultsBeforeCount=true
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-phase']})
 },{seed,pace})
 const loc=s=>page.locator(s).first()
 let last,phase,hovered=false
 async function hit(s,k=0){
  const item=page.locator(s).nth(k)
  last=s+' #'+k
  if(keyboard){
   await item.focus()
   await page.keyboard.press('Enter')
  }else if(touch)await item.tap()
  else await item.click()
 }
 async function settings(){
  await hit('#tableMenu')
  await loc('#speed').waitFor()
  assert.equal(await loc('#speed').inputValue(),pace)
  if(live)await page.selectOption('#scoring','live')
  if(await loc('#scoring').isVisible())await hit('#tableMenu')
  await loc('#scoring').waitFor({state:'hidden'})
 }
 const ready=async()=>{
  await page.waitForFunction(()=>{
  if(document.querySelector(".attackIntro[open]"))return true
  const d=document.querySelector('#board')
  if(document.querySelector('.scoreShow,.lastRally'))return true
  return d?.dataset.phase&&d.dataset.phase!=='waiting'&&!document.querySelector('.quickStart,.spotlight,.optimizationIntro,.rallyChoice[data-stage=result]')
 },null,{timeout:{Fast:90000,Normal:240000,Learn:420000}[pace]})
  if(await loc('.attackIntro[open]').count()){await hit('.attackIntro button');await ready()}
 }
 try{
  const url=new URL(base)
  url.searchParams.set('players',n)
  await page.goto(url.href)
  await loc('.qsStart').waitFor()
  await hit('.qsStart')
  assert.equal((await loc('.aiDone').innerText()).trim(),'Begin')
  const seats='.tableSize input[value="'+players+'"]'
  if(keyboard){
   await loc(seats).focus()
   await page.keyboard.press('Space')
  }else await hit(seats)
  assert.equal(await loc('.tableSize input:checked').inputValue(),n)
  assert.equal(await page.locator('[name=mixed]').count(),0)
  await hit('.aiDone')
  await ready()
  {
   assert.equal(new URL(page.url()).searchParams.has('rivals'),false)
   await hit('.rivalName')
   assert.match(await loc('.rvBar h2').innerText(),/’s team$/)
   assert.doesNotMatch(await loc('.rvBar').innerText(),/Rush|Engine|Attack/)
   await hit('#modal .close')
  }
  let reviews=0
  await settings()
  assert.equal(await page.locator('.formation').count(),players)
  assert.equal(await page.locator('.hand .playing').count(),4)
  for(let turns=0;turns<200;turns++){
   await ready()
   const state=await page.evaluate(()=>{
    const b=document.querySelector('#board')
    return {
     phase:document.querySelector('.scoreShow,.lastRally')?'finished':b.dataset.phase,
     overflow:document.documentElement.scrollWidth-innerWidth,
     scores:b.querySelectorAll('[data-points],.feedPoints,.peekMath,.cardPoints').length,
     // Only a turn owner and the hand currently folding can be countable.
     rivals:[...b.querySelectorAll('.rivals .hiddenCards')].map(el=>({
      open:el.classList.contains('spread'),backs:el.children.length,
      hidden:el.getAttribute('aria-hidden'),label:el.getAttribute('aria-label')
     })),
     hand:b.querySelectorAll('.hand .selectable').length,
     pass:b.querySelector('#passTurn')!=null,
     vacant:b.querySelector('[data-pick] button.vacant')!=null,
     text:b.querySelector('.cue h2').innerText
    }
   })
   phase=state.phase
   if(process.env.TRACE)console.log(tag,phase,state.text)
   assert(state.overflow<=1,'Horizontal page overflow '+state.overflow)
   assert.deepEqual(errors,[])
   if(phase==='finished')break
   if(phase==='countReady'){
    assert.equal(await page.locator('.rivals .seatStatus').count(),players-1)
    assert.equal(await page.locator('.scoreShow,.results').count(),0)
    await hit('#readyCount')
    await page.waitForSelector(reduce?'.results,.lastRally':'.scoreShow[open]')
    continue
   }
   if(checkRecap&&['play','finalSwap'].includes(phase)){
    await hit('#tableMenu')
    await hit('#history')
    if(await loc('#newsHistory').isVisible()){
     reviews++
     const headline=await loc('.newsList').innerText()
     assert.doesNotMatch(headline,/undefined|null|★|let the attack through/)
     assert.match(await loc('#modal').innerText(),/Since your last play/)
     assert.doesNotMatch(await loc('#modal').innerText(),/undefined|null|★|let the attack through/)
     await hit('#newsHistory')
     assert.match(await loc('#modal').innerText(),/Play log/)
     await hit('#modal .close')
     if(reviews===2&&await page.evaluate(()=>localStorage.getItem('des.lineup.resume.v2')!==null)){
      await page.reload()
      await hit('.resumeTable')
      await ready()
      await hit('#tableMenu')
      await hit('#history')
      assert.equal(await loc('.newsList').innerText(),headline,'Recap changed after resume')
      await hit('#modal .close')
      if(live)await settings()
     }
    }else await hit('#modal .close')
   }
   if(!live)assert.equal(state.scores,0,'Hidden score revealed')
   if(device==='mouse'&&!hovered&&phase==='play'&&await loc('.yours .playing').isVisible()&&await loc('.rivals .playing').isVisible()){
    for(const area of ['.yours','.rivals']){
     const card=loc(area+' .playing')
     await card.hover()
     const reader=loc('.zoom.preview')
     await reader.waitFor()
     assert.equal(await reader.locator('.topline span').textContent(),await card.locator('.topline span').textContent())
     if(!live)assert.equal(await reader.locator('.peekMath').count(),0)
     await page.mouse.move(1,1)
     await reader.waitFor({state:'detached'})
    }
    hovered=true
   }
   assert.equal(state.rivals.length,players-1)
   assert(state.rivals.filter(r=>r.open).length<=(phase==='guess'?0:2))
   for(const r of state.rivals){
    if(r.open)assert.match(r.label,new RegExp(' holds '+r.backs+' cards?$'))
    else assert.deepEqual(r,{open:false,backs:0,hidden:'true',label:null})
   }
   events[phase]=(events[phase]||0)+1
   if(process.env.SHOTS&&events[phase]===1)await page.screenshot({path:path.join(out,tag+'-'+phase+'.png')})
   switch(phase){
    case 'play':
     if(state.pass)await hit('#passTurn')
     else if(!state.hand){
      // Skipping a power is a grey button that always asks first.
      if(await loc('.options .skipAction[data-skip]').count()){
       await hit('.options .skipAction[data-skip]')
       await hit('.cue.skipConfirm .commitMove')
      }else await hit('.options [data-action]')
     }
     else{
      await hit('.hand .selectable')
      if(!keyboard)await hit('dialog[open][data-kind=read] [data-play-card]')
      await page.waitForSelector('#board[data-phase=place]')
     }
     break
    case 'place':await hit(state.vacant?'[data-pick] button.vacant':'[data-pick] button');break
    case 'target':
     if(await loc('[data-skip]').isVisible()){
      await hit('.skipAction[data-skip]')
      assert.match(await loc('.targetBrief.skipConfirm b').innerText(),/^Skip /)
      assert.equal(await loc('#modal[open]').count(),0)
      if(process.env.SHOTS)await page.screenshot({path:path.join(out,tag+'-skip-confirm.png')})
      await hit('.targetBrief.skipConfirm .cancelMove')
      assert.equal(await loc('.skipAction[data-skip]:focus').count(),1)
      assert.equal(await loc('#modal[open]').count(),0)
      if(process.env.SHOTS)await page.screenshot({path:path.join(out,tag+'-skip-button.png')})
     }
     if(events.target===1){
      // Choose the same first legal slot via the enlarged team reader.
      const seat=await loc('[data-pick]').evaluate(e=>e.parentElement.dataset.owner)
      const slot=await loc('[data-pick]').getAttribute('data-slot')
      await hit('.rivalName[data-rival="'+seat+'"]')
      const title=await loc('#modal').getAttribute('aria-label')
      if(players>2){
       await hit('[data-rv-step="1"]')
       assert.notEqual(await loc('#modal').getAttribute('aria-label'),title)
       await hit('[data-rv-step="-1"]')
       assert.equal(await loc('#modal').getAttribute('aria-label'),title)
      }
      await hit('.rvLegal[data-rv-slot="'+slot+'"]')
      await hit('.rvChoice')
     }else await hit('[data-pick] button')
     break
    case 'block':await hit('[data-pick] button.vacant');break
    case 'remix':await hit('#lockMix');break
    case 'endTurn':
     if(events.endTurn%2){await hit('[data-mow] button');await hit('[data-tuck]');await hit('.tuckChoice .commitMove')}
     else await hit('#passTurn')
     break
    case 'mow':
     // Alternate between mowing with a hand card and the confirmed skip.
     if(events.mow%2){await hit('.hand .selectable')}
     else{await hit('.options .skipAction');await hit('.cue.skipConfirm .commitMove')}
     break
    case 'tradeOut':
     await hit('.hand .selectable')
     await hit('.swapAttack')
     break
    case 'gift':
    case 'trim':
    case 'offer':await hit('.hand .selectable');break
    case 'rps':await hit('.rallyThrows button',events.rps%3);break
    case 'guess':await hit('#guessForm button[type=submit]');break
    case 'recoverTo':await hit(state.vacant?'[data-pick] button.vacant':'.options [data-action]');break
    case 'rival':await hit('.seat button[data-choose-rival]');break
    case 'inspect':await hit('[data-inspect] button');await hit('.takeInspected');break
    case 'recover':
    case 'request':
     if(!await loc('#modal[open] .fanConfirm').isVisible())await hit('#browseChoices')
     await hit('#modal[open] .fanConfirm')
     break
    case 'finalSwap':
     assert.equal(await page.locator('.yours .playing').count(),6)
     await hit('[data-mix="0"] button')
     await hit('[data-mix="1"] button')
     await hit('#undoMix')
     await hit('#lockMix')
     // The final swap is single-use. Wait for the table to move on.
     await page.waitForFunction(()=>document.querySelector('.scoreShow')||document.querySelector('#board')?.dataset.phase!=='finalSwap')
     break
    default:throw Error('Unknown phase '+phase)
   }
   if(await loc('.diningChoice .commitMove:disabled').isVisible()){
    await hit('.mealOption button',0)
    await hit('.mealOption button',1)
   }
   if(await loc('.commitMove').isVisible())await hit('.commitMove')
   if(await loc('#modal[open][data-kind=act] [data-action]:not(.fanConfirm)').isVisible())await hit('#modal[open] [data-action]')
  }
  assert.equal(phase,'finished')
  assert.equal(events.finalSwap,1)
  if(checkRecap)assert(reviews>0)
  if(!reduce){
   // Results must not flash on the table before the final count opens.
   assert.equal(await page.evaluate(()=>window.__resultsBeforeCount),false,'Results flashed before the final count')
   await loc('.scoreShow[open]').waitFor()
   await loc('.scoreShow').waitFor({state:'detached',timeout:players*25000})
  }
  for(let k=0;k<30&&!await loc('.results').isVisible();k++){
   await page.waitForSelector('.lastRally button:enabled,.results',{timeout:90000})
   if(await loc('.results').isVisible())break
   await hit('.lastRally button:enabled',k%3)
  }
  if(process.env.SHOTS)await page.screenshot({path:path.join(out,tag+'-results.png'),fullPage:true})
  assert.equal(await page.locator('.results .finalTeam').count(),players,'each team shows its six cards')
  const scores=page.locator('.results [data-points]')
  assert.equal(await scores.count(),players)
  const totals=(await scores.allTextContents()).map(Number.parseFloat)
  assert.deepEqual(totals,totals.slice().sort((a,b)=>b-a))
  for(let i=0;i<players;i++){
   await hit('.results [data-points]',i)
   const points=(await page.locator('.localScore li strong').allTextContents()).map(Number.parseFloat)
   assert.equal(points.length,6)
   assert.equal(points.reduce((a,b)=>a+b),totals[i])
   await hit('#modal .close')
  }
  await hit('#matchReplay')
  assert.equal(await page.locator('.replayScores button').count(),players)
  const range=loc('.scrub input')
  await range.focus()
  await page.keyboard.press('End')
  const actual=(await page.locator('.replayScores strong').allTextContents()).map(Number).sort((a,b)=>b-a)
  assert.deepEqual(actual,totals)
  assert.equal(await page.locator('.replayTile img').count(),6)
  const turnSummary=await loc('.replaySummary').textContent()
  for(let i=0;i<6;i++){
   const spot='.replayTile[data-spot="'+i+'"]'
   const expected=await loc(spot+' b').textContent()
   await hit(spot)
   assert.equal(await loc(spot).getAttribute('aria-pressed'),'true')
   assert((await loc('.replaySummary b').textContent()).endsWith(expected))
  }
  await hit('.replayTile[data-spot="5"]')
  assert.equal(await loc('.replaySummary').textContent(),turnSummary)
  await range.focus()
  await page.keyboard.press('Home')
  await hit('[data-when=before]')
  const zeroes=(await page.locator('.replayScores strong').allTextContents()).map(Number)
  assert.deepEqual(zeroes,Array(players).fill(0))
  await hit('[data-when=after]')
  await hit('.jumpTurns button')
  await hit('.replayScores button',players-1)
  assert.equal(await loc('.replayScores button:last-child').getAttribute('aria-pressed'),'true')
  const overflow=await loc('#modal').evaluate(m=>m.scrollWidth-m.clientWidth)
  assert(overflow<=1,'Replay overflow '+overflow)
  if(process.env.ARTIFACTS)await page.screenshot({path:path.join(out,'replay-'+tag+'.png')})
  await hit('#modal .close')
  await hit('#replayCount')
  assert.equal(await page.locator('.countPause,.countSpeed').count(),0)
  await loc('.countNow').waitFor()
  const first=await loc('.countHead h2').innerText()
  if(!keyboard)await hit('.countTeams > :last-child')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowRight')
  assert.equal(await loc('.countHead h2').innerText(),first,'Replay jumped to another team')
  await page.keyboard.press('Escape')
  await hit('#again')
  assert.deepEqual(errors,[])
  await loc('.aiDone').waitFor()
  assert.equal(await loc('.tableSize input:checked').inputValue(),n)
  await hit('.aiDone')
  await ready()
  assert.equal(await page.locator('.matchFinal,.scoreShow,#replayCount').count(),0)
  await hit('#tableMenu');await hit('#reset')
  await hit('#deal')
  assert.deepEqual(errors,[])
  await hit('.qsStart')
  assert.equal(await loc('.tableSize input:checked').inputValue(),n)
  await hit('.aiBack')
  await loc('.qsStart').waitFor()
  console.log('PASS',tag,JSON.stringify({totals,events,reviews}))
 }catch(e){
  await page.screenshot({path:path.join(out,'family-'+tag+'.png'),fullPage:true}).catch(()=>{})
  console.error('FAIL',tag,phase,last,JSON.stringify(events),errors,e.stack.slice(0,850))
  process.exitCode=1
 }finally{await page.close()}
}
;(async()=>{
 const executablePath=process.env.CHROMIUM_PATH||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{
  await Promise.all((cases.length?cases:['mouse:2','touch:4','keyboard:6']).map(s=>test(browser,s)))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
