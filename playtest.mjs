import data from './playtest-data.mjs'
import {$,num,pct,pp,star,art,row,stat,title,metric,bar,setup} from './playtest-ui.mjs'
const policy={balanced:'Balanced',rush:'Rush',attack:'Attack',engine:'Build combos'}
const charts={
 winning:['On winning teams','Share of winning lineups with the card. The tick shows how often it appears on all teams.'],
 winWith:['Win rate on final team','Win rate among teams finishing with the card. The tick shows the expected rate for their table sizes.'],
 win:['Win rate when dealt','Win rate when the initial three cards included this Des. The tick shows the expected rate for those seats.'],
 lift:['Opening advantage','Opening win rate minus expectation in percentage points. Small gaps can be noise.'],
 winPlayed:['Win rate when played','Win rate of players who placed this card during regular play, including FastPass.'],
 final:['On any final team','Share of all final lineups containing at least one copy.'],
 played:['Played from hand','Share of players placing this card in regular play or FastPass. Reactions are excluded.'],
 points:['Stars per final spot','Average value after bonuses and doubling. Play powers can be valuable even with a low final score.']
}
let mode='winning',selected=17,expanded=false,sortPair='winning'
function cardView(d){
 const roles=d.roles
 const list=[...roles].sort((a,b)=>b[mode]-a[mode])
 const tick={winning:'final',winWith:'expected',win:'fair'}[mode]
 const max=mode==='lift'?Math.ceil(Math.max(...list.map(r=>Math.abs(r.lift)))):Math.ceil(Math.max(...list.map(r=>Math.max(r[mode],r[tick]||0))))
 const format=mode==='lift'?pp:mode==='points'?star:pct
 $('#explain').textContent=charts[mode][1]
 $('#ranking').innerHTML=list.slice(0,expanded?20:7).map((r,i)=>
  `<button class="rank" data-role="${r.id}" aria-pressed="${r.id===selected}"><small>${i+1}</small>${art(r.id)}<span>${r.name}</span>${bar(r[mode],max,tick?r[tick]:mode==='lift'?0:null,mode==='lift')}<strong>${format(r[mode])}</strong></button>`).join('')
 $('#more').textContent=expanded?'Show top 7 ↑':'See all 20 cards ↓'
 const r=roles[selected]
 $('#detail').innerHTML=`<div class="portrait">${art(r.id)}<div><div class="eyebrow">Card profile</div><h3>${r.name} Des</h3><small>${r.copies} copies in 90 cards</small></div></div>
 <div class="facts">${row('On winning teams',pct(r.winning))}${row('On all teams',pct(r.final))}${row('Win rate with card at finish',pct(r.winWith))}${row('Win rate when played',pct(r.winPlayed))}${row('Win rate when dealt',pct(r.win))}${row('Expected when dealt',pct(r.fair))}${row('Average / peak stars',star(r.points)+' / '+r.peak+'★')}</div>
 <small>${num(r.teams)} final teams · ${num(r.dealt)} opening hands</small>
 <p>Opening advantage <strong>${pp(r.lift)}</strong><br><small>Approx. 95% interval from ${pp(r.lift-r.ci)} to ${pp(r.lift+r.ci)}.</small></p>`
}
function pairView(d){
 const list=d.pairs.filter(p=>p.teams>=100).sort((a,b)=>b[sortPair]-a[sortPair]).slice(0,3)
 $('#combinations').innerHTML=list.map(p=>`<article class="pair"><div class="combo">${art(p.a)}${art(p.b)}<b>${d.roles[p.a].name} + ${d.roles[p.b].name}</b></div>
 ${row('On winning teams',pct(p.winning))}${row('Win rate together',pct(p.win))}${row('Bonus per connection','+'+star(p.points))}<small>${num(p.teams)} teams</small></article>`).join('')
}
const selector=(id,entries,val)=>`<select id="${id}" aria-label="Rank ${id} by">${Object.entries(entries).map(([k,s])=>`<option value="${k}" ${val===k?'selected':''}>${s}</option>`).join('')}</select>`
let dataset='distribution'
function pacing(){
 const p=data.all.pace
 const labels={live:'Current',starter:'Set up',opening:'Play twice',catchup:'Catch up',delay:'Peace to 3'}
 const chart=(measure,max,fmt)=>Object.entries(labels).map(([k,label])=>metric(label,p[k][measure],max,fmt(p[k][measure]),p.live[measure])).join('')
 return `<section id="six">
 ${title('Six players · '+num(p.live.games)+' matched deals per rule','Can we save a trip around the table?')}
 <p>In every test, all six teams filled up before Final Optimization. We also checked how often at least four players started a regular turn with a full team.</p>
 <div class="half" style="margin-top:20px">
 <article class="dark"><h3>Turns to finish</h3>
 ${chart('turns',60,v=>v.toFixed(1))}
 <small>One turn can include two plays. These counts measure handoffs. Actual play time may differ. The tick marks the current rule.</small></article>
 <article><h3>Four or more got that turn</h3>
 ${chart('fourPlus',100,pct)}
 <small>Each person counts once, even if they played several turns with a full team.</small></article>
 </div>
 <table style="margin:24px 0"><thead><tr><th>Rule</th><th>Avg. round</th><th>95th %ile</th><th>Players¹</th></tr></thead>
 <tbody>${Object.entries(labels).map(([k,label])=>`<tr class="${k==='live'?'current':''}"><td>${label}</td><td>${p[k].round.toFixed(1)}</td><td>${p[k].p95Round}</td><td>${p[k].fullPlayers.toFixed(2)}</td></tr>`).join('')}</tbody></table>
 <small>Both round columns show when regular play ended. ¹Average number of players who began a turn with all six spots occupied.</small>
 <p class="call">Playing twice saved ${(-p.opening.delta).toFixed(1)} turns and kept full-team play close to the original.</p>
 <p><b>Set up</b> lets everyone choose a starter from their opening hand at the same time. Scoring only. <b>Play twice</b> adds a draw and a play to everyone’s first turn. <b>Catch up</b> gives that bonus to anyone starting two or more spots short while a rival has six. <b>Peace to 3</b> delays attacks until round four.</p>
 <small style="margin-top:12px">These are experiments. Six-player games still follow the usual rules.</small>
 </section>`
}
function scores(d){
 const a=d[dataset],b=a.bins,max=b.length-1
 const lo=Math.min(a.min,Math.floor(a.mean-a.sd*3)),hi=Math.max(max,Math.ceil(a.mean+a.sd*3))
 const len=hi-lo+1
 const curve=x=>100*Math.exp(-.5*((x-a.mean)/a.sd)**2)/(a.sd*Math.sqrt(2*Math.PI))
 const ceiling=Math.ceil(Math.max(curve(a.mean),100*Math.max(...b)/a.count)/5)*5
 const x=v=>1000*(v-lo+.5)/len,y=p=>250*(1-p/ceiling)
 const points=Array.from({length:len*8+1},(_,i)=>lo-.5+i/8).map(v=>x(v).toFixed(2)+','+y(curve(v)).toFixed(2)).join(' ')
 const bars=Array.from({length:len},(_,i)=>{
  const v=i+lo,h=250-y(100*(b[v]||0)/a.count)
  return `<rect data-score="${v}" x="${x(v)-405/len}" y="${250-h}" width="${810/len}" height="${h}" rx="3" fill="#12b9aa"/>`
 }).join('')
 $('#distribution').innerHTML=`<div class="curveKey"><b>${num(a.count)} scores</b><span>Observed</span><span>Bell curve</span></div>
 <div class="chart">
  <svg viewBox="0 0 1000 250" preserveAspectRatio="none" role="img" aria-label="Score frequencies and a normal curve with the same average and standard deviation">
   ${Array.from({length:ceiling/5+1},(_,i)=>`<path d="M0 ${y(5*i)}H1000" stroke="#ffffff35" vector-effect="non-scaling-stroke"/>`).join('')}
   ${bars}
   <polyline fill="none" stroke="#ffb477" stroke-width="3" stroke-linejoin="round" points="${points}" vector-effect="non-scaling-stroke"/>
  </svg>
  ${Array.from({length:ceiling/5+1},(_,i)=>`<small class="yAxis" style="top:${y(i*5)/2.5}%">${i*5}%</small>`).join('')}
  ${Array.from({length:len},(_,i)=>lo+i).filter(v=>v%5===0).map(v=>`<small class="xAxis" style="left:${x(v)/10}%">${v}★</small>`).join('')}
  <input id="scoreInput" type="range" min="${lo}" max="${hi}" step="1" value="${a.median}" aria-label="Inspect a score">
 </div>
 <output for="scoreInput" id="readout"></output>
 <div class="curveStats">${stat(a.mean.toFixed(1)+'★','Average') }${stat(a.median+'★','Median')}${stat(a.q1+'–'+a.q3+'★','Middle 50%')}${stat(max+'★','Highest')}</div>`
 const input=$('#scoreInput')
 const read=()=>{
  const v=+input.value,f=b[v]||0,portion=100*f/a.count,above=100*b.slice(v).reduce((t,m)=>t+m,0)/a.count
  $('#distribution rect[fill="#fffaf1"]')?.setAttribute('fill','#12b9aa')
  $('#distribution [data-score="'+v+'"]').setAttribute('fill','#fffaf1')
  const rounded=x=>x>0&&x<.1?'<0.1%':pct(x)
  const text=v+'★  ·  '+num(f)+' scores ('+rounded(portion)+')  ·  '+rounded(above)+' at or above'
  $('#readout').textContent=text
  input.setAttribute('aria-valuetext',text)
 }
 input.oninput=read
 input.onpointermove=e=>{
  if(e.pointerType==='mouse'&&!e.buttons){
   const r=input.getBoundingClientRect()
   input.value=lo+Math.floor(len*(e.clientX-r.left)/r.width)
   read()
  }
 }
 read()
}

