import {cardSounds} from './sound.mjs?v=31.4'
let context,sounds
import {cards} from './lineup-cards.mjs?v=31.4'
import {dreamFace,sword} from './dream-face.mjs?v=31.4'
const byId=id=>document.getElementById(id)
const deck=byId('deck'),reader=byId('reader')
const toggle=byId('attacks')
const attacks=cards.filter(c=>c.attack)
let visible=cards,current=0
toggle.querySelector('span').innerHTML=sword
// The self-contained gallery can be opened from an arbitrary local folder.
if(window.artURL)for(const a of document.querySelectorAll('header a')){
 a.href=new URL(a.getAttribute('href'),'https://alexqmcdonnell.github.io/des-game/')
}
const slug=c=>c.name.slice(0,-4).toLowerCase()
function linkCard(card){
 const url=new URL(location.href)
 if(card)url.searchParams.set('card',slug(card))
 else url.searchParams.delete('card')
 if(url.href!==location.href)history.replaceState(null,'',url)
}
function show(i){
 sounds?.stop()
 current=i
 const c=cards[current]
 byId('detail').innerHTML=dreamFace(c)
 byId('copies').textContent=(visible.indexOf(c)+1)+' / '+visible.length+'  ·  '+c.count+(c.count===1?' copy':' copies')+' in the deck'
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
toggle.onclick=()=>{
 const filtering=visible===cards
 visible=filtering?attacks:cards
 toggle.setAttribute('aria-pressed',String(filtering))
 for(const c of cards)deck.children[c.id].hidden=filtering&&!c.attack
 deck.querySelector('.back').hidden=filtering
 deck.setAttribute('aria-label',filtering?'Attack cards':'Full deck')
 byId('total').textContent=visible.length+' Deses · '+visible.reduce((n,c)=>n+c.count,0)+' cards'
}
function step(delta){
 const i=(visible.indexOf(cards[current])+delta+visible.length)%visible.length
 show(visible[i].id)
}
byId('close').onclick=()=>reader.close()
byId('prev').onclick=()=>step(-1)
byId('next').onclick=()=>step(1)
reader.onclick=e=>{if(e.target===reader)reader.close()}
reader.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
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
