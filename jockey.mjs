import data from './jockey-data.mjs'
import {$,num,pct,pp,star,art,row,title,metric,setup} from './playtest-ui.mjs'
const names=['Photo Finish','3–2–1','Left +2','Left +3']
const text=['0★ base. Gain 1★ for every adjacent teammate.','3★ base. Lose 1★ per column away from the left.','1★ base. Gain 2★ in the left column.','1★ base. Gain 3★ in the left column.']
const scores=[[2,3,2],[3,2,1],[3,1,1],[4,1,1]]
let pick=2
function render(n){
 const d=data[n],base=d[0],size=n==='all'?'All sizes':n+' players'
 const table=(heads,fn)=>`<table><thead><tr><th>Version</th>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${d.map((r,i)=>`<tr class="${pick===i?'current':''}"><td>${names[i]}</td>${fn(r).map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`
 $('#report').innerHTML=`
 <section id="rules">
 ${title('Inside Rail · Live rule','1★ with +2★ on the left')}
 <p>The +2★ rule keeps Jockey close to his previous share of winning teams and preserves his link with Hiker. The +3★ version puts him on almost half of all winning teams. The big design question is whether the left column feels contested or automatic.</p>
 <div class="railGrid">${scores.map((s,i)=>`<button class="railPick" data-model="${i}" aria-pressed="${pick===i}">${names[i]}<span>${s.map(x=>`<i class="${x===Math.max(...s)?'best':''}">${x}★</i>`).join('')}</span><small>${['0★ base','3★ base','Live · 1★ base','1★ base'][i]}</small></button>`).join('')}</div>
 <small style="margin-top:13px">Choose a version. The three scores show left, middle and right on a full team before doubling.</small></section>
 <section class="half" id="rail">
 <article class="dark" id="focus" aria-live="polite"></article>
 <article><div class="eyebrow">${size} · Final position</div><h3>Where did Jockey land?</h3>
 <small style="margin:10px 0">Share of Jockey spots by column. Darker means more frequent.</small>
 ${d.map((r,i)=>`<b>${names[i]}</b><div class="positions">${r.columns.map((v,k)=>`<b style="background:rgba(22,218,195,${.075+.88*v/100})">${['Left','Mid','Right'][k]}<br>${pct(v)}</b>`).join('')}</div>`).join('')}</article></section>
 <section id="wins" class="half">
 <article><div class="eyebrow">${num(base.dealt)} opening hands · ${size}</div><h3>Win rate when dealt</h3>
 ${d.map((r,i)=>metric(names[i],r.win,Math.ceil(Math.max(...d.map(x=>x.win))*1.1),pct(r.win),r.fair)).join('')}
 <small>Tick marks show the ${pct(base.fair)} expected rate for these seats. Opening hands match across versions.</small>
 <p class="call">How much changed?</p>
 ${table(['vs original','95% low','95% high'],r=>r===base?['—','—','—']:[pp(r.diff),pp(r.diff-r.ci),pp(r.diff+r.ci)])}
 <small style="margin-top:9px">Percentage points, paired by deal. If the range crosses zero, the direction of the change is uncertain.</small></article>
 <article><div class="eyebrow">Surviving cards · ${size}</div><h3>On winning teams</h3>
 ${d.map((r,i)=>metric(names[i],r.winning,60,pct(r.winning),base.winning)).join('')}
 <small>Tick marks show the original Photo Finish share. One appearance per team, even with multiple Jockeys.</small>
 <p class="call">What happens when he stays?</p>
 ${table(['Teams','Win rate','Mean ★'],r=>[num(r.teams),pct(r.winWith),star(r.stars)])}
 <small style="margin-top:9px">Win rate among final teams with Jockey. Mean stars count each Jockey separately, including doubles.</small></article></section>
 <section id="impact" class="half"><article>
 <div class="eyebrow">Interactions · ${size}</div><h3>Who rides alongside?</h3>
 <p>Hiker benefits from a 0★ or 1★ Jockey. A 3★ base loses that synergy even in the right column. Ref and Captain can still double him in every version.</p>
 ${table(['By Hiker','Doubled','Turns'],r=>[pct(r.byHiker),pct(r.doubled),r.turns.toFixed(2)])}
 <small style="margin-top:9px">Adjacency to Hiker and doubles are shares of final Jockey spots. Turns measure mean game length before scoring.</small></article>
 <article><div class="eyebrow">Next human test</div><h3>Is the rail a choice?</h3><p>Give two people reasons to want the left column. Watch whether someone moves a useful teammate, gives up a double or saves Jockey until Final Optimization. If everyone slots him left without hesitation, try the gentler 3–2–1 gradient.</p><p>The card in play today reads</p><div class="call">Inside Rail<br>+2★ in the left column.</div></article></section>
 <details><summary>Method and limits</summary><p>1,200 deals per table size, two to six players. Each deal ran under all four rules. The baseline used rules 15, before Jockey changed. All four runs scored each Chef in a Dining meal separately. Bots evaluate all moves with each rule active. Starting hands, bot assignments and starting order match across versions. Later decisions can change the cards drawn.</p><p>Ties split first-place credit. The intervals are approximate, grouped by deal, with no adjustment for multiple comparisons. Human players may value positioning differently. Photo Finish is the baseline. Left +2 was adopted as Inside Rail in rules 16.</p></details>`
 function update(){
  const r=d[pick]
  $('#focus').innerHTML=`<div class="portrait">${art(6,'Jockey')}<div><div class="eyebrow">${size} · ${num(r.games)} games</div><h3>${names[pick]}</h3><p>${text[pick]}</p></div></div>
  <div class="facts">${row('Win rate when dealt',pct(r.win))}${row('On winning teams',pct(r.winning))}${row('Average final value',star(r.stars))}${row('In the left column',pct(r.columns[0]))}${row('With a double on the left',2*scores[pick][0]+'★')}</div><small>On a full team, Ref or Captain doubles Jockey once.</small>`
  document.querySelectorAll('.railPick').forEach((b,i)=>b.setAttribute('aria-pressed',i===pick))
  document.querySelectorAll('tbody').forEach(el=>[...el.rows].forEach((r,i)=>r.classList.toggle('current',i===pick)))
 }
 $('.railGrid').onclick=e=>{const b=e.target.closest('button');if(b){pick=+b.dataset.model;update()}}
 update()
}
setup(render)
