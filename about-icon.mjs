// A sample turn using Dream Team's b14c4a0 cards, artwork and scoring.
import {cards,score,bonuses,tally,slots} from './archive/b14c4a0.mjs'

import {icon} from './archive/icons.mjs'
function face(id){
  const {name,color,stars,power,condition}=cards[id]
  return `<span class="prototype" style="--tone:${color}" data-role="${id}">
    <span class="topline"><b>${stars} ★</b><span>${name.replace(' Des','')}</span></span>
    <span class="glyph">${icon(id)}</span>
    <span class="ability"><b>${power}</b><span>${condition}</span></span>
  </span>`
}

function mount(root){
  const initial=[2,null,4,8,null,6], hand=[15,13,6]
  let pick=null,placed=null
  root.innerHTML=`
    <div class="iconHeading"><b>Your team <output></output></b><button type="button" data-clear>Reset</button></div>
    <div class="iconTeam">${slots.map((s,i)=>`<button type="button" data-place="${i}"></button>`).join('')}</div>
    <div class="iconHint" role="status"></div>
    <div class="iconHand">${hand.map(id=>`<button type="button" data-card="${id}" aria-label="${cards[id].name}, ${cards[id].stars} stars. ${cards[id].condition}">${face(id)}</button>`).join('')}</div>
    <details><summary>See all 17 original cards</summary><div class="originalDeck">${cards.map(c=>'<div>'+face(c.id)+'</div>').join('')}</div></details>`
  const team=root.querySelectorAll('[data-place]'), choices=root.querySelectorAll('[data-card]')
  function render(){
    const ready=pick!==null&&placed===null
    const row=initial.slice()
    if(placed!==null)row[placed]=pick
    const extra=bonuses(row), total=score(row)
    root.querySelector('output').textContent=total+' ★'
    choices.forEach(el=>el.setAttribute('aria-pressed',+el.dataset.card===pick))
    team.forEach((el,i)=>{
      const id=row[i], next=row.slice()
      next[i]=pick
      const delta=score(next)-total, gain=(delta>0?'+':'')+delta+'★'
      el.disabled=!ready
      el.classList.toggle('iconPlaced',placed===i)
      el.setAttribute('aria-label',slots[i]+', '+(id==null?'empty':cards[id].name)+(ready?', '+gain:''))
      el.innerHTML=(id===null?slots[i]:face(id))+
        (extra[i]?`<b class="iconBonus">${cards[id].stars+extra[i]}★</b>`:'')+
        (ready?`<span class="iconGain">${gain}</span>`:'')
    })
    let message='Pick a card from your hand. Can you get to 18★ in one play?'
    if(ready)message=cards[pick].name+' · '+cards[pick].condition+' Choose any slot, even an occupied one.'
    if(placed!==null){
      const {base,boost,addition}=tally(row)
      message=total===18?'18★! Ref doubles both Jockeys. Each keeps his own neighbor bonus.':
        total===17?'17★! Hiker earns +4 between two 3★ cards. Jockey also gains a neighbor.':
        total+'★ = '+base+' printed + '+boost+' from Ref + '+addition+' from neighbors.'
    }
    root.querySelector('.iconHint').textContent=message
  }
  root.addEventListener('click',e=>{
    const el=e.target.closest('button')
    if(!el)return
    if(el.hasAttribute('data-clear'))pick=placed=null
    if(el.hasAttribute('data-card')){
      pick=+el.dataset.card
      placed=null
    }
    if(el.hasAttribute('data-place'))placed=+el.dataset.place
    render()
    if(el.hasAttribute('data-card'))team[0].focus({preventScroll:true})
    if(el.hasAttribute('data-place'))root.querySelector('[data-clear]').focus({preventScroll:true})
  })
  render()
}
const root=document.querySelector('#iconEra')
if(root)mount(root)
