// After confirming a preview, the hand retires and Ruby takes over. The
// replacement should stay in its slot without a second, full-screen flight.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

async function checkpoint(players,seed,concert,rules){
 const game=await import('../lineup.mjs')
 const {newGame}=await import('../checkpoint.mjs')
 const storage=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key)
 }})
 const table=newGame(rules?{...game,RULES:rules}:game,{seed,players,mixed:true})
 table.saveDeal()
 while(table.q&&(table.q.i!==0||table.q.type!=='finalSwap'))table.advance(table.pending??0)
 assert.equal(table.q?.finalIndex,concert?1:players-2)
 if(concert){
  assert.equal(table.g.hands[0][0],17)
  assert.equal(table.g.rows[0][5],5)
 }
 assert.equal(storage.size,1)
 return [...storage]
}

async function run(browser,players,seed,width,height,{replace=false,concert=false,reduce=false,rules}={}){
 const slot=concert?5:0
 const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,
  reducedMotion:reduce?'reduce':'no-preference'})
 p.setDefaultTimeout(12000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 try{
  await p.addInitScript(storage=>{
   for(const [k,v] of storage)localStorage.setItem(k,v)
   localStorage.setItem('des.tour.v1','done')
   localStorage.setItem('des.pace','Fast')
   // Capture Ruby's first frame, even if a fast bot has already moved
   // by the time Playwright gets to inspect the board.
   const overlays=[]
   new MutationObserver((records,observer)=>{
    if(!window.watchHandoff)return
    for(const record of records)for(const el of record.addedNodes){
     if(el.matches?.('.directPlay,.spotlight'))overlays.push(el.className)
    }
    const current=document.querySelector('.swapOrder [aria-current="step"]')
    if(!current)return
    window.handoff={
     overlays,current:current.textContent,
     order:[...document.querySelectorAll('.swapOrder li')].map(el=>el.textContent),
     hand:!!document.querySelector('.personal .hand'),
     concert:!!document.querySelector('.yours [data-slot="5"] button .art17')
    }
    observer.disconnect()
   }).observe(document,{subtree:true,childList:true})
  },await checkpoint(players,seed,concert,rules))
  await p.goto(new URL('index.html?players='+players,process.argv[2]||'http://127.0.0.1:4180/').href)
  await p.tap('.resumeTable')
  const confirm=p.locator('#lockMix')
  await confirm.waitFor()
  if(players===6){
   const fan=p.locator('.personal .hand [data-hand]')
   assert.deepEqual(await fan.evaluateAll(cards=>cards.map(el=>+el.dataset.hand)),[0,1,4,2,3])
   await fan.nth(2).tap()
   await p.tap('.yours [data-slot="0"] button')
   await p.waitForSelector('.finalPreview .art16,.finalPreview.art16')
   await p.tap('#undoMix')
  }
  assert.equal(await confirm.innerText(),'Keep my team')
  if(replace){
   await p.tap('.hand [data-hand="0"]')
   await p.tap('.yours [data-slot="'+slot+'"] button')
   await p.waitForSelector('.finalPreview')
   assert.equal(await confirm.innerText(),'Replace')
  }
  await p.evaluate(()=>{window.watchHandoff=true})
  await confirm.tap()
  const state=await (await p.waitForFunction(()=>window.handoff)).jsonValue()
  assert.deepEqual(state.overlays,[])
  assert.match(state.current,/Ruby$/)
  assert.equal(state.hand,false)
  if(concert){
   assert.deepEqual(state.order,['✓Vera','✓You','3Ruby','4Miles'])
   assert.equal(state.concert,true)
  }
  assert.deepEqual(errors,[])
  await p.waitForSelector('#board[data-phase=countReady] #readyCount')
  await p.waitForSelector('.directPlay,.spotlight,.swapOrder',{state:'detached'})
  assert.deepEqual(errors,[])
  console.log('PASS',players,'players',rules||'current',concert?'Concert over Defender':replace?'replace':'keep',reduce?'reduced motion':'animated')
 }finally{await p.close()}
}

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  await run(browser,4,44,390,844,{replace:true,concert:true,rules:10})
  await run(browser,4,739,390,844,{replace:true,concert:true})
  await run(browser,6,5,390,844)
  await run(browser,4,0,320,568,{replace:true})
  await run(browser,4,0,390,844,{reduce:true})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
