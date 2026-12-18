import {cardSounds,soundFor} from './sound.mjs?v=42'
import {cards} from './lineup-cards.mjs?v=42'
import {dreamArt,dreamFace,sword} from './dream-face.mjs?v=42'

const byId=id=>document.getElementById(id)
const deck=byId('deck'),reader=byId('reader'),toggle=byId('attacks')
const sheet=byId('sheet'),surface=byId('surface'),front=byId('detail'),back=byId('readerBack')
const pdf=byId('proofPDF'),printDeck=pdf.getAttribute('href')
const thumbs=byId('thumbs'),quick=byId('quickLook')
const attacks=cards.filter(c=>c.attack)
const slug=c=>c.name.slice(0,-4).toLowerCase()
const describe=c=>c.name+', '+c.stars+(c.stars===1?' star. ':' stars. ')+c.power+'. '+c.condition
let visible=cards,current=0,side='front',context,sounds

// Keep a shareable card view on the site. File URLs may forbid replaceState.
function linkCard(card){
 if(window.artURL)return
 const url=new URL(location.href)
 if(card)url.searchParams.set('card',slug(card))
 else url.searchParams.delete('card')
 if(card&&side!=='front')url.searchParams.set('side',side)
 else url.searchParams.delete('side')
 if(url.href!==location.href)history.replaceState(null,'',url)
}

// The sheet exporter reads precisely these sixteen unmodified buttons + one back.
for(const c of cards){
 const b=document.createElement('button')
 b.className='playing'
 b.setAttribute('aria-label',describe(c))
 b.setAttribute('aria-haspopup','dialog')
 b.innerHTML=dreamFace(c)
 b.onclick=()=>show(c.id)
 deck.append(b)

 const thumb=document.createElement('button'),image=new Image()
 thumb.title=c.name
 thumb.setAttribute('aria-label',c.name)
 image.src=dreamArt(c.id)
 image.alt=''
 image.draggable=false
 thumb.append(image)
 thumb.onclick=()=>show(c.id,side==='both'?'both':'front')
 thumbs.append(thumb)
}
deck.insertAdjacentHTML('beforeend','<div class="back" tabindex="0" role="button" aria-haspopup="dialog" aria-label="Inspect Lattice card back"></div>')
const reverse=deck.querySelector('.back')
reverse.onclick=()=>show(current,'back')
reverse.onkeydown=e=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();reverse.click()}
}
byId('inspect').onclick=()=>show(current)
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
 for(const x of document.querySelectorAll('[data-mode]'))x.setAttribute('aria-pressed',String(b===x))
 deck.className=b.dataset.mode
}
toggle.querySelector('span').innerHTML=sword
toggle.onclick=()=>{
 const filtering=visible===cards
 visible=filtering?attacks:cards
 if(!visible.includes(cards[current]))current=visible[0].id
 toggle.setAttribute('aria-pressed',String(filtering))
 for(const c of cards)deck.children[c.id].hidden=thumbs.children[c.id].hidden=filtering&&!c.attack
 reverse.hidden=filtering
 deck.setAttribute('aria-label',filtering?'Attack cards':'Full deck')
 byId('total').textContent=visible.length+' Deses · '+visible.reduce((n,c)=>n+c.count,0)+' cards'
}

// A delayed preview in the grid makes even the tiny Board view readable.
let waiting
function hideLook(){
 clearTimeout(waiting)
 quick.hidden=true
}
for(const tile of deck.children){
 tile.onpointerenter=e=>{
  hideLook()
  if(e.pointerType!=='mouse'||reader.open||innerWidth<700)return
  waiting=setTimeout(()=>{
   const r=tile.getBoundingClientRect()
   if(reader.open||!tile.matches(':hover'))return
   const room=Math.max(r.left,innerWidth-r.right)
   const width=Math.min(325,(innerHeight-40)*5/7,room-32)
   // On wide screens leave the entire compact board available for browsing.
   const end=deck.children[5].getBoundingClientRect().right
   const right=deck.classList.contains('public')&&end+width+32<=innerWidth?end:r.right
   const left=right+width+32<=innerWidth?right+16:r.left-width-16
   quick.innerHTML=tile.innerHTML
   quick.classList.toggle('reverse',tile===reverse)
   Object.assign(quick.style,{width:width+'px',left:left+'px',top:
    Math.max(16,Math.min(innerHeight-16-width*1.4,r.top+r.height/2-width*.7))+'px'})
   quick.hidden=false
  },360)
 }
 tile.onpointerleave=hideLook
}
window.addEventListener('scroll',hideLook,{passive:true})
window.addEventListener('blur',hideLook)
window.addEventListener('resize',hideLook)
window.addEventListener('keydown',hideLook)

