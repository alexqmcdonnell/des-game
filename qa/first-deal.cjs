// Use fresh local static servers with the same cache/compression settings.
// node qa/first-deal.cjs http://127.0.0.1:4240/ http://127.0.0.1:4180/
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function measure(browser,base){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 try{
  await p.addInitScript(()=>{
   localStorage.setItem('des.tour.v1','done')
   performance.setResourceTimingBufferSize(1000)
   const rng=Math.random
   Math.random=()=>{Math.random=rng;return .315}
  })
  await p.goto(new URL('?players=4',base).href)
  await p.locator('.qsStart').tap()
  await p.locator('.aiDone').tap()
  await p.waitForSelector('.cue')
  await p.waitForLoadState('networkidle')
  const data=await p.evaluate(async()=>{
   await document.fonts.ready
   const cards=Array.from(document.querySelectorAll('.hand [data-hand] .portrait'))
   await Promise.all(cards.map(img=>img.decode()))
   const stats={hand:cards.map(img=>img.src.split('/').pop().split('?')[0]),art:0,sounds:0,all:0,requests:0}
   for(const {name,encodedBodySize:size} of [...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')]){
    if(!size)continue
    stats.all+=size
    stats.requests++
    if(name.includes('.webp'))stats.art+=size
    if(name.includes('.mp3'))stats.sounds+=size
   }
   return stats
  })
  assert.equal(data.hand.length,4)
  console.log(base,data)
  return data
 }finally{await p.close()}
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  let first
  for(const base of process.argv.slice(2)){
   const stats=await measure(b,base)
   if(first)assert.deepEqual(stats.hand,first.hand)
   first=stats
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
