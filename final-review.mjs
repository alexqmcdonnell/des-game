import {arrow} from './intro.mjs?v=84'
import {scoredCells} from './final.mjs?v=86'
import {dreamFace} from './dream-face.mjs?v=83'
import {scoringFor} from './lineup-cards.mjs?v=83'
import {handOrder} from './table-motion.mjs?v=86'

const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const reviews=new WeakMap()

// Let the standings land first. Detached results (e.g. Play Again) must
// never announce a verdict on the next screen.
export async function offerReview(root,position,rules,review,{mount,checkMs=3000,replayTitle='Final Optimization',betterText='Better final move available!'}={}){
 const column=root.querySelector('.scoreColumn')
 const host=document.createElement('div')
 host.className='foNotice'
 host.innerHTML=`<img src="coach.webp?v=2" alt=""><div><b>Coach Des</b><div class="coachCall"></div></div>`
 const call=host.querySelector('.coachCall')
 host.setAttribute('aria-live','polite')
 host.setAttribute('aria-atomic','true')
 const play=column?.querySelector('#playOfGame')
 if(mount)mount.replaceChildren(host)
 else column.querySelector('.standingsHead').before(host)
 let result=reviews.get(position)
 if(!result){
  if(play){
   play.classList.add('waiting')
   await wait(650)
   if(!host.isConnected)return
   play.classList.remove('waiting')
  }
  if(!mount)await wait(play?350:1000)
  else void host.offsetHeight // Start the same slide-in immediately.
  if(!host.isConnected)return
  call.innerHTML='<span><span class="thinking"></span></span>'
  call.querySelector('.thinking').textContent=mount?'Checking your move…':'Checking your final move…'
  host.classList.add('arrived')
  await wait(checkMs)
  if(!host.isConnected)return
  if(!reduced()){
   call.firstChild.classList.add('leaving')
   await wait(260)
   if(!host.isConnected)return
  }
  result=review(position,rules)
  reviews.set(position,result)
 }
 host.classList.add('arrived')
 if(result.perfect){
  call.innerHTML='<span>Perfect final move!</span>'
  host.insertAdjacentHTML('beforeend', `<svg class="perfectMark" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="white" stroke-width="2">
   <circle cx="16" cy="16" r="14"/>
   <path d="M9 16l5 5 9-10" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" pathLength="1"/>
  </svg>`)
 }else if(!mount){
  call.innerHTML='<button type="button" aria-haspopup="dialog"><span></span>'+arrow+'</button>'
  call.querySelector('span').textContent=betterText
  call.firstChild.onclick=()=>showReview(root,position,rules,result,replayTitle)
 }
 if(mount){
  const verdict=result.perfect?'Perfect move!':betterText
  call.innerHTML='<span></span>'
  call.firstChild.textContent=verdict+' '+result.reason.replaceAll(' → ','\u00a0→\u00a0')
 }
 return host
}

function showReview(root,{row,hand},rules,{actual,best,move},titleText){
 const {getCard}=scoringFor(rules)
 const dialog=document.createElement('dialog')
 dialog.className='foReview'
 dialog.setAttribute('aria-labelledby','foMove')
 dialog.innerHTML=`<div class="foBar"><span>${titleText}</span>
  <button aria-label="Close replay" type="button"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 5l14 14M5 19 19 5"/></svg></button></div>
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
 async function play(){
  again.disabled=true
  draw(row)
  drawHand(order)
  const source=fan.querySelector('[data-index="'+move.hand+'"]')
  await animateFinalMove({grid,row,move,source,active:()=>dialog.open,
   score:dialog.querySelector('.foComparison span:last-child'),
   finish(){
    draw(move.row)
    if(source)drawHand(order.filter(k=>k!==move.hand))
   }})
  again.disabled=false
 }
 root.append(dialog)
 const close=async()=>{
  if(!reduced())await dialog.animate([{opacity:1,translate:'none'},{opacity:0,translate:'0 10px'}],{duration:165,easing:'ease-in'}).finished.catch(()=>{})
  dialog.close()
 }
 dialog.oncancel=e=>{e.preventDefault();close()}
 dialog.querySelector('.foBar button').onclick=close
 dialog.onclose=()=>dialog.remove()
 again.onclick=play
 dialog.showModal()
 if(!reduced())dialog.animate([{opacity:0,translate:'0 14px'},{opacity:1,translate:'none'}],{duration:220,easing:'ease-out'})
 play()
}

// Both the results dialog and the inline puzzle board use this choreography.
export async function animateFinalMove({grid,row,move,source,active,score,finish}){
 const slots=()=>Array.from(grid.querySelectorAll('.finalSlot'))
 const cells=slots(),swap=move.a!=null
 const changes=move.pass?row.flatMap((id,s)=>id!==move.row[s]?[s]:[]):swap?[move.a,move.b]:[move.slot]
 const moving=source?[source]:changes.map(s=>cells[s])
 moving.forEach(el=>el.classList.add('foLift'))
 if(!reduced()){
  await wait(900)
  if(!active())return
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
  if(!active())return
 }
 finish()
 const after=slots()
 for(const i of changes)after[i].classList.add('foLift')
 if(!reduced()){
  for(const el of grid.querySelectorAll('.scoreStamp,.scoreEdge,.scoreOwn'))
   el.animate([{opacity:0,scale:'.8'},{opacity:1,scale:'1'}],{duration:400,easing:'ease-out'})
  score.animate([{scale:1},{scale:1.1},{scale:1}],500)
 }
}
