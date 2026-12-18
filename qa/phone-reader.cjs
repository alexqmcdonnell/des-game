// Run with the source server at localhost:4180. Exercise every printed ability
// on a real first-deal board. Keep its original slots live under the lift.
const {chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  await page.addInitScript(()=>localStorage.setItem('des.tour.v1','done'))
  for(const players of [6,2]){
   await page.goto('http://127.0.0.1:4180/index.html?players='+players)
   await page.locator('.qsStart').click()
   await page.locator('.aiDone').click()
   await page.locator('.hand .selectable').first().waitFor()
   await page.evaluate(()=>document.fonts.ready)
   for(const [width,height] of [[320,568],[375,600],[390,844],[430,932]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(150)
    const bad=await page.evaluate(async()=>{
     const {readCard}=await import('./longpress.mjs')
     const {getCard}=await import('./lineup-cards.mjs')
     const {dreamFace}=await import('./dream-face.mjs')
     const layer=document.querySelector('#modal'),source=document.querySelector('.hand .selectable')
     const issues=[]
     for(let i=0;i<20;i++){
      const role=getCard(i)
      readCard(layer,source,role.name,dreamFace(role,role.stars,true,i===12?'Unlocks in round 3':''),{slots:[0,1,2,3,4,5]})
      const rules=layer.querySelector('#readingRules')
      if(!rules)issues.push([role.name,'no rules panel'])
      else{
       if(rules.scrollHeight>rules.clientHeight+1||rules.scrollWidth>rules.clientWidth+1)issues.push([role.name,rules.clientHeight,rules.scrollHeight])
       const play=layer.querySelector('[data-play-card]'),r=play.getBoundingClientRect()
       if(r.height<44||r.width<44||r.bottom>document.querySelector('.yours [data-slot]').getBoundingClientRect().top)issues.push([role.name,'Play'])
       if(layer.querySelectorAll('[data-destination]').length!==6)issues.push([role.name,'spots'])
      }
      layer.close()
      await new Promise(done=>layer.addEventListener('close',done,{once:true}))
     }
     return issues
    })
    console.log(players,width,height,bad.length?bad:'20 roles OK')
    if(bad.length)process.exitCode=1
   }
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
