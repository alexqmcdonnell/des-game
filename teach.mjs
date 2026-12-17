import {dreamArt} from './dream-face.mjs?v=35'
import {cards} from './lineup-cards.mjs?v=32'

const key='des.tour.v1'
let seen=false,showing
function card(id,i){
 const c=cards[id]
 return `<div class="tourCard" style="--i:${i}"><img class="tourArt" alt="" draggable="false" src="${dreamArt(id)}"><b>${c.name.replace(' Des','')}</b></div>`
}
function team(final){
 return '<div class="tourTeam">'+[4,final?1:8,6,13,final?8:0,2].map((id,i)=>
  '<div class="tourSlot">'+(final||i<3?card(id,i):'')+'</div>').join('')+'</div>'
}
const scenes=[
 ['Build the best team','Arrange six Deses to score the most ★ points.',
  ()=>'<div class="tourFan">'+[4,1,8].map(card).join('')+'</div>'],
 ['Fill six spots','Start with 3 cards. Each turn, draw 1 and add a Des to your team.',
  ()=>team(false)],
 ['Every Des has a power','Learn as you play. Next to Ref, Pickle scores double. Attacks start in round 2.',
  ()=>'<div class="tourDuo">'+card(4,0)+card(8,1)+'<span class="tourBoost">3 ★ → 6 ★</span></div>'],
 ['Final Optimization','Once every team has six, swap two Deses, replace one from your hand or pass. Then score!',
  ()=>team(true)]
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
