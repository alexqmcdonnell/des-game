import {analyze} from './match-history.mjs?v=55'
import {scoringFor} from './lineup-cards.mjs?v=55'
import {countSteps,scoreFormula,scoreReason} from './score-count.mjs?v=55'
import {dreamArt} from './dream-face.mjs?v=55'

const signed=d=>d>0?'+'+d:d<0?'−'+Math.abs(d):''
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

// This inspector is constructed only from the final standings.
export function showReplay({frames,modal,open,who,rules}){
 const {getCard,localScore}=scoringFor(rules)
 const result=analyze(frames,rules)
 if(!result)return
 const {moves,hit,best,changes,finale}=result
 const choices=[]
 const add=(label,k,i)=>choices.push({label,k,i})
 if(hit)add('Biggest hit '+signed(hit.d),hit.k,hit.i)
 if(best)add('Your best '+signed(best.d),best.k,0)
 if(changes.length)add('Last lead change',changes.at(-1).k,changes.at(-1).next)
 add('Final Optimization',Math.max(0,finale),moves.at(Math.max(0,finale)).owner)
 const first=choices[0]
 let k=first.k,seat=first.i,before=false,inspect
 open('Match replay',`<section class="replay">
  <div class="jumpTurns">${choices.map(({label},i)=>'<button data-index="'+i+'">'+label+'</button>').join('')}</div>
  <div class="scrub"><button data-dir="-1" aria-label="Previous turn">‹</button>
   <label><output></output>
   <input type="range" min="0" max="${moves.length-1}" aria-label="Replay turn"></label>
   <button data-dir="1" aria-label="Next turn">›</button>
  </div>
  <div class="replaySummary" aria-live="polite"></div>
  <div class="replayFields">
   <div class="replayScores">${moves[0].rows.map((_,i)=>'<button data-team="'+i+'"><span>'+who(i)+'</span><strong></strong><small></small></button>').join('')}</div>
   <div>
    <div class="replayHead"><b></b><div><button data-when="before">Before</button><button data-when="after">After</button></div></div>
    <div class="replayTeam"></div>
   </div>
  </div>
  <div class="replayHint"></div>
 </section>`,'replay')
 const app=modal.querySelector('.replay'),get=s=>app.querySelector(s)
 const slider=get('input')
 function draw(){
  const m=moves[k]
  const f=m.final?'Final Optimization '+(k-finale+1)+' of '+m.rows.length:'Round '+m.round+' · Turn '+(k+1)+' of '+finale
  get('output').textContent=f
  slider.value=k
  slider.setAttribute('aria-valuetext',f)
  get('[data-dir="-1"]').disabled=k===0
  get('[data-dir="1"]').disabled=k===moves.length-1
  const scores=before?m.from:m.to
  const mark=m.changed?(m.next===0?'You took the lead.':who(m.next)+' took the lead.'):''
  const list=m.events.map(e=>'<span><b>'+escape(who(e.i))+'</b> '+escape(e.msg)+'</span>').join(' ')
  const summary=get('.replaySummary')
  const recap=list+(mark?' <strong>'+mark+'</strong>':'')
  summary.innerHTML=recap
  summary.scrollTop=0
  for(const b of app.querySelectorAll('[data-team]')){
   const i=+b.dataset.team
   b.setAttribute('aria-pressed',seat===i)
   b.classList.toggle('firstPlace',Math.max(...scores)===scores[i]&&scores[i]>0)
   b.querySelector('strong').textContent=scores[i]
   b.querySelector('small').textContent=before?'':signed(m.delta[i])
   b.querySelector('small').className=m.delta[i]>0?'gain':m.delta[i]<0?'loss':''
  }
  for(const b of app.querySelectorAll('[data-when]'))b.setAttribute('aria-pressed',(b.dataset.when==='before')===before)
  const row=(before?m.old:m.rows)[seat],other=(before?m.rows:m.old)[seat]
  get('.replayHead b').textContent=who(seat)+' · '+scores[seat]+' ★'
  get('.replayTeam').innerHTML=row.map((id,i)=>{
   const c=getCard(id),change=id!==other[i],now=localScore(row,i)
   const affected=!change&&now!==localScore(other,i)
   const title=c&&(c.height>1?c.height+' Chefs':c.name.replace(/ Des$/,''))
   const element=c?'button type="button" data-spot="'+i+'" aria-pressed="false"':'div'
   return '<'+element+' class="replayTile'+(change?' replaced':affected?' affected':'')+'">'+(c?
    '<img alt="" src="'+dreamArt(c.id)+'"><span>'+escape(title)+'</span><b>'+now+' ★</b>':
    '<span>Empty</span>')+(c?'</button>':'</div>')
  }).join('')
  const hint=get('.replayHint')
  const label=get('.affected')?'Coral for cards, blue for scores.':
   get('.replaced')?'Coral marks a change.':'Choose a team.'
  const tap=get('button[data-spot]')?' Tap a card for the math.':''
  hint.textContent=label+tap
  const slots=row.map(id=>getCard(id)),steps=countSteps(slots,rules)
  // A tap shows how this spot scored at this point in the replay. Keep
  // focus on the same button and preserve the timeline position.
  inspect=button=>{
   const spot=+button.dataset.spot,selected=button.getAttribute('aria-pressed')!=='true'
   const step=steps[spot],card=slots[spot]
   const related=new Set([...step.sources,...step.boosters])
   for(const other of steps){
    if(other.sources.includes(spot)||other.boosters.includes(spot))related.add(other.slot)
   }
   for(const tile of app.querySelectorAll('[data-spot]')){
    tile.setAttribute('aria-pressed',selected&&tile===button)
    tile.classList.toggle('unrelated',selected&&tile!==button&&!related.has(+tile.dataset.spot))
   }
   summary.innerHTML=selected?'<b>'+escape(card.name)+' · '+scoreFormula(step)+'</b><br>'+escape(scoreReason(step,steps,slots)):recap
   summary.scrollTop=0
   hint.textContent=selected?'Tap the same card again to return to the play.':label+tap
  }
 }
 function go(n,i){
  k=Math.min(moves.length-1,Math.max(0,n))
  seat=i??moves[k].owner
  before=false
  draw()
 }
 slider.oninput=()=>go(+slider.value)
 app.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if(d.index!=null){const item=choices[+d.index];go(item.k,item.i)}
  else if(d.spot!=null)inspect(b)
  else if(d.dir!=null)go(k+Number(d.dir))
  else if(d.team!=null){seat=+d.team;draw()}
  else if(d.when!=null){before=d.when==='before';draw()}
 }
 draw()
}