// Keep the same face markup and 5:7 trim at any zoom. Change the actual
// layout width rather than magnifying a low-resolution composited thumbnail.
let zoom=1,x=0,y=0
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
function layout(){
 if(!reader.open)return
 const w=surface.clientWidth,h=surface.clientHeight
 if(!w||!h)return
 const gap=side==='both'?clamp(w*.025,10,24):0
 const pad=clamp(Math.min(w,h)*.04,8,22)
 const width=Math.min((w-2*pad-gap)/(gap?2:1),(h-2*pad)*5/7)*zoom
 const limitX=Math.max(0,((gap?width*2+gap:width)-w)/2+pad)
 const limitY=Math.max(0,(width*1.4-h)/2+pad)
 x=clamp(x,-limitX,limitX)
 y=clamp(y,-limitY,limitY)
 sheet.style.setProperty('--width',width+'px')
 sheet.style.gap=gap+'px'
 sheet.style.translate=x+'px '+y+'px'
}
new ResizeObserver(layout).observe(surface)
// Rotating a phone switches the strip between horizontal and vertical.
function revealThumbnail(){
 if(reader.open)thumbs.children[current].scrollIntoView({block:'nearest',inline:'nearest'})
}
new ResizeObserver(revealThumbnail).observe(thumbs)

function magnify(value,px=0,py=0){
 const next=clamp(value,1,4)
 x=next===1?0:px+(x-px)*next/zoom
 y=next===1?0:py+(y-py)*next/zoom
 zoom=next
 const enlarged=zoom>1
 reader.classList.toggle('enlarged',enlarged)
 byId('zoom').querySelector('span').textContent=enlarged?'Fit':'Zoom'
 const both=side==='both'
 front.setAttribute('aria-label',describe(cards[current])+(enlarged?' Fit card.':both?' Inspect front.':' Flip to back.'))
 back.setAttribute('aria-label','Lattice card back. '+(enlarged?'Fit card.':both?'Inspect back.':'Flip to front.'))
 const hint=enlarged?'Drag to pan':side==='both'?'Select a side to enlarge':
  matchMedia('(hover: hover)').matches?'Click to flip · ← → to browse':'Tap to flip · Swipe to browse'
 if(byId('readerHint').textContent!==hint)byId('readerHint').textContent=hint
 byId('shownSide').textContent=({front:'Front',back:'Lattice back',both:'Front & back'})[side]+
  (enlarged?' · '+Math.round(zoom*100)+'%':'')
 layout()
}

