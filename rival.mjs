import {dreamFace,sword} from './dream-face.mjs?v=83'
import {chefStack,attackableTeam,scoringFor,isProtected,slots} from './lineup-cards.mjs?v=107'
import {icon} from './icons.mjs?v=43'

// The inspector takes only public rows. Neither a lock nor the possibility
// of blocking tells us whether somebody has a Security in their hand.
export function openRival({index,rows,who,question,guards,smallTeamNotice,rules,modal,open,onPick}){
 if(!Number.isInteger(index)||index<1||index>=rows.length)return
 const {getCard}=scoringFor(rules)
 const target=question?.type==='target',rival=question?.type==='rival'
 const action=target||rival?getCard(question.c):null
 const legal=s=>target||rival
  ?question.options.findIndex(o=>o.target===index&&(rival||o.slot===s)):-1
 const locked=s=>guards&&(!target||action?.blockable)&&(rules>=46&&rows[index][s]===23||isProtected(rows[index],s))
 const arrows=rows.length>2
 const nav=(n,label)=>arrows?`<button type="button" data-rv-step="${n}" aria-label="${label} rival">
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${n>0?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}"/></svg></button>`:''
 open(who(index)+'’s team',`<div class="rivalView${action?' rvChoosing':''}">
  <div class="rvBar">${nav(-1,'Previous')}<div aria-live="polite"></div>${nav(1,'Next')}</div>
  <div class="rvLayout">
   <div class="rvBoard" role="group" aria-label="Select a teammate to read the card"></div>
   <div class="rvDetail" aria-live="polite" aria-atomic="true"></div>
  </div>
  <div class="rvReader">
   <div class="rvSummary">
    ${action?`<b class="rvPower">${action.blockable?sword:icon(action.id)}${action.power}</b>`:''}
    <span class="rvHint" id="rvHint" role="status"></span>
   </div>
   <button type="button" class="rvChoice" aria-describedby="rvHint" hidden></button>
  </div>
 </div>`,'info')
 const panel=modal.querySelector('.rivalView'),title=modal.querySelector('h2')
 panel.querySelector('.rvBar div').append(title)
 const board=panel.querySelector('.rvBoard'),detail=panel.querySelector('.rvDetail'),choice=panel.querySelector('.rvChoice')
 const hint=panel.querySelector('.rvHint')
 let selected

 // The existing confirmation flow owns the actual transfer. Describe its
 // destination here so it is clear what the next tap will review.
 function explain(c,allowed){
  if(!action){
   if(!c)return 'No Des in play yet.'
   if(locked(selected)&&c.id===23)return 'Only Investor can target Gamemaster.'
   if(locked(selected))return 'Protected by Security. Due Diligence can still take this Des.'
   if(guards&&c.id===5)return 'Guards adjacent cards. Security himself can be targeted.'
   return 'Tap a Des to inspect. Stars show base values.'
  }
  if(!allowed){
   if(action.attack&&(rival||question.j==null)&&!attackableTeam(rows[index],rules))return smallTeamNotice
   if(target&&c&&locked(selected)&&question.options.some(o=>o.target===index))
    return 'Protected. Choose an outlined Des.'
   return 'Choose a different rival.'
  }
  if(rival){
   if(action.id===7)return 'See their hand and take one card.'
   if(action.id===9)return 'Name a Des. If they lack it, they choose what to give.'
   return c?'Win twice to steal a Des from this team.':'No teammates to steal. Only you can lose a card.'
  }
  const subject=c.height>1?chefStack(c.height):c.name
  if(question.targetFirst)return subject+' → your hand. Then choose a card to give.'
  if(question.trade)return subject+' → your hand. '+getCard(question.gift).name+' → their team.'
  if(action.id===10)return subject+' → discard pile. The spot stays empty.'
  if(action.id===11)return subject+' → discard pile. Replace it from your hand.'
  return subject+' → your hand.'+(action.id===12?' Ignores Security.':'')
 }
 function inspect(slot){
  selected=slot
  for(const btn of board.querySelectorAll('[data-rv-slot]'))
   btn.setAttribute('aria-pressed',String(+btn.dataset.rvSlot===slot))
  const c=getCard(rows[index][slot])
  const allowed=legal(slot)>=0
  panel.classList.toggle('rvEmptyTeam',!c)
  detail.innerHTML=c?`<button type="button" class="rvFace" aria-label="Enlarge ${c.name}" aria-expanded="false">
   ${dreamFace(c)}<span class="rvMagnify"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg></span>
   </button><span class="accessibleLabel"></span>`:''
  if(c)detail.querySelector('.accessibleLabel').textContent=c.name+'. '+c.stars+' printed stars. '+(c.height>1?'Stack of '+c.height+' cards. ':'')+c.power+'. '+c.condition
  hint.textContent=explain(c,allowed)
  if(c&&locked(slot)&&!rival)hint.insertAdjacentHTML('afterbegin',icon(5))
  // A lock disables the commit button, never the ability to read the card.
  // Reserve the button's place so the grid doesn't jump under the pointer.
  choice.hidden=!action
  choice.disabled=!allowed
  if(!allowed){
   choice.textContent=c&&target&&locked(slot)?'Protected':'Unavailable'
   return
  }
  const name=target?(c.height>1?chefStack(c.height):c.name):who(index)
  const verb=target?(question.targetFirst?'Take ':question.trade?'Swap for ':action.id===11?'Replace ':action.id===10?'Discard ':'Take '):
   action.id===7?'Inspect ':action.id===9?'Ask ':'Challenge '
  choice.textContent=verb+name
 }
 function render(){
  title.textContent=who(index)+'’s team'
  modal.setAttribute('aria-label',title.textContent)
  const row=rows[index]
  board.innerHTML=row.map((id,s)=>{
   const c=getCard(id)
   if(!c)return '<span class="rvEmpty" aria-hidden="true"></span>'
   const shield=locked(s),eligible=target&&legal(s)>=0
   const label=[slots[s],c.name,c.stars+' printed '+(c.stars===1?'star':'stars'),c.height>1&&c.height+' stacked',shield&&'protected',eligible&&'available target'].filter(Boolean).join(', ')
   return `<button type="button" class="rvSlot${eligible?' rvLegal':''}" aria-label="${label}" data-rv-slot="${s}">
    ${dreamFace(c)}${shield?'<span class="rvLock">'+icon(5)+'</span>':''}</button>`
  }).join('')
  const first=target?row.findIndex((id,s)=>id!=null&&legal(s)>=0):-1
  inspect(first>=0?first:row.findIndex(id=>id!=null))
 }
 function step(n){
  const count=rows.length-1
  index=1+(index-1+n+count)%count
  render()
 }
 function zoom(){
  const expanded=panel.classList.toggle('rvZoomed')
  const face=detail.querySelector('.rvFace')
  face.setAttribute('aria-expanded',String(expanded))
  face.setAttribute('aria-label',expanded?'Return to team':'Enlarge '+getCard(rows[index][selected]).name)
  face.focus({preventScroll:true})
  modal.scrollTop=0
 }
 // All listeners are scoped to the panel, which the next dialog replaces.
 panel.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||!modal.open||!panel.isConnected)return
  if(b.dataset.rvStep)step(+b.dataset.rvStep)
  if(b.dataset.rvSlot)inspect(+b.dataset.rvSlot)
  if(b.classList.contains('rvFace'))zoom()
  if(b===choice&&!choice.disabled){
   const k=legal(selected)
   if(k>=0)onPick(k)
  }
 }
 panel.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(panel.classList.contains('rvZoomed')){
   if(e.key==='Escape'){e.preventDefault();zoom()}
   return
  }
  if(arrows&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault()
   const n=e.key==='ArrowRight'?1:-1
   step(n)
   panel.querySelector('[data-rv-step="'+n+'"]').focus({preventScroll:true})
  }
 }
 render()
 panel.querySelector('[data-rv-step="1"],[aria-pressed="true"]')?.focus({preventScroll:true})
}
