import {openPractice} from './practice.mjs'
import {openUpdates} from './updates.mjs'
import {presence,liveNow,knownName,rememberName,validName} from './presence.mjs'
import {openExplore} from './explore.mjs'
import {cards as lineup} from './lineup-cards.mjs?v=83'
import {dreamArt} from './dream-face.mjs?v=83'
import {teach} from './teach.mjs?v=108'
export const guides = {
  lineup: ['Des of All Trades', 6, 'Build the ultimate team of Deses. Highest score wins.',
    ['Deal 3 cards to each hand', 'Draw 1 each turn, or 2 if your hand is empty. Even with a full team. Play one Des and use his power. Keep extras.'],
    ['Build two rows of three', 'Fill an empty spot. Stacking extra Chefs is free. Once full, swap two teammates, play a replacement with its power or pass. Moving teammates never replays powers.'],
    ['Final Optimization', 'When a turn ends with every team full, swap two teammates, replace one from hand or keep your team. No stacking. Only scoring abilities count.']],
}

// Two identical runs per row give the background a seamless loop.
export function artWall(){
 const wall=document.createElement('div')
 wall.className='artWall'
 wall.setAttribute('aria-hidden','true')
 const run=lineup.map(c=>dreamArt(c.id))
 for(let row=0;row<5;row++){
  const strip=document.createElement('div')
  const images=run.map((_,i)=>`<img src="${run[(i+row*4)%run.length]}" alt="" fetchpriority="low" decoding="async">`).join('')
  strip.innerHTML=images+images
  wall.append(strip)
 }
 return wall
}

