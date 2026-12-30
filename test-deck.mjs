import {dreamFace} from './dream-face.mjs'
export function pickFromDeck(question, submit, cards, reveal){
 if(document.querySelector('#deckPicker'))return
 const panel=document.createElement('dialog')
 panel.id='deckPicker'
 panel.setAttribute('aria-label','Bend the Rules')
 panel.innerHTML='<div class="deckTitle"><h2>Bend the Rules</h2><button aria-label="Close">×</button></div><p>Choose 1 card for your hand.</p><section></section><footer></footer>'
 document.body.append(panel)
 const list=panel.querySelector('section'), hint=panel.querySelector('p'),foot=panel.querySelector('footer')
 panel.querySelector('button').onclick=()=>panel.close()
 panel.onclose=()=>panel.remove()
 panel.onclick=e=>e.stopPropagation()
 let scroll=0
 const choices=question.options.map(({card},index)=>({card,index})).sort((a,b)=>a.card.name.localeCompare(b.card.name))
 const unavailable=cards.filter(c=>!choices.some(o=>o.card.id===c.id)).sort((a,b)=>a.name.localeCompare(b.name))
 function browse(back){
  hint.textContent=question.playNow?'Reveal 1 card to play now or keep.':reveal?'Choose 1 card to reveal and take.':'Choose 1 card for your hand.'
  foot.replaceChildren()
  list.className='choices'
  list.replaceChildren(...choices.map(({card,index})=>{
   const b=document.createElement('button')
   b.style.setProperty('--deal',Math.min(10,choices.findIndex(o=>o.index===index)))
   b.className='pickCard'
   b.setAttribute('aria-label',card.name)
   b.innerHTML=dreamFace(card)
   b.onclick=()=>{
    scroll=list.scrollTop
    hint.textContent=reveal?'Everyone will see your pick.':'Only you will see this card.'
    list.className='chosen'
    list.innerHTML='<div class="pickCard">'+dreamFace(card,card.stars,true)+'</div>'
    foot.innerHTML='<button>Back</button><button class="ui-primary">Take card</button>'
    if(reveal)foot.lastChild.textContent=question.playNow?'Reveal card':'Reveal & take'
    foot.firstChild.onclick=()=>browse(index)
    foot.lastChild.onclick=()=>{panel.close();submit(index)}
    foot.firstChild.focus()
   }
   return b
  }))
  if(unavailable.length){
   const group=document.createElement('div')
   group.className='deckUnavailable'
   group.innerHTML='<h3>Unavailable</h3>'
   for(const card of unavailable){
    const tile=document.createElement('div')
    tile.className='pickCard'
    tile.setAttribute('aria-disabled','true')
    tile.setAttribute('aria-label',card.name)
    tile.innerHTML=dreamFace(card)
    group.append(tile)
   }
   list.append(group)
  }
  list.classList.toggle('dealIn',back==null)
  if(back!=null){list.scrollTop=scroll;list.children[choices.findIndex(c=>c.index===back)].focus({preventScroll:true})}
 }
 browse()
 panel.showModal()
}
