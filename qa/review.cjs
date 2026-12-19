// Local or hosted review pages. Optional ARTIFACTS points to an existing folder.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const base=process.argv[2]||'http://localhost:4180/', out=process.env.ARTIFACTS
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
 const errors=[]
 for(const w of [1280,390,320,768,1024]){
  const touch=w<=768
  const p=await b.newPage({viewport:{width:w,height:touch?800:840},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  async function shot(name,fullPage=false){
   if(out)await p.screenshot({path:path.join(out,name+w+'.jpg'),quality:88,fullPage})
  }
  const click=async s=>p.locator(s).first()[touch?'tap':'click']()
  async function visit(s,selector){
   await p.goto(base+s)
   await p.waitForSelector(selector,{state:'attached'})
   await p.evaluate(()=>document.fonts.ready)
   const dims=await p.evaluate(()=>[document.documentElement.scrollWidth,document.body.scrollHeight])
   assert(dims[0]<=w+1,s+' overflow '+w)
  }
  await visit('review.html?ui=32.2','.allPrint')
  assert.deepEqual(await p.locator('#print a').evaluateAll(els=>els.map(a=>a.getAttribute('href'))),
   ['print/Des-Minuteman-90-Cards.pdf','print/Des-Minuteman-Tuck-Box.pdf'])
  const pitch=await p.locator('.pitch').evaluateAll(lines=>lines.map(el=>[el.innerText,getComputedStyle(el).font]))
  assert.equal(pitch.map(row=>row[0]).join(' '),'Des is a man of many talents. But what is the most optimal combination of his skills? DJ, diagnose, and defend your way to total Des optimization.')
  assert.match(pitch[0][1],/Bitter/)
  assert(pitch.every(([,font])=>font===pitch[0][1]))
  assert.equal(await p.locator('a.feature').count(),4)
  await shot('home',true)
  assert.equal(await p.locator(".reportLink").getAttribute("href"),"playtest.html")
  await visit("playtest.html","#report table")
  await visit('guide.html','.book .leaf')
  assert.equal(await p.locator('.leaf').count(),8)
  assert.equal(await p.locator('.kit a[href*=".pdf"]').count(),3)
  await click('.toc a[href="#attacks"]')
  assert.match(await p.locator('#attacks').innerText(),/Watch out for attacks/)
  await shot('rules',true)
  await visit('index.html?players=4','.qsStart')
  await shot('welcome')
  if(!process.env.SKIP_REPORT){
   await visit('report.html?ui=32','#puzzle')
   await shot('report',true)
   for(const i of [1,0,2,3,5,4]){
    await click('[data-prize="'+i+'"]')
    assert.match(await p.locator('#answer').innerText(),new RegExp(['20','17','22','17','13','17'][i]))
   }
   await click('#final-puzzle>summary')
   const {put,scoringFor}=await import('../lineup.mjs')
   // The archived 72-card puzzle predates Inside Rail.
   const {score}=scoringFor(10)
   const ruby=[14,1,15,11,4,15]
   assert.equal(score(ruby),17)
   for(const i of [0,2,3,4,5,1]){
    await click('[data-out="'+i+'"]')
    assert.equal(await p.locator('#subResult h3').textContent(),'Ruby '+score(put(ruby,i,6))+' · Miles 21')
   }
   await shot('jockey',true)
   await click('#undoSub')
   assert.equal(await p.locator('[data-out="1"] span').textContent(),'DJ · 2')
  }
  console.log(w,'reviewed')
  await p.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
