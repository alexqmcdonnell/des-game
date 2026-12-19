const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
 for(const [width,height,touch] of [[320,568,true],[390,844,true],[1280,800,false]]){
 const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
 p.setDefaultTimeout(12000)
 await p.addInitScript(()=>localStorage.setItem('des.tour.v1','done'))
 await p.goto(new URL('index.html?players=6',process.argv[2]||'http://127.0.0.1:4180/').href)
 const hit=sel=>p.locator(sel)[touch?'tap':'click']()
 await hit('.qsStart');await hit('.aiDone')
 const hand='#board[data-phase=play] .hand .playing.selectable'
 await p.waitForSelector(hand)
 await p.mouse.move(1,1)
 await p.waitForTimeout(900)
 const selector=hand+':nth-child(2)'
 const second=p.locator(selector)
 const inspect=()=>second.evaluate(el=>{
  const s=getComputedStyle(el)
  return [s.outline,s.zIndex,s.transform,s.translate,s.rotate,s.boxShadow]
 })
 const before=await inspect()
 // Force the sticky :hover state a touch browser can retain under the last tap.
 const cdp=await p.context().newCDPSession(p)
 await cdp.send('DOM.enable');await cdp.send('CSS.enable')
 const {root}=await cdp.send('DOM.getDocument')
 const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector})
 await cdp.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['hover']})
 await p.waitForTimeout(350)
 const after=await inspect()

 if(touch)assert.deepEqual(after,before)
 else assert.notDeepEqual(after,before)
 await cdp.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]})
 await cdp.detach()
 console.log('PASS',width,touch?'retained hover leaves hand at rest':'mouse hover lifts the card')
 await p.close()
 }
 }finally{await b.close()}
})()
