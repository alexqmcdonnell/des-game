// Run node qa/closing.cjs [base URL] [desktop|390] with Chromium + Playwright.
// Reach rare endgames via real checkpoints. No fabricated boards, hidden DOM
// controls or edits to the client. The browser submits the moves under test.
const assert=require('node:assert/strict')
const {existsSync}=require('node:fs')
const {chromium}=require('playwright')

// Games 45 and 465 are genuine untagged saves recorded with 45c0aab.
// Their bot choices include passes that have to stay private across an update.
// Replay the original choice transcripts under a clock set to the save date.
const legacy=require('./closing-legacy.json')
async function deal(seed){
 if(legacy[seed])return [['des.lineup.resume.v1',JSON.stringify(legacy[seed])]]
 const game=await import('../lineup.mjs')
 const {newGame}=await import('../checkpoint.mjs')
 const storage=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key)
 }})
 const table=newGame(game,{seed,players:6})
 // The active policy reaches the emergency fill holding two Defenders.
 // Submit only human choices. Bot moves follow the real saved RNG.
 const choices=[0,0,0,0,0,2,0,3,3,0,2,0,2,0,3,0,3,0,0,0,2,0,2,0,6,0,0,0,0,1,0,0,0,0,0]
 const filling=seed===20159
 while(table.q){
  const {q,g}=table
  if(!q.i&&(filling?q.type==='play'&&g.closing:q.type==='finalSwap'))break
  table.advance(table.pending??(filling?choices.shift():0))
 }
 assert.equal(table.q?.type,filling?'play':'finalSwap')
 assert.equal(table.g.closing,seed===4045||filling)
 if(filling)assert.equal(choices.length,0)
 assert(table.g.hands[0].includes(5))
 assert.equal(storage.size,1)
 return [...storage]
}

async function test(browser,seed,device){
 const phone=device!=='desktop'
 const viewport=phone?{width:Number(device),height:844}:{width:1366,height:900}
 const p=await browser.newPage({viewport,hasTouch:phone,isMobile:phone,reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 const first=s=>p.locator(s).first()
 const hit=s=>first(s)[phone?'tap':'click']()
 const slot=n=>'.yours [data-slot="'+n+'"] button'
 const card=id=>'.hand button:has(.art'+id+')'
 const defender=card(5)
 const phase=async name=>{
  await p.waitForFunction(name=>document.querySelector('#board')?.dataset.phase===name&&
    !document.querySelector('.quickStart,.spotlight'),name)
  assert.deepEqual(errors,[])
 }
 const close=()=>hit('#modal[open] .close')
 async function drag(id,valid){
  const source=first(card(id))
  await source.scrollIntoViewIfNeeded()
  const box=await source.boundingBox()
  const x=box.x+box.width/2,y=box.y+box.height/2
  await p.mouse.move(x,y)
  await p.mouse.down()
  await p.mouse.move(x,y-32,{steps:4})
  assert.equal(await p.locator('.desDragGhost').count(),valid?1:0)
  const dest=await first(slot(0)).boundingBox()
  await p.mouse.move(dest.x+dest.width/2,dest.y+dest.height/2,{steps:5})
  await p.mouse.up()
 }
 try{
  await p.addInitScript(data=>{
   const save=JSON.parse(data[0][1])
   if(!save.policy){
    const now=Date.now,offset=save.time-now()
    Date.now=()=>now()+offset
   }
   for(const [k,v] of data)localStorage.setItem(k,v)
   localStorage.setItem('des.pace','Step')
  },await deal(seed))
  const url=new URL(process.argv[2]||'http://127.0.0.1:4180/')
  url.searchParams.set('players','6')
  await p.goto(url.href,{waitUntil:'domcontentloaded'})
  await hit('.resumeTable')
  if(seed===465||seed===20159){
   // A real closing gap accepts Defender. A second copy then stays in hand.
   await phase('play')
   assert(await first(defender).evaluate(b=>b.classList.contains('selectable')))
   await hit(defender)
   await phase('place')
   await hit('.yours [data-pick] .vacant')
   await p.waitForFunction(()=>document.querySelector('.spotlight,#jump'))
   if(await p.locator('.spotlight').count())await hit('.spotlight button')
   await phase('waiting')
   await hit('#jump')
   await phase('finalSwap')
   assert.equal(await p.locator('.yours [data-slot="'+(seed===465?1:5)+'"] .art5').count(),1)
  }
  await phase('finalSwap')
  assert.match(await first(defender).getAttribute('aria-label'),/Unavailable for the final swap/)
  assert.equal(await p.locator('.hand .selectable .art5').count(),0)
  if(seed===7){
   assert.doesNotMatch(await first('.cue').innerText(),/replace/i)
   assert.doesNotMatch(await first('.handHeading').innerText(),/replace/i)
  }
  // First pick a teammate. A click on an ineligible hand card once crashed
  // the client here by trying to confirm replacement option -1.
  await hit(slot(0))
  await hit(defender)
  assert.match(await first('#modal[open]').innerText(),/Defender stays in hand/)
  assert.equal(await p.locator('#modal[open] [data-action]').count(),0)
  await close()
  assert.equal(await p.locator('.yours .selected').count(),1)
  await hit('#undoMix')
  await drag(5,false)
  assert.equal(await p.locator('.yours [data-pick],.hand .held').count(),0)
  await phase('finalSwap')
  if(seed===7){
   await hit(slot(0))
   await hit(slot(1))
   await hit('#lockMix')
  }else{
   if(seed===5){
    // A Chef replacing a Chef in the finale never stacks.
    await hit(card(13))
    await hit(slot(3))
    assert.equal(await p.locator('#modal .art13').count(),2)
   }else{
    await hit(slot(0))
    await hit(card(6))
    await close()
    await hit('#undoMix')
    await drag(6,true)
   }
   assert.equal(await first('#modal[open] h2').innerText(),'Final replacement?')
   await hit('#modal[open] [data-action]')
  }
  await p.waitForFunction(()=>document.querySelector('#board').dataset.phase!=='finalSwap'||document.querySelector('.spotlight'))
  if(await p.locator('.spotlight').count())await hit('.spotlight button')
  await phase(seed===5?'finished':'waiting')
  if(seed===5)assert.equal(await p.locator('.yours [data-slot="3"] .chefCount').count(),0)
  if(seed===45||seed===465||seed===4045||seed===20159)assert.equal(await p.locator('.yours [data-slot="0"] .art6').count(),1)
  assert.deepEqual(errors,[])
  console.log('PASS',device,'six seats, seed',seed)
 }catch(e){
  console.error(device,seed,errors,await first('.cue').innerText().catch(()=>''))
  throw e
 }finally{await p.close()}
}
;(async()=>{
 const executablePath=process.env.CHROMIUM_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{
  const devices=process.argv[3]?[process.argv[3]]:['desktop','390']
  for(const device of devices)for(const seed of [45,465,4045,20159,7,5])await test(browser,seed,device)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
