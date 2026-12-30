import {cards} from './lineup-cards.mjs'
import {dreamArt} from './dream-face.mjs'

const newcomers=[
 [20,'$6 all day, right downtown? He knows exactly where to find it. <strong>+3★</strong> in the top right corner.'],
 [21,'Always looking for a more efficient layout. <strong>+4★</strong> if the cards in his row are exactly <strong>1★&nbsp;→&nbsp;2★&nbsp;→&nbsp;3★</strong> from left to right.'],
 [22,'A simple competition inspired by Des’ actual favourite movie. Will you team up with a Harmony or betray your partner with a Solo?'],
 [23,'See everything, fear nothing. Choose any card from the deck. Protects himself from attacks.']
]
const draws=[
 [16,'After you give a card to another player because of Santa Des.'],
 [11,'After you complete a Bartender attack.'],
 [19,'After you mow the lawn.']
]
const scoring=[
 [9,'Dining Des now scores the total ★ value of the cards he eats instead of a flat 1★ per card. This can create a high-scoring slot quickly, but be careful! You may fall behind in team development.'],
 [14,'Captain Des is now limited to one per team at any time.']
]
const portrait=id=>`<img alt="" src="${dreamArt(id,true)}" decoding="async">`
const feature=([id,copy])=>`<section class="newDes">
 <div class="newPortrait">${portrait(id)}<b>${cards[id].stars}★</b></div>
 <div><h3>${cards[id].name}</h3><h4>${cards[id].power}</h4><p>${copy}</p></div></section>`
const change=([id,copy])=>`<section class="oldDes">${portrait(id)}<p>${copy}</p></section>`

export function openUpdates(){
 const sheet=document.createElement('dialog')
 sheet.className='releaseNotes'
 sheet.setAttribute('aria-labelledby','updatesTitle')
 sheet.innerHTML=`<div class="notesBar"><h2 id="updatesTitle">Updates</h2>
 <button autofocus aria-label="Close updates"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
 <article tabindex="0" aria-label="A note from the dev team">
 <div class="notesIntro">
 <span class="notesEyebrow">Introducing</span>
 <h3>New Year Expansion</h3>
 <p>Four new Deses have entered the game.</p>
 <video controls playsinline preload="none" poster="/expansion-poster.jpg?v=ny40c" aria-label="New Year Expansion trailer" src="/expansion-trailer.mp4?v=ny40c"></video>
 </div>
 <div class="notesCast">${newcomers.map(feature).join('')}</div>
 <div class="notesLetter"><h3>More cards in hand</h3>
 <p>We’re tweaking a few rules to keep your hand from getting too small. You’ll now draw a card in these situations:</p>
 ${draws.map(change).join('')}
 <h3>Scoring tweaks</h3>
 ${scoring.map(change).join('')}
 <h3>Smarter AI &amp; table talk</h3>
 <p>AI rivals plan ahead for combos and each has a different play style. They’ll call out a dangerous team, try to talk you into a Harmony and sometimes hold a grudge if you wreck their plans.</p>
 <h3>Who’s online?</h3>
 <p>Tap the online count on the main menu or in your lobby to see who’s around. You can invite someone to play, join their lobby or spectate a game in progress.</p>
 <p>Playing against AI when an invite comes in? Choose <strong>Join now</strong> or <strong>After this game</strong>.</p>
 <h3>Leaderboard</h3>
 <p>Can you beat Des’s 32★ team? Open the Leaderboard from the main menu to see the top 5 teams of all time. Tap a card to see how it scored. New entries also show when the game was played and who it was against.</p>
 <strong>— The Des of All Trades dev team</strong>
 </div></article>`
 document.body.append(sheet)
 const button=sheet.querySelector('button')
 const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches
 const video=sheet.querySelector('video')
 sheet.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load()})
 function close(){
  video.pause()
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
