// Real deals. Force only the initial random seed, then play through the UI.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const url=new URL(process.argv[2]||'http://127.0.0.1:4180/')
url.searchParams.set('players',2)
async function run(b,shot,width){
 const p=await b.newPage({viewport:{width,height:844},isMobile:width<700,hasTouch:width<700})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(15000)
 await p.addInitScript(seed=>{
  const orig=Math.random
  Math.random=()=>{Math.random=orig;return seed/4294967296}
  localStorage.setItem('des.tour.v1','done')
  localStorage.setItem('des.pace','Normal')
 },shot?7:52)
 const hit=s=>p.locator(s).first().click()
 const proof=async which=>{if(process.env.PROOFS)await p.screenshot({path:'/tmp/'+which+width+'.jpg'})}
 try{
  await p.goto(url.href)
  await hit('.qsStart')
  await hit('.aiDone')
  // Both deals start with Jockey. The first round is peaceful. Wait for
  // the actual second turn so an early click cannot hit the bot's reveal.
  await hit('.hand .selectable .art6')
  await hit('dialog[open][data-kind=read] [data-play-card]')
  await hit('.yours [data-pick] .vacant')
  await hit('.commitMove')
  await p.waitForFunction(()=>document.querySelector('.roundInfo')?.textContent==='Round 2 · No attacks'&&
   document.querySelector('#board')?.dataset.phase==='play'&&!document.querySelector('.spotlight'),null,{timeout:45000})
  assert.equal(await p.locator('.yours .art6').count(),1)
  await hit('.hand .selectable .art'+(shot?14:8))
  await hit('dialog[open][data-kind=read] [data-play-card]')
  await hit('.yours [data-pick] .vacant')
  await hit('.commitMove')
  if(shot){
   await p.waitForSelector('.iceShot')
   assert.equal(await p.locator('.iceShot .art10').count(),1)
   assert.equal(await p.locator('.iceShot .art14').count(),1)
   await p.waitForTimeout(520)
   await proof('takeout')
   await p.waitForSelector('.iceShot',{state:'detached'})
   assert.equal(await p.locator('.yours .art14').count(),0)
   assert.equal(await p.locator('.seat .art10').count(),1)
  }else{
   await hit('.seat button[data-choose-rival]')
   const rock='.rallyThrows [data-action="0"]'
   await p.waitForSelector(rock)
   const dialog=await p.locator('dialog.rallyChoice').elementHandle()
   const fixed=await dialog.boundingBox()
   await dialog.evaluate(el=>{
    el.interruptions=[]
    new MutationObserver(rs=>el.interruptions.push(...rs.map(r=>r.attributeName))).observe(el,{attributes:true,attributeFilter:['open']})
   })
   await proof('duel')
   for(const n of [1,2]){
    await hit(rock)
    await p.waitForSelector('dialog.rallyChoice[data-stage=result]')
    assert.equal(await p.locator('.duelRow strong').textContent(),n+' – 0')
    assert.equal(await p.locator('.rallyThrows button:disabled').count(),3)
    assert(await dialog.evaluate(el=>el.open&&el.isConnected&&!el.interruptions.length))
    assert.deepEqual(await dialog.boundingBox(),fixed)
    await p.waitForTimeout(430)
    await proof(n===1?'point':'rallyWin')
    if(n===1)await p.waitForSelector('.rallyChoice[data-stage=choose]')
   }
   await p.waitForSelector('.rallyChoice',{state:'detached'})
   await p.waitForSelector('#board[data-phase=target] .rivals [data-pick]')
  }
  assert.deepEqual(errors,[])
  console.log('PASS',width,shot?'Skipper takeout':'Rally')
 }finally{console.log(errors);await p.close()}
}
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{for(const width of [390,1280])await Promise.all([run(b,true,width),run(b,false,width)])}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
