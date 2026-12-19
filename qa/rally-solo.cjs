// Resume both roles at the first throw and make sure the response is immediate.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const M=await import('../lineup.mjs')
 const {newGame}=await import('../checkpoint.mjs')
 const store=new Map()
 global.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const seed of [0,1]){
   const game=newGame(M,{players:2,seed})
   game.saveDeal()
   for(let i=0;i<130&&game.q&&game.q.type!=='rps';i++)game.advance(game.q.i?game.pending:0)
   assert.equal(game.q.type,'rps')
   assert.equal(game.q.i,seed)
   const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true})
   p.setDefaultTimeout(12000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(entries=>{
    for(const [key,value] of entries)localStorage.setItem(key,value)
    localStorage.setItem('des.tour.v1','done')
    localStorage.setItem('des.pace','Normal')
   },[...store])
   await p.goto(new URL('?players=2',process.argv[2]||'http://127.0.0.1:4180/').href)
   await p.tap('.resumeTable')
   const dlg=p.locator('.rallyChoice[open]')
   await dlg.waitFor()
   for(let i=0;i<2;i++){
    await p.waitForSelector('.rallyChoice[data-stage=choose]')
    assert.equal(await dlg.locator('.duelSign svg').count(),0)
    const stage=await dlg.evaluate(el=>{
     el.querySelector('.rallyThrows button').click()
     return el.dataset.stage
    })
    assert.equal(stage,'result')
    assert.equal(await dlg.locator('.duelSign svg').count(),2)
   }
   assert.deepEqual(errors,[])
   console.log('PASS immediate throws, challenger seat',seed)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