function display(next){
 const focused=front===document.activeElement||back===document.activeElement
 const both=next==='both'
 sheet.classList.toggle('turning',reader.open&&!both&&side!=='both'&&next!==side)
 side=next
 sheet.dataset.side=side
 byId('both').setAttribute('aria-pressed',String(both))
 byId('flip').disabled=both
 front.inert=side==='back'
 back.inert=side==='front'
 // The print PDF repeats each role by copy count, alternating front and back.
 const first=1+2*cards.slice(0,current).reduce((n,c)=>n+c.count,0)
 const page=side==='back'?first+1:first
 pdf.setAttribute('href',printDeck+'#page='+page)
 pdf.title='Print deck · '+cards[current].name+' · page '+page
 magnify(1)
 linkCard(cards[current])
 if(focused)(front.inert?back:front).focus({preventScroll:true})
}
function show(i,view='front'){
 hideLook()
 sounds?.stop()
 current=i
 const c=cards[i],active=thumbs.children[i]
 front.innerHTML=dreamFace(c)
 byId('cardName').textContent=c.name
 byId('copies').textContent=(visible.indexOf(c)+1)+' / '+visible.length+'  ·  '+c.count+(c.count===1?' copy':' copies')+' in the deck'
 byId('range').textContent=visible===attacks?'Attacks only':'All cards'
 for(const t of thumbs.children){
  t.setAttribute('aria-pressed',String(t===active))
  t.tabIndex=t===active?0:-1
 }
 display(view)
 if(!reader.open)reader.showModal()
 layout()
 if(thumbs.contains(document.activeElement))active.focus({preventScroll:true})
 revealThumbnail()
}
function step(delta){
 const i=(visible.indexOf(cards[current])+delta+visible.length)%visible.length
 show(visible[i].id,side==='both'?'both':'front')
}
byId('close').onclick=()=>reader.close()
byId('prev').onclick=()=>step(-1)
byId('next').onclick=()=>step(1)
byId('flip').onclick=()=>display(side==='front'?'back':'front')
byId('both').onclick=()=>display(side==='both'?'front':'both')
// In a pair, start the toolbar zoom on the front instead of the gutter.
byId('zoom').onclick=()=>magnify(zoom>1?1:2,side==='both'?-surface.clientWidth/2:0)
const AudioEngine=window.AudioContext||window.webkitAudioContext
if(!AudioEngine)byId('listen').disabled=true
byId('listen').onclick=()=>{
 if(!context){
  context=new AudioEngine()
  const bus=context.createGain()
  bus.gain.value=.62
  bus.connect(context.destination)
  sounds=cardSounds(context,bus)
 }
 context.resume()
 sounds.play(soundFor(current))
}
reader.onclick=e=>{if(e.target===reader)reader.close()}
reader.onkeydown=e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 const key=e.key.toLowerCase()
 if(e.shiftKey&&zoom>1&&key.startsWith('arrow')){
  x+=key==='arrowleft'?50:key==='arrowright'?-50:0
  y+=key==='arrowup'?50:key==='arrowdown'?-50:0
  layout()
 }else if(key==='arrowright'||key==='arrowleft')step(key==='arrowright'?1:-1)
 else if(key==='+'||key==='=')magnify(zoom+.5)
 else if(key==='-')magnify(zoom-.5)
 else if(key==='0'||(key==='escape'&&zoom>1))magnify(1)
 else if(['l','f','b'].includes(key)&&!e.repeat)byId({l:'listen',f:'flip',b:'both'}[key]).click()
 else return
 e.preventDefault()
}

// A tap flips. A horizontal swipe browses. At detail scale a drag only pans.
const points=new Map()
let startX,startY,moved=false
function position(){
 const [a,b]=points.values()
 return b?[(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)]:[a.x,a.y,0]
}
surface.onpointerdown=e=>{
 if(e.button||points.size>=2)return
 if(!points.size){startX=e.clientX;startY=e.clientY;moved=false}
 else moved=true
 points.set(e.pointerId,{x:e.clientX,y:e.clientY})
 e.target.setPointerCapture(e.pointerId)
}
surface.onpointermove=e=>{
 if(!points.has(e.pointerId))return
 const [a,b,dist]=position()
 points.set(e.pointerId,{x:e.clientX,y:e.clientY})
 const [u,v,now]=position()
 if(Math.hypot(u-startX,v-startY)>7)moved=true
 if(dist||zoom>1){
  x+=u-a;y+=v-b
  if(dist){
   const rect=surface.getBoundingClientRect()
   magnify(zoom*now/dist,u-rect.left-rect.width/2,v-rect.top-rect.height/2)
  }else layout()
 }
}
function endDrag(e){
 if(!points.delete(e.pointerId))return
 if(points.size){startX=null;return}
 if(e.type!=='pointerup'||startX==null||zoom>1)return
 const dx=e.clientX-startX,dy=e.clientY-startY
 if(Math.abs(dx)>Math.max(40,1.3*Math.abs(dy))){
  moved=true
  step(dx<0?1:-1)
 }
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,endDrag)
surface.onclick=e=>{
 if(moved&&e.detail!==0)return
 const face=e.target.closest('button')
 if(!face)return
 if(zoom>1)magnify(1)
 else if(side==='both')display(face===front?'front':'back')
 else byId('flip').click()
}
surface.onwheel=e=>{
 if(e.ctrlKey||e.metaKey||!e.deltaY)return
 e.preventDefault()
 const r=surface.getBoundingClientRect()
 magnify(zoom*Math.exp(-clamp(e.deltaY,-120,120)*.002),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
}
reader.onclose=()=>{
 points.clear()
 sounds?.stop()
 linkCard(null)
}
const params=new URLSearchParams(location.search)
const selected=cards.find(c=>slug(c)===params.get('card'))
if(selected)show(selected.id,['back','both'].includes(params.get('side'))?params.get('side'):'front')
