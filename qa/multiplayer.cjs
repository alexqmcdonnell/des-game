// Start the server with node online/local.mjs. Chromium + Playwright, no test hooks.
// node qa/multiplayer.cjs [http://127.0.0.1:4193/online.html] [2 6]
// Two seats play to a rematch. Other sizes stop after one move unless FULL=1.
// MOTION=1 enables animations on all devices. SKIP_REVEALS=1 presses Escape
// on public reveals. MOBILE_SHOTS=/tmp/des saves each mobile decision once.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {setTimeout:sleep}=require('node:timers/promises')
const [base='http://127.0.0.1:4193/online.html',...sizes]=process.argv.slice(2)
const local=url=>['127.0.0.1','localhost','[::1]'].includes(new URL(url).hostname)
assert(local(base),'Run these matches against a local server only.')
const names=['Alex','Jo','Ren','Dave','Mia','Zoe']

async function device(browser,i,errors){
 const touch=i%2===1
 const p=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},
   hasTouch:touch,isMobile:touch,reducedMotion:process.env.MOTION==='1'?'no-preference':'reduce'})
 p.setDefaultTimeout(12000)
 // Spectators must acknowledge both announcements even when they have no move.
 await p.addInitScript(()=>{
  new MutationObserver(()=>document.querySelector('dialog.attackIntro[open] button:enabled')?.click())
   .observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['open','disabled']})
 })
 const c={p,name:names[i],data:null,
  hit:(selector,k=0)=>p.locator(selector).nth(k)[touch?'tap':'click'](),
  shown:selector=>p.locator(selector).first().isVisible()}
 p.on('pageerror',e=>errors.push(e.message))
 await p.route('**/api/table*',route=>{
  if(local(route.request().url()))return route.continue()
  errors.push('Non-local table endpoint')
  return route.abort()
 })
 p.on('response',async r=>{
  if(r.status()>=400)errors.push([r.status(),new URL(r.url()).pathname])
  if(new URL(r.url()).pathname!=='/api/table'||r.request().method()!=='POST')return
  try{
   const data=await r.json()
   if((data.snapshot||data.status==='lobby')&&(!c.data||data.rev>=c.data.rev))c.data=data
  }catch{ /* Reloading the page can interrupt an in-flight poll. */ }
 })
 return c
}

async function enterTable(c){
 await c.hit('#roomSubmit')
 await c.p.locator('.tourSkip:visible, #roomInvite:visible').first().waitFor()
 if(await c.shown('.tourSkip'))await c.hit('.tourSkip')
 await c.p.waitForSelector('#roomInvite')
}

