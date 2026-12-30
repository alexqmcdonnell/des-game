import {face,faceCount} from './faces.mjs'
import {scoringFor} from './lineup-cards.mjs'
// The cast, layout count and scoring examples describe the original deck.
const {cards,localScore,score}=scoringFor(28)

const $=s=>document.querySelector(s)
const motion=matchMedia('(prefers-reduced-motion: no-preference)')
function enter(el){
 if(motion.matches)el.animate([{opacity:.3,scale:'.86'},{opacity:1,scale:'1'}],{duration:440,easing:'ease-in-out'})
}
function portrait(id){
 const img=new Image()
 img.loading='lazy'
 img.alt=cards[id].name
 img.src='dream/web/'+id+'.webp'
 return img
}

const menu=$('nav details')
const observer=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries)if(isIntersecting){
  target.classList.add('seen')
  observer.unobserve(target)
 }
})
for(const section of document.querySelectorAll('section')){
 const a=document.createElement('a')
 a.href='#'+section.id
 a.textContent=section.dataset.nav
 $('#chapters').append(a)
 observer.observe(section)
}
document.addEventListener('click',e=>{
 if(!e.target.closest('nav summary'))menu.open=false
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.open){
  menu.open=false
  menu.querySelector('summary').focus()
 }
})
function progress(){
 $('#progress').style.transform='scaleX('+Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))+')'
}
addEventListener('scroll',progress,{passive:true})
addEventListener('resize',progress)
progress()

$('.reactions').innerHTML=Array.from({length:faceCount},(_,i)=>face(i)).join('')
for(const {id} of cards){
 const img=portrait(id)
 img.style.setProperty('--delay',id*40+'ms')
 $('#cast').append(img)
}
function toggle(id,off,on,change){
 const button=$(id)
 button.onclick=()=>{
  const active=button.getAttribute('aria-pressed')!=='true'
  button.setAttribute('aria-pressed',active)
  button.textContent=active?on:off
  change(active)
 }
}
function deal(stacks){
 const team=$('.miniTeam')
 team.replaceChildren(...(stacks?[13,9,17,19,4,8]:[4,8,6,14,0,15]).map(portrait))
 enter(team)
}
deal(false)
toggle('#stacks','Count stacks too','Back to six cards',active=>{
 $('#number').textContent=active?'701,241,745':'31,926,446'
 $('#countLabel').textContent=active?'Layouts including stack sizes':'Ways to fill six spots'
 deal(active)
 enter($('#number'))
})
for(const button of document.querySelectorAll('.choices button')){
 button.onclick=()=>{
  for(const other of button.parentElement.children)other.setAttribute('aria-pressed',other===button)
  const img=$('#portrait')
  img.src=button.dataset.src
  img.alt=button.dataset.alt
  enter(img)
 }
}
toggle('#eat','Eat 3 cards','+3★ · Reset',active=>$('.meal').classList.toggle('eaten',active))
const mower=new Audio()
const play=$('#mow')
function stopped(){play.innerHTML='<span>▶︎</span> Hear the mower'}
mower.onended=stopped
mower.onpause=stopped
play.onclick=async()=>{
 if(!mower.paused){mower.pause();return}
 if(!mower.src)mower.src='sounds/19.mp3'
 mower.currentTime=0
 try{
  await mower.play()
  play.innerHTML='<span>Ⅱ</span> Pause mower'
  enter($('.sound img'))
 }catch{play.textContent='Try playing again'}
}
addEventListener('pagehide',()=>mower.pause())

for(const id of [1,15,17]){
 const wrap=document.createElement('span')
 wrap.append(portrait(id))
 $('.private').append(wrap)
}
toggle('#inspect','Play Contractor','Hide the cards',active=>$('.private').classList.toggle('shown',active))

// Recreate Alex's final team with the saved and current versions of the game engine.
const row=[4,8,4,7,4,18]
const old=scoringFor(22)
function count(all){
 const board=$('.board')
 board.replaceChildren()
 row.forEach((id,i)=>{
  const slot=document.createElement('div'),points=document.createElement('b')
  points.textContent=(all?localScore:old.localScore)(row,i)+'★'
  slot.append(portrait(id),points)
  if(id===4&&(all||i===0)){
   const badge=document.createElement('i')
   badge.textContent='×2'
   slot.append(badge)
   if(all)enter(badge)
  }
  board.append(slot)
 })
 $('.score output').textContent='Pickle '+(all?localScore:old.localScore)(row,1)+'★  ·  Team '+(all?score:old.score)(row)+'★'
}
count(false)
toggle('#recount','Count all three Refs','Show original score',count)
// Only the model captures touch. The margins still scroll the article.
const box=$('.box')
let yaw=24,pitch=-10,drag
function orient(x,y){
 yaw=x
 pitch=Math.max(-90,Math.min(90,y))
 box.style.transform='rotateX('+pitch+'deg) rotateY('+yaw+'deg)'
}
box.addEventListener('pointerdown',event=>{
 if(!event.isPrimary||event.button!==0||drag)return
 box.setPointerCapture(event.pointerId)
 box.classList.add('turning')
 drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw,pitch}
})
box.addEventListener('pointermove',event=>{
 if(drag?.id!==event.pointerId)return
 const scale=180/box.offsetWidth
 orient(drag.yaw+(event.clientX-drag.x)*scale,drag.pitch-(event.clientY-drag.y)*scale)
})
box.addEventListener('lostpointercapture',()=>{
 drag=null
 box.classList.remove('turning')
})
box.addEventListener('keydown',event=>{
 if(event.key==='ArrowRight')orient(yaw+15,pitch)
 else if(event.key==='ArrowLeft')orient(yaw-15,pitch)
 else if(event.key==='ArrowUp')orient(yaw,pitch+15)
 else if(event.key==='ArrowDown')orient(yaw,pitch-15)
 else if(event.key==='Home')orient(24,-10)
 else return
 event.preventDefault()
})
$('#turn').onclick=()=>orient(yaw+90,-10)
$('#replay').onclick=()=>{
 const film=$('.film')
 film.classList.remove('saved')
 void film.offsetWidth
 film.classList.add('saved')
 $('#replay').textContent='↻ Replay'
}

// Historical matched deals, independent of the rules used in current games.
import jockey from './jockey-data.mjs'
const variants=[...document.querySelectorAll('.variants button')]
const bars=['Left','Middle','Right'].map(label=>{
 const bar=document.createElement('div')
 bar.innerHTML=label+'<i><span></span></i><b></b>'
 $('.railChart').append(bar)
 return bar
})
function showJockey(index){
 variants.forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
 jockey.all[index].columns.forEach((percent,i)=>{
  bars[i].querySelector('span').style.width=percent+'%'
  bars[i].querySelector('b').textContent=percent.toFixed(1)+'%'
 })
}
variants.forEach((button,i)=>button.onclick=()=>showJockey(i))
showJockey(0)
