import {cards} from './lineup-cards.mjs'
import {dreamArt} from './dream-face.mjs'

const newcomers=[
 [20,'You know how Dad always finds the best parking spot? It’s the top right. Park him there for <strong>+3★</strong>. If someone’s already there you can still play him anywhere and swap him in later.'],
 [21,'Put Engineer in the middle of a row that reads <strong>1★ → 2★ → 3★</strong> from left to right and he gets <strong>+4★</strong>. Use the stars on the cards before any bonuses.'],
 [22,'Challenge a rival to sing with you. You each choose in secret. Choose Harmony together for a free move each, challenger first. Go Solo alone and you steal a teammate. If you both go Solo you each discard a teammate from the other team.'],
 [23,'There’s only one Gamemaster. Pick <strong>any card left in the deck</strong> and show everyone. Play it right away with its power or save it for later. He protects himself from attacks, though Investor can still get him.']
]
const tweaks=[
 [16,'The player who gives you a card draws 1 to replace it. We wanted the gift to help you without leaving them short on choices.'],
 [11,'Draw 1 after replacing a rival’s card. You can break up a combo and still have options next turn.'],
 [19,'You may mow once per turn for free. Now you draw 1 after each mow so you can build a stack without emptying your hand.'],
 [9,'Meals now score the stars on every card eaten. A stack of 3 Chefs is worth 6★. That makes giving up a good teammate a tougher call. As before, no eating on a full team and moving costs you the meal.'],
 [14,'One ship, one Captain. Each team can have just 1, even after a trade or during Final Optimization.'],
 [0,'We fixed a missed power. Play the card you recover right away and its power works just as if you’d played it from your hand.']
]
const portrait=id=>`<img alt="" src="${dreamArt(id,true)}" decoding="async">`
const feature=([id,copy])=>`<section class="newDes">
 <div class="newPortrait">${portrait(id)}<b>${cards[id].stars}★</b></div>
 <div><h3>${cards[id].name}</h3><h4>${cards[id].power}</h4><p>${copy}</p></div></section>`
const change=([id,copy])=>`<section class="oldDes">${portrait(id)}<div><h3>${cards[id].name}</h3><p>${copy}</p></div></section>`

export function openUpdates(){
 const sheet=document.createElement('dialog')
 sheet.className='releaseNotes'
 sheet.setAttribute('aria-labelledby','updatesTitle')
 sheet.innerHTML=`<div class="notesBar"><h2 id="updatesTitle">Updates</h2>
 <button autofocus aria-label="Close updates"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
 <article tabindex="0" aria-label="A note from the dev team">
 <div class="notesIntro">
 <h3>Four more Deses</h3>
 <p>Hey everyone! Thanks for all the games and the feedback. We’ve added four new cards inspired by Dad, from his knack for finding parking to his favourite movie. And this time the game master gets to play too.</p>
 <a href="/expansion-trailer.mp4" target="_blank" rel="noopener"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path fill="currentColor" d="M3 1v14l11-7z"/></svg>Watch the trailer</a>
 </div>
 <div class="notesCast">${newcomers.map(feature).join('')}</div>
 <div class="notesLetter"><h3>A few familiar faces</h3>
 <p>We heard how it felt to start a turn with only one card to play. Three small changes should give you more choices.</p>
 ${tweaks.slice(0,3).map(change).join('')}
 <h3>Scoring and powers</h3>
 ${tweaks.slice(3).map(change).join('')}
 <h3>One last thing</h3>
 <p>If you knock out a big scorer and Ruby says she’ll remember it, she might. Our AI rivals now plan ahead, call out strong teams and sometimes hold a grudge.</p>
 <p>Let us know what you think after a few games. We’re especially curious who you trust in a Riff Off.</p>
 <strong>— The Des of All Trades dev team</strong>
 </div></article>`
 document.body.append(sheet)
 const button=sheet.querySelector('button')
 const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
 function close(){
  if(!motion)return sheet.close()
  if(sheet.dataset.closing)return
  sheet.dataset.closing='true'
  sheet.animate([{opacity:1},{opacity:0,transform:'translateY(18px)'}],{duration:145,easing:'ease-in',fill:'forwards'}).onfinish=()=>sheet.close()
 }
 button.onclick=close
 sheet.oncancel=e=>{e.preventDefault();close()}
 sheet.onclose=()=>sheet.remove()
 sheet.onclick=e=>{if(e.target===sheet)close()}
 sheet.showModal()
 if(motion){
  sheet.animate([{opacity:0,transform:'translateY(42px)'},{opacity:1,transform:'none'}],{duration:310,easing:'cubic-bezier(.17,.85,.27,1)'})
  sheet.querySelectorAll('.newPortrait').forEach((el,i)=>el.animate([{opacity:0,transform:'translateX(-16px) rotate(-7deg)'},{opacity:1,transform:'none'}],{delay:110+i*65,duration:310,fill:'backwards',easing:'ease-out'}))
 }
 return sheet
}
