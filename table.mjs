import {guide} from './guide.mjs?v=12'
import {intro} from './intro.mjs?v=12'
import {reveal} from './reveal.mjs'
import {cards} from './roles.mjs'
import {create,play,trios,seats,names} from './seven-engine.mjs'
import {choose,talk} from './seven-ai.mjs'

const $=s=>document.querySelector(s),board=$('#board'),modal=$('#modal')
const recipes=['124','133','223'],sig=ids=>ids.map(x=>cards[x].value).sort().join('')
let game,stream,q,turnTimer,pending,view,pace='Normal',busy=false
const me=0, human=i=>i===me
const name=i=>me===i?'You':names[i]
const local=s=>s.replace(/\bHost’s/g,'your').replace(/\bHost\b/g,'you')
const art=c=>`<img draggable="false" src="faces/${c}.webp" alt="${cards[c].name} · ${cards[c].power}. ${cards[c].text}">`
const label=c=>cards[c].name
let stopShow,events=0,playing=false
function start(){
 stopShow?.();playing=false;events=0
 clearTimeout(turnTimer)
 const first=game?(game.first+1)%4:0
 modal.close()
 game=create(Math.random,first)
 game.speech=['','I’m going for a quick seven!','I’ll watch for a pair to break up.','A spare Defender never hurts.']
 stream=play(game)
 step()
 intro('sevens',schedule)
}
function step(action){
 clearTimeout(turnTimer)
 q=stream.next(action).value
 pending=null
 if(q&&!human(q.i)){
  pending=choose(game,q,['balance','race','attack','guard'][q.i])
  game.speech[q.i]=talk(game,q,pending)
  game.log.unshift({i:q.i,msg:game.speech[q.i],quote:true,round:game.round})
 }
 publish()
 schedule()
}
function schedule(){
 clearTimeout(turnTimer)
 if(playing||$('.quickStart')||!q||human(q.i)||pace==='Step')return
 turnTimer=setTimeout(nextBot,pace==='Fast'?190:pace==='Learn'?5500:3400)
}
function nextBot(){
 if(playing||$('.quickStart')||!q||human(q.i))return
 if(modal.open){schedule();return}
 step(pending)
}
function move(index){
 if(!q||q.i!==me||!Number.isInteger(index)||index<0||index>=q.options.length&&q.type!=="guess")return
 if(q.type==="guess"){if(index<1000000&&index>=0){const a=[Math.floor(index/10000),Math.floor(index/100)%100,index%100];if(a.every(n=>n<=81))step(a)}return}
 step(q.options[index])
}
function publish(){
 const {rows,bank,round,winners,tricks,trash,using,log,speech,stalled,tray}=game
 receive({eventCount:log.length,rows,bank,round,winners,tricks,trash,using,log:log.slice(0,250),speech,stalled,tray,
   hand:game.hands[me],deck:game.deck.length,active:q?.i,turn:game.turn,
   question:q?.i===me?q:null,pace})
}
function receive(state){
 if(modal.dataset.kind==='pick'||modal.dataset.kind==='action'||state.round===1&&!state.log.length)modal.close()
 const changes=state.log.slice(0,Math.max(0,state.eventCount-events)).filter(e=>!e.quote).reverse()
 events=state.eventCount
 const update=()=>{view=state;busy=false;render()}
 if(playing){stopShow?.();playing=false}
 const e=changes.find(x=>x.c!=null&&/^(played |blocked |banked |stole |discarded |traded |returned |recovered |threw |revealed |audited )/.test(x.msg))
 if(!e||modal.open){update();return}
 clearPeek()
 const bank=e.msg.startsWith('banked'),discard=/^(discarded |blocked )/.test(e.msg)
 const actor=e.i===me?'You':name(e.i)
 const target=e.i===me?'.myteam':'.p'+e.i
 const title=actor+' '+(bank?'banked a seven!':e.msg.startsWith('played ')?'played':e.msg.startsWith('blocked ')?'blocked':e.msg.startsWith('discarded ')?'discarded':e.msg.startsWith('stole ')?'stole':'· '+cards[e.c].power)
 const effect=changes.at(-1)
 const result=bank?e.msg.slice(7):effect!==e||!e.msg.startsWith('played ')?eventText(effect):cards[e.c].power
 const src=e.i===me?$('.hand [data-card="'+e.c+'"]')||$('.tricks [data-card="'+e.c+'"]'):$('.p'+e.i+' .profile')
 playing=true
 stopShow=reveal({title,content:bank?state.bank[e.i].at(-1).map(art).join(''):art(e.c),result,source:src,
  kind:discard?'danger':bank?'good':'',fast:state.pace==='Fast',pause:state.pace==='Step',
  land:()=>{
    view=state;busy=false;render(true)
    return bank?$(e.i===me?'.goals':target+' .marks'):discard||e.c>=13?$('#discard'):$(target+' [data-card="'+e.c+'"]')||$(target)
  },
  finish:()=>{playing=false;stopShow=null;if(state.question&&state.question.type!=='turn')promptChoice(state.question);schedule()}
 })
}
function submit(index){
 if(playing)return
 if(busy||!view.question)return
 busy=true;modal.close()
 move(index)
}
function face(c,cls=''){
 return `<button data-card="${c}" class="face ${cls}">${art(c)}</button>`
}
function marks(i){
 const made=view.bank[i].map(sig)
 return `<button class="marks" data-bank="${i}" aria-label="View banked trios">${recipes.map(r=>`<span class="${made.includes(r)?'safe':''}">${made.includes(r)?'✓ ':''}${r.split('').join('+')}</span>`).join('')}</button>`
}
function rows(i){
 return `<div class="live">${view.rows[i].map(c=>face(c,'small')).join('')||[1,2,3].map(()=>'<span class="empty">+</span>').join('')}</div>`
}
function player(i){
 return `<article class="seat p${i} ${view.active===i?'lit':''}">
 <div class="profile">${i?`<img src="cards/p${i-1}.webp" alt="">`:'<b class="avatar">H</b>'}
 <div><h3>${name(i)} <small>${human(i)?'LIVE':'AI'}</small></h3>${marks(i)}</div>
 <b class="total">${view.bank[i].length}<small>/3</small></b></div>
 <div class="bubble">${human(i)?(view.active===i?'Choosing a move…':'At the table'):view.speech[i]}</div>
 ${rows(i)}</article>`
}
function option(c){
 return view.question?.type==='turn'?view.question.options.findIndex(a=>(a.play??a.trick??a.food)===c):-1
}
function actionText(c){
 if(c===17)return 'Play your first Des before using Double Shift. You need another Des in hand.'
 if(c===15)return 'Both you and a rival need a live Des to swap.'
 if(c===16)return 'A rival needs a live Des to send home.'
 if(c===14)return 'There’s no Des in the discard pile.'
 return 'This card can’t be played right now.'
}
function eventText(e){return name(e.i)+' '+local(e.msg)}
function entry(e){
 if(e.quote)return '<div class="line quote"><div><b>'+name(e.i)+'</b> “'+local(e.msg)+'”</div></div>'
 return `<div class="entry line">${e.c!=null?face(e.c,'tiny'):''}<span>${eventText(e)}</span></div>`
}
function render(defer=false){
 const v=view,p=v.question,turn=p?.type==='turn',win=v.winners.length>0
 const mine=turn&&!p.played,canEnd=turn?p.options.findIndex(a=>a.done):-1
 const bot=!win&&!human(v.active)
 const ready=trios(v.rows[me],v.bank[me])
 const title=win?(v.winners.map(name).join(' & ')+(v.winners.length===1&&v.winners[0]!==me?' wins!':' win!')):
 mine?'Your turn':turn?'Your turn':p?local(p.title):name(v.active)+'’s move'
 const hint=win?(v.stalled?'Round limit reached. Most trios wins.':'All three sevens banked!'):
 mine?'Play a Des from your hand.':
 turn?(ready.length?'Seven ready!':'Optional Trick or food'):
 p?local(p.hint):v.speech[v.active]||'Choosing a move…'
 const current=v.log[0]
 const tricks=v.tricks.map(c=>`<button data-card="${c}" class="trick ${option(c)<0?'off':''}">${art(c)}<span><b>${label(c)}</b>${cards[c].text}</span></button>`).join('')
 board.innerHTML=`
 <div class="mat"><div class="headline"><b>Round ${v.round} / 15</b><strong>Bank all three combinations</strong>
 <div class="paces">${`<label>Pace <select id="speed">${['Normal','Learn','Fast','Step'].map(x=>`<option ${pace===x?'selected':''}>${x}</option>`).join('')}</select></label>`}</div></div>
 <div class="rivals">${[1,2,3].map(x=>player(x)).join('')}</div>
 <div class="arena">
 <div class="section"><h2>Shared tricks</h2><span>${p?.usedTrick?'Used this turn':'One per turn'}</span></div>
 <div class="tricks">${tricks||'Refilling…'}</div>
 <div class="myteam"><div class="section"><h2>Your team</h2><span>${v.rows[me].length} live · ${v.bank[me].length}/3 banked</span></div>
 <div class="mylive">${rows(me)}${!v.rows[me].length?'':''}</div></div>
 <div class="progress">
 <div class="section"><h2>Banked · ${v.bank[me].length}/3</h2><button id="discard">Discards · ${v.trash.length}</button></div>
 <div class="goals">${recipes.map(r=>{
 const done=v.bank[me].some(g=>sig(g)===r)
 const nums=v.rows[me].map(c=>cards[c].value)
 return `<button data-bank="${me}" class="goal ${done?'banked':''}">${r.split('').map(n=>{
 const k=nums.indexOf(+n);if(k>=0)nums.splice(k,1)
 return '<b class="'+(k>=0||done?'have':'')+'">'+n+'</b>'
 }).join('+')}<small>${done?'✓ Banked':ready.some(g=>sig(g)===r)?'Ready!':'= 7'}</small></button>`
 }).join('')}</div>
 </div></div>
 <div class="cue ${p||win?'yours':''}" aria-live="polite"><h2>${title}</h2><span>${p||win?hint:""}</span>
 ${canEnd>=0?`<button id="finish" data-opt="${canEnd}">${ready.length?'Bank a seven':'End turn'}</button>`:''}
 ${bot&&pace==='Step'?'<button id="step">Next move</button>':''}
 ${win?'<button id="again">Deal again</button>':''}</div>
 <div class="handarea"><div class="rail"><h2>Your hand</h2><span>${v.hand.length} cards</span><p>${mine?'Tap a card to read and play it.':'Tap any card to read it.'}</p></div>
 <div class="hand">${v.hand.map(c=>face(c,option(c)>=0?'legal':'')).join('')||'No cards in hand'}</div></div>
 </div><aside><h2>Game feed</h2><div class="feed" aria-live="polite">${v.log.slice(0,24).map(entry).join("")||"Tap a highlighted card to preview your move. Rivals explain their plays here."}</div></aside><div class="foot">Three Sevens &nbsp; / &nbsp; Solo table &nbsp; / &nbsp; <a href="design/sevens/current.pdf" target="_blank">Print deck</a></div>`
 $('#speed')?.addEventListener('change',e=>{pace=e.target.value;render();schedule()})
 if($('#step'))$('#step').onclick=nextBot
 if($('#again'))$('#again').onclick=start
 $('#discard').onclick=()=>show('Discard pile',grid(v.trash.slice().reverse())||'No discards yet.')
 if(p&&!turn&&!defer)promptChoice(p)
}
function show(title,body,kind='info'){
 clearPeek()
 const p=view.question
 modal.classList.toggle('danger',kind==='pick'&&(p?.type==='block'||p?.type==='live'&&p.c===4))
 modal.setAttribute('aria-label',title)
 modal.dataset.kind=kind
 modal.innerHTML=(kind==='pick'?'':'<button class="close" aria-label="Close">×</button>')+'<h2>'+title+'</h2>'+body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
modal.oncancel=e=>{if(modal.dataset.kind==='pick')e.preventDefault()}
function grid(list){return list.length?'<div class="grid">'+list.map(x=>face(x)).join('')+'</div>':''}
function promptChoice(p){
 const {type,options:o}=p
 let title=local(p.title),hint=local(p.hint),verb=''
 const own=p.j===me
 if(type==='live'){
  if(p.c===4){title='Discard from '+name(p.j)+'’s team';hint='Choose a Des to send to the discard pile.';verb='Discard'}
  if(p.c===16){title='Return a Des';hint='Send one Des back to '+name(p.j)+'’s hand.';verb='Return to hand'}
  if(p.c===8){title='You won the rally!';hint='Move one Des from '+name(p.j)+'’s team to yours.';verb='Steal'}
  if(p.c===10||p.c===15){
   title=own?'Trade away a Des':'Take a Des in return'
   hint=own?'Choose a Des to give '+name(p.target)+'.':'Give '+label(p.out)+' for one of '+name(p.j)+'’s Deses.'
   verb=own?'Offer':'Take in trade'
  }
 }else if(type==='jockey'){title='Photo Finish';hint='Choose one to keep. The other goes to the discard pile.';verb='Keep'}
 else if(type==='inspect'){title=name(p.j)+'’s hand';hint='Take one card. '+name(p.j)+' draws a replacement.';verb='Take'}
 else if(type==='revive'){title='Take a discarded Des';hint='Move one card to your hand.';verb='Recover'}
 else if(type==='give'||type==='match')verb='Give to '+name(p.j)
 else if(type==='bonus')verb='Play'
 let html='<p>'+hint+'</p>'
 const choice=(k,content,cls='')=>`<button data-opt="${k}" class="choice ${cls}">${content}</button>`
 if(type==='guess'){
  html+='<form id="audit">'+p.rivals.map(i=>`<label>${name(i)}<input required type="number" min="0" max="81" inputmode="numeric" value="3"></label>`).join('')+'<button class="gold">Lock in all three</button></form>'
 }else if(type==='bank'){
  html+='<div class="banks">'+o.map((a,k)=>a?choice(k,a.map(art).join('')+'<strong>Bank '+sig(a).split('').join(' + ')+'</strong>'):'').join('')+'</div>'+choice(0,'Leave cards in play')
 }else if(type==='target'){
  html+='<div class="targets">'+o.map((i,k)=>choice(k,`<h3>${name(i)}</h3><p>${view.bank[i].length}/3 banked</p><div class="mini">${view.rows[i].map(art).join('')||'No live Deses'}</div>`)).join('')+'</div>'
 }else if(type==='rps'){
  html+='<div class="shots">'+o.map((a,k)=>choice(k,['✊','✋','✌'][k]+'<br>'+a)).join('')+'</div><p>Rock beats Scissors · Scissors beats Paper · Paper beats Rock</p>'
 }else if(type==='block'){
  html+='<div class="versus">'+art(p.c)+art(5)+'</div>'+o.map((a,k)=>choice(k,{pass:'Let it through',team:'Discard team Defender',hand:'Discard hand Defender'}[a])).join('')
 }else if(type==='push'||type==='reveal'){
  html+='<div class="grid">'+p.shown.map(art).join('')+'</div>'+o.map((a,k)=>choice(k,type==='reveal'?'Continue':a?'Flip another':'Keep cards')).join('')
 }else if(type==='number')html+=o.map((a,k)=>choice(k,a)).join('')
 else{
  const list=type==='inspect'?p.shown:o
  html+='<div class="grid">'+list.map(x=>choice(o.indexOf(x),art(x)+'<strong>'+verb+'</strong>','pickcard')).join('')+'</div>'
 }
 show(title,html,'pick')
 if(type==='guess')$('#audit').onsubmit=e=>{e.preventDefault();submit([...e.target.querySelectorAll('input')].reduce((n,input)=>n*100+input.valueAsNumber,0))}
}
function inspect(c,from){
 const card=cards[c],can=from.closest('.hand,.tricks'),k=can?option(c):-1
 const p=view.question
 let note=''
 if(k>=0){
  const ready=card.value?trios([...view.rows[me],c],view.bank[me]).filter(t=>t.includes(c)):[]
  note=ready.length?'Makes '+sig(ready[0]).split('').join(' + ')+' if these cards stay in play.':
    c===5?'Play as a 2 or keep in hand to block an attack.':
    c===6?'Different numbers? Keep one. Matching numbers? Discard both.':
    c===0?view.trash.some(x=>cards[x].value)?'Take one discarded Des into your hand.':'No discarded Des. Draw two cards.':
    c===14?'Take one discarded Des into your hand.':
    [4,8,10].includes(c)&&!seats.some(i=>i!==me&&view.rows[i].length)?'No live target. You’ll draw one card.':
    card.value?'Joins your live team and uses its power.':'This is an optional play.'
 }else if(can&&p?.type==='turn'){
  note=card.kind==='Des'?'You already played your Des this turn.':p.usedTrick&&card.kind==='Trick'?'You already used a Trick.':p.usedFood&&card.kind==='Food'?'You already used food.':actionText(c)
 }
 show(label(c),`<div class="large">${art(c)}</div>${note?'<p>'+note+'</p>':''}${k>=0?`<button class="gold" id="commit" data-opt="${k}">${card.value?'Play':'Use'} ${label(c)}</button>`:''}`,k>=0?'action':'info')
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.matches('.close'))modal.close()
 if(b.dataset.opt!==undefined){
  const idx=+b.dataset.opt,p=view.question
  if(!p||b.matches('.confirm')){submit(idx);return}
  const x=p.options[idx]
  const tag=(c,verb,style)=>`<div class="destination ${style}"><strong>${verb}</strong>${art(c)}</div>`
  let title,preview,confirm
  if(p.type==='jockey'){
   title='Confirm your pick'
   preview=tag(x,'Keep','take')+tag(p.options[1-idx],'Discard','lose')
   confirm='Keep '+label(x)
  }else if(p.type==='live'&&p.c===4){
   title='Discard from '+name(p.j)+'’s team?'
   preview=tag(x,'Discard','lose')
   confirm='Discard '+label(x)
  }else if(p.type==='live'&&p.out!==undefined){
   title='Trade with '+name(p.j)+'?'
   preview=tag(p.out,'Give','lose')+tag(x,'Take','take')
   confirm='Confirm trade'
  }else if(p.type==='give'||p.type==='match'){
   title='Give to '+name(p.j)+'?'
   preview=tag(x,'From your hand','lose')
   confirm='Give '+label(x)
  }else if(p.type==='block'&&x!=='pass'){
   title='Block '+label(p.c)+'?'
   preview=tag(5,'Discard from '+(x==='team'?'team':'hand'),'lose')
   confirm='Discard and block'
  }
  if(!title){submit(idx);return}
  show(title,`<div class="destinations">${preview}</div>
   <button id="back">Go back</button>
   <button class="gold confirm" data-opt="${idx}">${confirm}</button>`,'pick')
  $('#back').onclick=()=>promptChoice(p)
 }
 else if(b.dataset.card!==undefined)inspect(+b.dataset.card,b)
 else if(b.dataset.bank!==undefined){
  const i=+b.dataset.bank
  show(i===me?'Your bank':name(i)+'’s bank',recipes.map(r=>{
   const bank=view.bank[i].find(t=>sig(t)===r)
   return '<h3>'+r.split('').join(' + ')+' · '+(bank?'Banked':'Still needed')+'</h3>'+grid(bank||[])
  }).join(''))
 }
})
$('#welcome').onclick=()=>{clearTimeout(turnTimer);intro('sevens',schedule)}
$('#rules').onclick=()=>show('How to play',guide('sevens',`<div class="rules">
<p><b>Win by banking all three trios.</b> Each uses exactly three Deses. Make 1 + 2 + 4, 1 + 3 + 3 and 2 + 2 + 3 once each, in any order. Repeated Deses count.</p>
<p><b>1. Start with three.</b> Play a numbered Des from your hand. He joins your live team and uses his power. No legal target? Draw one instead.</p>
<p><b>2. Add a twist.</b> Before or after that play, you may use one shared Trick and one Food from your hand. A bonus play lets you play a second Des. Two Deses maximum. Food counts as 0 for reveals.</p>
<p><b>3. Bank a seven.</b> End your turn to lock away one trio. It’s safe, and its ongoing powers end. Refill to three cards. Keep extras.</p>
<p><b>Attacks.</b> Discard one Defender from hand or team to block one attack. You can save it for a bigger threat. Swapped or stolen Deses don’t fire again. For Rally, win two throws of Rock, Paper, Scissors to steal a live Des.</p>
<p><b>Finish.</b> Everyone gets equal turns. Finish the round after someone banks all three. All finishers win. After round 15, most banked wins. Ties share victory.</p>
<p><b>Watching the table.</b> Hover or tap cards to read them. Step pace waits for you between bot decisions. Track draws and plays for Spreadsheet’s audit. Other players’ hand sizes are hidden.</p></div>
<details><summary>Card guide</summary>${grid(cards.map(c=>c.id))}</details>`))
$('#log').onclick=()=>show('Play log',view.log.map(entry).join('')||'No moves yet.')
$('#reset').onclick=()=>{
 show('Deal again?','<p>This will replace the current game at this table.</p><button class="gold" id="deal">New game</button>')
 $('#deal').onclick=start
}
let peek
function clearPeek(){peek?.remove()}
document.addEventListener('pointerover',e=>{
 const el=e.target.closest('[data-card]')
 if(!el||e.pointerType==='touch')return
 clearPeek()
 peek=el.querySelector('img').cloneNode()
 peek.id='peek'
 ;(el.closest('dialog')||document.body).append(peek)
 const rect=el.getBoundingClientRect(),w=peek.offsetWidth
 peek.style.left=Math.max(6,rect.right+w+12<innerWidth?rect.right+8:rect.left-w-8)+'px'
 peek.style.top=Math.max(6,Math.min(innerHeight-w*1.4-8,rect.top+rect.height/2-w*.7))+'px'
})
for(const event of ['pointerout','click','scroll','keydown'])document.addEventListener(event,clearPeek,true)
start()
