const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const code='ABCDEF2345'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const {scoringFor}=await import('../lineup-cards.mjs')
 const rules=11,{cards}=scoringFor(rules)
 const sorted=cards.map(c=>c.name).sort((a,b)=>a.localeCompare(b,'en'))
 const names=['Alex','Jo','Ren','Dave','Mia','Zoe']
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
  for(const [width,height,touch] of [[320,568,true],[1280,720,false]]){
   const g=table({seed:0,names,rules})
   for(let i=0;i<300&&g.q&&g.q.type!=='request';i++)g.advance(g.q.type==='rps'&&g.q.i!==g.g.turn?1:0)
   assert.equal(g.q?.type,'request')
   const me=g.q.i,choices=g.q.options,moves=[]
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'})
   p.setDefaultTimeout(6000)
   await p.route('**/api/table*',async r=>{
    const {action,index}=r.request().postDataJSON()
    if(action==='move')for(const i of [index].flat()){moves.push(i);g.advance(i)}
    await r.fulfill({json:{code,game:1,rev:90+moves.length,names,me,status:'playing',snapshot:g.snapshot(me)}})
   })
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4180/').href)
   await p.waitForSelector('.fanConfirm')
   assert.deepEqual(await p.locator('.fanCard .topline span').allTextContents(),sorted)
   assert.deepEqual(await p.locator('.fanJump option:not(:first-child)').allTextContents(),sorted)
   const hit=s=>touch?p.tap(s):p.click(s)
   await hit('.fanNext')
   assert.equal(await p.locator('.fanCard.current .topline span').textContent(),sorted[1])
   for(const label of [...sorted,'Doctor Des']){
    await p.selectOption('.fanJump',{label})
    const index=Number(await p.locator('.fanConfirm').getAttribute('data-action'))
    assert.equal(cards[choices[index].id].name,label)
   }
   const sent=p.waitForRequest(r=>r.url().includes('/api/table')&&r.postDataJSON()?.action==='move')
   await hit('#modal[open] .fanConfirm')
   await sent
   assert.equal(cards[choices[moves[0]].id].name,'Doctor Des')
   await p.close()
   console.log('PASS legacy Diner picker, jump list and request',width)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
