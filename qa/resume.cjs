// node qa/resume.cjs [base URL]
// Resume a real pre-peaceful-round checkpoint, then reload at each decision.
const assert=require('node:assert/strict')
const {existsSync}=require('node:fs')
const {chromium}=require('playwright')

// Seed 1835, just after Pickle was played in slot 0. The timestamp is part
// of the checksum. Freeze Date only, leaving animation and bot timers live.
// Install once per tab so subsequent reloads exercise the game's own saves.
async function legacyRally(p){
 const save={v:1,time:1797527414651,seed:1835,players:2,first:0,six:false,moves:[0,0],policy:2,check:1819076840}
 await p.clock.setFixedTime(new Date(save.time))
 await p.addInitScript(save=>{
  if(sessionStorage.getItem('qa.legacy'))return
  sessionStorage.setItem('qa.legacy','1')
  localStorage.setItem('des.lineup.resume.v1',JSON.stringify(save))
 },save)
}
module.exports={legacyRally}

async function test(browser){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(18000)
 const url=new URL(process.argv[2]||'http://127.0.0.1:4180/')
 url.searchParams.set('players','2')
 await legacyRally(p)
 await p.addInitScript(()=>{
  localStorage.setItem('des.tour.v1','done')
  localStorage.setItem('des.pace','Fast')
 })
 const tap=s=>p.locator(s).first().tap()
 async function phase(type){
  await p.waitForFunction(t=>document.querySelector('#board')?.dataset.phase===t&&
    !document.querySelector('.quickStart,.spotlight'),type,{timeout:45000})
  assert.deepEqual(errors,[])
 }
 // Compare visible state including exact slots, hand order, throw result
 // and every legal target. Private rival cards never enter this snapshot.
 const snapshot=()=>p.evaluate(()=>{
  const all=selector=>Array.from(document.querySelectorAll(selector))
  return {
   round:document.querySelector('.roundInfo').innerText,
   prompt:document.querySelector('.cue h2').innerText,
   hand:all('.hand [data-hand]').map(e=>e.getAttribute('aria-label')),
   slots:all('.formation [data-slot]').map(e=>[e.querySelector('button').getAttribute('aria-label'),e.dataset.pick,e.dataset.mix]),
   points:all('.winDots').map(e=>e.getAttribute('aria-label')),
   result:document.querySelector('.rallyPoints small')?.innerText,
   piles:all('.pile').map(e=>e.innerText),
   fan:document.querySelector('#modal[open] .fanConfirm')?.innerText
  }
 })
 async function resume(type,before){
  await p.reload()
  await tap('.resumeTable')
  await phase(type)
  assert.deepEqual(await snapshot(),before,'Restored decision differs: '+type)
  console.log('Restored',type,before.prompt)
 }
 async function play(id){
  await phase('play')
  await tap('.hand .selectable .art'+id)
  await tap('dialog[open][data-kind=read] [data-play-card]')
  await phase('place')
  await tap('.yours [data-pick] .vacant')
  await tap('.commitMove')
 }
 try{
  await p.goto(url.href)
  await tap('.resumeTable')
  await phase('rival')
  await tap('.seat button[data-choose-rival]')
  await phase('rps')
  const rock='.rallyThrows [data-action="0"]'
  await tap(rock)
  await p.waitForSelector('.winDots[aria-label="1 of 2 wins"]')
  await phase('rps')
  const firstPoint=await snapshot()
  assert.deepEqual(firstPoint.points,['1 of 2 wins','0 of 2 wins'])
  await resume('rps',firstPoint)
  await tap(rock)
  await phase('block')
  await resume('block',await snapshot())
  await tap('#denyAttack')
  await tap('.yours [data-pick] .vacant')
  await tap('.commitMove')
  await play(6)
  await play(3)
  await phase('play')
  await tap('.options [data-action]')
  await play(13)
  await play(9)
  await phase('rival')
  await tap('.seat button[data-choose-rival]')
  await phase('request')
  await p.locator('#modal[open] .fanConfirm').waitFor()
  await resume('request',await snapshot())
  await tap('#modal[open] .fanConfirm')
  await phase('finalSwap')
  const team=await snapshot()
  const choosePair=async()=>{
   await tap('[data-mix="1"] button')
   await tap('[data-mix="2"] button')
   await p.locator('#undoMix').waitFor()
  }
  await choosePair()
  // A proposed pair is local to the current view. No swap has been locked.
  await resume('finalSwap',team)
  await choosePair()
  await tap('#lockMix')
  await phase('countReady')
  await tap('#readyCount')
  await phase('finished')
  const totals=await p.locator('.results [data-points]').allTextContents()
  assert.deepEqual(totals.map(Number.parseFloat),[17,13])
  await p.reload()
  await p.locator('.qsStart').waitFor()
  assert.equal(await p.locator('.resumeTable').count(),0,'Finished game still resumable')
  assert.deepEqual(errors,[])
  console.log('PASS reload, continue, confirm swap, score and clear completed game')
 }catch(e){
  console.error(await p.evaluate(()=>[document.querySelector('#board')?.dataset.phase,document.querySelector('.cue')?.innerText,document.querySelector('dialog[open]')?.innerText.slice(0,110)]),errors)
  throw e
 }
}
if(require.main===module)(async()=>{
 const executablePath=process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
