// Real entry into the final round, observed by its first player and a spectator.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const names=['Alex','Jo','Ren','Dave','Mia','Zoe'],code='ABCDEF2345'
// Skip the last bot's placement using the same resume and jump controls as a player.
async function checkJump(browser){
 const game=await import('../lineup.mjs')
 const {newGame}=await import('../checkpoint.mjs')
 const storage=new Map()
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v),removeItem:key=>storage.delete(key)
 }})
 const session=newGame(game,{seed:12,players:6})
 let before,previous
 while(session.q&&session.q.type!=='finalSwap'){
  before=[...storage]
  previous=session.q
  session.advance(session.pending??0)
 }
 assert(previous.i!==0&&session.q.i===0&&before.length)
 const p=await browser.newPage({viewport:{width:375,height:640},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(7000)
 try{
  await p.addInitScript(data=>{
   for(const [key,value] of data)localStorage.setItem(key,value)
   localStorage.setItem('des.tour.v1','done')
   localStorage.setItem('des.qa','1')
   localStorage.setItem('des.pace','Step')
  },before)
  await p.goto(new URL('index.html?players=6',process.argv[2]||'http://127.0.0.1:4180/').href)
  await p.tap('.resumeTable')
  await p.tap('#jump')
  await p.tap('.optimizationIntro[open] button')
  await p.waitForSelector('.ticker .yourTurn')
  assert.equal(await p.locator('.cue h2').textContent(),'Final Optimization')
  assert.equal(await p.locator('.roundInfo').textContent(),'Final Optimization')
  assert.equal(await p.locator('.cue>span').innerText(),'Last chance to make a change.')
  console.log('PASS solo phase entry after skipping last bot')
 }finally{await p.close()}
}
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const g=table({seed:1,names,peaceful:true})
 let previous,rev=1
 while(g.q.type!=='finalSwap'&&rev<300){
  previous=names.map((_,i)=>g.snapshot(i))
  g.advance(g.q.type==='rps'&&previous[g.q.i].v.turn!==0?1:0)
  rev++
 }
 assert.equal(g.q.type,'finalSwap')
 const first=g.q.i
 const opening=names.map((_,i)=>g.snapshot(i))
 g.advance(0)
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  await checkJump(browser)
  for(const [width,height,me,reduce,mute] of [[390,844,first,false,false],[320,568,(first+2)%6,true,false],[844,390,first,false,true]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:reduce?'reduce':'no-preference'})
   const errors=[]
   p.setDefaultTimeout(10000)
   p.on('pageerror',e=>errors.push(e.message))
   let state={code,game:1,rev:rev-1,names,me,status:'playing',snapshot:previous[me]}
   await p.route('**/api/table*',r=>r.fulfill({json:state}))
   await p.addInitScript(({code,mute})=>{
    localStorage.setItem('des.online.seat.'+code,'1'.repeat(64))
    if(mute)localStorage.setItem('des.dreamTeam.sound','off')
    window.notes=[]
    const set=AudioParam.prototype.setValueAtTime
    AudioParam.prototype.setValueAtTime=function(hz,t){
     if([98,493.88,1567.98,1174.66].includes(hz))notes.push(hz)
     return set.call(this,hz,t)
    }
   },{code,mute})
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   await p.tap('.shared')
   await p.evaluate(()=>{window.notes=[]})
   state={...state,rev,snapshot:opening[me]}
   const popup=p.locator('.optimizationIntro[open]')
   await popup.waitFor()
   await p.waitForTimeout(475)
   assert(await popup.locator('b').evaluate(el=>{
    const r=el.getBoundingClientRect()
    return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
   }))
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/intro'+width+'.png'})
   if(reduce)assert.equal(await popup.evaluate(el=>el.getAnimations({subtree:true}).length),0)
   assert.deepEqual(await p.evaluate(()=>notes),mute?[]:[98,493.88,1567.98])
   assert.equal(await popup.locator('p').innerText(),'No more powers will activate.')
   if(width===390){
    await popup.locator('b').tap()
    await p.waitForTimeout(2300)
    assert(await popup.isVisible())
   }
   await popup.getByRole('button',{name:'Got it'}).tap()
   await popup.waitFor({state:'detached'})
   if(me===first){
    assert.equal(await p.locator('.cue h2').textContent(),'Final Optimization')
    assert.equal(await p.locator('.roundInfo').textContent(),'Final Optimization')
    assert.equal(await p.locator('.cue>span').innerText(),'Last chance to make a change.')
    await p.waitForSelector('.ticker .yourTurn')
   }
   assert.deepEqual(await p.evaluate(()=>notes),mute?[]:me===first?[98,493.88,1567.98,1174.66]:[98,493.88,1567.98])
   state={...state,rev:rev+1,snapshot:g.snapshot(me)}
   const active=(g.q.i-me+names.length)%names.length
   await p.waitForSelector('.rivals .seat.p'+active+'.lit')
   assert.equal(await p.locator('.swapOrder').count(),0)
   assert.equal(await p.locator('.roundInfo').textContent(),'Final Optimization')
   assert.equal(await popup.count(),0)
   assert.deepEqual(errors,[])
   await p.close()
   console.log('PASS phase entry, audio and second seat',width)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
