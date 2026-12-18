// node qa/spectator.cjs [base URL] [viewport width]
// Step through a real Due Diligence and a bot Rally, including the winning point.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {existsSync}=require('node:fs')

async function checkPrivacy(){
 const {spectator}=await import('../spectator.mjs')
 const who=i=>['You','Ruby','Miles','Vera'][i]
 const lastThrow={i:3,msg:'threw Rock against Miles’s Paper. Miles won the point. 0–1.'}
 const q={type:'rps',c:8,i:3,j:2,turn:3,wins:[0,0],lastThrow,lastEvent:{i:3,msg:'played Pickle Des.'}}
 assert(!spectator(q,who).includes('<svg'),'Previous Rally signs carried over')
 assert.equal(spectator({...q,i:0},who),'')
 assert.equal(spectator({...q,j:0},who),'')
 const tied={...q,lastEvent:{i:3,msg:'threw Paper against Miles’s Paper. Tie. 0–0.'}}
 assert.match(spectator(tied,who),/Tie/)
 assert.equal(spectator({...tied,pending:2},who),spectator({...tied,pending:1},who))
 const audit={type:'guess',i:2,target:3,players:4}
 assert.equal(spectator(audit,who),'')
 assert.equal(spectator({...audit,i:0},who),'')
}

async function play(browser,stage){
 const width=Number(process.argv[3]||390),touch=width<1000
 const p=await browser.newPage({viewport:{width,height:width===320?568:844},isMobile:touch,hasTouch:touch,reducedMotion:stage==='guess'&&width!==320?'no-preference':'reduce'})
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
 await p.locator('.spectator').waitFor()
 for(let n=0;n<38;n++){
  if(await p.locator('.spotlight').count()){
   await hit('.spotlight button')
   await p.locator('.spotlight').waitFor({state:'detached'})
  }
  assert.deepEqual(errors,[])
  const board=p.locator('.spectator')
  if(await board.count()){
   const state=await board.evaluate(el=>{
    const a=el.getBoundingClientRect(),b=document.querySelector('.botMoves').getBoundingClientRect()
    return {
     position:b.top-a.top,
     text:el.textContent.replace(/\s+/g,' ').trim(),
     clips:el.scrollWidth>el.clientWidth+1||document.documentElement.scrollWidth>innerWidth+1,
     overlaps:a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top,
     sides:[...el.querySelectorAll('.watchSide')].map(s=>s.textContent.trim()),
     signs:el.querySelectorAll('.watchSign svg').length
    }
   })
   assert(!state.clips&&!state.overlaps,JSON.stringify(state))
   assert.match(state.sides[0],/^Vera/)
   assert.match(state.sides[1],/^Ruby/)
   assert.equal(await p.locator('.feedQuote').count(),0)
   assert.equal(state.signs,scores.length<2?0:2)
   scores.push(state.text)
   positions.push(state.position)
   if(state.text.includes('wins'))break
  }
  await hit('#step')
 }
 assert.equal(scores.length,7)
 assert(Math.max(...positions)-Math.min(...positions)<1,'Controls shifted between throws')
 for(let n=0;n<6;n+=2)assert.equal(scores[n],scores[n+1],'Score shifted before a pair was complete')
 assert.match(scores[2],/Vera 1\s*Rock.*Ruby 0\s*Scissors/)
 assert.match(scores[4],/Vera 1\s*Scissors.*Ruby 1\s*Rock/)
 assert.match(scores[6],/Vera wins.*Vera 2\s*Scissors.*Ruby 1\s*Paper/)
 await hit('#jump')
 assert.equal(await p.locator('.spectator').count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS',width,'stable sides, secret throws, final point and handoff')
}
;(async()=>{
 await checkPrivacy()
 const executablePath=process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{await play(browser,'guess');await play(browser,'rps')}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
