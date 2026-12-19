// node qa/card-gallery.cjs [site URL or path to the standalone gallery HTML]
// Exercises the hosted page, or serves just the embedded file with networking off.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {chromium}=require('playwright')
const source=process.argv[2]||'http://127.0.0.1:4180/'
const offline=fs.existsSync(source)
const url=offline?'https://offline.invalid/cards.html':new URL('cards.html',source).href

async function inspect(browser,touch){
 const {cards:deck}=await import('../lineup-cards.mjs')
 const cards=deck.slice().sort((a,b)=>a.name.localeCompare(b.name,'en'))
 let page=1
 const pages=deck.map(c=>{const first=page;page+=2*c.count;return first})
 assert.equal(page,181)
 const p=await browser.newPage({
  viewport:touch?{width:375,height:812}:{width:1240,height:780},hasTouch:touch,
  isMobile:touch,reducedMotion:touch?'reduce':'no-preference',offline
 })
 const errors=[]
 p.setDefaultTimeout(15000)
 p.on('pageerror',e=>errors.push(e.stack))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 if(offline){
  p.on('request',r=>{
   if(!r.url().startsWith(url)&&!r.url().match(/^(data|blob):/))errors.push(r.url().slice(0,120))
  })
  await p.route(url+'*',route=>route.fulfill({path:source,contentType:'text/html;charset=utf-8'}))
 }
 // Observe actual decoded audio reaching the Web Audio graph, not just button clicks.
 await p.addInitScript(()=>{
  const play=AudioBufferSourceNode.prototype.start
  window.clips=[]
  AudioBufferSourceNode.prototype.start=function(...args){
   play.apply(this,args)
   window.clips.push(this.buffer?.duration)
  }
 })
 const press=s=>touch?p.tap(s):p.click(s)
 const name=()=>p.locator('#cardName').textContent()
 const side=()=>p.locator('#sheet').getAttribute('data-side')
 const ready=()=>p.evaluate(async()=>{
  await Promise.all(document.querySelector('#sheet').getAnimations().map(a=>a.finished))
  await document.fonts.ready
 })
 async function fits(){
  await ready()
  const problem=await p.evaluate(()=>{
   const el=id=>document.getElementById(id),rect=id=>el(id).getBoundingClientRect()
   const sheet=el('sheet'),area=rect('surface')
   if(document.documentElement.scrollWidth>innerWidth+1)return 'Document spills horizontally'
   const r=rect('reader')
   if(r.left<0||r.top<0||r.right>innerWidth+1||r.bottom>innerHeight+1)return 'Clipped reader'
   for(const face of sheet.children){
    if(face.inert)continue
    const f=face.getBoundingClientRect()
    if(Math.abs(f.width*1.4-f.height)>1)return 'Wrong trim ratio'
    if(f.x<area.left-1||f.right>area.right+1||f.y<area.top-1||f.bottom>area.bottom+1)return 'Clipped face'
    if(document.elementFromPoint(f.x+f.width/2,f.y+f.height/2)?.closest('button')!==face)return 'Hidden face'
   }
   const track=rect('thumbs'),active=el('thumbs').querySelector('[aria-pressed=true]').getBoundingClientRect()
   if(active.left<track.left-1||active.right>track.right+1||active.top<track.top-1||active.bottom>track.bottom+1)return 'Active thumbnail out of view'
  })
  assert.ok(!problem,[problem,p.viewportSize().width,await name(),await side()].join(' '))
 }
 await p.goto(url)
 await p.waitForSelector('#deck .playing')
 assert.equal(await p.locator('#deck > button.playing').count(),cards.length)
 assert.equal(await p.locator('#deck > *').count(),cards.length)
 assert.deepEqual(await p.locator('#deck .topline span').allTextContents(),cards.map(c=>c.name))
 assert.deepEqual(await p.locator('#thumbs button').evaluateAll(els=>els.map(el=>el.title)),cards.map(c=>c.name))
 assert.equal(await p.locator('#inspect,#attacks,#explain,[data-mode]').count(),0)
 assert.equal(await p.locator('#deck > button.playing:visible').count(),cards.length)
 assert.equal(await p.locator('#total').textContent(),cards.length+' Deses · '+cards.reduce((n,c)=>n+c.count,0)+' cards')
 if(!touch){
  await p.locator('#deck .playing').first().hover()
  await p.waitForSelector('#quickLook .art'+cards[0].id)
  const hover=await p.locator('#quickLook').boundingBox()
  assert.ok(Math.abs(hover.width*1.4-hover.height)<1&&hover.y+hover.height<=p.viewportSize().height)
 }
 await press('#deck > button.playing:first-child')
 for(const [i,c] of cards.entries()){
  assert.equal(await name(),c.name)
  assert.equal(await side(),'front')
  assert.match(await p.locator('#copies').textContent(),new RegExp(c.count+' cop'))
  assert.equal(await p.locator('#detail .topline span').textContent(),c.name)
  assert.equal(await p.locator('#detail .ability b').textContent(),c.power)
  if(c.id===5){
   const rule=p.locator('#detail .ability>span')
   assert.equal(await rule.textContent(),c.condition)
   assert.equal(await rule.locator('.attackSword').count(),1)
   assert.deepEqual(await rule.locator('.attackRef').allTextContents(),['attacked'])
   assert.equal(await rule.locator('.attackRef').evaluate(el=>el.previousSibling.textContent),'When you get ')
  }
  if(c.id===12){
   assert.equal(c.power,'Due Diligence')
   assert.equal(await p.locator('#detail .ability>span').textContent(),c.condition)
   assert.equal(await p.locator('#detail .attackBolt').count(),1)
   assert.equal(await p.locator('#detail .attackSword').count(),0)
   assert.equal(await p.locator('#detail .ability small').textContent(),'(Cannot be blocked by Security)')
  }
  if(c.name==='Lawn Care Des'){
   const ability=p.locator('#detail .ability>span')
   assert.equal(await ability.textContent(),'Once per turn, you may place one card from your hand under this card. +1★ for each, up to +4★. (discard stack if this card moves)')
   assert.equal(await ability.locator('small').textContent(),'(discard stack if this card moves)')
  }
  if(c.name==='Dining Des'){
   assert.equal(c.power,'Gluten-Free Menu')
   const ability=p.locator('#detail .ability>span')
   assert.equal(c.stars,2)
   assert.equal(await ability.textContent(),'Eat two adjacent cards. Place them under this card. +1★ per card. A stack counts as one pick. (discard stack if this card moves)')
   assert.equal(await ability.locator('small').textContent(),'(discard stack if this card moves)')
   assert.equal(await ability.locator('.attackTerm').count(),0)
  }
  assert.match(await p.locator('#proofPDF').getAttribute('href'),/(?:print|03-Production)\/Des-Minuteman-90-Cards\.pdf/)
  assert.equal(await p.locator('#proofPDF').evaluate(a=>a.hash),'#page='+pages[c.id])
  await fits()
  if(!touch){
   await press('#listen')
   await p.waitForFunction(n=>window.clips.length===n&&window.clips[n-1]>0,i+1)
  }
  await p.keyboard.press('ArrowRight')
 }
 assert.equal(await name(),cards[0].name)
 await press('#detail')
 assert.equal(await side(),'back')
 assert.equal(await p.locator('#proofPDF').evaluate(a=>a.hash),'#page='+(pages[cards[0].id]+1))
 await fits()
 await press('#readerBack')
 assert.equal(await side(),'front')
 await press('#both')
 assert.equal(await side(),'both')
 await fits()
 await press('#readerBack')
 assert.equal(await side(),'back')
 await press('#next')
 assert.equal(await name(),'Captain Des')
 if(touch){
  const session=await p.context().newCDPSession(p)
  const gesture=(type,...xs)=>session.send('Input.dispatchTouchEvent',{
   type,touchPoints:xs.map((x,id)=>({x,y:300,id}))
  })
  await gesture('touchStart',260)
  await gesture('touchMove',150)
  await gesture('touchEnd')
  assert.equal(await name(),'Chef Des')
  await gesture('touchStart',140,220)
  await gesture('touchMove',80,290)
  await gesture('touchEnd')
  await p.waitForSelector('#reader.enlarged')
  const old=await p.locator('#sheet').evaluate(el=>el.style.translate)
  await gesture('touchStart',150)
  await gesture('touchMove',260)
  await gesture('touchEnd')
  assert.equal(await name(),'Chef Des')
  assert.notEqual(await p.locator('#sheet').evaluate(el=>el.style.translate),old)
  await press('#zoom')
  await p.locator('#thumbs button').nth(12).tap()
  for(const [width,height] of [[320,568],[568,320],[844,390],[768,1024]]){
   await p.setViewportSize({width,height})
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
   await fits()
  }
 }else{
  if(!offline)assert.equal(new URL(p.url()).searchParams.get('card'),'captain')
  await p.keyboard.press('f')
  await fits()
  assert.equal(await side(),'back')
  await p.keyboard.press('+')
  assert.ok(await p.locator('#reader.enlarged').isVisible())
  await p.keyboard.press('Escape')
  await fits()
 }
 await press('#close')
 // A tile near the end opens directly. The reader cycles over the full deck.
 const last=p.locator('#deck > button.playing').last()
 if(touch)await last.tap()
 else await last.click()
 assert.equal(await name(),cards.at(-1).name)
 await press('#next')
 assert.equal(await name(),cards[0].name)
 await press('#prev')
 assert.equal(await name(),cards.at(-1).name)
 await p.keyboard.press('Escape')
 assert.equal(await p.locator('#reader[open]').count(),0)
 if(!offline){
  for(const slug of ['security','defender']){
   await p.goto(url+'?card='+slug)
   await p.waitForSelector('#reader[open]')
   assert.equal(await name(),'Security Des')
   assert.match(await p.locator('#detail .ability').innerText(),/Fort Knox/)
   assert.equal(new URL(p.url()).searchParams.get('card'),'security')
  }
  for(const slug of ['investor','spreadsheet']){
   await p.goto(url+'?card='+slug)
   await p.waitForSelector('#reader[open]')
   assert.equal(await name(),'Investor Des')
   assert.equal(new URL(p.url()).searchParams.get('card'),'investor')
   assert.equal(await p.locator('#detail .portrait').getAttribute('src').then(src=>src.split('?')[0]),'dream/12.webp')
   await fits()
  }
  await p.goto(url+'?card=chef&side=both')
  await p.waitForSelector('#reader[open]')
  assert.equal(await name(),'Chef Des')
  assert.equal(await side(),'both')
  await fits()
  await press('#readerBack')
  assert.equal(new URL(p.url()).searchParams.get('side'),'back')
  await press('#close')
  await p.waitForURL(url)
 }
 assert.deepEqual(errors,[])
 await p.close()
 console.log((touch?'Touch':'Desktop')+' gallery passed · 20 faces, 90 cards')
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||
  (fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
 try{await Promise.all([inspect(browser,false),inspect(browser,true)])}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
