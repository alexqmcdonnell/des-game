import {dreamFace,ruleHTML} from './dream-face.mjs?v=32'
import {baseId,getCard,isProtected,slots} from './lineup-cards.mjs?v=32.2'
import {icon} from './icons.mjs?v=32'

// The inspector takes only the public team rows, not the game or its history.
// Keep option indices in the original order, including when browsing across seats.
export function openRival({index,rows,who,approach,question,guards,modal,open,onPick}){
 if(!Number.isInteger(index)||index<1||index>=rows.length)return
 const target=question?.type==='target',rival=question?.type==='rival'
 const action=target||rival?getCard(question.c):null
 const legal=s=>target||rival
  ?question.options.findIndex(o=>o.target===index&&(rival||o.slot===s)):-1
 const locked=s=>guards&&(!target||action?.attack)&&isProtected(rows[index],s)
 const arrows=rows.length>2
 const nav=(n,label)=>arrows?`<button type="button" data-rv-step="${n}" aria-label="${label} rival">
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${n>0?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}"/></svg></button>`:''
 open(who(index)+'’s team',`<div class="rivalView${target||rival?' rvChoosing':''}">
  <div class="rvBar">${nav(-1,'Previous')}<div aria-live="polite"></div>${nav(1,'Next')}</div>
  <div class="rvLayout">
   <div class="rvBoard"></div>
   <div class="rvReader">
    <div class="rvDetail" aria-live="polite" aria-atomic="true"></div>
    <button type="button" class="rvChoice" hidden></button>
   </div>
  </div>
 </div>`,'info')
 const panel=modal.querySelector('.rivalView'),title=modal.querySelector('h2')
 panel.querySelector('.rvBar div').append(title)
 const board=panel.querySelector('.rvBoard'),detail=panel.querySelector('.rvDetail'),choice=panel.querySelector('.rvChoice')
 let selected
 function inspect(slot){
  selected=slot
  for(const btn of board.querySelectorAll('[data-rv-slot]'))
   btn.setAttribute('aria-pressed',String(+btn.dataset.rvSlot===slot))
  const c=getCard(rows[index][slot])
  const allowed=legal(slot)>=0
  const notes=[]
  if(c?.height>1)notes.push(c.height+' Chefs stacked')
  if(c&&locked(slot))notes.push(icon(5)+'Protected by Defender')
  if(action&&!allowed&&!(target&&locked(slot)))notes.push('Unavailable for '+action.power)
  const hint=action&&allowed?'Choosing '+(target?'a card':'a rival')+' for '+action.power+'.':'Select a card to read its power.'
  detail.innerHTML=(c?`<h3>${c.name}</h3>
   <b style="color:${c.color}">${icon(baseId(c.id))}${c.power}</b>
   <p>${ruleHTML(c)}</p>`:'<h3>No teammates yet</h3>')+
   notes.map(t=>'<span class="rvNote">'+t+'</span>').join('')+
   (c||allowed?'<small class="rvHint">'+hint+(c?' Stars show printed values.':'')+'</small>':'')
  choice.hidden=!allowed
  choice.textContent=allowed?'Choose '+(target?c.name:who(index)):''
 }
 function render(){
  title.textContent=who(index)+'’s team'
  if(approach?.(index)){
   const note=document.createElement('small')
   note.className='rvApproach'
   note.textContent=approach(index)
   title.append(note)
  }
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
 // All listeners are scoped to the panel, which the next dialog replaces.
 panel.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||!modal.open||!panel.isConnected)return
  if(b.dataset.rvStep)step(+b.dataset.rvStep)
  if(b.dataset.rvSlot)inspect(+b.dataset.rvSlot)
  if(b===choice){
   const k=legal(selected)
   if(k>=0)onPick(k)
  }
 }
 panel.onkeydown=e=>{
  if(arrows&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault()
   const n=e.key==='ArrowRight'?1:-1
   step(n)
   panel.querySelector('[data-rv-step="'+n+'"]').focus({preventScroll:true})
  }
 }
 render()
 panel.querySelector('[data-rv-step="1"],[aria-pressed="true"]')?.focus({preventScroll:true})
}
