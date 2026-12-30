// A six-player room, paused just after Alex starts a turn with an empty hand.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const code='ABCDEF2345',names=['Alex','Des','Vera','Eli','Ruby','Kim']
;(async()=>{
 const {table}=await import('../online/engine.mjs')
 const game=table({seed:2,names})
 for(let k=0;k<81;k++)game.advance(0)
 const waiting=game.snapshot(0)
 assert.equal(waiting.v.hand.length,0)
 for(let k=81;k<84;k++)game.advance(0)
 const snapshot=game.snapshot(0)
 assert.deepEqual(snapshot.v.hand.map(c=>c.id),[5,4])
 assert.deepEqual(game.snapshot(1).v.log[0],{i:5,msg:'drew 2 cards.',delta:2})
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  for(const [width,height] of [[320,568],[390,844],[430,932],[844,390],[1280,800]]){
   const p=await browser.newPage({viewport:{width,height},isMobile:width<900,hasTouch:true,ignoreHTTPSErrors:true,reducedMotion:width===320?'reduce':'no-preference'})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(9000)
   let beforeDraw=true
   await p.route('**/api/table*',r=>r.fulfill({json:{code,names:['Alexandria',...names.slice(1)],me:0,game:1,status:'playing',
    rev:beforeDraw?97:100,snapshot:beforeDraw?waiting:snapshot}}))
   await p.addInitScript(code=>localStorage.setItem('des.online.seat.'+code,'1'.repeat(64)),code)
   await p.goto(new URL('online.html#'+code,process.argv[2]||'http://127.0.0.1:4182/').href)
   const note=p.locator('.emptyHandNote')
   await note.waitFor()
   await p.evaluate(()=>document.fonts.ready)
   assert.equal(await note.innerText(),'Empty hand\nYou’ll draw 2 cards next turn.')
   if(process.env.ARTIFACTS)await p.screenshot({path:process.env.ARTIFACTS+'/empty-wait-'+width+'.png'})
   const box=await note.boundingBox(),tag=await p.locator('#tableIdentity').boundingBox()
   const area=await p.locator('.personal').boundingBox()
   assert(box.y-area.y<=20&&area.x+area.width-box.x-box.width<=20,'Keep reminder in top right')
   assert(box.x>=tag.x+tag.width,'Reminder overlaps player name')
   await p.tap('#tableChat')
   await note.waitFor({state:'hidden'})
   await p.tap('#chatEntry button[type=button]')
   await note.waitFor()
   beforeDraw=false
   await p.waitForSelector('.hand .playing .art5')
   assert.equal(await note.count(),0)
   await p.waitForSelector('.hand .playing .art4')
   assert.equal(await p.locator('.hand .playing').count(),2)
   await p.tap('.shared .ticker')
   assert.doesNotMatch(await p.innerText('.chatHistory'),/You drew Security and Ref/)
   assert.deepEqual(errors,[])
   console.log('PASS empty-hand draw',width)
   await p.close()
  }
  // Rebuild a solo save after mowing through the player's hand. The client
  // must reproduce the same draw from the stored seed and decisions.
  const M=await import('../lineup.mjs')
  const {newGame}=await import('../checkpoint.mjs')
  const storage=new Map()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
   getItem:key=>storage.get(key)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)
  }})
  const solo=newGame(M,{players:6,seed:6})
  const moves=[1,0,1,3,0,0,2,0,0,2,0,0]
  while(moves.length||solo.pending!=null)solo.advance(solo.pending??moves.shift())
  assert.deepEqual(solo.g.hands[0],[8,15])
  assert.equal(M.baseId(solo.g.rows[0][0]),19)
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,ignoreHTTPSErrors:true})
  await p.addInitScript(data=>{
   for(const [key,value] of data)localStorage.setItem(key,value)
   localStorage.setItem('des.tour.v1','done')
  },[...storage])
  await p.goto(new URL('index.html?players=6',process.argv[2]||'http://127.0.0.1:4182/').href)
  await p.tap('.resumeTable')
  await p.fill('#soloName','Alex')
  await p.tap('.aiDone')
  await p.waitForSelector('.hand .playing .art8')
  await p.waitForSelector('.hand .playing .art15')
  assert.equal(await p.locator('.hand .playing').count(),2)
  console.log('PASS resumed solo Lawn Care draw')
 }finally{await browser.close()}
})()
