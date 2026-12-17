import {cards} from './roles.mjs'
import {create,play,trios,seats,names} from './seven-engine.mjs'
import {choose,talk} from './seven-ai.mjs'
import {rooms} from './rooms.mjs'

const $=s=>document.querySelector(s),board=$('#board'),modal=$('#modal')
const recipes=['124','133','223'],sig=ids=>ids.map(x=>cards[x].value).sort().join('')
const room=rooms({start,receive,move,drop})
let game,stream,q,serial=0,turnTimer,pending,view,me=0,pace='Normal',busy=false
const human=i=>i===0||room.links.has(i)
const name=i=>me===i?'You':names[i]
const local=s=>s.replace(/\bHost’s/g,me?'Host’s':'your').replace(/\bHost\b/g,me?'Host':'you')
const art=c=>`<img draggable="false" src="faces/${c}.webp" alt="${cards[c].name} · ${cards[c].power}. ${cards[c].text}">`
const label=c=>cards[c].name
function start(){
 clearTimeout(turnTimer)
 const first=game&&!room.code?(game.first+1)%4:0
 modal.close()
 game=create(Math.random,first)
 game.speech=['','I’m going for a quick seven!','I’ll watch for a pair to break up.','A spare Defender never hurts.']
 stream=play(game)
 step()
}
function step(action){
 clearTimeout(turnTimer)
 q=stream.next(action).value
 serial++
 pending=null
 if(q&&!human(q.i)){
  pending=choose(game,q,['balance','race','attack','guard'][q.i])
  game.speech[q.i]=talk(game,q,pending,room.links.size>0)
 }
 publish()
 schedule()
}
function schedule(){
 clearTimeout(turnTimer)
 if(!q||room.guest||human(q.i)||pace==='Step')return
 turnTimer=setTimeout(nextBot,pace==='Fast'?330:pending?.done?620:1550)
}
function nextBot(){
 if(!q||room.guest||human(q.i)||room.waiting)return
 if(!room.code&&(modal.open||$('#lobby').open)){schedule();return}
 step(pending)
}
function move(i,index,token){
 if(!q||token!==serial||q.i!==i||!Number.isInteger(index)||index<0||index>=q.options.length&&q.type!=="guess")return
 if(q.type==="guess"){if(index<1000000&&index>=0){const a=[Math.floor(index/10000),Math.floor(index/100)%100,index%100];if(a.every(n=>n<=81))step(a)}return}
 step(q.options[index])
}
function drop(i){
 if(q?.i===i){
  game.speech[i]='I’ll take over from here!'
  pending=choose(game,q)
  schedule()
 }
 publish()
}
function publish(){
 for(const i of [0,...room.links.keys()]){
  const {rows,bank,round,winners,tricks,trash,using,log,speech,stalled,tray}=game
  const state={me:i,serial,rows,bank,round,winners,tricks,trash,using,log:log.slice(0,250),speech,stalled,tray,
   people:[0,...room.links.keys()],hand:game.hands[i],deck:game.deck.length,active:q?.i,turn:game.turn,
   question:q?.i===i?q:null,pace}
  if(i)room.links.get(i).send(state)
  else receive(state)
 }
}
function receive(state){
 if(modal.dataset.kind==='pick'||modal.dataset.kind==='action'||state.round===1&&!state.log.length)modal.close()
 view=state;me=state.me;busy=false
 render()
}
function submit(index){
 if(busy||!view.question)return
 busy=true;modal.close()
 if(room.guest)room.send(index,view.serial)
 else move(me,index,view.serial)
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
 <div><h3>${name(i)} <small>${view.people.includes(i)?'LIVE':'AI'}</small></h3>${marks(i)}</div>
 <b class="total">${view.bank[i].length}<small>/3</small></b></div>
 <div class="bubble">${view.people.includes(i)?(view.active===i?'Choosing a move…':'At the table'):view.speech[i]}</div>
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
 return `<div class="entry">${e.c!=null?face(e.c,'tiny'):''}<span><small>ROUND ${e.round}</small>${eventText(e)}</span></div>`
}
function render(){
 const v=view,p=v.question,turn=p?.type==='turn',win=v.winners.length>0
 const mine=turn&&!p.played,canEnd=turn?p.options.findIndex(a=>a.done):-1
 const bot=!win&&!v.people.includes(v.active)
 const ready=trios(v.rows[me],v.bank[me])
 const title=win?(v.winners.map(name).join(' & ')+(v.winners.length===1&&v.winners[0]!==me?' wins!':' win!')):
 mine?'Your turn':p?local(p.title):name(v.active)+'’s move'
 const hint=win?(v.stalled?'Round limit reached. Most trios wins.':'All three sevens banked!'):
 mine?'Choose a Des from your hand. You can use a Trick first.':
 turn?(ready.length?'You can bank a seven now.':'Use an optional Trick or food, or end your turn.'):
 p?local(p.hint):v.log.length?eventText(v.log[0]):'Planning the first play…'
 const current=v.log[0]
 const tricks=v.tricks.map(c=>`<button data-card="${c}" class="trick ${option(c)<0?'off':''}">${art(c)}<span><b>${label(c)}</b>${cards[c].text}</span></button>`).join('')
 board.innerHTML=`
 <div class="headline"><b>Round ${v.round} / 15</b><strong>Bank each seven once</strong>
 <div class="paces">${room.guest?'<span>Room '+room.code+'</span>':`<label>Pace <select id="speed">${['Normal','Fast','Step'].map(x=>`<option ${pace===x?'selected':''}>${x}</option>`).join('')}</select></label>`}</div></div>
 <div class="rivals">${[1,2,3].map(x=>player((x+me)%4)).join('')}</div>
 <div class="surface"><div class="arena">
 <div class="section"><h2>Shared tricks</h2><span>${p?.usedTrick?'Used this turn':'Optional · One per turn'}</span></div>
 <div class="tricks">${tricks||'Refilling…'}</div>
 <div class="myteam"><div class="section"><h2>Your team</h2><span>${v.rows[me].length} live · ${v.bank[me].length}/3 banked</span></div>
 <div class="mylive">${rows(me)}${!v.rows[me].length?'<p>Played Deses go here.</p>':''}</div></div>
 </div><aside>
 <div class="section"><h2>Your sevens</h2><button id="discard">Discards · ${v.trash.length}</button></div>
 <div class="goals">${recipes.map(r=>{
 const done=v.bank[me].some(g=>sig(g)===r)
 const nums=v.rows[me].map(c=>cards[c].value)
 return `<button data-bank="${me}" class="goal ${done?'banked':''}">${r.split('').map(n=>{
 const k=nums.indexOf(+n);if(k>=0)nums.splice(k,1)
 return '<b class="'+(k>=0||done?'have':'')+'">'+n+'</b>'
 }).join('+')}<small>${done?'✓ Banked':ready.some(g=>sig(g)===r)?'Ready!':'= 7'}</small></button>`
 }).join('')}</div>
 <div class="latest"><div class="section"><h2>Last play</h2><span>Deck · ${v.deck}</span></div>
 ${current?entry(current):'<p>Follow each move here. Choose Step to advance the bots yourself.</p>'}</div>
 </aside></div>
 <div class="cue ${p||win?'yours':''}" aria-live="polite"><h2>${title}</h2><span>${hint}</span>
 ${canEnd>=0?`<button id="finish" data-opt="${canEnd}">${ready.length?'Bank a seven':'End turn'} →</button>`:''}
 ${!room.guest&&bot&&pace==='Step'?'<button id="step">Next move →</button>':''}
 ${win&&!room.guest?'<button id="again">Deal again</button>':''}</div>
 <div class="handarea"><div class="rail"><h2>Your hand</h2><span>${v.hand.length} cards</span><p>${mine?'Tap a card to read and play it.':'Tap any card to read it.'}</p></div>
 <div class="hand">${v.hand.map(c=>face(c,option(c)>=0?'legal':'')).join('')||'No cards in hand'}</div></div>
 <div class="foot">Three Sevens • Playtest 01 &nbsp; / &nbsp; ${room.code?'Room '+room.code:'Solo table'} &nbsp; / &nbsp; <a href="design/sevens/current.pdf" target="_blank">Print deck</a></div>`
 $('#speed')?.addEventListener('change',e=>{pace=e.target.value;render();schedule()})
 if($('#step'))$('#step').onclick=nextBot
 if($('#again'))$('#again').onclick=start
 $('#discard').onclick=()=>show('Discard pile',grid(v.trash.slice().reverse())||'No discards yet.')
 if(p&&!turn)promptChoice(p)
}
function show(title,body,kind='info'){
 clearPeek()
 modal.dataset.kind=kind
 modal.innerHTML=(kind==='pick'?'':'<button class="close" aria-label="Close">×</button>')+'<h2>'+title+'</h2>'+body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
modal.oncancel=e=>{if(modal.dataset.kind==='pick')e.preventDefault()}
function grid(list){return list.length?'<div class="grid">'+list.map(x=>face(x)).join('')+'</div>':''}
function promptChoice(p){
 const {type,options:o}=p
 let html='<p>'+local(p.hint)+'</p>'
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
  html+='<div class="versus">'+art(p.c)+art(5)+'</div>'+o.map((a,k)=>choice(k,{pass:'Let it through',team:'Block with team',hand:'Block from hand'}[a])).join('')
 }else if(type==='push'||type==='reveal'){
  html+='<div class="grid">'+p.shown.map(art).join('')+'</div>'+o.map((a,k)=>choice(k,type==='reveal'?'Continue':a?'Flip another':'Keep cards')).join('')
 }else if(type==='number')html+=o.map((a,k)=>choice(k,a)).join('')
 else{
  const list=type==='inspect'?p.shown:o
  html+='<div class="grid">'+list.map(x=>choice(o.indexOf(x),art(x),'pickcard')).join('')+'</div>'
 }
 show(local(p.title),html,'pick')
 if(type==='guess')$('#audit').onsubmit=e=>{e.preventDefault();submit([...e.target.querySelectorAll('input')].reduce((n,input)=>n*100+input.valueAsNumber,0))}
}
function inspect(c,from){
 const card=cards[c],can=from.closest('.hand,.tricks'),k=can?option(c):-1
 const p=view.question
 let note=''
 if(k>=0){
  const ready=card.value?trios([...view.rows[me],c],view.bank[me]).filter(t=>t.includes(c)):[]
  note=ready.length?'Makes '+sig(ready[0]).split('').join(' + ')+' if these cards stay in play.':
    c===5?'Keep him hidden or play him now as a 2.':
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
 if(b.dataset.opt!==undefined)submit(+b.dataset.opt)
 else if(b.dataset.card!==undefined)inspect(+b.dataset.card,b)
 else if(b.dataset.bank!==undefined){
  const i=+b.dataset.bank
  show(i===me?'Your bank':name(i)+'’s bank',recipes.map(r=>{
   const bank=view.bank[i].find(t=>sig(t)===r)
   return '<h3>'+r.split('').join(' + ')+' · '+(bank?'Banked':'Still needed')+'</h3>'+grid(bank||[])
  }).join(''))
 }
})
$('#rules').onclick=()=>show('How to play',`<div class="rules">
<p><b>Win by banking all three trios.</b> Each uses exactly three Deses. Make 1 + 2 + 4, 1 + 3 + 3 and 2 + 2 + 3 once each, in any order. Repeated Deses count.</p>
<p><b>1. Start with three.</b> Play a numbered Des from your hand. He joins your live team and uses his power. No legal target? Draw one instead.</p>
<p><b>2. Add a twist.</b> Before or after that play, you may use one shared Trick and one Food from your hand. A bonus play lets you play a second Des. Two Deses maximum. Food counts as 0 for reveals.</p>
<p><b>3. Bank a seven.</b> End your turn to lock away one trio. It’s safe, and its ongoing powers end. Refill to three cards. Keep extras.</p>
<p><b>Attacks.</b> Discard one Defender from hand or team to block one attack. You can save it for a bigger threat. Swapped or stolen Deses don’t fire again. For Rally, win two throws of Rock, Paper, Scissors to steal a live Des.</p>
<p><b>Finish.</b> Everyone gets equal turns. Finish the round after someone banks all three. All finishers win. After round 15, most banked wins. Ties share victory.</p>
<p><b>Watching the table.</b> Hover or tap cards to read them. Step pace waits for you between bot decisions. Track draws and plays for Spreadsheet’s audit. Other players’ hand sizes are hidden.</p></div>
<h3>Card guide</h3>${grid(cards.map(c=>c.id))}`)
$('#friends').onclick=room.open
$('#log').onclick=()=>show('Play log',view.log.map(entry).join('')||'No moves yet.')
$('#reset').onclick=()=>{
 if(room.guest){room.open();return}
 show('Deal again?','<p>This will replace the current game for everyone.</p><button class="gold" id="deal">New game</button>')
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
room.init()
