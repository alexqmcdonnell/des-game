// node qa/mobile-board.cjs [base URL]     ARTIFACTS=/tmp/screens for screenshots
// Drive a six-player game to each fixture using legal choices and the real wire
// serializer. Only the network response is stubbed, so no live room is created.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const path=require('node:path')
const names=['Alex','Miles','Jo','Ren','Dave','Mia']
const code='ABCDEF2345'
function fixtures(table){
 const found={}
 const seed=1
 const game=table({seed,names})
 for(let rev=1;rev<=280&&game.q;rev++){
  const {i,type}=game.q
  if(type==='play'){
   for(let me=0;me<names.length;me++){
    const snapshot=game.snapshot(me),v=snapshot.v
    const n=v.hand.length,team=v.players[0].slots.filter(Boolean).length
    const mine=me===i
    const key=!mine&&n===2&&team>=2?'handoff':mine&&team===6&&n>=3?'full':!mine&&team===6&&n>=2?'wait':
     mine&&team>=3&&n===2?'short':!mine&&n===0&&team>=2?'empty':mine&&team>=2&&n===1?'single':null
    if(key&&!found[key]){
     console.log(key,seed,rev,me,team,n)
     found[key]={code,game:1,rev,names,me,status:'playing',snapshot}
    }
    if(Object.keys(found).length===6)return found
   }
  }
  game.advance(0)
 }
 return found
}
async function swipeBoard(page){
 const session=await page.context().newCDPSession(page)
 const header=page.locator('header'),hand=page.locator('.handarea')
 const before=[await header.boundingBox(),await hand.boundingBox()]
 try{
  const send=(type,y)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:130,y}]:[]})
  for(const dy of [-35,35]){
   await send('touchStart',375)
   for(let i=1;i<=5;i++)await send('touchMove',375+dy*i)
   assert.deepEqual([await header.boundingBox(),await hand.boundingBox()],before)
   await send('touchEnd')
  }
 }finally{await session.detach()}
}
function measure({active,teamCount,handCount}){
 const all=s=>[...document.querySelectorAll(s)]
 const one=s=>document.querySelector(s)
 const box=e=>e.getBoundingClientRect()
 const width=s=>Math.round(box(one(s)).width)
 const issues=[]
 const bad=msg=>issues.push(msg)
 const inside=(r,b)=>r.left>=b.left-1&&r.right<=b.right+1&&r.top>=b.top-1&&r.bottom<=b.bottom+1
 const screen={left:0,top:0,right:innerWidth,bottom:innerHeight}
 const hit=(e,r,x=.5,y=.5)=>e.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y))
 const html=getComputedStyle(document.documentElement)
 if(html.overscrollBehaviorY!=='none'||html.overflowY!=='hidden'||getComputedStyle(document.body).position!=='fixed')bad('unlocked mobile table')
 if(scrollY||scrollX||document.documentElement.scrollHeight>innerHeight+1||document.documentElement.scrollWidth>innerWidth+1)bad('page scroll')
 const header=one('header')
 const controls=all('header .bar>a,#tableMenu,.rivalName,.cue button,.options button')
 for(const e of controls){
  const r=box(e)
  const label=e.id||e.innerText.trim()||e.tagName
  if(!r.width||!r.height||!inside(r,screen)||!hit(e,r))bad(label+' inaccessible')
  if(header.contains(e)&&!inside(r,box(header)))bad(label+' outside header')
 }
 if(!inside(box(one('.roundInfo')),box(header)))bad('round outside header')
 if(one('#reset').offsetWidth)bad('New game in header')
 if(all('.rivals .seat').length!==5)bad('missing seat')
 if(one('.shared button:not(#tableChat),.shared .pile,#deckView,.middleCards'))bad('unexpected pile control')
 const handStyle=getComputedStyle(one('.personal .handarea'))
 if(handStyle.backgroundImage!=='none'||handStyle.backgroundColor!=='rgba(0, 0, 0, 0)'||handStyle.boxShadow!=='none')bad('extra box around the hand')
 const bar=box(one('.shared'))
 if(bar.top<box(one('.rivals')).bottom-1||bar.bottom>box(one('.personal')).top+1)bad('bar overlaps cards')
 const icon=one('.shared #tableChat')
 if(!icon||!inside(box(icon),bar)||!hit(icon,box(icon))||box(icon).left<box(one('.ticker')).right-1)bad('chat outside ticker')
 const narrator=one('.ticker strong')
 const actor=one('.seat.lit .rivalName .playerName')?.textContent
 if(narrator.textContent.trim()!==(active?actor+' is thinking...':'Your turn!'))bad('wrong narrator')
 if(!!narrator.querySelector('.thinking')!==!!active)bad('wrong thinking state')
 if(!inside(box(narrator),bar)||narrator.scrollWidth>narrator.clientWidth+1)bad('clipped narrator')
 const lit=all('.rivals .seat.lit')
 if(lit.some(e=>getComputedStyle(e).boxShadow.includes('inset')))bad('active seat edge')
 const signal=one('.cue').dataset.signal
 if(active){
  if(lit.length!==1||!lit[0].classList.contains('p'+active)||signal!=='bot')bad('wrong active rival')
  else if(getComputedStyle(lit[0]).borderColor===getComputedStyle(one('.seat:not(.lit)')).borderColor&&
          getComputedStyle(lit[0]).backgroundColor===getComputedStyle(one('.seat:not(.lit)')).backgroundColor)bad('no active seat contrast')
 }else if(lit.length||signal!=='turn'||!one('.cue h2')?.offsetHeight)bad('missing turn prompt')
 if(all('.yours .playing').length!==teamCount||all('.hand .playing').length!==handCount)bad('card count changed')
 const cards=all('.yours .playing,.hand .playing')
 for(const [i,card] of cards.entries()){
  const r=box(card)
  const label=(card.closest('.hand')?'hand':'team')+i+' '+card.querySelector('.topline span').textContent
  if(!inside(r,screen)||!inside(r,box(one('.personal'))))bad(label+' outside play area')
  if(!hit(card,r))bad(label+' center obscured')
  const points=card.querySelector('.topline b'),star=points?.querySelector('svg')
  if(!points?.offsetHeight||!star||!box(star).width||!hit(card,box(points),.2)||!hit(card,box(star)))bad(label+' stars obscured')
 }
 for(const e of all('.yours .position,.rivals .seat')){
  if(!inside(box(e),screen))bad('slot or seat clipped')
 }
 for(const fan of all('.rivals .hiddenCards.spread:not(:empty)')){
  const rects=()=>[...fan.closest('.seat').querySelectorAll('.position')].map(c=>box(c).toJSON())
  const before=rects()
  const header=box(fan.closest('.profile')),name=box(fan.closest('.profile').querySelector('h3'))
  for(const back of fan.children){
   const r=box(back)
   if(!r.width||!inside(r,header)||r.left<name.right||r.bottom>before[0].top)bad('fan outside name row')
  }
  fan.classList.remove('spread')
  if(JSON.stringify(before)!==JSON.stringify(rects()))bad('fan shifted the grid')
  fan.classList.add('spread')
 }
 const local=all('.yours .position')
 for(const [i,a] of local.entries())for(const b of local.slice(i+1)){
  const x=box(a),y=box(b)
  if(Math.min(x.right,y.right)-Math.max(x.left,y.left)>1&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>1)bad('team slots overlap')
 }
 const zone=box(one('.handarea'))
 if(handCount&&innerWidth<=970&&innerWidth<=innerHeight){
  const pitch=box(one('.personal .pitch'))
  if(zone.top<pitch.bottom-1||Math.abs(zone.width-pitch.width)>2)bad('hand moved beside team')
  if(Math.abs(zone.bottom-box(one('.personal')).bottom)>24)bad('hand left bottom row')
 }
 return {issues,slot:width('.yours .position'),hand:handCount?width('.hand .playing'):0,handHeight:Math.round(zone.height),
  top:Math.round(box(header).height),menu:width('#tableMenu'),minRival:Math.round(Math.min(...all('.seat .position').map(e=>box(e).width)))}
}

