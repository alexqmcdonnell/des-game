// Verify a ZIP as the recipient sees it. No HTTP server or network required.
// node qa/review-kit.cjs /path/to/Des-of-All-Trades.zip
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {execFileSync}=require('node:child_process')
const fs=require('node:fs')
const path=require('node:path')
const work=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'des-kit-'))
const archive=process.argv[2]||'../Des-of-All-Trades.zip'
const entry='https://offline.invalid/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  execFileSync('unzip',['-q',archive,'-d',work])
  const dirs=fs.readdirSync(work)
  assert.equal(dirs.length,1)
  const root=path.join(work,dirs[0])
  assert(fs.existsSync(path.join(root,'Start here.html')))
  const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,offline:true,reducedMotion:'reduce'})
  const failures=[]
  const filename=u=>path.resolve(root,'.'+decodeURIComponent(new URL(u).pathname))
  p.on('pageerror',e=>failures.push(e.message))
  p.on('request',req=>{
    const u=req.url()
    if(!/^(blob|data):/.test(u)&&(!u.startsWith(entry)||!filename(u).endsWith('.html')))failures.push(u.slice(0,100))
  })
  await p.route('https://offline.invalid/**',route=>{
    const file=filename(route.request().url())
    if(!file.startsWith(root+path.sep)||!file.endsWith('.html'))return route.abort()
    return route.fulfill({path:file,contentType:'text/html;charset=utf-8'})
  })
  p.setDefaultTimeout(20000)
  async function open(page,sel){
    await p.goto(entry+page)
    await p.waitForSelector(sel,{state:'attached'})
    await p.evaluate(()=>document.fonts.ready)
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    for(const target of await p.locator('a[href]').evaluateAll(links=>links.map(l=>l.href))){
      if(!target.startsWith(entry))continue
      const file=filename(target)
      assert(fs.existsSync(file),'Missing link from '+page+' to '+file)
    }
    console.log('Offline links and layout:',page)
  }
  await open('Start%20here.html','.allPrint')
  assert.equal(await p.locator('a.feature').count(),4)
  assert(await p.evaluate(()=>Array.from(document.images).every(img=>img.naturalWidth>0)))
  await open('Guide.html','.paper button')
  await p.locator('button[data-side="back"]').tap()
  await p.locator('.paper button').nth(4).tap()
  assert.match(await p.locator('dialog output').innerText(),/Back.*5 \/ 6/)
  await p.locator('#done').tap()
  await open('Report.html','#puzzle')
  await p.locator('[data-prize="4"]').tap()
  assert.match(await p.locator('#answer').innerText(),/Rival 13/)
  await p.locator('#final-puzzle > summary').tap()
  await p.locator('[data-out="1"]').tap()
  assert.match(await p.locator('#subResult h3').innerText(),/Ruby 23/)
  assert((await p.locator('[data-out="1"] img').getAttribute('src')).startsWith('data:image/'))
  await p.locator('#defender-study summary').tap()
  assert.equal(await p.locator('#defender-study tbody tr').count(),6)
  assert.match(await p.locator('#defender-study tbody').innerText(),/34.2%/)
  await p.addInitScript(()=>{
    localStorage.setItem('des.tour.v1','done')
    const rng=Math.random
    Math.random=()=>{Math.random=rng;return .315}
  })
  await open('01-Play/lineup.html','.qsStart')
  await p.locator('.qsStart').tap()
  await p.locator('.aiDone').tap()
  await p.waitForSelector('#board[data-phase=play]')
  assert.equal(await p.locator('.hand .playing').count(),4)
  await p.locator('.hand .selectable').first().tap()
  await p.locator('dialog[open][data-kind=read] [data-play-card]').tap()
  await p.waitForSelector('[data-phase=place]')
  await p.locator('.yours [data-pick] .vacant').first().tap()
  await p.waitForSelector('.yours .playing')
  await open('01-Play/Des-of-All-Trades-Gallery.html','.art1 .ability')
  assert.equal(await p.locator('#deck .fullArt').count(),20)
  assert((await p.locator('.art1 .ability').first().innerText()).includes('however you wish'))
  await p.locator('#deck .art12').tap()
  assert.equal(await p.locator('#cardName').textContent(),'Investor Des')
  await open('01-Play/boxes.html','#download[href*=headliner]')
  assert.equal(await p.locator('#printWrap').getAttribute('href'),'../03-Production/printvie-72.pdf')
  await p.locator('.sample[data-id="premiere"]').tap()
  assert.equal(await p.locator('#printWrap').getAttribute('href'),'../03-Production/Other-boxes/premiere.pdf')
  assert(fs.existsSync(filename(await p.locator('#printWrap').evaluate(link=>link.href))))
  await open('01-Play/backs.html','.preview')
  await p.locator('.preview').last().tap()
  await p.waitForSelector('dialog[open]')
  assert.deepEqual(failures,[])
  console.log('Passed offline play, packaging, gallery and links')
 }finally{
  await browser.close()
  fs.rmSync(work,{recursive:true,force:true})
 }
})().catch(e=>{console.error(e); process.exitCode=1})
