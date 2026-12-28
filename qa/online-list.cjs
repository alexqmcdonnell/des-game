// Keep the lobby compact even when the private directory is busy.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const base='http://127.0.0.1:18594'
;(async()=>{
 const {tableServer}=await import('../online/node-server.mjs')
 const server=tableServer({origins:[base]}).listen(18594,'127.0.0.1')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(14000)
  await page.addInitScript(()=>localStorage.setItem('des.tour.v1','done'))
  await page.goto(base+'/online.html')
  await page.fill('#roomName','Alex')
  await page.tap('#roomSubmit')
  await page.waitForSelector('#roomCopy')
  const trigger=page.locator('#onlineTrigger'),dialog=page.locator('dialog#onlineGuests[open]')
  assert(await trigger.isHidden())
  const lobbyHeight=async()=>Math.round((await page.locator('.roomPanel:has(#roomCopy)').boundingBox()).height)
  const before=await lobbyHeight()
  async function live(i,mode){
   const name=i===20?'Zachariahs':'Friend'+i
   const response=await fetch(base+'/api/live',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({session:i.toString(16).padStart(32,'0'),mode,name,face:i,available:true})})
   assert.equal(response.status,200)
   return response.json()
  }
  for(let i=1;i<=20;i++)await live(i,i%2?'menu':'ai')
  await trigger.waitFor()
  assert.equal(await dialog.count(),0)
  assert(await lobbyHeight()-before<65,'The directory should not expand the roster')
  await trigger.tap()
  await dialog.waitFor()
  const search=dialog.locator('input[type=search]')
  await search.waitFor()
  const rows=dialog.locator('.onlineList .liveRow:visible')
  await rows.nth(19).waitFor()
  assert.equal(await rows.count(),20)
  const last=rows.last()
  assert.equal(await last.locator('bdi').innerText(),'Zachariahs')
  assert(!await last.evaluate(el=>{
   const r=el.getBoundingClientRect(),d=el.closest('dialog').getBoundingClientRect()
   return r.top>=d.top&&r.bottom<=d.bottom
  }),'Last invite should begin below the fold')
  await last.scrollIntoViewIfNeeded()
  assert(await last.evaluate(el=>{
   const box=el.getBoundingClientRect(),name=el.querySelector('bdi'),d=el.closest('dialog')
   const bounds=d.getBoundingClientRect()
   return box.top>=bounds.top&&box.bottom<=bounds.bottom+1&&bounds.left>=0&&bounds.right<=innerWidth+1&&
    bounds.top>=0&&bounds.bottom<=innerHeight+1&&d.scrollWidth<=d.clientWidth+1&&
    name.scrollWidth<=name.clientWidth+1&&name.getBoundingClientRect().right<=el.querySelector('button').getBoundingClientRect().left
  }),'Name, action and dialog must fit the phone after scrolling')
  if(process.env.ARTIFACTS)await page.screenshot({path:process.env.ARTIFACTS+'/online-list.jpg'})
  await last.locator('button').tap()
  await page.locator('#roomExpected .liveRow').filter({hasText:'Zachariahs'}).waitFor({state:'attached'})
  const {offer}=await live(20,'inbox')
  assert.equal(offer.name,'Alex')
  assert.equal(offer.code,new URL(page.url()).hash.slice(1))
  if(await dialog.count())await dialog.locator('.closeOnline').tap()
  await dialog.waitFor({state:'detached'})
  for(let i=2;i<=6;i++){
   await page.tap('#roomAddBot')
   await page.waitForSelector('#roomSeats li:nth-child('+i+')')
  }
  await trigger.waitFor({state:'hidden'})
  await page.tap('[data-remove="5"]')
  await trigger.waitFor()
  // Leave a second open seat so a real guest can invite another player.
  await page.tap('[data-remove="4"]')
  await page.waitForSelector('#roomSeats li:nth-child(5)',{state:'detached'})
  const guest=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  guest.on('pageerror',e=>errors.push(e.message))
  guest.setDefaultTimeout(14000)
  await guest.addInitScript(()=>localStorage.setItem('des.tour.v1','done'))
  await guest.goto(page.url())
  await guest.fill('#roomName','Des')
  await guest.tap('#roomSubmit')
  await guest.waitForSelector('#roomReady')
  await guest.tap('#onlineTrigger')
  const guestDialog=guest.locator('dialog#onlineGuests[open]')
  const query=guestDialog.locator('input[type=search]')
  await query.fill('FRIEND13')
  const filtered=guestDialog.locator('.onlineList .liveRow:visible')
  await filtered.first().waitFor()
  assert.equal(await filtered.count(),1)
  assert.equal(await filtered.locator('bdi').innerText(),'Friend13')
  await guest.waitForTimeout(360)
  if(process.env.ARTIFACTS)await guest.screenshot({path:process.env.ARTIFACTS+'/online-search.jpg'})
  await filtered.locator('button').tap()
  await guest.locator('#roomExpected .liveRow').filter({hasText:'Friend13'}).waitFor({state:'attached'})
  const sentByGuest=(await live(13,'inbox')).offer
  assert.equal(sentByGuest.name,'Des')
  assert.equal(sentByGuest.code,offer.code)
  assert.deepEqual(errors,[])
  console.log('PASS zero, 20 online, scroll, 10-character invite, full roster, reopening, guest search and invitation')
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