// One entrance per browser. A return to the game, saved deal or invite
// should always be immediate. Keep the real HTML controls in their final slots.
let landed=false
function openCover(wall,menu){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 if(reduce.matches||!menu.animate||performance.getEntriesByType('navigation')[0]?.type==='back_forward'||
  document.referrer.startsWith(location.origin+'/'))return
 try{
  const key='des.opening.v1'
  if(localStorage.getItem(key))return
  localStorage.setItem(key,'seen')
 }catch{} // The page-level guard still works with storage disabled.
 const events=new AbortController(),opts={signal:events.signal}
 const flights=[]
 const move=(node,frames,duration,delay=0,easing='cubic-bezier(.18,.8,.22,1)')=>{
  flights.push(node.animate(frames,{id:'des-opening',duration,delay,easing,fill:'backwards'}))
 }
 function finish(){
  events.abort()
  for(const f of flights)f.cancel()
  menu.classList.remove('waitingArt')
  wall.classList.remove('openingWall')
 }
 menu.classList.add('waitingArt')
 wall.classList.add('openingWall')
 menu.addEventListener('close',finish,opts)
 window.addEventListener('pointerdown',finish,opts)
 window.addEventListener('keydown',finish,opts)
 reduce.addEventListener('change',finish,opts)
 const hero=menu.querySelector('.cast')
 const tiles=[]
 for(const [row,strip] of [...wall.children].entries()){
  for(const img of strip.children){
   const r=img.getBoundingClientRect()
   if(r.left>=innerWidth)break
   if(r.right>0)tiles.push({img,row,x:(r.left+r.width/2)/innerWidth-.5})
  }
 }
 // Bound the wait on a cold connection. A failed portrait cannot trap the menu.
 const ready=[hero,...tiles.map(t=>t.img)].map(img=>img.decode?.())
 Promise.race([Promise.allSettled(ready),new Promise(done=>setTimeout(done,650))]).then(()=>{
  if(events.signal.aborted)return
  menu.classList.remove('waitingArt')
  for(const {img,x,row} of tiles){
   const dir=x<0?-1:1
   move(img,[
    {translate:(row%2?18:-18)+'% 0',rotate:'0deg',opacity:1},
    {translate:'0 0',rotate:'0deg',opacity:1,offset:.39,easing:'cubic-bezier(.52,.03,.8,.48)'},
    {translate:dir*48+'vw '+(row-2)*10+'vh',rotate:dir*(row-2)*9+'deg',opacity:0,offset:.81},
    {opacity:0,offset:.82,translate:'0 0',rotate:'0deg'},
    {opacity:.78}
   ],1030,Math.abs(row-2)*33,'linear')
  }
  wall.classList.remove('openingWall')
  // Open onto the painted lid first. Reveal the paper just as the
  // actions enter, using the measured seam on both portrait and wide covers.
  const lid=hero.parentElement
  const seam=menu.offsetHeight>lid.offsetHeight+1?
   '0 0 '+(menu.offsetHeight-lid.offsetHeight)+'px':'0 '+(menu.offsetWidth-lid.offsetWidth)+'px 0 0'
  const snap='cubic-bezier(.18,.8,.22,1)'
  move(menu,[
   {opacity:0,transform:'scale(.36) rotate(-5deg)',clipPath:'inset('+seam+' round 24px)',easing:snap},
   {opacity:1,offset:.18,easing:snap},
   {clipPath:'inset('+seam+' round 20px)',offset:.37,easing:snap},
   {transform:'scale(1.012) rotate(.35deg)',offset:.62},
   {clipPath:'inset(0 round 20px)',offset:.92},
   {transform:'none',clipPath:'inset(0 round 20px)'}
  ],630,490,'linear')
  move(hero,[{scale:1.22},{scale:1}],740,495)
  move(menu.querySelector('h2'),[{opacity:0,transform:'translateY(22px) scale(.62)'},{opacity:1,transform:'scale(1.07)',offset:.64},{transform:'none'}],400,645)
  for(const [i,part] of [...menu.querySelectorAll('.showUpdates,.playModes>*,.learnRow,.coverMenu')].entries()){
   move(part,[{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],320,680+i*45)
  }
  Promise.allSettled(flights.map(f=>f.finished)).then(finish)
 })
}

export function menuCover(extra=''){
 const url=window.artURL?.('packaging/posters/headliner.webp')??'dream/web/cover.webp?v=72'
 return `<div class="lid ${extra}">
  <img class="ambience" alt="" src="${url}">
  <img class="cast" fetchpriority="high" alt="" src="${url}">
  <h2 id="quickStartTitle">${document.querySelector('header .wordmark').outerHTML}</h2>
 </div>`
}
const glyph=paths=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>'
const friends=glyph('<circle cx="9" cy="8" r="4"/><path d="M2 20v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 5a3.4 3.4 0 0 1 0 6.6M18 14q4 1 4 6"/>')
const cpu=glyph('<rect x="3" y="7" width="18" height="13" rx="4"/><path d="M12 3v4M8 12v2m8-2v2M9 17h6"/>')
export const backArrow=glyph('<path d="M20 12H4m6-6-6 6 6 6"/>')
export const arrow=glyph('<path d="M4 12h15m-6-6 6 6-6 6"/>')
// Only the hosted solo page has a generated offline bundle.
async function prepareSolo(status){
 status.textContent='Saving for offline play…'
 try{
  const sw=navigator.serviceWorker
  const registration=await sw.getRegistration()||await sw.register('/solo-sw.js',{updateViaCache:'none'})
  const worker=registration.installing
  if(worker&&!registration.active){
   worker.addEventListener('statechange',()=>{
    if(worker.state==='redundant'&&!registration.active)status.textContent='AI download failed'
   })
  }
  await sw.ready
  status.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg>Offline ready'
 }catch{
  status.textContent='Offline play unavailable'
 }
}

export function intro(id,done,cards,dreamFace,six=false,players=null,resumeRound=null,openFriends,playAgain=false,onMow,sound){
 const dlg=document.createElement('dialog')
 dlg.className='quickStart dreamWelcome'
 dlg.setAttribute('aria-labelledby','quickStartTitle')
 const seats=[2,3,4,5,6]
 const together=players&&!window.artURL
 function onlineLink(){
  if(together)try{
   const code=localStorage.getItem('des.online.last')
   if(/^[A-Z2-9]{10}$/.test(code)&&localStorage.getItem('des.online.seat.'+code))
    return '<a class="resumeTable onlineReturn" href="online.html#'+code+'">Return to ' + (localStorage.getItem('des.online.lobby')===code?'lobby':'game') + ' <small>Play vs friends</small></a>'
  }catch{}
  return ''
 }
 // Older builds kept completed tables in the menu. Verify the saved seat
 // without downloading a deal or taking a bot turn on the home screen.
 async function checkLastRoom(){
  const link=dlg.querySelector('.onlineReturn')
  if(!link||!openFriends||!navigator.onLine)return
  const code=link.hash.slice(1)
  try{
   const token=localStorage.getItem('des.online.seat.'+code)
   if(!token)return
   const response=await fetch('/api/table',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'resume',code,token}),signal:routes.signal})
   if(!response.ok&&![401,404].includes(response.status))return
   const info=response.ok?await response.json():{resume:false}
   if(!link.isConnected||roomPanel||localStorage.getItem('des.online.last')!==code)return
   if(!info.resume){
    localStorage.removeItem('des.online.last')
    link.remove()
   }else{
    if(info.lobby)localStorage.setItem('des.online.lobby',code)
    else localStorage.removeItem('des.online.lobby')
    link.firstChild.textContent=info.lobby?'Return to lobby ':'Return to game '
   }
  }catch{} // Offline seats can still reconnect later.
 }
 const resumeOnline=onlineLink()
 dlg.innerHTML=`
 ${menuCover()}
 <details class="coverMenu">
  <summary aria-label="Explore the game">${glyph('<path d="M4 6h16M4 12h16M4 18h16"/>')}</summary>
  <nav aria-label="Explore the game">
   <button type="button" class="tryTeam" aria-haspopup="dialog">Explore</button>
   <a href="cards.html">Cards</a>
   <a href="index.html?leaderboard">Leaderboard</a>
   <a href="about.html" target="_blank" rel="noopener">About</a>
  </nav>
 </details>
 <section class="teach">
  <div class="mainChoices">
  <button type="button" class="showUpdates" aria-haspopup="dialog" aria-label="New Year Expansion updates">
   <span class="expansionCast" aria-hidden="true">${[20,21,22,23].map(id=>`<img src="${dreamArt(id)}" alt="">`).join('')}</span>
   <span>New Year<br>Expansion</span>
   ${arrow}
  </button>
  ${resumeOnline}
  ${resumeRound?'<button class="resumeTable" autofocus>Resume round '+resumeRound+'<small>'+players+' players</small></button>':''}
  <div class="playModes">
   ${together?'<a href="online.html" class="withFriends">'+friends+'Play vs friends'+arrow+'</a>':''}
   <button class="qsStart" ${resumeRound?'':'autofocus'}>${cpu}${players?'Play vs AI':'Back to the game'}${arrow}</button>
  </div>
  <footer class="learnRow">
   ${together?'<button type="button" class="practiceStart" aria-haspopup="dialog">Puzzles</button>':''}
   <button type="button" class="qsTeach" aria-haspopup="dialog">How to play</button>${together?'<button type="button" class="openLive" hidden aria-haspopup="dialog">Live now</button>':''}</footer>
  </div>
  ${players?`<section class="aiOptions" aria-labelledby="aiLabel" inert>
   <div class="aiHeading">
    <button class="aiBack" type="button" aria-label="Back to main menu">${backArrow}</button>
    <h3 id="aiLabel" tabindex="-1">Play vs AI</h3>
   </div>
   <label class="soloName">Your name<input id="soloName" required autocomplete="nickname" enterkeyhint="go" maxlength="20" placeholder="Name" spellcheck="false" aria-describedby="soloError"></label>
   <div id="soloError" role="alert"></div>
   <fieldset class="tableSize"><legend>AI opponents</legend><div>${seats.map(n=>'<label><input type="radio" name="size" value="'+n+'" '+(n===players?'checked':'')+'><span>'+(n-1)+'</span></label>').join('')}</div></fieldset>
   <button type="button" class="aiDone">Begin ${arrow}</button>
  </section>`:''}
 </section>`
 let notes
 function readUpdates(){
  if(!notes?.open)notes=openUpdates()
  notes.onclose=()=>{
   notes.remove()
   if(location.hash==='#updates')history.replaceState(history.state,'',location.pathname+location.search)
  }
 }
 dlg.querySelector('.showUpdates').onclick=readUpdates
 dlg.querySelector('.practiceStart')?.addEventListener('click',()=>openPractice(sound))
 const start=dlg.querySelector('.qsStart')
 const options=dlg.querySelector('.aiOptions')
 const name=dlg.querySelector('#soloName')
 let resume=false
 if(together){
  dlg.querySelector('.openLive').onclick=liveNow
  presence('home')
 }
 function showSetup(open){
  const home=dlg.querySelector('.mainChoices')
  dlg.classList.toggle('setup',open)
  home.inert=open
  options.inert=!open
  const panel=open?options:home
  const focus=open?options.querySelector('#aiLabel'):start
  focus.focus({preventScroll:true})
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   panel.animate([{opacity:.35,transform:'translateX('+(open?18:-18)+'px)'},{opacity:1,transform:'none'}],
    {duration:205,easing:'cubic-bezier(.18,.78,.25,1)'})
 }
 if(options){
  name.value=knownName()
  const error=options.querySelector('#soloError')
  const begin=options.querySelector('.aiDone')
  const label=begin.innerHTML
  name.oninput=()=>{error.textContent=''}
  name.onkeydown=e=>{
   if(e.key==='Enter'&&!e.isComposing){e.preventDefault();begin.click()}
  }
  start.onclick=()=>{
   resume=false
   options.querySelector('.tableSize').hidden=false
   begin.innerHTML=label
   showSetup(true)
  }
  options.addEventListener('keydown',e=>{
   if(e.key==='Escape'){
    e.preventDefault()
    showSetup(false)
   }
  })
  options.querySelector('.aiBack').onclick=()=>showSetup(false)
  begin.onclick=async()=>{
   const value=name.value.normalize('NFC').trim()
   if(!validName(value)){
    error.classList.toggle("missingName",!value)
    error.textContent=value?'Use 1–10 letters or numbers. “You” and “Host” are reserved.':'Enter your name to play.'
    name.focus()
    return
   }
   rememberName(value)
   name.blur()
   if(resume)return dlg.close('resume')
   await teach({firstOnly:true})
   if(dlg.open)dlg.close('new')
  }
 }else start.onclick=()=>dlg.close('new')
 // Keep the same cover, moving wall and input state across the play modes.
 // A shared invite still opens online.html directly in a fresh browser.
 const routes=new AbortController()
 let connection,toAI=false,roomPanel
 function connectivity(){
  for(const link of dlg.querySelectorAll('.withFriends,.onlineReturn,.coverMenu a')){
   link.setAttribute('aria-disabled',String(!navigator.onLine))
   if(navigator.onLine)link.removeAttribute('title')
   else link.title='Internet required'
  }
  if(navigator.onLine)checkLastRoom()
 }
 if(together){
  if(document.documentElement.hasAttribute('data-offline')&&'serviceWorker' in navigator){
   const status=document.createElement('small')
   status.className='offlineStatus'
   status.setAttribute('role','status')
   dlg.querySelector('.coverMenu nav').append(status)
   prepareSolo(status)
  }
  dlg.addEventListener('click',e=>{
   if(!navigator.onLine&&e.target.closest('a[aria-disabled="true"]')){
    e.preventDefault()
    e.stopImmediatePropagation()
   }
  })
  for(const type of ['online','offline'])window.addEventListener(type,connectivity,{signal:routes.signal})
  connectivity()
 }
 window.addEventListener('pageshow',e=>{
  if(!e.persisted||roomPanel)return
  dlg.querySelector('.onlineReturn')?.remove()
  dlg.querySelector('.showUpdates').insertAdjacentHTML('afterend',onlineLink())
  connectivity()
 },{signal:routes.signal})
 function returnHome(){
  if(!roomPanel)return
  connection?.dispose()
  presence('home')
  connection=null
  roomPanel.remove()
  roomPanel=null
  dlg.classList.remove('roomSpread')
  dlg.querySelector('.onlineReturn')?.remove()
  dlg.querySelector('.showUpdates').insertAdjacentHTML('afterend',onlineLink())
  connectivity()
  dlg.scrollTop=0
  showSetup(toAI)
  if(!toAI)dlg.querySelector('.withFriends').focus({preventScroll:true})
  toAI=false
 }
 async function enterFriends(){
  if(roomPanel||!dlg.open)return
  const panel=document.createElement('section')
  panel.className='roomPanel'
  roomPanel=panel
  panel.hidden=true
  dlg.append(panel)
  try{
   const active=await openFriends(dlg,panel)
   if(panel===roomPanel)connection=active
   else active?.dispose()
  }catch{
   if(panel===roomPanel)location.reload()
  }
 }
 if(together&&openFriends){
  dlg.addEventListener('click',e=>{
   const link=e.target.closest('a')
   if(!link||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return
   if(link.matches('.withFriends,.onlineReturn')){
    e.preventDefault()
    history.pushState({friends:true},'',link.href)
    enterFriends()
   }else if(roomPanel&&link.matches('.menuBack,[href="index.html#ai"]')){
    e.preventDefault()
    toAI=link.hash==='#ai'
    history.back()
   }
  })
  window.addEventListener('popstate',e=>{
   if(e.state?.friends)enterFriends()
   else returnHome()
  },{signal:routes.signal})
 }
 const more=dlg.querySelector('.coverMenu')
 const explore=more.querySelector('.tryTeam')
 let lab
 function showExplore(){
  if(lab?.open)return
  more.open=false
  more.querySelector('summary').focus({preventScroll:true})
  lab=openExplore(lab,()=>{
   if(history.state?.explore)history.back()
  },onMow)
 }
 explore.onclick=()=>{
  if(!history.state?.explore)history.pushState({explore:true},'')
  showExplore()
 }
 window.addEventListener('popstate',e=>{
  if(e.state?.explore)showExplore()
  else lab?.close()
 },{signal:routes.signal})
 if(window.artURL)more.querySelectorAll('a').forEach(a=>a.remove())
 dlg.addEventListener('click',e=>{if(!more.contains(e.target))more.open=false})
 // A mobile browser may focus the dialog between touchstart and click.
 // Only dismiss on keyboard focus leaving the menu or a real outside click.
 dlg.addEventListener('focusin',e=>{
  if(e.target!==dlg&&!more.contains(e.target)&&e.target.matches(':focus-visible'))more.open=false
 })
 // Activate a completed tap directly. Leave scroll, long press, multi-touch
 // and mouse/keyboard navigation to the browser.
 let tap
 more.addEventListener('touchstart',e=>{
  const link=e.target.closest('a[href],.tryTeam')
  tap=link&&e.touches.length===1?{link,start:e.touches[0],time:e.timeStamp}:null
 },{passive:true})
 function moved(t){
  return t.identifier!==tap.start.identifier||
   Math.hypot(t.clientX-tap.start.clientX,t.clientY-tap.start.clientY)>10
 }
 more.addEventListener('touchmove',e=>{
  if(tap&&(e.touches.length!==1||moved(e.touches[0])))tap=null
 },{passive:true})
 more.addEventListener('touchcancel',()=>{tap=null})
 more.addEventListener('touchend',e=>{
  if(!tap)return
  const t=e.changedTouches[0],{link,time}=tap
  const activate=!e.touches.length&&e.timeStamp-time<500&&!moved(t)&&
   link.contains(document.elementFromPoint(t.clientX,t.clientY))
  tap=null
  if(!activate||!e.cancelable||e.defaultPrevented)return
  e.preventDefault()
  if(link===explore)explore.click()
  else if(link.target==='_blank')window.open(link.href,'_blank','noopener');else location.assign(link.href)
 },{passive:false})
 dlg.addEventListener('cancel',e=>{
  if(!more.open){
   e.preventDefault()
   if(roomPanel)history.back()
   else if(dlg.classList.contains('setup'))showSetup(false)
   return
  }
  e.preventDefault()
  more.open=false
  more.querySelector('summary').focus()
 })
 dlg.addEventListener('close',()=>{
  const count=Number(dlg.querySelector('[name=size]:checked')?.value)
  routes.abort()
  lab?.remove()
  notes?.remove()
  wall.remove()
  dlg.remove()
  if(dlg.returnValue==='online')return
  done(count,Boolean(resumeRound)&&dlg.returnValue!=='new')
 },{once:true})
 dlg.querySelector('.qsTeach').onclick=()=>teach()
 const back=dlg.querySelector('button.resumeTable')
 if(back)back.onclick=()=>{
  if(knownName())return dlg.close('resume')
  resume=true
  options.querySelector('.tableSize').hidden=true
  options.querySelector('.aiDone').textContent='Resume'
  showSetup(true)
 }
 const wall=artWall()
 document.body.append(wall,dlg)
 if(!resumeRound||matchMedia('(max-height:700px)').matches){
  dlg.querySelector('[autofocus]')?.removeAttribute('autofocus')
  const heading=dlg.querySelector('h2')
  heading.tabIndex=-1
  heading.autofocus=true
 }
 dlg.showModal()
 dlg.scrollTop=0
 const fromLobby=options&&(playAgain||location.hash==='#ai')
 if(fromLobby){
  history.replaceState(history.state,'',location.pathname+location.search)
  showSetup(true)
 }else if(!landed&&together&&!resumeRound&&!resumeOnline)openCover(wall,dlg)
 if(location.hash==='#updates')readUpdates()
 else if(history.state?.explore)showExplore()
 landed=true
}
