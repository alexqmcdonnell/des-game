import {dreamFace} from './dream-face.mjs'
export function pickFromDeck(question, submit){
 if(document.querySelector('#deckPicker'))return
 const panel=document.createElement('dialog')
 panel.id='deckPicker'
 panel.setAttribute('aria-label','Bend the Rules')
 panel.innerHTML='<div class="deckTitle"><h2>Bend the Rules</h2><button aria-label="Close">×</button></div><p>Choose any card to add to your hand.</p><section></section><footer></footer>'
 document.body.append(panel)
 const list=panel.querySelector('section'), hint=panel.querySelector('p'),foot=panel.querySelector('footer')
 panel.querySelector('button').onclick=()=>panel.close()
 panel.onclose=()=>panel.remove()
 panel.onclick=e=>e.stopPropagation()
 let scroll=0
 const choices=question.options.map(({card},index)=>({card,index})).sort((a,b)=>a.card.name.localeCompare(b.card.name))
 function browse(back){
  hint.textContent='Choose any card to add to your hand.'
  foot.replaceChildren()
  list.className='choices'
  list.replaceChildren(...choices.map(({card,index})=>{
   const b=document.createElement('button')
   b.className='pickCard'
   b.setAttribute('aria-label',card.name)
   b.innerHTML=dreamFace(card)
   b.onclick=()=>{
    scroll=list.scrollTop
    hint.textContent='Only you will see this card.'
    list.className='chosen'
    list.innerHTML='<div class="pickCard">'+dreamFace(card,card.stars,true)+'</div>'
    foot.innerHTML='<button>Back</button><button class="ui-primary">Take card</button>'
    foot.firstChild.onclick=()=>browse(index)
    foot.lastChild.onclick=()=>{panel.close();submit(index)}
    foot.firstChild.focus()
   }
   return b
  }))
  if(back!=null){list.scrollTop=scroll;list.children[choices.findIndex(c=>c.index===back)].focus({preventScroll:true})}
 }
 browse()
 panel.showModal()
}
