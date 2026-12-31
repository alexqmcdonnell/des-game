import {scoreEdges} from './final.mjs?v=84'
import {countSteps} from './score-count.mjs?v=55'
import {dreamArt,dreamFace,star} from './dream-face.mjs?v=83'
import {cards} from './lineup-cards.mjs?v=83'

const seen=new Set()
let showing
function card(id,i,showStars=false){
 const c=cards[id]
 const value=showStars?`<span class="tourStars">${c.stars}${star}</span>`:''
 return `<div class="tourCard" style="--i:${i}"><img class="tourArt" alt="" draggable="false" src="${dreamArt(id)}"><b>${c.name.replace(' Des','')}</b>${value}</div>`
}
function hand(){
 return '<div class="tourFan">'+[4,6,8].map((id,i)=>card(id,i)).join('')+'</div>'
}
function team(ids=[],showStars=false){
 return '<div class="tourTeam">'+Array.from({length:6},(_,i)=>
  '<div class="tourSlot">'+(ids[i]==null?'':card(ids[i],i,showStars))+'</div>').join('')+'</div>'
}
// Move the actual middle card, keeping the team and labels in place.
function playFromHand(setup){
 const fan=setup.querySelector('.tourFan')
 const played=fan.children[1],slot=setup.querySelector('.tourSlot')
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return slot.replaceChildren(played)
 setTimeout(()=>{
  if(!setup.isConnected)return
  const cards=[...fan.children],starts=cards.map(c=>c.getBoundingClientRect())
  const outgoing=slot.firstElementChild
  if(outgoing)outgoing.animate([{opacity:1},{opacity:0,translate:'0 -30%',rotate:'-8deg'}],{duration:330,fill:'forwards'}).finished.then(()=>outgoing.remove())
  slot.append(played)
  for(const [i,card] of cards.entries()){
   const a=starts[i],b=card.getBoundingClientRect()
   const x=a.left-b.left+(a.width-b.width)/2,y=a.top-b.top+(a.height-b.height)/2
   if(card===played){
    card.animate([
     {transform:'translate('+x+'px,'+y+'px) scale('+(a.width/b.width)+')'},
     {transform:'translate('+x*.63+'px,'+(y*.63-b.height*.26)+'px) rotate(7deg) scale(1.22)',offset:.42},
     {transform:'scale(1.04)',offset:.85},
     {transform:'none'}
    ],{duration:650,easing:'cubic-bezier(.35,0,.22,1)'})
   }else card.animate([{translate:x+'px 0'},{translate:'none'}],{delay:125,duration:320,fill:'backwards',easing:'ease-out'})
  }
 },1050)
}
// Use the results screen's scoring and edge directions at both endpoints.
const example=[4,1,2,10,8,13]
function scoreSwap(stage){
 const grid=stage.querySelector('.tourTeam'),total=stage.querySelector('.tourTotal')
 const slots=example.map(id=>cards[id])
 grid.classList.add('finalTeam')
 function score(){
  const steps=countSteps(slots)
  grid.querySelectorAll('.scoreEdge').forEach(el=>el.remove())
  grid.insertAdjacentHTML('beforeend',scoreEdges(steps,slots))
  grid.querySelectorAll('.tourStars').forEach((el,i)=>el.firstChild.data=steps[i].points)
  return steps.reduce((sum,step)=>sum+step.points,0)+' ★'
 }
 const start=score()
 total.textContent=start
 function settle(){
  grid.classList.remove('tourMoving')
  const a=grid.children[1],b=grid.children[4]
  a.append(b.firstChild)
  b.append(a.firstChild)
  ;[slots[1],slots[4]]=[slots[4],slots[1]]
  total.textContent=start+' → '+score()
  grid.classList.add('tourScored')
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return settle()
 grid.classList.add('tourMoving')
 grid.children[1].firstChild.addEventListener('animationend',settle,{once:true})
}
const gameScenes=[
 ['Build the optimal team','Arrange six Des cards to score the most ★ points.',
  ()=>team([4,8,6,13,1,2],true)],
 ['Fill six spots','Start with 3 cards. Each turn, draw 1 card, or 2 if your hand is empty. Then play 1 Des.',
  ()=>`<div class="tourSetup"><div>${hand()}<span>Your hand</span></div><div>${team()}<span>Your team</span></div></div>`],
 ['Every Des has a power','Powers activate when the card is played.',
  ()=>'<div class="tourPowers">'+[2,3].map(id=>'<div class="tourPower">'+dreamFace(cards[id])+'</div>').join('')+'</div>'],
 ['Watch out for attacks','Starting in round 3, some cards can attack. Some attacks can be blocked.',
  ()=>'<div class="tourDuo">'+card(10,0)+card(5,1)+'</div>'],
 ['Final Optimization','At six, swap two teammates or play a replacement with its power. Once all teams are full, make one last move without play powers.',
  ()=>team(example,true)],
 ['Make every star count.','Find the best way to position your team for maximum score. May the best Des win!',
  ()=>'<div class="tourFinish">'+team(example,true)+'<div class="tourTotal"></div></div>']
]
const puzzleScenes=[
 ['Find the best move','One move gives the highest score. Only scoring bonuses count. Recommended for experienced players.',()=>team(example,true)],
 ['Swap two teammates','Drag one teammate onto another. Here, putting Pickle beside Ref doubles his score.',
  ()=>'<div class="tourFinish">'+team(example,true)+'<div class="tourTotal"></div></div>'],
 ['Replace or keep','Drag a card from your hand onto a teammate. If the team is already at its best, choose Keep my team.',
  ()=>`<div class="tourSetup"><div>${hand()}<span>Hand</span></div><div>${team([5,1,2,10,17,13])}<span>Team</span></div></div>`]
]
export function teach({firstOnly=false,puzzles=false}={}){
 if(showing)return showing
 const scenes=puzzles?puzzleScenes:gameScenes
 const key=puzzles?'des.puzzles.tour.v1':'des.tour.v1'
 try{if(localStorage.getItem(key)==='done')seen.add(key)}catch{}
 if(firstOnly&&seen.has(key))return Promise.resolve()
 showing=new Promise(resolve=>{
  const dlg=document.createElement('dialog')
  dlg.className='desTour'
  dlg.setAttribute('aria-labelledby','tourTitle')
  dlg.setAttribute('aria-describedby','tourText')
  const close=firstOnly?'<button class="tourSkip">Skip</button>':
   '<button class="tourClose" aria-label="Close How to play"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-width="2"><path d="M6 6l12 12M6 18 18 6"/></svg></button>'
  dlg.innerHTML=`<div class="tourTop"><span class="tourCount"></span>${close}</div>
   <div class="tourStage" aria-hidden="true"></div>
   <section class="tourCopy" aria-live="polite" aria-atomic="true"><h2 id="tourTitle"></h2><p id="tourText"></p></section>
   <div class="tourControls"><button class="tourBack" aria-label="Previous step">←</button><button class="tourNext" autofocus></button></div>`
  const el=sel=>dlg.querySelector(sel)
  let step=0,x,y
  function draw(i){
   step=i
   dlg.dataset.step=i+1
   const [title,body,render]=scenes[i]
   el('.tourCount').innerHTML=puzzles?'<span>Puzzles</span> '+(i+1)+' / '+scenes.length:'<span>How to play</span>'
   el('.tourStage').innerHTML=render()
   // Keep the navy backdrop opaque. Fading the stage exposes the cream dialog.
   if(puzzles&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    for(const node of dlg.querySelectorAll('.tourStage > *,.tourCopy'))node.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'none'}],{duration:240,easing:'ease-out'})
   const setup=el('.tourSetup'),finish=el('.tourFinish')
   if(setup)playFromHand(setup)
   if(finish)scoreSwap(finish)
   el('#tourTitle').textContent=title
   el('#tourText').textContent=body
   el('.tourNext').textContent=i===scenes.length-1?(firstOnly?'Let’s play':'Got it'):'Next  →'
   el('.tourBack').hidden=!i
   if(firstOnly)el('.tourSkip').hidden=i===scenes.length-1
   if(dlg.open&&document.activeElement?.hidden)el('.tourNext').focus()
  }
  const prev=()=>step>0&&draw(step-1)
  const next=()=>step===scenes.length-1?dlg.close():draw(step+1)
  el('.tourNext').onclick=next
  el('.tourBack').onclick=prev
  el('.tourTop button').onclick=()=>dlg.close()
  dlg.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.key==='ArrowRight')next()
   if(e.key==='ArrowLeft')prev()
  })
  dlg.addEventListener('touchstart',e=>{
   x=e.touches[0].clientX;y=e.touches[0].clientY
  },{passive:true})
  dlg.addEventListener('touchend',e=>{
   const t=e.changedTouches[0],dx=t.clientX-x
   if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(t.clientY-y)*1.5)dx<0?next():prev()
  },{passive:true})
  dlg.onclose=()=>{
   seen.add(key)
   try{localStorage.setItem(key,'done')}catch{}
   dlg.remove()
   showing=null
   resolve()
  }
  draw(0)
  document.body.append(dlg)
  dlg.showModal()
 })
 return showing
}
