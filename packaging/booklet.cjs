// Render the same eight sections that readers see at /guide.html.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage()
  await page.emulateMedia({media:'print'})
  await page.goto(process.argv[2]||"http://127.0.0.1:4180/guide.html")
  await page.evaluate(()=>document.fonts.ready)
  assert.ok(await page.evaluate(()=>Array.from(document.images).every(img=>img.naturalWidth>0)))
  const gaps=await page.locator('.leaf').evaluateAll(els=>els.map(el=>Math.floor(el.getBoundingClientRect().bottom-el.lastElementChild.getBoundingClientRect().bottom)))
  console.log('Booklet footer clearances',gaps)
  assert.equal(gaps.length,8)
  assert.ok(gaps.every(px=>px>=55))
  await page.pdf({path:'design/lineup/instruction-booklet.pdf',preferCSSPageSize:true,printBackground:true,tagged:true})
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
