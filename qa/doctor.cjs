// Rehearse a full-team recovery from a guest seat. Only the transport is mocked.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const code='ABCDEF2345',names=['Alex','Jo','Ren','Dave','Mia','Zoe']
const base=process.argv[2]||'http://127.0.0.1:4180/'
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const {pancakeId,stillId,lawnId,unwrap}=await import('../lineup-cards.mjs')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height,keep] of [[320,568,true],[390,844],[320,568],[844,390],[1280,760]]){
   const game=table({seed:2,names})
   for(let step=0;step<300;step++){
    const {i,type,options}=game.q
    if(type==='recoverTo'&&options.length===(keep?2:7))break
    const doc=type==='play'&&game.g.rows[i].filter(x=>x!=null).length>=5?options.findIndex(o=>o.id===0):-1
    game.advance(doc>=0?doc:type==='rps'&&i!==game.g.turn?1:0)
   }
   const {i:me,type,id}=game.q
   assert.equal(type,'recoverTo')
   assert.equal(game.snapshot((me+1)%6).v.question,null)
   const touch=width<1000
   const p=await browser.newPage({viewport:{width,height},ignoreHTTPSErrors:true,hasTouch:touch,isMobile:touch,reducedMotion:width===320?'reduce':'no-preference'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(8000)
   const hit=selector=>touch?p.tap(selector):p.click(selector)
   const shot=async tag=>{if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/'+tag+width+'.png'})}
   let rev=102,finished=false
   await p.route('**/api/table*',async r=>{
    const {action,index}=r.request().postDataJSON()
    if(action==='move'){game.advance(index);rev++}
    const room={code,names,me,rev,game:1,status:finished?'finished':'playing',snapshot:game.snapshot(me)}
    if(finished)room.ready=names.map((_,i)=>i)
    return r.fulfill({json:room})
   })
   await p.addInitScript(code=>location.protocol!=='about:'&&localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   const url=new URL('online.html#'+code,base).href
   await p.goto(url)
   await p.waitForSelector('#board[data-phase=recoverTo]')
   await p.evaluate(()=>document.fonts.ready)
   assert.equal(await p.locator('.yours [data-pick]').count(),keep?1:6)
   assert.equal(await p.locator('.cue h2').innerText(),'Place or keep in hand')
   assert.equal(await p.locator('.alternative button').innerText(),'Keep in hand')
   assert((await p.locator('#keepRecovered').boundingBox()).height>=44)
   const recovered=p.locator('.hand .held.recoveredCard')
   await recovered.waitFor()
   assert.equal(await recovered.locator('.art'+id).count(),1)
   assert.equal(await p.locator('.hand .playing').count(),game.g.hands[me].length+1)
   assert.equal(await p.locator('.alternative button').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(236, 236, 232)')
   assert.equal(await p.locator('.hand [data-hand]').count(),game.g.hands[me].length)
   if(keep){
    await shot('keep')
    const before=game.g.hands[me].slice(),row=game.g.rows[me].slice()
    await hit('.alternative button')
    await p.waitForSelector('#board[data-phase=recoverTo]',{state:'detached'})
    assert.deepEqual(game.g.hands[me],[...before,id])
    assert.deepEqual(game.g.rows[me].slice(),row)
    assert.equal(await recovered.count(),0)
    assert.deepEqual(errors,[])
    await p.close()
    console.log('PASS keep recovered card in an eight-card hand',width)
    continue
   }
   await shot('choose')
   const slot=n=>'.yours [data-slot="'+n+'"] button'
   await hit(slot(2))
   await hit(slot(4))
   const preview=p.locator('.yours .finalPreview')
   assert.equal(await preview.count(),1)
   assert.equal(await preview.locator('.art'+id).count(),1)
   assert.equal(await preview.locator('..').getAttribute('data-slot'),'4')
   await p.waitForTimeout(280)
   await shot('preview')
   await hit('.cancelMove')
   assert.equal(await preview.count(),0)
   assert(await recovered.isVisible())
   assert.equal(rev,102)
   await hit(slot(2))
   const old=game.g.rows[me][2]
   await hit('.commitMove')
   await p.waitForSelector('#board[data-phase=recoverTo]',{state:'detached'})
   assert.equal(game.g.rows[me][2],id)
   assert.deepEqual(game.g.trash.slice(-unwrap(old).length),unwrap(old))
   await p.goto('about:blank')
   for(let k=0;game.q&&k<400;k++)game.advance(game.q.type==='rps'&&game.q.i!==game.g.turn?1:0)
   assert(!game.q)
   // Reproduce the two on-card bonuses and the Hiker edge from the report.
   game.g.rows[me]=[0,15,9,1,pancakeId(3),stillId]
   game.g.rows[(me+1)%6]=[0,15,9,1,pancakeId(7),lawnId(12)]
   game.g.winners=[me]
   await p.emulateMedia({reducedMotion:'reduce'})
   finished=true
   rev++
   await p.goto(url)
   await p.waitForSelector('.matchFinal')
   await p.evaluate(()=>document.fonts.ready)
   for(const [i,values] of [[0,['+4','+3']],[1,['+12','+12']]]){
    await hit('.teamSelect[data-team="'+i+'"]')
    const badges=p.locator('.lineupColumn section:not([hidden]) .scoreOwn')
    assert.deepEqual(await badges.allTextContents(),values)
    await badges.first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
    await p.waitForTimeout(300)
    assert(await badges.evaluateAll(nodes=>nodes.every(el=>{
     const text=document.createRange()
     text.selectNodeContents(el)
     const t=text.getBoundingClientRect(),b=el.getBoundingClientRect(),card=el.parentElement.getBoundingClientRect()
     return b.right<=card.right&&b.left>=card.left&&t.left>b.left&&t.right<b.right&&Math.abs(t.left+t.right-b.left-b.right)<2
    })))
    if(process.env.ARTIFACTS)await p.locator('.lineupColumn section:not([hidden]) .finalTeam').screenshot({path:process.env.ARTIFACTS+'/badge'+i+'-'+width+'.png'})
   }
   assert.deepEqual(errors,[])
   console.log('PASS recovery, cancel, replace and score badges',width)
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
