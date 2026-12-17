import {sword} from './dream-face.mjs?v=32'
export const guides = {
  lineup: ['Des of All Trades', 6, 'Build the ultimate team of Deses. Highest score wins.',
    ['Deal 3, then draw 1', 'Draw 1 at the start of your turn. Skip this draw only with a full team and 2+ cards in hand. Play one Des and use his power. Keep extras.'],
    ['Build two rows of three', 'Fill an empty spot or add one Chef to a stack. Once full, you can also replace or pass. Gifts and moves never trigger play powers.'],
    ['Final swap', 'When a turn ends with every team full, swap two teammates, replace one from hand or keep your team. Only scoring abilities count.']],
}

export function intro(id,done,cards,dreamFace,six=false,players=null,resumeRound=null,mixed=false){
 const dlg=document.createElement('dialog')
 dlg.className='quickStart dreamWelcome'
 dlg.setAttribute('aria-labelledby','quickStartTitle')
 const poster='packaging/posters/premiere.webp'
 const seats=[2,3,4,5,6]
 const together=players&&!window.artURL
 const compact=players&&matchMedia('(max-width:730px) and (max-height:680px), (max-height:560px)').matches
 dlg.innerHTML=`
 <div class="boxPoster"><img src="${window.artURL?.(poster)??poster+'?v=32'}" fetchpriority="high" alt="Des as a DJ, doctor, referee, chef, contractor and pickleball player">
 <div><strong>For Des</strong><span>And everyone trying to keep up.</span></div></div>
 <section class="teach">
  <h2 id="quickStartTitle">Des <em>of</em> All Trades</h2>
  <p class="purpose">Build a team of six Deses. Highest score wins.${compact?' Start with 3 cards. Draw 1 and play a Des.':''}</p>
  ${compact?'<details class="lastTurn"><summary>How to play</summary>':''}
  <ol>
   <li><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m5 26-3-18 7-1m2 17V4h8v3"/><rect x="16" y="6" width="13" height="21" rx="2" transform="rotate(10 22 16)"/></svg><div><b>Start with 3 cards</b>Draw 1. Play a Des and use his power.</div></li>
   <li><svg viewBox="0 0 32 32" aria-hidden="true">${[0,1,2,3,4,5].map(n=>'<rect x="'+(2+n%3*10)+'" y="'+(4+Math.floor(n/3)*13)+'" width="7" height="10" rx="1" '+(n===1?'fill="currentColor"':'')+'/>').join('')}</svg><div><b>Build two rows of three</b>Only Deses sharing an edge are neighbours.</div></li>
   <li>${sword}<div><b>Watch for attacks</b>Play Defender in an empty spot to block.</div></li>
  </ol>
  ${compact?'':'<details class="lastTurn" '+(players?'':'open')+'><summary>Full teams &amp; final scoring</summary>'}
   <p>With a full team, replace a Des, stack a Chef or pass. Skip your draw if you already have a full team and 2 or more cards in hand.${six?' End each turn with 6 cards or fewer.':''}</p>
   <p>When a turn ends with all teams full, everyone gets one final swap. Switch two teammates, replace one from hand or pass. Add bonuses, then double at most once.</p></details>
  ${players?`<fieldset class="tableSize"><legend>Players <small>you + bots</small></legend><div>${seats.map(n=>'<label><input type="radio" name="size" value="'+n+'" '+(n===players?'checked':'')+'><span>'+n+'</span></label>').join('')}</div></fieldset>`:''}
  ${players?`<label class="mixRivals"><input type="checkbox" name="mixed" role="switch" ${mixed?'checked':''}> Mix rival strategies</label>`:''}
  ${resumeRound?`<button class="resumeTable" autofocus>Resume round ${resumeRound}<small>${players} players · Saved on this device</small></button>`:''}
  ${together?'<div class="playModes">':''}
  <button class="qsStart" ${resumeRound?'':'autofocus'}>${resumeRound?'New deal':together?'Play solo':players?'Deal me in':'Back to the table'} <span aria-hidden="true">→</span></button>
  ${together?'<a href="online.html" class="withFriends"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 20v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1M16 5a3.4 3.4 0 0 1 0 6.6M18 14q4 1 4 6"/></svg>Play with friends</a></div>':''}
  <nav aria-label="Explore the game"><a href="cards.html" target="_blank" rel="noopener">Cards</a><a href="boxes.html" target="_blank" rel="noopener">3D boxes</a><a href="guide.html" target="_blank" rel="noopener">Family guide</a></nav>
 </section>`
 if(window.artURL)dlg.querySelector('nav').remove()
 dlg.addEventListener('close',()=>{
  const count=Number(dlg.querySelector('[name=size]:checked')?.value)
  dlg.remove()
  done(count,Boolean(resumeRound)&&dlg.returnValue!=='new',!!dlg.querySelector('[name=mixed]:checked'))
 },{once:true})
 dlg.querySelector('.qsStart').onclick=()=>dlg.close('new')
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
