// node qa/compact-hand.cjs [base URL]
// Real mouse, keyboard and touch paths. No fixtures or game state injection.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=process.argv[2]||'http://127.0.0.1:4180/'

async function verify(browser,width,height,touch){
 const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(15000)
 await page.addInitScript(()=>{
  // Exercise long names and distinct neighboring cards in the overlap.
  const original=Math.random
  Math.random=()=>{Math.random=original;return 35/4294967296}
  localStorage.setItem('des.tour.v1','done')
 })
 await page.goto(new URL('index.html?players=6',base).href)
 await page.locator('.qsStart').click()
 await page.locator('.aiDone').click()
 const hand=page.locator('#board[data-phase=play] .hand .playing')
 await hand.first().waitFor()
 await page.evaluate(()=>document.fonts.ready)
 await hand.evaluateAll(cards=>Promise.all(cards.map(c=>c.querySelector('.portrait').decode())))
 assert.equal(await page.locator('.hand .ability:visible').count(),0)
 const geometry=await hand.evaluateAll(cards=>cards.map(c=>{
  const r=c.getBoundingClientRect(),art=c.querySelector('.portrait')
  const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
  return {width:c.offsetWidth,overlap:r.right-(c.nextElementSibling?.getBoundingClientRect().x??r.right),
   art:art.offsetWidth/c.offsetWidth,hit:c.contains(hit),name:c.querySelector('.topline span').textContent,
   stars:c.querySelector('.topline b').offsetWidth}
 }))
 assert.equal(geometry.length,4)
 for(const [i,g] of geometry.entries()){
  assert(g.hit&&g.stars>0&&g.art>.8,'Unreadable hand card '+JSON.stringify(g))
  if(i<geometry.length-1)assert(g.overlap>0&&g.overlap<g.width*.5,'Unusable overlap '+JSON.stringify(g))
 }
 if(!touch){
  assert(geometry[0].width>=150,'A wide screen should use its available hand space')
  const preview=page.locator('.zoom.preview')
  await hand.first().hover()
  await preview.locator('.ability').waitFor()
  assert.equal(await preview.locator('.topline span').textContent(),geometry[0].name)
  await page.mouse.move(1,1)
  await preview.waitFor({state:'detached'})
  await page.keyboard.press('Tab')
  await hand.nth(1).focus()
  await preview.locator('.ability').waitFor()
  assert.equal(await preview.locator('.topline span').textContent(),geometry[1].name)
 }
 const card=hand.nth(2)
 if(touch)await card.tap()
 else await card.click()
 const reader=page.locator('dialog[open][data-kind=read]')
 await reader.locator('.ability').first().waitFor()
 assert.equal(await reader.locator('.zoom .topline span').first().textContent(),geometry[2].name)
 const play=reader.locator('[data-play-card]')
 const palette=await play.evaluate(el=>{
  const s=getComputedStyle(el)
  return [s.backgroundColor,s.color]
 })
 assert.deepEqual(palette,['rgb(168, 220, 255)','rgb(16, 36, 59)'],'Reader Play must contrast with the dark backdrop')
 if(touch){
  for(const index of [0,3,1,2]){
   const box=await hand.nth(index).boundingBox()
   await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
   assert.equal(await reader.locator('.zoom .topline span').textContent(),geometry[index].name)
   assert.equal(await reader.locator('[data-destination]').count(),6)
   assert.equal(await page.locator('.yours .playing').count(),0)
   assert.equal(await page.locator('.hand .readingSource').count(),1)
  }
 }
 await reader.locator('[data-return-card]').click()
 await reader.waitFor({state:'hidden'})
 assert.equal(await hand.count(),4)
 if(touch){
  await card.tap()
  const other=await hand.first().boundingBox()
  await page.touchscreen.tap(other.x+other.width/2,other.y+other.height/2)
  await reader.locator('[data-destination="4"]').tap()
  const placed=page.locator('.yours [data-slot="4"] .topline span')
  await placed.waitFor({state:'attached'})
  assert.equal(await placed.textContent(),geometry[0].name)
 }
 assert.deepEqual(errors,[])
 console.log('PASS compact hand',width+'×'+height,geometry[0].width+'px',touch?'touch':'mouse and keyboard')
 await page.close()
}

// Full faces keep the smaller DES suffix clear of the printed value.
async function checkTitles(browser){
 const page=await browser.newPage()
 await page.goto(new URL('cards.html',base).href)
 await page.waitForSelector('.art17 .topline')
 await page.evaluate(()=>document.fonts.ready)
 const gaps=await page.locator('.topline:visible').evaluateAll(rows=>rows.map(row=>{
  const name=row.querySelector('span'),score=row.querySelector('b')
  const gap=score.getBoundingClientRect().left-name.getBoundingClientRect().right
  return [name.textContent,gap/row.parentNode.getBoundingClientRect().width]
 }))
 assert.equal(new Set(gaps.map(([name])=>name)).size,20)
 for(const [name,ratio] of gaps)assert(ratio>=.04,name+' title too close to score')
 await page.close()
 console.log('PASS title spacing for all 20 roles')
}

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  await checkTitles(browser)
  await verify(browser,1800,1100,false)
  await verify(browser,390,844,true)
  await verify(browser,320,568,true)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
