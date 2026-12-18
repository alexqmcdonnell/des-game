// The last bot follows the human. Its turn replaces the hand with the order
// list, including while a replacement is still flying into its final slot.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

async function checkpoint(players,seed){
 const game=await import('../lineup.mjs')
 const {newGame}=await import('../checkpoint.mjs')
 const storage=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key)??null,
  setItem:(key,value)=>storage.set(key,value),
  removeItem:key=>storage.delete(key)
 }})
 const table=newGame(game,{seed,players,mixed:true})
 table.saveDeal()
 while(table.q&&(table.q.i!==0||table.q.type!=='finalSwap'))table.advance(table.pending??0)
 assert.equal(table.q?.finalIndex,players-2)
 assert.equal(storage.size,1)
 return [...storage]
}

async function run(browser,players,seed,width,height,replace,reduce=false){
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
  },await checkpoint(players,seed))
  await p.goto(new URL('index.html?players='+players,process.argv[2]||'http://127.0.0.1:4180/').href)
  await p.tap('.resumeTable')
  const confirm=p.locator('#lockMix')
  await confirm.waitFor()
  assert.equal(await confirm.innerText(),'Keep my team')
  if(replace){
   await p.tap('.hand [data-hand="0"]')
   await p.tap('.yours [data-slot="0"] button')
   await p.waitForSelector('.finalPreview')
   assert.equal(await confirm.innerText(),'Replace')
  }
  await confirm.tap()
  const current=p.locator('.swapOrder [aria-current="step"]')
  await current.waitFor()
  assert.match(await current.textContent(),/Ruby$/)
  assert.equal(await p.locator('.personal .hand').count(),0)
  assert.deepEqual(errors,[])
  await p.waitForSelector('#board[data-phase=countReady] #readyCount')
  await p.waitForSelector('.directPlay,.spotlight,.swapOrder',{state:'detached'})
  assert.deepEqual(errors,[])
  console.log('PASS',players,'players',replace?'replace':'keep',reduce?'reduced motion':'animated')
 }finally{await p.close()}
}

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  await run(browser,6,3,390,844,false)
  await run(browser,4,0,320,568,true)
  await run(browser,4,0,390,844,false,true)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
