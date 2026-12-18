import {dreamArt} from './dream-face.mjs?v=42'
import {cards} from './lineup-cards.mjs?v=42'

const key='des.tour.v1'
let seen=false,showing
function card(id,i){
 const c=cards[id]
 return `<div class="tourCard" style="--i:${i}"><img class="tourArt" alt="" draggable="false" src="${dreamArt(id)}"><b>${c.name.replace(' Des','')}</b></div>`
}
function hand(){
 return '<div class="tourFan">'+[4,1,8].map(card).join('')+'</div>'
}
function team(ids=[]){
 return '<div class="tourTeam">'+Array.from({length:6},(_,i)=>
  '<div class="tourSlot">'+(ids[i]==null?'':card(ids[i],i))+'</div>').join('')+'</div>'
}
const scenes=[
 ['Build the best team','Arrange six Des cards to score the most ★ points.',
  ()=>team([4,8,6,13,1,2])],
 ['Fill six spots','Start with 3 cards in your hand and an empty team. Each turn, draw 1 card, then play 1 Des.',
  ()=>`<div class="tourSetup"><div>${hand()}<span>Your hand</span></div><div>${team()}<span>Your team</span></div></div>`],
 ['Every Des has a power','Ref doubles Pickle’s points when they share an edge. You can play any card from the start, but attacks only trigger from round 3.',
  ()=>'<div class="tourDuo">'+card(4,0)+card(8,1)+'<span class="tourBoost">3 ★ → 6 ★</span></div>'],
 ['Final Optimization','When all teams are full, swap two teammates, replace one from your hand, stack a Chef or pass. Then score!',
  ()=>team([4,1,6,13,8,2])]
]
export function teach({firstOnly=false}={}){
 if(showing)return showing
 try{seen ||= localStorage.getItem(key)==='done'}catch{}
 if(firstOnly&&seen)return Promise.resolve()
 showing=new Promise(resolve=>{
  const dlg=document.createElement('dialog')
  dlg.className='desTour'
  dlg.setAttribute('aria-labelledby','tourTitle')
  dlg.setAttribute('aria-describedby','tourText')
  dlg.innerHTML=`<div class="tourTop"><span class="tourCount"></span><button class="tourSkip">Skip</button></div>
   <div class="tourStage" aria-hidden="true"></div>
   <section class="tourCopy" aria-live="polite" aria-atomic="true"><h2 id="tourTitle"></h2><p id="tourText"></p></section>
   <div class="tourControls"><button class="tourBack" aria-label="Previous card">←</button><button class="tourNext" autofocus></button></div>`
  const el=sel=>dlg.querySelector(sel)
  let step=0,x,y
  function draw(i){
   step=i
   dlg.dataset.step=i+1
   const [title,body,render]=scenes[i]
   el('.tourCount').innerHTML='<span>How to play</span> '+(i+1)+' / '+scenes.length
   el('.tourStage').innerHTML=render()
   el('#tourTitle').textContent=title
   el('#tourText').textContent=body
   el('.tourNext').textContent=i===scenes.length-1?(firstOnly?'Let’s play':'Got it'):'Next  →'
   el('.tourBack').hidden=!i
   el('.tourSkip').hidden=i===scenes.length-1
   if(dlg.open&&document.activeElement?.hidden)el('.tourNext').focus()
  }
  const prev=()=>step>0&&draw(step-1)
  const next=()=>step===scenes.length-1?dlg.close():draw(step+1)
  el('.tourNext').onclick=next
  el('.tourBack').onclick=prev
  el('.tourSkip').onclick=()=>dlg.close()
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
   seen=true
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
