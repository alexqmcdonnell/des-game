import {arrow} from './intro.mjs?v=84'
import {scoredCells} from './final.mjs?v=86'
import {dreamFace} from './dream-face.mjs?v=83'
import {scoringFor} from './lineup-cards.mjs?v=83'
import {handOrder} from './table-motion.mjs?v=86'

const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const reviews=new WeakMap()

// Five linemen plus six skill players. Gold depicts protection and backfield
// action, white the complementary routes and teal one of the two deepest passes after the draw.
const gun=[[10,52],[46,60],[154,60],[190,52],[100,79],[119,79]]
const protection='M76 58l-9 5m-2-3 4 6M88 58l-5 6m-3-2 6 4M100 58v6h-4 8M112 58l5 6m-3 2 6-4M124 58l9 5m-2 3 4-6'
const plays=[
 ['Power Y Cross',[[10,52],[136,52],[186,60],[100,63],[100,75],[100,87]],
  'M76 46l-7-6m-3 3 6-6M100 46l-8-6m-3 3 6-6M112 46l-6-6m-3 3 6-6M124 46l-6-6m-3 3 6-6M88 58Q88 70 118 60Q130 57 130 44h-4 8M106 75Q149 66 150 49h-4 8M106 86Q127 76 125 62M106 64Q121 72 84 82l6 2-6-2 3-6',
  'M136 46V36Q136 29 118 27L32 19l7-5-7 5 6 6',
  'M186 54V12l-5 6 5-6 5 6',
  'M10 46V26L58 4l-8-1 8 1-4 7'],
 // Shallow receivers brush past each other. The back wheels up the sideline.
 ['Mesh Rail',gun,protection,
  'M190 46L162 23H99l5 7M46 54Q46 36 62 36H159l-6-5 6 5-6 5M154 54Q154 44 138 44H39l6-5-6 5 6 5',
  'M10 46V24L38 13l-7 1 7-1-3 7',
  'M125 79Q183 79 183 44V7l-5 6 5-6 5 6'],
 // Both corners high with hitches underneath.
 ['Double Smash',gun,protection+'M119 73l19-6v-4 8',
  'M10 46V34l8 6v-5 5-6 1M190 46V34l-8 6v-5 5 6 1',
  'M46 54V26L16 12l7 1-7-1 3 7',
  'M154 54V26L184 5l-7 1 7-1-3 7'],
 // Slot seam clears the dig with a shallow drag underneath.
 ['Dagger',gun,protection+'M119 73l19-6v-4 8',
  'M10 46V19H132l-6-5 6 5-6 5M154 54Q154 40 138 40H46l6-5-6 5 6 5',
  'M190 46V13l-5 6 5-6 5 6',
  'M46 54L65 5l-7 4 7-4 2 7'],
 // Trips flood stretches the sideline at three depths.
 ['Sail',[[10,52],[125,64],[154,60],[190,52],[100,82],[80,82]],
  'M76 58l-9 5m-2-3 4 6M88 58v7h-4 8M100 58v7h-4 8M112 58v7h-4 8M124 47l7-6m-2-3 4 6M80 76l-18-7v-4 8',
  'M10 46V24H97l-6-5 6 5-6 5M131 64L190 41l-7-2 7 2-4 7',
  'M154 54V26L183 17l-7-3 7 3-4 7',
  'M190 46V5l-5 6 5-6 5 6']
]
let nextPlay=Math.floor(Math.random()*plays.length)
function pickPlay(){
 const [name,skill,blocks,underneath,second,first]=plays[nextPlay]
 const [other,highlight]=Math.random()<.5?[second,first]:[first,second]
 return [name,skill,blocks,underneath,other,highlight]
}
function playbook([name,skill,blocks,underneath,other,highlight],animate){
 const offense=[[76,52],[88,52],[112,52],[124,52],...skill]
 const template=document.createElement('template')
 template.innerHTML=`<svg class="playbook${animate?' drawing':''}" data-play="${name}" aria-hidden="true" viewBox="0 0 200 94" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path opacity=".18" stroke-dasharray="4 6" d="M0 14H200M0 30H200M0 46H200"/>
    <rect x="96" y="48" width="8" height="8"/>
    ${offense.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.8"/>`).join('')}
    <path pathLength="1" stroke="#ffd076" d="${blocks}"/>
    <path pathLength="1" stroke="white" d="${underneath}"/>
    <path pathLength="1" stroke="white" d="${other}"/>
    <path pathLength="1" stroke="var(--ui-accent)" stroke-width="3.4" d="${highlight}"/>
   </svg>`
 return template.content.firstChild
}

// Let the standings land first. Detached results (e.g. Play Again) must
// never announce a verdict on the next screen.
export async function offerReview(root,position,rules,review){
 const column=root.querySelector('.scoreColumn')
 const host=document.createElement('div')
 host.className='foNotice'
 host.innerHTML=`<img src="coach.webp" alt=""><div><b>Coach<small> Des</small></b><div class="coachCall"></div></div>`
 const call=host.querySelector('.coachCall')
 host.setAttribute('aria-live','polite')
 host.setAttribute('aria-atomic','true')
 const anchor=column.querySelector('#playOfGame')||column.querySelector('table')
 anchor.after(host)
 const cached=reviews.get(position)
 let result=cached?.result
 const play=cached?.play??pickPlay()
 if(!result){
  await wait(1000)
  if(!host.isConnected)return
  call.innerHTML='<span><span class="thinking">Checking your final move…</span></span>'
  call.after(playbook(play,true))
  host.classList.add('arrived')
  await wait(2000)
  if(!host.isConnected)return
  if(!reduced()){
   call.firstChild.classList.add('leaving')
   await wait(260)
   if(!host.isConnected)return
  }
  result=review(position,rules)
  reviews.set(position,{result,play})
  nextPlay=(nextPlay+1)%plays.length
 }else{
  call.after(playbook(play,false))
 }
 host.classList.add('arrived')
 if(result.perfect){
  call.innerHTML='<span>Your final move was perfect</span>'
 }else{
  call.innerHTML='<button type="button" aria-haspopup="dialog"><span>You had a better final move available</span>'+arrow+'</button>'
  call.firstChild.onclick=()=>showReview(root,position,rules,result)
 }
}

function showReview(root,{row,hand},rules,{actual,best,move}){
 const {getCard}=scoringFor(rules)
 const dialog=document.createElement('dialog')
 dialog.className='foReview'
 dialog.setAttribute('aria-labelledby','foMove')
 dialog.innerHTML=`<div class="foBar"><span>Final Optimization</span>
  <button aria-label="Close replay" type="button">×</button></div>
  <h2 id="foMove"></h2>
  <div class="finalTeam" aria-label="Your team"></div>
  <div class="foHand" aria-label="Your hand"></div>
  <div class="foComparison"><span>You scored <strong>${actual} ★</strong></span>
  <span>Best move <strong>${best} ★</strong></span></div>
  <button type="button" class="foAgain">↻ Replay</button>`
 const grid=dialog.querySelector('.finalTeam'),fan=dialog.querySelector('.foHand')
 const again=dialog.querySelector('.foAgain')
 const name=id=>getCard(id)?.name.replace(/ Des$/,'')||'an empty spot'
 const where=s=>['top left','top middle','top right','bottom left','bottom middle','bottom right'][s]
 const swap=move.a!=null
 const title=move.pass?'Keep your team':swap?'Swap '+name(row[move.a])+' and '+name(row[move.b]):
  move.stack?'Stack Chef at '+where(move.slot):'Replace '+name(row[move.slot])+' with '+name(move.id)
 dialog.querySelector('h2').textContent=title
 const face=c=>'<div class="playing" role="img" aria-label="'+c.name+'">'+dreamFace(c)+'</div>'
 const draw=ids=>grid.innerHTML=scoredCells(ids.map(id=>getCard(id)),rules,'review',face)
 const held=hand.map(id=>getCard(id))
 const order=handOrder(held)
 fan.hidden=!order.length
 function drawHand(indices){
  fan.style.setProperty('--n',Math.max(1,indices.length))
  fan.innerHTML=indices.map((k,i)=>`<div class="finalSlot" data-index="${k}" style="--tilt:${(i-(indices.length-1)/2)*Math.min(4,22/indices.length)}deg">${face(held[k])}</div>`).join('')
 }
 const slots=()=>Array.from(grid.querySelectorAll('.finalSlot'))
 async function play(){
  again.disabled=true
  draw(row)
  drawHand(order)
  const cells=slots()
  const source=fan.querySelector('[data-index="'+move.hand+'"]')
  const changes=move.pass?row.flatMap((id,s)=>id!==move.row[s]?[s]:[]):swap?[move.a,move.b]:[move.slot]
  const moving=source?[source]:changes.map(s=>cells[s])
  moving.forEach(el=>el.classList.add('foLift'))
  if(!reduced()){
   await wait(900)
   if(!dialog.open)return
   const animations=[]
   if(!move.pass){
    for(const [i,el] of moving.entries()){
     const target=cells[source?move.slot:changes[1-i]]
     const a=el.getBoundingClientRect(),b=target.getBoundingClientRect()
     const x=b.left-a.left,y=b.top-a.top
     const bend=(i?-1:1)*Math.min(38,a.width*.35)
     const scale=b.width/a.width
     animations.push(el.animate([
      {transform:'none'},
      {transform:`translate(${x*.5+bend}px,${y*.5-bend}px) scale(${(1+scale)*.57}) rotate(${i?-5:5}deg)`},
      {transform:`translate(${x}px,${y}px) scale(${scale})`}
     ],{duration:1000,easing:'ease-in-out',fill:'forwards'}).finished)
    }
    if(source&&!move.stack)animations.push(cells[move.slot].animate([{opacity:1},{opacity:0,transform:'translateY(-18%) rotate(8deg)'}],{duration:600,fill:'forwards'}).finished)
   }
   await Promise.allSettled(animations)
   if(!dialog.open)return
  }
  draw(move.row)
  if(source)drawHand(order.filter(k=>k!==move.hand))
  const after=slots()
  for(const i of changes)after[i].classList.add('foLift')
  if(!reduced()){
   for(const el of grid.querySelectorAll('.scoreStamp,.scoreEdge,.scoreOwn'))
    el.animate([{opacity:0,scale:'.8'},{opacity:1,scale:'1'}],{duration:400,easing:'ease-out'})
   dialog.querySelector('.foComparison span:last-child').animate([{scale:1},{scale:1.1},{scale:1}],500)
  }
  again.disabled=false
 }
 root.append(dialog)
 dialog.querySelector('.foBar button').onclick=()=>dialog.close()
 dialog.onclose=()=>dialog.remove()
 again.onclick=play
 dialog.showModal()
 play()
}
