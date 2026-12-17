import {teach} from './teach.mjs?v=38'
export const guides = {
  lineup: ['Des of All Trades', 6, 'Build the ultimate team of Deses. Highest score wins.',
    ['Deal 3 cards to each hand', 'Draw 1 at the start of your turn. Skip this draw only with a full team and 2+ cards in hand. Play one Des and use his power. Keep extras.'],
    ['Build two rows of three', 'Fill an empty spot or add one Chef to a stack. Once full, you can also replace or pass. Gifts and moves never trigger play powers.'],
    ['Final swap', 'When a turn ends with every team full, swap two teammates, replace one from hand or keep your team. Only scoring abilities count.']],
}

export function intro(id,done,cards,dreamFace,six=false,players=null,resumeRound=null,mixed=false){
 const dlg=document.createElement('dialog')
 dlg.className='quickStart dreamWelcome'
 dlg.setAttribute('aria-labelledby','quickStartTitle')
 const poster='packaging/posters/headliner.webp'
 const seats=[2,3,4,5,6]
 const together=players&&!window.artURL
 dlg.innerHTML=`
 <div class="boxPoster"><img class="ambience" alt="" src="${window.artURL?.(poster)??'dream/web/cover.webp?v=38.2'}"><img src="${window.artURL?.(poster)??'dream/web/cover.webp?v=38.2'}" fetchpriority="high" alt="Des as a DJ, doctor, jockey, chef, contractor and pickleball player">
 </div>
 <section class="teach">
  <h2 id="quickStartTitle">${document.querySelector('header .wordmark').outerHTML}</h2>
  <p class="purpose">Build the highest&#8209;scoring team of six Deses.</p>
  <div class="learnRow">
   <button type="button" class="qsTeach" aria-haspopup="dialog">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M10 8.5 15.5 12 10 15.5Z"/></svg>
    How to play
   </button>
  </div>
  ${players?`<fieldset class="tableSize"><legend>Players <small>you + AI</small></legend><div>${seats.map(n=>'<label><input type="radio" name="size" value="'+n+'" '+(n===players?'checked':'')+'><span>'+n+'</span></label>').join('')}</div></fieldset>`:''}
  ${players?`<label class="mixRivals"><input type="checkbox" name="mixed" role="switch" ${mixed?'checked':''}> Mix rival strategies</label>`:''}
  ${resumeRound?`<button class="resumeTable" autofocus>Resume round ${resumeRound}<small>${players} players · Saved on this device</small></button>`:''}
  ${together?'<div class="playModes">':''}
  <button class="qsStart" ${resumeRound?'':'autofocus'}>${players?'Play vs AI':'Back to the table'} <span aria-hidden="true">→</span></button>
  ${together?'<a href="online.html" class="withFriends"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 20v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 5a3.4 3.4 0 0 1 0 6.6M18 14q4 1 4 6"/></svg>Play vs friends</a></div>':''}
  <nav aria-label="Explore the game"><a href="cards.html" target="_blank" rel="noopener">Cards</a><a href="boxes.html" target="_blank" rel="noopener">3D boxes</a><a href="guide.html" target="_blank" rel="noopener">Family guide</a></nav>
 </section>`
 if(window.artURL)dlg.querySelector('nav').remove()
 dlg.addEventListener('close',()=>{
  const count=Number(dlg.querySelector('[name=size]:checked')?.value)
  dlg.remove()
  done(count,Boolean(resumeRound)&&dlg.returnValue!=='new',!!dlg.querySelector('[name=mixed]:checked'))
 },{once:true})
 dlg.querySelector('.qsTeach').onclick=()=>teach()
 dlg.querySelector('.qsStart').onclick=async()=>{
  if(players)await teach({firstOnly:true})
  if(dlg.open)dlg.close('new')
 }
 const back=dlg.querySelector('.resumeTable')
 if(back)back.onclick=()=>dlg.close('resume')
 document.body.append(dlg)
 if(matchMedia('(max-height:700px)').matches){
  dlg.querySelector('[autofocus]')?.removeAttribute('autofocus')
  const heading=dlg.querySelector('h2')
  heading.tabIndex=-1
  heading.autofocus=true
 }
 dlg.showModal()
 dlg.scrollTop=0
}
