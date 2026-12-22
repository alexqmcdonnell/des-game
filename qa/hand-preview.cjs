// A full portrait and a short rules panel share markup but use different type scales.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const names=['Alex','Gaspare','Mia','Dave','Jo','Ren'],code='ABCDEF2345'
 const snapshot=table({seed:7,names,peaceful:true,rules:7}).snapshot(0)
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const p=await browser.newPage({ignoreHTTPSErrors:true,reducedMotion:'reduce'})
  await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
  await p.route('**/api/table*',r=>r.fulfill({json:{code,rev:1,names,me:0,game:1,status:'playing',snapshot}}))
  await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
  await p.waitForSelector('.hand .art17')
  await p.evaluate(()=>document.fonts.ready)
  let compact=false
  for(const [width,height] of [[844,390],[1024,650],[1280,720],[1440,900],[1728,1117],[1920,1080],[2560,1440]]){
   await p.setViewportSize({width,height})
   const modes=new Set()
   for(const id of [8,17,16]){
    const card=p.locator('.hand .playing:has(.art'+id+')')
    await p.mouse.move(1,1)
    await card.hover({timeout:4000})
    const peek=p.locator('.zoom.preview:has(.art'+id+')')
    await peek.waitFor({state:'visible',timeout:4000})
    const data=await peek.evaluate(el=>{
     const text=el.querySelector('.topline span'),stars=el.querySelector('.topline b')
     return {compact:el.classList.contains('rulePreview'),title:text.textContent,
      size:parseFloat(getComputedStyle(text).fontSize),stars:parseFloat(getComputedStyle(stars).fontSize),
      gap:stars.getBoundingClientRect().left-text.getBoundingClientRect().right}
    })
    if(width>=1024){
     const src=await card.boundingBox(),tip=await peek.boundingBox()
     const middle=src.x+src.width/2,gap=src.y-tip.y-tip.height
     assert(tip.x<=middle&&middle<=tip.x+tip.width,'Preview separated horizontally at '+width)
     assert(gap>=0&&gap<32,'Preview must sit just above the hand at '+width+' (gap '+gap+')')
     assert(tip.x>=0&&tip.x+tip.width<=width&&tip.y>=0,'Preview clipped at '+width)
     modes.add(data.compact)
    }
    console.log(width,data)
    if(process.env.ARTIFACTS&&id===17)await p.screenshot({path:process.env.ARTIFACTS+'/concert-'+width+'.png'})
    if(data.compact){
     compact=true
     assert.equal(data.size,data.stars)
     assert(data.size<=16)
    }
    assert(data.gap>=1,'Title needs space before its stars')
   }
   assert(modes.size<=1,'Preview format changed across the hand at '+width)
   await p.mouse.move(1,1)
   assert.equal(await p.locator('.zoom.preview').count(),0)
  }
  assert(compact,'Exercise the short preview')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