;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const states=fixtures(table)
 assert.deepEqual(Object.keys(states).sort(),['empty','full','handoff','short','single','wait'])
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 const failures=[]
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>failures.push(e.message))
  const base=new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/')
  let current
  await page.route('**/api/table*',r=>r.fulfill({json:current}))
  await page.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
  for(const [kind,state] of Object.entries(states)){
   current=state
   const v=state.snapshot.v
   if(page.url()===base.href)await page.reload()
   else await page.goto(base.href)
   await page.locator('#board[data-phase="'+v.phase+'"] .personal').waitFor()
   await page.evaluate(()=>document.fonts.ready)
   for(const [width,height] of [[390,844],[390,680],[390,780],[320,568],[375,600],[430,932],[844,390]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    const metrics=await page.evaluate(measure,{active:v.active,teamCount:v.players[0].slots.filter(Boolean).length,handCount:v.hand.length})
    console.log(kind,width,height,JSON.stringify(metrics))
    if(metrics.issues.length)failures.push({kind,width,height,issues:metrics.issues})
    if(process.env.ARTIFACTS)await page.screenshot({path:path.join(process.env.ARTIFACTS,kind+width+'.jpg')})
    if(kind==='full'&&width===390&&height===780)await swipeBoard(page)
    if(kind==='full'){
     const menu=page.locator('#tableMenu')
     await menu.tap()
     const settings=page.locator('#tableSettings')
     await settings.waitFor()
     const b=await settings.boundingBox()
     if(b.x<0||b.x+b.width>width+1||b.y<0||b.y+b.height>height+1)failures.push({width,height,menu:b})
     await settings.getByRole('button',{name:'History',exact:true}).tap()
     await settings.waitFor({state:'hidden'})
     await page.locator('#modal[open]').waitFor()
     if(await page.locator('#newsHistory').isVisible())await page.locator('#newsHistory').tap()
     await page.locator('#modal[data-kind=history] .close').tap()
     await page.locator('.hand .playing').first().tap()
     await page.locator('[data-play-card]').waitFor()
     const button=page.locator('[data-return-card]')
     const close=await button.boundingBox(),icon=await button.locator('svg').boundingBox()
     for(const [pos,size] of [['x','width'],['y','height']]){
      assert(Math.abs(close[pos]+close[size]/2-icon[pos]-icon[size]/2)<.6,'Off-center close icon at '+width)
     }
     if(process.env.ARTIFACTS)await page.screenshot({path:path.join(process.env.ARTIFACTS,'read'+width+'.jpg')})
     await button.tap()
     await page.locator('dialog[open]').waitFor({state:'hidden'})
    }
   }
  }
 }finally{await browser.close()}
 assert.deepEqual(failures,[])
})().catch(e=>{console.error(e);process.exitCode=1})