function render(n){
 const d=data[n],a=d.strategies.slice().sort((a,b)=>b.win-a.win),best=a[0],who=policy[best.policy],dine=d.dining,big=dine.peak
 const size=n==='all'?'All sizes':n+' players'
 const winner=d.roles.reduce((a,b)=>a.winning>b.winning?a:b)
 const top=d.pairs.find(p=>p.a===14&&p.b===17)
 const base=d.games/d.seats*100,late=data.all.late,lawn=d.lawn
 $('#report').innerHTML=`
 <section class="stats" id="overview">
 ${stat(pct(winner.winning),winner.name+' on winning teams')}
 ${stat(pct(d.verticalPair.win),'Win rate with Captain doubling Concert')}
 ${stat(pct(d.close),'Games decided by 2★ or less')}
 </section>
 <section id="scores">
 ${title(size+' · Final scores','Where scores land',selector('sample',{distribution:'All teams',winningScores:'Winning scores'},dataset))}
 <article class="dark" id="distribution"></article>
 <p class="note" style="margin-top:12px">Tap or slide across the bars to inspect a score. The curve uses the observed mean and standard deviation. Winning scores count once per game, including ties.</p>
 </section>
 <section id="cards">
 ${title(size+' · '+num(d.games)+' games','The winning six',selector('cardsort',Object.fromEntries(Object.entries(charts).map(([key,c])=>[key,c[0]])),mode))}
 <p class="note" id="explain"></p><div class="split" style="margin-top:18px">
 <div><div id="ranking"></div><button class="more" id="more"></button></div>
 <article id="detail" class="profile dark" aria-live="polite"></article></div>
 <p class="note" style="margin-top:17px">Tap a card for its profile. A well-built team can make a card look stronger. The opening hand gives a cleaner read on the value of drawing it.</p></section>
 <section id="pairs">
 ${title('Position matters','Scoring pairs',selector('pairsort',{winning:'On winning teams',win:'Win rate together',points:'Direct bonus'},sortPair))}
 <div class="trio" id="combinations"></div>
 <p>Captain and Concert can score side by side or vertically. The combined win rate is ${pct(top.win)}. In the ${num(d.verticalPair.teams)} teams where Captain doubled Concert vertically, it was ${pct(d.verticalPair.win)}. Try Concert in the middle with 2★ teammates on both sides. Its 6★ becomes 12★ under Captain.</p>
 <small style="margin-top:10px">Only pairs that generated a bonus on at least 100 teams qualify. Each team counts once per pair. The bonus averages all qualifying connections.</small>
 </section>
 <section id="strategy"><div class="half">
 <article class="dark"><div class="eyebrow">Matched strategy test</div><h3>Who won the most?</h3>
 <p>${num(a[0].seats)} seats per style · ${pct(best.fair)} expected</p>
 ${a.map(s=>metric(policy[s.policy],s.win,Math.ceil(best.win*1.14),pct(s.win),s.fair)).join('')}
 <small>The white tick marks an even split. Each deal ran four times so every style tried every seat.</small></article>
 <article><div class="eyebrow">${size} · Strategy</div><h3>${who} leads at ${pct(best.win)}</h3>
 <p>${n==='all'?'Building for later beats rushing by '+(best.win-a.at(-1).win).toFixed(1)+' percentage points. The top three styles were within one point of each other overall. Balanced edged ahead at six seats.':best.win-a[1].win<1?'Less than one percentage point separates the top two. Treat this as a close result.':'A '+(best.win-a[1].win).toFixed(1)+' point lead over the next style is worth a look in human play.'} The bots differ in how much they value future moves, disrupting rivals and tracking hands.</p>
 <table><thead><tr><th>Style</th><th>vs expected</th><th>Score</th><th>Final gain</th></tr></thead><tbody>${a.map(s=>`<tr><td>${policy[s.policy]}</td><td>${pp(s.lift)}</td><td>${star(s.score)}</td><td>+${star(s.foGain)}</td></tr>`).join('')}</tbody></table>
 <details><summary>What each bot prioritizes</summary><p>Build combos looks further ahead and remembers more moves. Rush optimizes immediate points. Attack values denying points to rivals. Balanced weighs both. All use the same legal moves. The 95% interval for the leading style’s gap from expectation is ${pp(best.lift-best.ci)} to ${pp(best.lift+best.ci)}.</p></details>
 </article></div></section>
 <section id="finish"><div class="half">
 <article><div class="eyebrow">Winning margin · ${size}</div><h3>How close was it?</h3>
 <div class="hist">${d.margins.map((v,i)=>`<div class="bin ${i<3?'hot':''}"><small>${Math.round(100*v/d.games)}%</small><i style="height:${72*v/Math.max(...d.margins)}%"></i><b>${i===0?'Tie':i===7?'7+':i+'★'}</b></div>`).join('')}</div>
 <p>${pct(d.tied)} tied for first before One Last Rally. The average winner scored ${star(d.winScore)}, with a ${star(d.margin)} average lead over second place.</p></article>
 <article><div class="eyebrow">Final Optimization</div><h3>Can the last move turn it?</h3>
 <div class="call">${pct(d.comeback)} of win credit went to players who trailed going into the finale.</div>
 ${metric('Kept lineup',d.foKeep,100,pct(d.foKeep))}${metric('Gained 4★+',d.foPlusFour,100,pct(d.foPlusFour))}${metric('Lead flipped',d.outright,100,pct(d.outright))}
 <small>The first two bars count players. A lead flip counts games where every pre-finale leader fell out of first. Average gain per player was +${star(d.foGain)}.</small></article></div></section>
 <section id="dining"><div class="split"><article>
 <div class="eyebrow">Dining · Gluten-Free Menu</div><h2>What’s a meal worth?</h2>
 <p>Dining starts at 2★. Eating two neighbors can leave a 4★ card and a weaker team. These changes include the teammates and bonuses given up.</p>
 <table style="margin:20px 0"><thead><tr><th>Spots eaten</th><th>Plays</th><th>Team gain</th><th>Improved</th></tr></thead>
 <tbody>${dine.buckets.map((b,i)=>`<tr><td>${['None','One','Two'][i]}</td><td>${num(b.n)}</td><td>${b.net>=0?'+':''}${star(b.net)}</td><td>${pct(b.positive)}</td></tr>`).join('')}</tbody></table>
 <p>${pct(dine.empty)} of plays took no meal. Bots may be using Dining as a simple 2★ opener. Watch whether people wait for a pair of low-value neighbors instead.</p>
 <div class="call">A late meal can buy time to recover.</div>
 <p class="note">Across all sizes, ${num(late.cases)} of 5,000 extra deals had a near-finish choice between Dining and another move. Replaying those decisions gave Dining a ${pct(late.win)} win rate versus ${pct(late.other)} for the alternative and added ${late.laps.toFixed(2)} laps on average. Bots often chose this move when already behind.</p>
 </article><article class="dark"><div class="eyebrow">Highest Dining observed</div><h3>${dine.max}★ in a ${big.total}★ team</h3>
 <div class="lineup">${big.ids.map((id,i)=>`<div class="slot ${i===big.slot?'special':''}">${art(id,d.roles[id].name)}<b>${big.points[i]}★</b></div>`).join('')}</div>
 <small>${big.n} players · ${big.count} cards eaten · ${big.points[big.slot]===2*(big.count+2)?'Doubled by Captain':'No double'}. Each Chef in a stack counts separately.</small></article></div></section>
 <section id="pace"><div class="half"><article><div class="eyebrow">Game length · All table sizes</div><h3>How long to fill the board?</h3>
 <table style="margin:14px 0"><thead><tr><th>Players</th><th>Turns</th><th>95th %ile</th><th>Laps</th><th>Investor hits</th></tr></thead><tbody>${[2,3,4,5,6].map(k=>`<tr class="${k==n?'current':''}"><td>${k}</td><td>${data[k].turns.toFixed(1)}</td><td>${data[k].p95Turns}</td><td>${data[k].laps.toFixed(1)}</td><td>${data[k].investor.hits.toFixed(2)}</td></tr>`).join('')}</tbody></table>
 <small>Turns exclude the finale. One lap is one turn per player. Investor hits count correct guesses per active use. More rivals mean more chances to take a card.</small></article>
 <article><div class="eyebrow">Turn order · ${size}</div><h3>Does going first help?</h3>
 ${n==='all'?[2,3,4,5,6].map(k=>metric(k+' players',data[k].firstWin,55,pct(data[k].firstWin),100/k)).join(''):d.bySeat.map((v,i)=>metric('Seat '+(i+1),v,base*1.3,pct(v),base)).join('')}
 <small>${n==='all'?'First seat win rate at each table size.':'Win rate in play order, starting with the first player.'} The tick marks an even split.</small></article></div></section>
 ${n==="all"||n==="6"?pacing():""}
 <section id="lawn"><div class="half">
 <article class="dark"><div class="portrait">${art(19,'Lawn Care')}<div><div class="eyebrow">Lawn Care · Rules 14 vs 15 · ${size}</div><h3>Does the cap save time?</h3></div></div>
 <div class="facts">${row('Average turns before',lawn.priorTurns.toFixed(2))}${row('With the +4★ cap',lawn.cappedTurns.toFixed(2))}</div>
 <small>Before the cap, ${num(lawn.over)} of ${num(d.games)} games ended with a Lawn Care above +4★. With the cap, ${num(lawn.full)} finished at the limit and none went over. Both tests used Photo Finish.</small></article>
 <article><div class="eyebrow">Same deals · Change in length</div><h3>${pct(100*(d.games-lawn.shorter-lawn.longer)/d.games)} finished in the same number of turns</h3>
 ${metric('Shorter',lawn.shorter,Math.max(1,lawn.shorter,lawn.longer),num(lawn.shorter))}
 ${metric('Longer',lawn.longer,Math.max(1,lawn.shorter,lawn.longer),num(lawn.longer))}
 <p>Once Lawn Care has four cards underneath, the player can’t keep feeding it their only draw. Other moves can still delay the finish.</p></article></div></section>
 <details><summary>How to read the tests</summary><p>The main sample uses the 90-card rules 16 deck with Inside Rail and the +4★ Lawn Care cap. It includes 2,400 seeded games at each size and 48,000 player seats. A second independent test repeats 600 deals per size four ways. No human matches or private room data are included.</p><p>Winners split one unit of credit in a tie. A card counts once per team for appearances, even with duplicates. Expected win rates average one divided by the player count over the relevant seats. Overall rates reflect the mix of sizes. Opening estimates group uncertainty by deal. These are exploratory comparisons across 20 cards. Small differences may be chance. Bot strategy and card survival affect final lineup rates.</p><p><a href="https://github.com/alexqmcdonnell/des-game/tree/main/simulations">Reproduce the simulations →</a></p></details>`
 scores(d)
 $('#sample').onchange=e=>{dataset=e.target.value;scores(d)}
 cardView(d);pairView(d)
 $('#cardsort').onchange=e=>{mode=e.target.value;selected=d.roles.reduce((a,b)=>a[mode]>b[mode]?a:b).id;cardView(d)}
 $('#pairsort').onchange=e=>{sortPair=e.target.value;pairView(d)}
 $('#more').onclick=()=>{expanded=!expanded;cardView(d);if(!expanded)$('#cards').scrollIntoView()}
 $('#ranking').onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  selected=+b.dataset.role
  cardView(d)
  $('#ranking [aria-pressed=true]').focus({preventScroll:true})
  if(innerWidth<=700)$('#detail').scrollIntoView({block:'center'})
 }
}
setup(render)
