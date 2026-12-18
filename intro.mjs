import {cards as lineup} from './lineup-cards.mjs?v=54'
import {dreamArt} from './dream-face.mjs?v=54'
import {teach} from './teach.mjs?v=54'
export const guides = {
  lineup: ['Des of All Trades', 6, 'Build the ultimate team of Deses. Highest score wins.',
    ['Deal 3 cards to each hand', 'Draw 1 at the start of your turn. Skip this draw only with a full team and 2+ cards in hand. Play one Des and use his power. Keep extras.'],
    ['Build two rows of three', 'Fill an empty spot or add one Chef to a stack. Once full, you can also replace or pass. Gifts and moves never trigger play powers.'],
    ['Final swap', 'When a turn ends with every team full, swap two teammates, replace one from hand, stack a Chef or keep your team. Only scoring abilities count.']],
}

// Two identical runs per row give the background a seamless loop.
export function artWall(){
 const wall=document.createElement('div')
 wall.className='artWall'
 wall.setAttribute('aria-hidden','true')
 const run=lineup.map(c=>dreamArt(c.id))
 for(let row=0;row<5;row++){
  const strip=document.createElement('div')
  const images=run.map((_,i)=>`<img src="${run[(i+row*7)%run.length]}" alt="" fetchpriority="low" decoding="async">`).join('')
  strip.innerHTML=images+images
  wall.append(strip)
 }
 return wall
}

export function menuCover(extra=''){
 const url=window.artURL?.('packaging/posters/headliner.webp')??'dream/web/cover.webp?v=39'
 return `<div class="lid ${extra}">
  <img class="ambience" alt="" src="${url}">
  <img class="cast" fetchpriority="high" alt="" src="${url}">
  <h2 id="quickStartTitle">${document.querySelector('header .wordmark').outerHTML}</h2>
 </div>`
}
const glyph=paths=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>'
const friends=glyph('<circle cx="9" cy="8" r="4"/><path d="M2 20v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 5a3.4 3.4 0 0 1 0 6.6M18 14q4 1 4 6"/>')
const cpu=glyph('<rect x="3" y="7" width="18" height="13" rx="4"/><path d="M12 3v4M8 12v2m8-2v2M9 17h6"/>')
const arrow=glyph('<path d="M4 12h15m-6-6 6 6-6 6"/>')
const settings=glyph('<path d="M4 7h6m4 0h6M4 17h10m4 0h2"/><circle cx="12" cy="7" r="2"/><circle cx="16" cy="17" r="2"/>')
export function intro(id,done,cards,dreamFace,six=false,players=null,resumeRound=null,mixed=false){
 const dlg=document.createElement('dialog')
 dlg.className='quickStart dreamWelcome'
 dlg.setAttribute('aria-labelledby','quickStartTitle')
 const seats=[2,3,4,5,6]
 const together=players&&!window.artURL
 let resumeOnline=''
 if(together)try{
  const code=localStorage.getItem('des.online.last')
  if(/^[A-Z2-9]{10}$/.test(code)&&localStorage.getItem('des.online.seat.'+code))
   resumeOnline='<a class="resumeTable onlineReturn" href="online.html#'+code+'">Return to game <small>Play vs friends</small></a>'
 }catch{}
 dlg.innerHTML=`
 ${menuCover()}
 <section class="teach">
  <div class="purpose"><p>Des is a man of many talents. But what is the optimal combination of his skills?</p></div>
  ${resumeOnline}
  ${resumeRound?'<button class="resumeTable" autofocus>Resume round '+resumeRound+'<small>'+players+' players</small></button>':''}
  <div class="playModes">
   ${together?'<a href="online.html" class="withFriends">'+friends+'Play vs friends'+arrow+'</a>':''}
   <button class="qsStart" ${resumeRound?'':'autofocus'}>${cpu}${players?'Play vs AI':'Back to the game'}${arrow}</button>
  </div>
  <div class="learnRow">
   <button type="button" class="qsTeach" aria-haspopup="dialog">
    ${glyph('<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z"/>')} How to play
   </button>
   ${players?'<button type="button" id="configureAI" aria-haspopup="dialog">'+settings+'<span></span></button>':''}
  </div>
  <nav aria-label="Explore the game"><a href="cards.html" >Cards</a><a href="boxes.html" >3D boxes</a><a href="guide.html" >Instruction booklet</a></nav>
  ${players?`<dialog class="aiOptions" aria-labelledby="aiLabel">
    <button class="aiBack" type="button">← Back</button><h3 id="aiLabel">Play vs AI</h3>
    <fieldset class="tableSize"><legend>Players, including you</legend><div>${seats.map(n=>'<label><input type="radio" name="size" value="'+n+'" '+(n===players?'checked':'')+'><span>'+n+'</span></label>').join('')}</div></fieldset>
    <label class="mixRivals"><input type="checkbox" name="mixed" role="switch" ${mixed?'checked':''}> Mix rival strategies</label>
    <button type="button" class="aiDone">Done</button>
  </dialog>`:''}
 </section>`
 if(players){
  const options=dlg.querySelector('.aiOptions'),config=dlg.querySelector('#configureAI')
  const describe=()=>{const n=options.querySelector(':checked').value
   config.querySelector('span').textContent='AI · '+n+' players'
   config.setAttribute('aria-label','AI settings, '+n+' players')
  }
  describe()
  let initial
  config.onclick=()=>{
   initial=[...options.querySelectorAll('input')].map(el=>el.checked)
   options.showModal()
  }
  options.querySelector('.aiBack').onclick=()=>options.close('cancel')
  options.oncancel=()=>{options.returnValue='cancel'}
  options.querySelector('.aiDone').onclick=()=>options.close('save')
  options.onclose=()=>{
   if(options.returnValue==='cancel')options.querySelectorAll('input').forEach((el,i)=>el.checked=initial[i])
   describe()
  }
 }
 if(window.artURL)dlg.querySelector('nav').remove()
 dlg.addEventListener('close',()=>{
  const count=Number(dlg.querySelector('[name=size]:checked')?.value)
  wall.remove()
  dlg.remove()
  done(count,Boolean(resumeRound)&&dlg.returnValue!=='new',!!dlg.querySelector('[name=mixed]:checked'))
 },{once:true})
 dlg.querySelector('.qsTeach').onclick=()=>teach()
 dlg.querySelector('.qsStart').onclick=async()=>{
  if(players)await teach({firstOnly:true})
  if(dlg.open)dlg.close('new')
 }
 const back=dlg.querySelector('button.resumeTable')
 if(back)back.onclick=()=>dlg.close('resume')
 const wall=artWall()
 document.body.append(wall,dlg)
 if(matchMedia('(max-height:700px)').matches){
  dlg.querySelector('[autofocus]')?.removeAttribute('autofocus')
  const heading=dlg.querySelector('h2')
  heading.tabIndex=-1
  heading.autofocus=true
 }
 dlg.showModal()
 dlg.scrollTop=0
}
