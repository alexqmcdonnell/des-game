import {cards} from './lineup-cards.mjs?v=68'
const byId=id=>document.getElementById(id)
const scene=byId('scene'),box=byId('box'),shadow=byId('shadow'),status=byId('status')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const manifest=new URL('./design/boxes/manifest.json?v=57',import.meta.url)
const asset=path=>new URL(path+'?v=73',manifest).href
const featured=['headliner','premiere','shortstack','finishline','spotlight','overtime','grandstand']
const views={angle:[-12,29],front:[0,0],back:[0,180],left:[0,90],right:[0,-90],top:[-90,0],bottom:[90,180]}
const sides=[...document.querySelectorAll('[data-side]')]
const normals={front:[0,0,1],back:[0,0,-1],left:[-1,0,0],right:[1,0,0],top:[0,-1,0],bottom:[0,1,0]}
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
const path=new URL(location.href)
// Retired cover bookmarks may outlive both the manifest and the artwork.
// Resolve them before loading the gallery so a failed fetch cannot leave a stale link.
if(path.searchParams.has('box')&&!featured.includes(path.searchParams.get('box'))){
 path.searchParams.set('box',featured[0])
 path.searchParams.delete('side')
 history.replaceState(null,'',path)
}
const compare=path.searchParams.get('compare')==='1'
if(compare){
 document.querySelector('main').classList.add('comparing')
 byId('compare').hidden=false
 document.title='Compare covers · Des of All Trades'
}
let selected=Object.hasOwn(views,path.searchParams.get('side'))?path.searchParams.get('side'):'angle'
let [pitch,yaw]=views[selected]
let zoom=1,dx=0,dy=0,w=0,h=0,d=0,pan=false,spin=false
let boxes=[],index=0,faces=[],serial=0
let raf=0,prev=0,tween=null,velocity=0,notice=0,sharing=0
const touches=new Map()
function updateLink(){
 if(!boxes.length)return
 path.searchParams.set('box',boxes[index].id)
 if(selected&&selected!=='angle')path.searchParams.set('side',selected)
 else path.searchParams.delete('side')
 history.replaceState(null,'',path)
 byId('share').querySelector('span').textContent='Copy link'
}
function setSelected(name){
 selected=name
 for(const b of sides)b.setAttribute('aria-pressed',b.dataset.side===name)
 updateLink()
}
const rad=Math.PI/180
function paint(){
 if(!h)return
 const cx=Math.cos(pitch*rad),sx=Math.sin(pitch*rad)
 const cy=Math.cos(yaw*rad),sy=Math.sin(yaw*rad)
 const bottom=(Math.abs(cx)*h+Math.abs(sx)*(Math.abs(cy)*d+Math.abs(sy)*w))/2
 const span=Math.abs(cy)*w+Math.abs(sy)*d
 const mx=Math.max(0,(zoom-1)*Math.hypot(w,d)*.6)
 const my=Math.max(0,(zoom-1)*h*.58)
 dx=clamp(dx,-mx,mx)
 dy=clamp(dy,-my,my)
 // Scale all axes equally. Keep the camera away from the nearest corner at high zoom.
 box.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale3d('+[zoom,zoom,zoom]+') rotateX('+pitch+'deg) rotateY('+yaw+'deg)'
 shadow.style.transform='translate('+dx+'px,'+(dy+zoom*(bottom+8))+'px) scale('+zoom*(span/w+.22)+','+zoom+')'
 shadow.style.opacity=.24+.55*Math.abs(cx)
 for(const {el,normal:[x,y,z]} of faces){
  const u=x*cy+z*sy,v=z*cy-x*sy
  const light=-u*.3-(cx*y-sx*v)*.54+(sx*y+cx*v)*.8
  el.style.setProperty('--shade',clamp((.77-light)*.39,0,.48).toFixed(3))
  el.style.setProperty('--gloss',(.025+.18*Math.pow(Math.max(0,light),5)).toFixed(3))
 }
}
function size(){
 const b=boxes[index]
 if(!b||!faces.length)return
 const controls=parseFloat(getComputedStyle(scene).getPropertyValue('--controls-room'))
 h=Math.min(scene.clientHeight-controls,scene.clientWidth*1.04,680)
 w=h*b.width/b.height
 d=h*b.depth/b.height
 scene.style.perspective=(h*3.4)+'px'
 const panels={
  front:[w,h,'rotateY(0deg)',d],back:[w,h,'rotateY(180deg)',d],
  right:[d,h,'rotateY(90deg)',w],left:[d,h,'rotateY(-90deg)',w],
  top:[w,d,'rotateX(90deg)',h],bottom:[w,d,'rotateX(-90deg)',h]
 }
 for(const {el,side} of faces){
  const [a,b,rot,depth]=panels[side]
  Object.assign(el.style,{width:(a+.35)+'px',height:(b+.35)+'px',
   left:(-a/2-.175)+'px',top:(-b/2-.175)+'px',transform:rot+' translateZ('+depth/2+'px)'})
 }
 Object.assign(shadow.style,{width:w*1.33+'px',height:d*.68+'px',marginLeft:-w*.56+'px',marginTop:-d*.34+'px'})
 paint()
}
new ResizeObserver(size).observe(scene)
function panMode(active){
 pan=active&&zoom>1
 byId('pan').setAttribute('aria-pressed',pan)
 scene.classList.toggle('panning',pan)
}
function setZoom(value){
 zoom=clamp(value,.7,2.6)
 byId('in').disabled=zoom>=2.599
 byId('out').disabled=zoom<=.701
 byId('scale').textContent=Math.round(zoom*100)+'%'
 byId('pan').hidden=zoom<=1
 byId('hint').classList.toggle('hide',zoom>1.03)
 if(zoom<=1)panMode(false)
 paint()
}
function animate(time){
 const dt=prev?Math.min(40,time-prev):0
 prev=time
 if(tween){
  const t=Math.min(1,(time-tween.start)/470)
  pitch=tween.x+(tween.tx-tween.x)*(1-(1-t)**3)
  yaw=tween.y+(tween.ty-tween.y)*(1-(1-t)**3)
  if(t>=1)tween=null
 }else if(spin)yaw+=dt*.021
 else if(velocity){
  yaw+=velocity*dt
  velocity*=Math.exp(-dt/180)
  if(Math.abs(velocity)<.005)velocity=0
 }
 paint()
 raf=tween||spin||velocity?requestAnimationFrame(animate):0
}
function run(){
 if(raf)return
 prev=0
 raf=requestAnimationFrame(animate)
}
function rotate(active){
 spin=active
 tween=null
 velocity=0
 byId('spin').setAttribute('aria-pressed',spin)
 byId('spin').querySelector('span').textContent=spin?'Pause':'Auto spin'
 if(spin){
  if(Math.abs(pitch)>70)pitch=-12
  setSelected(null)
  run()
 }
}
function view(name){
 rotate(false)
 setSelected(name)
 const [tx,angle]=views[name]
 const ty=angle+360*Math.round((yaw-angle)/360)
 dx=dy=0
 panMode(false)
 if(reduced.matches){pitch=tx;yaw=ty}
 else{tween={start:performance.now(),x:pitch,y:yaw,tx,ty};run()}
 setZoom(1)
}
function nudge(x,y){
 rotate(false)
 if(selected)setSelected(null)
 yaw+=x
 pitch=clamp(pitch-y,-90,90)
 paint()
}
byId('spin').onclick=()=>rotate(!spin)
byId('pan').onclick=()=>panMode(!pan)
byId('scale').onclick=()=>setZoom(1)
byId('reset').onclick=()=>view('angle')
byId('in').onclick=()=>setZoom(zoom+.2)
byId('out').onclick=()=>setZoom(zoom-.2)
for(const b of sides)b.onclick=()=>view(b.dataset.side)
scene.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||!e.deltaY)return
 e.preventDefault()
 setZoom(zoom*Math.exp(-clamp(e.deltaY,-110,110)*.0018))
},{passive:false})
function position(){
 const [a,b]=[...touches.values()]
 return b?[Math.hypot(a.x-b.x,a.y-b.y),(a.x+b.x)/2,(a.y+b.y)/2]:[0,a.x,a.y]
}
scene.onpointerdown=e=>{
 if(e.button||touches.size>=2)return
 scene.setPointerCapture(e.pointerId)
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp})
 rotate(false)
}
let drift=0
scene.onpointermove=e=>{
 const a=touches.get(e.pointerId)
 if(!a)return
 const [distance,x,y]=position(),dt=Math.max(8,e.timeStamp-a.t)
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp})
 const [now,u,v]=position()
 if(distance)setZoom(zoom*now/distance)
 if(distance||pan||e.shiftKey){
  drift=0;dx+=u-x;dy+=v-y;paint()
 }else{
  const rate=225/(Math.max(180,w)*Math.sqrt(zoom))
  drift=clamp((u-x)*rate/dt,-.45,.45)
  nudge((u-x)*rate,(v-y)*rate)
 }
}
function release(e){
 const point=touches.get(e.pointerId)
 if(!point)return
 touches.delete(e.pointerId)
 if(!touches.size&&e.type==='pointerup'&&e.timeStamp-point.t<75&&!reduced.matches){
  velocity=drift
  run()
 }
 drift=0
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(type,release)
scene.ondblclick=()=>setZoom(zoom>1?1:1.6)
scene.onkeydown=e=>{
 const steps={ArrowLeft:[-15,0],ArrowRight:[15,0],ArrowUp:[0,-12],ArrowDown:[0,12]}
 if(e.altKey||e.metaKey||e.ctrlKey)return
 if(Object.hasOwn(steps,e.key)){
  const [x,y]=steps[e.key]
  if(e.shiftKey){dx+=x*3;dy+=y*3;paint()}
  else nudge(x,y)
 }else if(e.key==='+'||e.key==='=')setZoom(zoom+.2)
 else if(e.key==='-')setZoom(zoom-.2)
 else if(e.key===' '){if(!e.repeat)rotate(!spin)}
 else if(e.key==='Home'||e.key==='Escape')view('angle')
 else if(e.key==='PageUp')move(-1)
 else if(e.key==='PageDown')move(1)
 else return
 e.preventDefault()
}

async function show(i){
 index=i
 const b=boxes[i],ticket=++serial
 clearTimeout(notice)
 status.hidden=true
 notice=setTimeout(()=>{status.hidden=false;status.textContent='Loading '+b.name+'…'},250)
 byId('name').textContent=b.name
 byId('number').textContent='Box '+String(i+1).padStart(2,'0')+' / '+boxes.length+(b.id===featured[0]?'  ·  Lead cover':'')
 byId('printWrap').href='design/lineup/'+(b.id===featured[0]?'printvie-90.pdf?v=73':'wraps/'+b.id+'.pdf?v=72')
 const wrap=byId('printWrap')
 const printSize=wrap.href.includes('printvie-90.pdf')?'90-card':'72-card'
 wrap.firstChild.textContent=printSize+' box '
 wrap.setAttribute('aria-label','Print '+b.name+' '+printSize+' box (PDF)')
 byId('download').href=asset(b.glb)
 byId('download').download=b.id+'.glb'
 byId('download').setAttribute('aria-label','Download '+b.name+' 3D model (GLB)')
 document.title=b.name+' · Des of All Trades · Box gallery'
 document.querySelectorAll('.sample').forEach(el=>el.setAttribute('aria-pressed',el.dataset.id===b.id))
 updateLink()
 try{
  const art=await Promise.all(Object.entries(normals).map(async([side,normal])=>{
   const img=new Image()
   img.alt=''
   img.src=asset(b[side])
   await img.decode()
   const el=document.createElement('div')
   el.className='face '+side
   el.append(img)
   return {el,side,normal}
  }))
  if(serial!==ticket)return
  faces=art
  box.replaceChildren(...art.map(f=>f.el))
  size()
  clearTimeout(notice)
  status.hidden=true
 }catch{
  if(serial!==ticket)return
  clearTimeout(notice)
  box.replaceChildren()
  status.textContent='Couldn’t load this artwork. Select the cover to retry.'
  status.hidden=false
 }
}
function move(dir){
 if(boxes.length)show((index+dir+boxes.length)%boxes.length)
}
byId('prev').onclick=()=>move(-1)
byId('next').onclick=()=>move(1)
byId('share').onclick=async()=>{
 try{
  await navigator.clipboard.writeText(path.href)
  const label=byId('share').querySelector('span')
  label.textContent='Copied'
  clearTimeout(sharing)
  sharing=setTimeout(()=>label.textContent='Copy link',1600)
 }catch{window.prompt('Copy this edition link',path.href)}
}
function compareCovers(){
 const container=byId('covers')
 for(const b of boxes){
  const cast=b.cast
  const card=document.createElement('a')
  card.href='boxes.html?box='+encodeURIComponent(b.id)
  card.className='cover'
  const img=new Image()
  img.alt=''
  img.src=asset(b.front)
  const title=document.createElement('h2')
  title.textContent=b.name
  const names=document.createElement('ul')
  for(const id of cast){
   const item=document.createElement('li')
   item.textContent=cards[id].name.replace(/ Des$/,'')
   names.append(item)
  }
  const open=document.createElement('div')
  open.className='openBox'
  open.append(document.querySelector('[data-side=angle] svg').cloneNode(true),'View in 3D')
  card.append(img,title,names,open)
  container.append(card)
 }
 byId('coverStatus').hidden=true
}
try{
 const result=await fetch(manifest,{cache:'no-cache'})
 if(!result.ok)throw Error()
 const list=await result.json()
 // A stale manifest can contain removed models. Only show the current seven.
 boxes=featured.map(id=>list.find(b=>b.id===id)).filter(Boolean)
 if(!boxes.length)throw Error()
 if(compare)compareCovers()
 else{
  boxes.forEach((b,i)=>{
   const button=document.createElement('button'),img=new Image()
   button.className='sample'
   button.dataset.id=b.id
   button.title=b.name
   button.setAttribute('aria-label',b.name)
   img.alt=''
   img.src=asset(b.thumb||b.front)
   button.append(img)
   const caption=document.createElement('span')
   caption.textContent=b.name
   button.append(caption)
   button.onclick=()=>{
    show(i)
    if(innerWidth<=800&&scene.getBoundingClientRect().top< -60)scene.scrollIntoView({behavior:reduced.matches?"instant":"smooth",block:"start"})
   }
   byId('featured').append(button)
  })
  const i=boxes.findIndex(b=>b.id===path.searchParams.get('box'))
  index=Math.max(0,i)
  setSelected(selected)
  await show(index)
 }
}catch{
 const message=compare?byId('coverStatus'):status
 message.hidden=false
 message.textContent='Couldn’t open the gallery. Reload to try again.'
}
