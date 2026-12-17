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
 const together=players&&!window.artURL&&(location.hostname!=='alexqmcdonnell.github.io'||new URLSearchParams(location.search).has('tables'))
 dlg.innerHTML=`
 <div class="boxPoster"><img src="${window.artURL?.(poster)??poster+'?v=32'}" alt="Des as a DJ, doctor, referee, chef, contractor and pickleball player">
 <div><strong>For Des</strong><span>And everyone trying to keep up.</span></div></div>
 <section class="teach">
  <h2 id="quickStartTitle">Des <em>of</em> All Trades</h2>
  <p class="purpose">Build the best team of six Deses. Highest score wins.</p>
  <ol>
   <li><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m5 26-3-18 7-1m2 17V4h8v3"/><rect x="16" y="6" width="13" height="21" rx="2" transform="rotate(10 22 16)"/></svg><div><b>Start with 3 cards</b>Draw 1 and play a Des. Skip the draw if your team is full and you hold 2 or more cards.${six?' End with 6 cards or fewer.':''}</div></li>
   <li><svg viewBox="0 0 32 32" aria-hidden="true">${[0,1,2,3,4,5].map(n=>'<rect x="'+(2+n%3*10)+'" y="'+(4+Math.floor(n/3)*13)+'" width="7" height="10" rx="1" '+(n===1?'fill="currentColor"':'')+'/>').join('')}</svg><div><b>Make neighbours count</b>Build two rows of three. Use each Des’s power as you play him. Neighbours share an edge.</div></li>
   <li>${sword}<div><b>Watch for Attacks</b>Save Defender for a sword attack. Play him into an empty spot to block it.</div></li>
  </ol>
  <p class="lastTurn"><b>Finale</b> When a turn ends with every team full, swap two teammates, replace one from hand or pass. Add bonuses, then double at most once.</p>
  ${players?`<fieldset class="tableSize"><legend>Players <small>including you</small></legend><div>${seats.map(n=>'<label><input type="radio" name="size" value="'+n+'" '+(n===players?'checked':'')+'><span>'+n+'</span></label>').join('')}</div></fieldset>`:''}
  ${players?`<label class="mixRivals"><input type="checkbox" name="mixed" ${mixed?'checked':''}> Mix rival strategies</label>`:''}
  ${resumeRound?`<button class="resumeTable" autofocus>Resume round ${resumeRound}<small>${players} players · Saved on this device</small></button>`:''}
  ${together?'<div class="playModes">':''}
  <button class="qsStart" ${resumeRound?'':'autofocus'}>${resumeRound?'New deal':together?'Play bots':players?'Deal me in':'Back to the table'} <span aria-hidden="true">→</span></button>
  ${together?'<a href="online.html" class="withFriends">Play with friends</a></div>':''}
  <nav><a href="https://alexqmcdonnell.github.io/des-game/cards.html" target="_blank" rel="noopener">Cards</a><a href="https://alexqmcdonnell.github.io/des-game/boxes.html" target="_blank" rel="noopener">3D boxes</a><a href="https://alexqmcdonnell.github.io/des-game/guide.html" target="_blank" rel="noopener">Family guide</a></nav>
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
