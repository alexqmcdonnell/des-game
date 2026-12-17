import {cardSounds} from './sound.mjs?v=23'
let context,sounds
import {cards} from './lineup-cards.mjs?v=23.4'
import {dreamFace} from './dream-face.mjs?v=23.4'
const byId=id=>document.getElementById(id)
const deck=byId('deck'),reader=byId('reader')
let current=0
const slug=c=>c.name.slice(0,-4).toLowerCase()
function linkCard(card){
 const url=new URL(location.href)
 if(card)url.searchParams.set('card',slug(card))
 else url.searchParams.delete('card')
 if(url.href!==location.href)history.replaceState(null,'',url)
}
function show(i){
 sounds?.stop()
 current=(i+cards.length)%cards.length
 const c=cards[current]
 byId('detail').innerHTML=dreamFace(c)
 byId('copies').textContent=c.count+(c.count===1?' copy':' copies')+' in the deck'
 reader.setAttribute('aria-label',c.name+' · '+c.condition)
 if(!reader.open)reader.showModal()
 linkCard(c)
}
for(const c of cards){
 const b=document.createElement('button')
 b.className='playing'
 b.setAttribute('aria-label',c.name+', '+c.stars+' stars. '+c.power+'. '+c.condition)
 b.title=c.name
 b.innerHTML=dreamFace(c)
 b.onclick=()=>show(c.id)
 deck.append(b)
}
deck.insertAdjacentHTML('beforeend','<div class="back" aria-label="Card back"></div>')
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{
 for(const x of document.querySelectorAll('[data-mode]'))x.setAttribute('aria-pressed',String(b===x))
 deck.className=b.dataset.mode
}
byId('close').onclick=()=>reader.close()
byId('prev').onclick=()=>show(current-1)
byId('next').onclick=()=>show(current+1)
reader.onclick=e=>{if(e.target===reader)reader.close()}
reader.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1))}
}

byId('listen').onclick=()=>{
 if(!context){
  context=new AudioContext()
  const bus=context.createGain()
  bus.gain.value=.62
  bus.connect(context.destination)
  sounds=cardSounds(context,bus)
 }
 context.resume()
 sounds.play(current)
}
reader.onclose=()=>{sounds?.stop();linkCard(null)}
const requested=new URLSearchParams(location.search).get('card')
const selected=cards.find(c=>slug(c)===requested)
if(selected)show(selected.id)
