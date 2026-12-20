// A real current-edition checkpoint at the local player's Security decision.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const M=await import('../lineup.mjs')
 const {newGame}=await import('../checkpoint.mjs')
 const store=new Map()
 global.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 const s=newGame(M,{players:2,seed:1})
 s.saveDeal()
 for(let i=0;i<130&&s.q&&(s.q.i||s.q.type!=='block');i++)s.advance(s.q.i?s.pending:0)
 assert.equal(s.q.type,'block')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,ignoreHTTPSErrors:true})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(entries=>{
   for(const [k,v] of entries)localStorage.setItem(k,v)
   localStorage.setItem('des.tour.v1','done')
   localStorage.setItem('des.pace','Fast')
   window.reveals=0
   new MutationObserver(records=>{
    for(const r of records)for(const el of r.addedNodes)if(el.matches?.('.guarded'))window.reveals++
   }).observe(document,{childList:true,subtree:true})
  },[...store])
  await p.goto(new URL('?players=2',process.argv[2]||'http://127.0.0.1:4180/').href)
  await p.tap('.resumeTable')
  await p.tap('#denyAttack')
  const takeover=p.locator('.spotlight.teamReveal.guarded')
  await takeover.waitFor()
  await p.waitForTimeout(750)
  assert.equal(await takeover.locator('.spot>b').innerText(),'DENIED')
  assert(await takeover.locator('.art5').isVisible())
  const shield=await takeover.locator('.guardShield').boundingBox()
  assert(shield.width>300&&shield.y>=0&&shield.y+shield.height<=844)
  if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/Security-denied.jpg'})
  await p.waitForTimeout(500)
  assert(await takeover.locator('.spot>b').evaluate(el=>{
   const r=el.getBoundingClientRect()
   return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el
  }))
  assert.equal(await p.locator('.yours [data-pick]').count(),0)
  const empty=p.locator('.yours [data-pick] .vacant')
  await empty.first().waitFor()
  assert(await empty.evaluateAll(slots=>slots.every(el=>!getComputedStyle(el,'::after').content.includes('Block'))))
  await empty.first().tap()
  await p.tap('.commitMove')
  await p.waitForSelector('#board[data-phase=block]',{state:'detached'})
  await p.waitForTimeout(850)
  assert.equal(await p.evaluate(()=>window.reveals),1)
  assert.deepEqual(errors,[])
  console.log('PASS resumed Security, one DENIED before placement, confirmed and advanced')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
