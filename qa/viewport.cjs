// First deal on a laptop, compact phone or tablet. Confirm every actual hand
// card is on screen at rest without a scroll. Use the visible entry point.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=process.argv[2]||'http://localhost:4180/'
const cases=[[1366,768,4],[1280,720,6],[1440,900,2],[1440,800,6],[1920,1080,4],
 [390,844,4],[320,568,2],[320,568,6],[375,667,4],[390,740,6],[768,1024,6],[1024,768,4],[1120,683,4]]
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 const failures=[]
 try{
  for(const [width,height,players] of cases){
   const phone=width<1024
   const p=await b.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:'reduce'})
   try{
    await p.addInitScript(()=>{
     localStorage.setItem('des.tour.v1','done')
     const rng=Math.random
     Math.random=()=>{Math.random=rng;return 0.315}
    })
    const url=new URL(base)
    url.searchParams.set('players',players)
    await p.goto(url.href)
    await p.locator('.qsStart')[phone?'tap':'click']()
    await p.locator('.aiDone')[phone?'tap':'click']()
    await p.waitForSelector('.cue')
    await p.evaluate(()=>document.fonts.ready)
    await p.waitForTimeout(680)
    const v=await p.evaluate(()=>{
     const cards=Array.from(document.querySelectorAll('.hand [data-hand]'))
     const visible=b=>{
      const r=b.getBoundingClientRect()
      return r.width>0&&r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1
     }
     return {cards:cards.length,visible:cards.filter(visible).length,
      board:visible(document.querySelector('.yours')),tag:visible(document.querySelector('.cue')),
      rivals:[...document.querySelectorAll('.rivals .formation')].filter(visible).length,
      pageY:scrollY,extraHeight:document.scrollingElement.scrollHeight-innerHeight,
      spill:document.body.scrollWidth-innerWidth,bottom:Math.ceil(Math.max(...cards.map(c=>c.getBoundingClientRect().bottom)))}
    })
    assert(v.cards===4&&v.visible===4&&v.board&&v.tag&&v.spill<=1,JSON.stringify(v))
    if(phone)assert(v.rivals===players-1&&v.pageY===0&&v.extraHeight<=1,'Mobile table requires scrolling: '+JSON.stringify(v))
    console.log('PASS',width,height,players,'seats',height-v.bottom,'px to spare')
   }catch(e){failures.push([width,height,players,e.message])}
   finally{await p.close()}
  }
  assert.deepEqual(failures,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
