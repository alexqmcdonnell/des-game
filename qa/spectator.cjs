// node qa/spectator.cjs [base URL] [viewport width]
// Step through a real Due Diligence and a bot Rally, including the winning point.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {existsSync}=require('node:fs')

async function play(browser,stage){
 const width=Number(process.argv[3]||390),touch=width<1000
 const p=await browser.newPage({viewport:{width,height:width===320?568:844},isMobile:touch,hasTouch:touch,reducedMotion:width!==320?'no-preference':'reduce'})
 const errors=[],scores=[],positions=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(8000)
 // Resume real checkpoints immediately before the bot turns under test.
 await p.addInitScript(()=>{
  localStorage.setItem('des.tour.v1','done')
  localStorage.setItem('des.pace','Step');localStorage.setItem('des.qa','1')
 })
 const url=new URL(process.argv[2]||'http://127.0.0.1:4180/')
 url.searchParams.set('players','4')
 await p.goto(url.href)
 const hit=s=>touch?p.tap(s):p.click(s)
 await p.evaluate(async stage=>{
  const {newGame}=await import('./checkpoint.mjs')
  const M=await import('./lineup.mjs')
  const s=newGame(M,{seed:stage==='guess'?2:1,players:4})
  for(let i=0;i<130&&s.q&&s.q.type!==stage;i++)s.advance(s.q.i?s.pending:0)
  if(s.q?.type!==stage)throw new Error('Missing '+stage+' fixture')
 },stage)
 await p.reload()
 await hit('.resumeTable')
 if(stage==='guess'){
  const calculating=p.locator('.ticker strong:not([aria-hidden]) .thinking:has(.attackBolt)')
  const call=p.locator('.ticker small:not([aria-hidden]):has(.attackBolt)')
  for(let i=0;i<3;i++){
   await calculating.waitFor()
   assert.equal((await calculating.textContent()).trim(),'Vera is calculating…')
   assert.equal(await calculating.evaluate(el=>getComputedStyle(el).animationName),width===320?'none':'desThinkingSweep')
   assert(await calculating.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   assert.equal(await p.locator('.spectator,.guessReveal').count(),0)
   if(!i&&process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/calculating'+width+'.png'})
   await hit('#step')
   await call.waitFor()
   assert.match(await call.textContent(),i?/wrong/:/right!/)
   assert.equal(await p.locator('.spectator,.guessReveal').count(),0)
   if(!i){
    await hit('#step')
    await hit('.spotlight button')
    await p.locator('.spotlight').waitFor({state:'detached'})
   }
  }
  await p.locator('.ticker strong.yourTurn').waitFor()
  await p.locator('.ticker .attackBolt').waitFor({state:'detached'})
  assert.deepEqual(errors,[])
  console.log('PASS',width,'Due Diligence calculating, hit, steal, misses and handoff')
  await p.close()
  return
 }
 const board=p.locator('.ticker strong:not([aria-hidden]) .rallyWatch')
 await board.waitFor()
 for(let n=0;n<7;n++){
  assert.deepEqual(errors,[])
  await board.waitFor()
  await p.waitForTimeout(280)
  const state=await board.evaluate(el=>{
   const a=el.getBoundingClientRect(),b=document.querySelector('.personal .hand').getBoundingClientRect()
   const chat=document.querySelector('#tableChat')?.getBoundingClientRect()
   return {
    position:b.top,
    text:el.parentElement.getAttribute('aria-label')||el.textContent,
    clips:el.scrollWidth>el.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1,
    overlaps:chat&&a.right>chat.left,
    sides:[...el.querySelectorAll('b')].map(s=>s.textContent.trim()),
    signs:el.querySelectorAll('.watchSign svg').length
   }
  })
  assert(!state.clips&&!state.overlaps,JSON.stringify(state))
  assert.deepEqual(state.sides,['Vera','Ruby'])
  assert.equal(await p.locator('.personal .rallyWatch,.personal .spectator,dialog.rallyChoice').count(),0)
  assert.equal(state.signs,n<2?0:2)
  scores.push(state.text)
  positions.push(state.position)
  if(process.env.ARTIFACTS&&!(n%2))await p.screenshot({path:process.env.ARTIFACTS+'/watch'+width+'-'+n+'.png'})
  if(n<6)await hit('#step')
 }
 assert(Math.max(...positions)-Math.min(...positions)<1,'Hand shifted between throws')
 for(let n=0;n<6;n+=2)assert.equal(scores[n],scores[n+1],'Score shifted before a pair was complete')
 assert.equal(scores[0].replace(/\s+/g,' ').trim(),'Vera challenges Ruby')
 assert.match(scores[2],/Vera threw Rock, Ruby threw Scissors.*1 to 0/)
 assert.match(scores[4],/Vera threw Scissors, Ruby threw Rock.*1 to 1/)
 assert.match(scores[6],/Vera threw Scissors, Ruby threw Paper.*Vera wins the Rally.*2 to 1/)
 await hit('#jump')
 assert.equal(await board.count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS',width,'stable sides, secret throws, final point and handoff')
}
;(async()=>{

 const executablePath=process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{await play(browser,'guess');await play(browser,'rps')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