async function seatPlayers(clients){
 const [host,...guests]=clients
 await host.p.goto(base)
 await host.p.fill('#roomName',host.name)
 await enterTable(host)
 const shared=new URL(host.p.url())
 shared.searchParams.set('host',names[0])
 const invitation=shared.href
 assert.match(new URL(invitation).hash,/^#[A-Z2-9]{10}$/)
 await host.p.context().grantPermissions(['clipboard-read','clipboard-write'])
 await host.p.bringToFront()
 await host.hit('#roomCopy')
 await host.p.waitForFunction(invite=>navigator.clipboard.readText().then(s=>s===invite),invitation)
 for(const guest of guests){
  await guest.p.goto(invitation)
  await guest.p.waitForSelector('#roomName')
  assert.equal(await guest.p.locator('#roomCode').isVisible(),false)
  assert.equal((await guest.p.inputValue('#roomCode')).replace(/\s/g,''),new URL(invitation).hash.slice(1))
  await guest.p.fill('#roomName',guest.name)
  await enterTable(guest)
 }
 await Promise.all(clients.map(async c=>{
  await c.p.waitForFunction(n=>document.querySelectorAll('#roomSeats li').length===n,clients.length)
  const seats=await c.p.locator('#roomSeats').innerText()
  for(const player of clients)assert(seats.includes(player.name),'Seat missing from roster')
  assert.equal(await c.shown('#roomStart'),c===host)
  assert(await c.p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Lobby overflows')
 }))
 const faces=()=>Array.from(document.querySelectorAll('#roomSeats [data-face]'),el=>el.dataset.face)
 const uniqueFeatures=()=>host.p.evaluate(()=>['.faceShape','.faceEyes','.faceMouth'].every(selector=>{
  const paths=[...document.querySelectorAll('#roomSeats '+selector)].map(el=>el.outerHTML)
  return new Set(paths).size===document.querySelectorAll('#roomSeats [data-face]').length
 }))
 const before=await host.p.evaluate(faces)
 assert(await uniqueFeatures())
 assert.equal(new Set(before).size,clients.length)
 await Promise.all(clients.map(c=>c.hit('.ownSeat button.seatPortrait')))
 await Promise.all(clients.map(c=>c.p.waitForFunction(old=>
  Array.from(document.querySelectorAll('#roomSeats [data-face]')).every((el,i)=>el.dataset.face!==old[i]),before)))
 const after=await host.p.evaluate(faces)
 assert(await uniqueFeatures())
 assert.equal(new Set(after).size,clients.length)
 for(const c of clients)assert.deepEqual(await c.p.evaluate(faces),after)
 await host.hit('#roomStart')
}

// Observe the API only to wait for each device to agree on the same revision
// and to check privacy. All game choices are made through normal controls.
async function sync(clients,rev,errors){
 const deadline=Date.now()+16000
 while(!clients.every(c=>c.data?.snapshot&&c.data.rev>=rev)){
  assert.deepEqual(errors,[])
  assert(Date.now()<deadline,'Devices did not sync to '+rev+' (revisions '+clients.map(c=>c.data?.rev)+')')
  await sleep(45)
 }
 const host=clients[0].data
 assert.deepEqual(errors,[])
 await Promise.all(clients.map(async({p,data,name},i)=>{
  assert.equal(data.rev,host.rev)
  assert.equal(data.names[data.me],name)
  for(const key of ['seed','moves','keys','deck','hands','token'])assert(!(key in data||key in data.snapshot||key in data.snapshot.v),key+' leaked')
  const {v}=data.snapshot
  assert.equal(v.openCount,data.status==='finished'?0:clients[(i+v.turn)%clients.length].data.snapshot.v.hand.length)
  const phase=v.question?.type||(data.status==='finished'?'finished':'waiting')
  if(v.round===1){
   assert.equal(v.peaceful,true,'New deals must use a peaceful opening')
   // Santa's gift can ask a rival for a card during the peaceful opening.
   const gift=v.question?.c===16&&['rival','offer'].includes(phase)
   if(v.question)assert(gift||['play','remix','endTurn','trim'].includes(phase),'First-round challenge: '+phase)
  }
  if(!v.question)assert.equal(v.played,null)
  assert(v.players.every(player=>!player.cards.length&&!player.hand))
  assert(v.log.every(e=>e.i===0||e.hand==null))
  assert.deepEqual(v.players,host.snapshot.v.players.slice(i).concat(host.snapshot.v.players.slice(0,i)))
  if(process.env.SKIP_REVEALS==='1'&&await p.locator('.spotlight .spot').isVisible())await p.keyboard.press('Escape')
  // An observer can stay in the waiting phase across several revisions.
  // Let a pending reveal land before comparing that client's public board.
  const expected=v.players.map(player=>player.slots.map(card=>card?.height?13:card?.growth?19:card?.still?18:card?.meal||card?.spent?9:card?.id??null))
  await p.waitForFunction(({phase,expected})=>{
   const b=document.querySelector('#board')
   const shown=phase==='finished'&&b?.dataset.phase==='countReady'?'finished':b?.dataset.phase
   if(shown!==phase||document.querySelector('.spotlight,.optimizationIntro,dialog.rallyChoice[data-stage="result"],.quickStart'))return false
   if(phase==='rps'&&document.querySelectorAll('dialog.rallyChoice[open] .rallyThrows button:enabled').length!==3)return false
   return expected.every((row,i)=>{
    const grid=b.querySelector('.formation[data-owner="'+i+'"]')
    return grid&&row.every((id,k)=>{
     const slot=grid.querySelector('[data-slot="'+k+'"]')
     return slot&&(id===null?!slot.querySelector('.fullArt'):slot.querySelector('.fullArt.art'+id))
    })
   })
  },{phase,expected})
  assert.equal(await p.locator('.roundOne,.noAttacks').count(),0)
  if((phase==='target'||phase==='rival')&&p.viewportSize().width<=680){
   const brief=p.locator(phase==='target'?'.targetBand .targetBrief':'.personal .cue')
   assert(await brief.isVisible(),'Mobile target instructions are hidden')
   assert((await brief.innerText()).trim().length>0,'No target instructions')
   const overview=phase==='target'&&await p.locator('[data-focus-rival]').count()>0
   const targets=p.locator(overview?'[data-focus-rival]':phase==='target'?'.cardTarget [data-pick] button':'.seat button[data-choose-rival]:enabled')
   const options=v.question.options.filter(o=>!o.pass)
   assert.equal(await targets.count(),overview?new Set(options.map(o=>o.target)).size:options.length,'Not every legal target is present')
   assert(await targets.evaluateAll(nodes=>nodes.every(el=>{
    const {top,left,right,bottom,width,height}=el.getBoundingClientRect()
    return width>0&&height>0&&top>=-1&&left>=-1&&right<=innerWidth+1&&bottom<=innerHeight+1
   })),'Mobile choices should be visible without scrolling')
  }
  assert.equal(await p.locator('#jump,#step').count(),0)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Table overflows on '+phase)
  const teams=await p.locator('.formation[data-owner]').evaluateAll(nodes=>nodes.map(el=>[
   +el.dataset.owner,[...el.querySelectorAll('[data-slot]')].map(slot=>{
    const face=slot.querySelector('.fullArt')
    return face?Number(face.className.match(/\bart(\d+)\b/)[1]):null
   })
  ]))
  assert.equal(teams.length,clients.length)
  for(const [owner,row] of teams){
   assert.deepEqual(row,expected[owner],'Public team cards disagree with the shared game')
  }
  if(phase!=='finished'&&v.phase!=='finalSwap'){
   const hand=await p.locator('.hand .playing .fullArt').evaluateAll(nodes=>
    nodes.sort((a,b)=>a.closest("[data-hand]").dataset.hand-b.closest("[data-hand]").dataset.hand).map(el=>Number(el.className.match(/\bart(\d+)\b/)[1])))
   assert.deepEqual(hand,v.hand.map(c=>c.id),'Visible hand disagrees with private view')
  }
 }))
 const active=clients.filter(c=>c.data.snapshot.v.question)
 if(active.length===2)assert(active.every(c=>c.data.snapshot.v.question.type==='rps'))
 else assert.equal(active.length,host.status==='finished'?0:1,'Only Rally may prompt two seats')
 return active[0]
}

const captured=new Set()
async function choose({p,hit,shown,data}){
 const phase=data.snapshot.v.question.type
 if(process.env.TRACE)console.log(data.rev,data.me,phase)
 // Capture before Playwright scrolls a control into view. That way a choice
 // hidden below the fold on a phone is visible in review, even if the tap succeeds.
 if(process.env.MOBILE_SHOTS&&data.me%2===1){
  const key=[data.names.length,phase,data.snapshot.v.question.c??(data.snapshot.v.question.extra?'extra':'move')].join('-')
  if(!captured.has(key)){
   captured.add(key)
   await sleep(350)
   await p.screenshot({path:require('node:path').join(process.env.MOBILE_SHOTS,key+'.png')})
  }
 }
 const vacancy='[data-pick] button.vacant'
 switch(phase){
  case 'play':
   if(await shown('#passTurn')){await hit('#passTurn');break}
   if(!await shown('.hand .selectable'))return hit('.options [data-action]')
   await hit('.hand .selectable')
   await hit('dialog[open][data-kind=read] [data-play-card]')
   await p.waitForSelector('#board[data-phase="place"]')
   await hit(await shown(vacancy)?vacancy:'[data-pick] button')
   break
  case 'target':
   if(await shown('[data-focus-rival]'))await hit('[data-focus-rival]')
   await hit('.cardTarget [data-pick] button')
   if(data.snapshot.v.question.trade&&!data.snapshot.v.question.targetFirst)return hit('.swapAttack')
   break
  case 'block':await hit('#denyAttack');await hit(vacancy);break
  case 'remix':case 'finalSwap':await hit('#lockMix');break
  case 'tradeOut':
   await hit('.hand .selectable')
   if(data.snapshot.v.question.targetFirst)return hit('.swapAttack')
   break
  case 'gift':case 'trim':case 'offer':await hit('.hand .selectable');break
  case 'endTurn':return hit('#passTurn')
  case 'mow':await hit('.hand .selectable');await hit('#modal[open] [data-action]');break
  // Use opposing throws even when the two seats are three positions apart.
  case 'rps':await hit('.rallyThrows button',data.snapshot.v.turn===0?0:1);break
  case 'guess':
   assert.equal(await p.locator('.hiddenCards.spread').count(),0)
   await hit('#guessForm button[type=submit]');break
  case 'recoverTo':await hit(await shown(vacancy)?vacancy:'.options [data-action]');break
  case 'rival':{
   // The choice belongs to the rival's seat, even when board order differs
   // from the server's option order after rotating a guest's view.
   const selector='.seat button[data-choose-rival]:enabled:visible'
   const owners=await p.locator(selector).evaluateAll(buttons=>buttons
    .sort((a,b)=>a.dataset.chooseRival-b.dataset.chooseRival)
    .map(b=>Number(b.closest('.seat').querySelector('.formation').dataset.owner)))
   assert.deepEqual(owners,data.snapshot.v.question.options.map(o=>o.target),
    'Seat buttons must match the legal rivals')
   await hit(selector)
   break
  }
  case 'inspect':await hit('[data-inspect] button');await hit('dialog[open] [data-play-card]');break
    case 'recover':case 'request':
   if(!await shown('#modal[open] .fanConfirm'))await hit('#browseChoices')
   await hit('#modal[open] .fanConfirm');break
  default:throw Error('Unknown phase '+phase)
 }
 if(await shown('.commitMove'))await hit('.commitMove')
 const confirm='#modal[open][data-kind=act] [data-action]:not(.fanConfirm)'
 if(await shown(confirm))await hit(confirm)
}

async function exercise(browser,n){
 assert(Number.isInteger(n)&&n>=2&&n<=6)
 const errors=[],clients=await Promise.all(Array.from({length:n},(_,i)=>device(browser,i,errors)))
 const [host,guest]=clients
 try{
  await seatPlayers(clients)
  let active=await sync(clients,1,errors)
  assert(active===host)
  assert.deepEqual(clients.map(c=>c.data.snapshot.v.hand.length),[4,...Array(n-1).fill(3)])
  console.log('PASS',n,'independent browsers, invite, seating, first deal and private hands')
  if(n!==2&&process.env.FULL!=='1'){
   const {rev}=active.data
   await choose(active)
   await sync(clients,rev+1,errors)
   console.log('PASS initial move synchronized on all',n,'devices')
   return
  }
  const events={}
  let resumed=false
  for(let i=0;i<350&&active;i++){
   const {rev,snapshot}=active.data
   const phase=snapshot.v.question.type
   if(active===guest&&!resumed){
    const before=guest.data.snapshot.v
    guest.data=null
    // Reopen the site without an invite, then return via the saved seat.
    await guest.p.goto(new URL('index.html',base).href)
    await guest.hit('.onlineReturn')
    active=await sync(clients,rev,errors)
    assert(active===guest)
    assert.deepEqual(guest.data.snapshot.v.hand,before.hand)
    assert.deepEqual(guest.data.snapshot.v.question,before.question)
    resumed=true
   }
   events[phase]=(events[phase]||0)+1
   await choose(active)
   active=await sync(clients,rev+1,errors)
  }
  assert(!active&&resumed,'Game did not finish after reconnect')
  assert.equal(events.finalSwap,n)
  {
   // Online showdown: nobody sees the count until every seat presses Ready.
   for(const [k,c] of clients.entries()){
    await c.p.waitForSelector('#readyCount')
    for(const other of clients)assert.equal(await other.p.locator('.scoreShow').count(),0,'Count started before everyone was ready')
    if(process.env.ARTIFACTS&&k===0)await c.p.screenshot({path:process.env.ARTIFACTS+'/ready-'+n+'.png'})
    await c.hit('#readyCount')
    if(k<clients.length-1)await c.p.waitForSelector('.readyWait')
   }
   await Promise.all(clients.map(c=>c.p.waitForSelector(process.env.MOTION?'.scoreShow[open]':'.results,.lastRally',{timeout:15000})))
  }
  const scores=await Promise.all(clients.map(async c=>{
   if(await c.shown('.scoreShow[open]'))await c.p.keyboard.press('Escape')
   for(let i=0;i<n*3;i++){
    await c.p.waitForSelector('.results,.lastRally button:enabled',{timeout:45000})
    if(await c.shown('.results'))break
    // First seat in each pairing throws Rock, second throws Paper.
    await c.hit('.lastRally button',c.data.tie.pair.indexOf(0))
   }
   const {v}=c.data.snapshot
   const rows=await c.p.locator('.results [data-points]').evaluateAll(els=>els.map(el=>({
    seat:+el.dataset.points,score:el.textContent,winner:el.closest('tr').classList.contains('victor')
   })))
   assert.equal(new Set(rows.map(row=>row.seat)).size,n)
   for(const {seat,score,winner} of rows){
    assert.equal(score,v.players[seat].score)
    assert.equal(winner,v.winners.includes(seat))
   }
   return rows.map(row=>row.score)
  }))
  for(const score of scores.slice(1))assert.deepEqual(score,scores[0])
  const {rev,game}=host.data
  await host.hit('#tableMenu')
  await host.hit('#reset')
  const close=host.p.locator('#roomBack')
  await close.waitFor()
  assert.equal(await close.innerText(),'')
  assert.equal(await close.getAttribute('aria-label'),'Back to game')
  assert(await close.evaluate(el=>el.querySelector('svg')&&el.offsetWidth>=44&&el.offsetHeight>=44&&
   getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)'))
  await host.hit('#roomBack')
  await host.p.waitForSelector('#roomMenu',{state:'hidden'})
  assert.equal(host.data.game,game)
  await host.hit('#again')
  await host.p.waitForSelector('#roomStart:enabled')
  assert.equal(await host.p.locator('#roomSeats li').count(),n)
  assert.equal(host.data.status,'lobby')
  assert.equal(host.data.game,game)
  await guest.hit('#again')
  await guest.p.waitForSelector('#roomInvite')
  assert.equal(await guest.p.locator('#roomStart').count(),0)
  await host.hit('#roomStart')
  const next=await sync(clients,rev+2,errors)
  assert(next===guest&&next.data.game===game+1,'Rematch should rotate the opener')
  assert.deepEqual(errors,[])
  console.log('PASS reconnect, synchronized choices, all final swaps, scores and rematch',events)
 }catch(e){
  console.error('Failure at',clients.map(c=>[c.name,c.data?.rev,c.data?.snapshot?.v.question?.type]),errors)
  for(const c of clients)console.error('DOM',c.name,await c.p.evaluate(()=>[document.querySelector('#board')?.dataset.phase,!!document.querySelector('.spotlight'),!!document.querySelector('.scoreShow'),document.querySelector('.cue h2')?.textContent]),c.data?.status)
  throw e
 }finally{await Promise.all(clients.map(c=>c.p.close()))}
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{for(const n of sizes.length?sizes.map(Number):[2,6])await exercise(browser,n)}
 finally{await browser.close()}
})().catch(e=>{console.error(e.message,e.stack?.split('\n').slice(1,5).join('\n'));process.exitCode=1})
