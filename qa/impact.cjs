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
  // Both deals start with Jockey. The first round is peaceful. Wait for
  // the actual second turn so an early click cannot hit the bot's reveal.
  await hit('.hand .selectable .art6')
  await hit('.yours [data-pick] .vacant')
  await p.waitForFunction(()=>document.querySelector('.headline b')?.textContent.startsWith('Round 2')&&
   document.querySelector('#board')?.dataset.phase==='play'&&!document.querySelector('.spotlight'),null,{timeout:45000})
  assert.equal(await p.locator('.yours .art6').count(),1)
  await hit('.hand .selectable .art'+(shot?14:8))
  await hit('.yours [data-pick] .vacant')
  if(shot){
   await p.waitForSelector('.iceShot')
   assert.equal(await p.locator('.iceShot .art10').count(),1)
   assert.equal(await p.locator('.iceShot .art14').count(),1)
   await p.waitForTimeout(520)
   await proof('takeout')
   await p.waitForSelector('.middleCards .art14',{state:'attached'})
   assert.equal(await p.locator('.yours .art14').count(),0)
   assert.equal(await p.locator('.seat .art10').count(),1)
  }else{
   await hit('.options [data-action]')
   const rock='.rallyThrows [data-action="0"]'
   await p.waitForSelector(rock)
   await proof('duel')
   await hit(rock)
   await p.waitForSelector('.pointShow')
   assert.equal(await p.locator('.duelRow strong').textContent(),'1 – 0')
   await p.waitForTimeout(380)
   await proof('point')
   await hit(rock)
   await p.waitForSelector('.pointShow')
   assert.equal(await p.locator('.duelRow strong').textContent(),'2 – 0')
   await p.waitForSelector('.pointShow',{state:'detached'})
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
