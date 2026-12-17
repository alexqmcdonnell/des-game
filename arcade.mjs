import {guide} from './guide.mjs?v=12'
import {intro} from './intro.mjs?v=12'
import {reveal} from './reveal.mjs'
const catalog={
 lineup:['Des Dream Team','Party House · UFO 50',10,'Build a deck, link six teammates and steal a key player from a rival.','#08695e'],
 deal:['Des Club Deal','Monopoly Deal',12,'Complete three clubs. Collect rent, trade teammates and block a takeover.','#13815f'],
 match:['Des Double Trouble','UNO',8,'Race to empty your hand on two piles. Reverse the play or pass the pressure.','#c23b2b'],
 flip:['Des Double Dare','Flip 7',6,'Keep flipping or bank the points? A repeat could cost you the whole heat.','#155bb7'],
 boom:['Party Crash','Exploding Kittens',1,'Bank applause and set up a rival to draw the dreaded carrot cake.','#8e3189'],
 secret:['Secret Des','Love Letter',7,'Use private clues and public guesses to unmask your rivals.','#9c4117'],
 draft:['Des After Hours','Sushi Go!',11,'Pick one, pass two. Build combos while keeping an eye on your neighbor.','#006778']
}
const $=s=>document.querySelector(s),root=$('#board'),modal=$('#modal')
const key=new URLSearchParams(location.search).get('game')
const url=id=>'faces/art'+id+'.webp'
if(!Object.hasOwn(catalog,key)){
 root.className='shelf'
 root.innerHTML=`<div class="intro"><h2>Pick your game</h2><p>You and three computer rivals. Everyone starts with three cards.</p></div>
 <div class="games">${Object.entries(catalog).map(([id,[title,ref,art,hook,color]])=>`<a class="cover" href="?game=${id}" style="--accent:${color}"><img src="${url(art)}" alt=""><div><small>Inspired by ${ref}</small><h3>${title}</h3><p>${hook}</p></div><b>Play</b></a>`).join('')}
 <a class="cover" href="sevens.html"><img src="${url(4)}" alt=""><div><small>Des original</small><h3>Three Sevens</h3><p>Use powers and shared tricks to make three different trios worth seven.</p></div><b>Play</b></a></div>`
}else{
 const mod=await import('./'+key+'.mjs?v=12')
 launch(mod)
}
function launch(M){
 const {meta}=M
 document.title=meta.title+' • Des Decisions'
 $('.issue').textContent=meta.title
 $('nav').hidden=false
 root.className='game '+key
 let g,stream,q,pending,timer,state,speed='Normal',sent=false,refs=[],peek
 let swapFrom=null,showingIntro=false,cancelReveal,epoch=0
 const me=0, human=i=>i===me
 const who=i=>['You','Ruby','Miles','Vera'][i]
 const alias=s=>String(s??'').replace(/\bHost\b/g,'you')
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const txt=s=>esc(alias(s))
 function start(){
  clearTimeout(timer);modal.close()
  stopReveal()
  showingIntro=true
  const first=g?(g.starter+1)%4:0
  g=M.create(Math.random,first);g.starter=first
  g.lines=['','','','']
  stream=M.play(g)
  advance()
  if(showingIntro)intro(key,()=>{showingIntro=false;schedule()})
 }
 function advance(idx){
  swapFrom=null
  clearTimeout(timer)
  const before=g.log.length
  const n=stream.next(idx)
  q=n.done?null:n.value
  plan(idx===undefined?0:g.log.length-before)
 }
 function plan(newEvents=0){
  if(q&&!human(q.i)){
   pending=M.bot(g,q)
   const say=M.speech?.(g,q,pending)
   g.lines[q.i]=say||q.title
   g.log.unshift({i:q.i,msg:g.lines[q.i],quote:true})
  }
  receive({...M.view(g,me),active:q?.i,question:q?.i===me?q:null,winners:g.winners,
   newEvents,pace:speed,log:g.log.slice(0,75),lines:g.lines})
  schedule()
 }
 function schedule(){
  clearTimeout(timer)
  if(!showingIntro&&!cancelReveal&&q&&!human(q.i)&&speed!=='Step')
   timer=setTimeout(botStep,speed==='Fast'?270:speed==='Learn'?5500:3400)
 }
 function botStep(){
  if(showingIntro||cancelReveal||!q||human(q.i))return
  if(modal.open){schedule();return}
  advance(pending)
 }
 function submit(idx){
  if(showingIntro||cancelReveal||sent||!state.question||!Number.isInteger(idx)||idx<0||idx>=state.question.options.length)return
  sent=true;modal.close()
  advance(idx)
 }
 function stopReveal(){
  epoch++
  cancelReveal?.()
  cancelReveal=null
 }
 function discarding(){return ['discard','trim'].includes(state?.question?.type)}
 function findCard(selector,c){
  return [...root.querySelectorAll(selector+' [data-ref]')].find(el=>{
   const r=refs[el.dataset.ref]
   return r?.name===c.name&&r.badge===c.badge&&r.suit===c.suit
  })
 }
 function receive(v){
  stopReveal()
  const ticket=epoch
  const apply=()=>{state=v;sent=false;render()}
  if(modal.open&&modal.dataset.kind==='act')modal.close()
  // Animate only cards announced in the public log, never a private peek or pick.
  const events=v.log.filter(e=>!e.quote).slice(0,v.newEvents||0).reverse()
  if(key==='lineup'){
   const move=events.find(e=>e.msg.startsWith('swapped '))
   if(move){
    const row=state.players[move.i].slots
    const shifts=row.map((c,s)=>v.players[move.i].slots[s]?.id!==c?.id?s:-1).filter(s=>s>=0)
    apply()
    if(shifts.length===2&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const places=[...root.querySelectorAll((move.i?'.p'+move.i:'.pitch')+' .position')]
     shifts.forEach((s,k)=>{
      const a=places[shifts[1-k]].getBoundingClientRect(),b=places[s].getBoundingClientRect()
      places[s].querySelector('.playing')?.animate([{transform:'translate('+(a.x-b.x)+'px,'+(a.y-b.y)+'px)',opacity:.6},{transform:'none',opacity:1}],{duration:v.pace==='Fast'?180:640,easing:'ease-out'})
     })
    }
    return
   }
  }
  const plays=events.filter(e=>e.card)
  if(!plays.length||!state||modal.open||showingIntro)return apply()
  clearPeek()
  const group=plays.filter(e=>/^(revealed|started with) /.test(e.msg))
  const simultaneous=group.length===4
  const event=simultaneous?group[0]:plays.find(e=>/^(crashed|blocked a crash)/.test(e.msg))||plays[0]
  const {i,card:c,msg}=event
  const discarded=msg.startsWith('discarded ')
  const danger=discarded||/^(crashed|repeated|missed)/.test(msg)
  const seat=i===me?'.myrow':'.p'+i+' .profile'
  const source=msg.startsWith('bought ')?findCard('.market',c):simultaneous||/^(flipped|drew|crashed|repeated|blocked a crash|recovered)/.test(msg)?$('.arena'):
    (i===me&&findCard('.hand',c))||$(seat)
  const title=simultaneous?'Everyone reveals':who(i)+(discarded?' · Discard':msg.startsWith('played ')?' · Play':' · '+esc(c.name))
  const result=simultaneous?group.map(e=>who(e.i)+' · '+esc(e.card.name)).join(' / '):
    events.slice(events.indexOf(event)).filter(e=>e===event||!e.msg.startsWith('drew ')).slice(0,2).map(e=>who(e.i)+' '+txt(e.msg)).join(' · ')
  const content=(simultaneous?group:[event]).map(e=>'<div class="zoom">'+cardHTML(e.card)+'</div>').join('')
  cancelReveal=reveal({content,title,result,source,kind:danger?'danger':'',fast:v.pace==='Fast',pause:v.pace==='Step',
   land(){
    if(ticket!==epoch)return
    apply()
    if(simultaneous)return $('.arena')
    if(key==='lineup'){
     if(msg.startsWith('bought '))return i?$(seat):$('#deckView')
     if(msg.startsWith('played '))return findCard(i?'.p'+i+' .formation':'.pitch .formation',c)||$(seat)
    }
    const row=i===me?'.yours':'.p'+i+' .public'
    return findCard('.middleCards',c)||(!discarded&&findCard(row,c))||findCard('.feed',c)||$(seat)
   },
   finish(){if(ticket===epoch){cancelReveal=null;schedule()}}
  })
 }
 function cardHTML(c){
  const a=+c.art, color=/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#245284'
  return `<div class="poker" style="--suit:${color}"><div class="nameplate" style="font-size:${Math.min(12,145/c.name.length)}cqw">${esc(c.name)}</div><img src="${url(a>=0&&a<15?a:1)}" alt=""><b class="pip" style="font-size:${Math.min(20,39/String(c.badge).length)}cqw">${esc(c.badge)}</b><strong>${esc(c.suit)}</strong><span style="font-size:${c.text.length>86?6.2:c.text.length>59?7:8}cqw">${esc(c.text)}</span></div>`
 }
 function card(c,cls='',hand=-1){
  const id=refs.push(c)-1
  return `<button class="playing ${cls}" aria-label="${esc(c.name+' '+c.badge+' '+c.suit)}" data-ref="${id}" data-hand="${hand}">${cardHTML(c)}</button>`
 }
 function stack(a,cls=''){return '<div class="stack '+cls+'">'+a.map(c=>card(c)).join('')+'</div>'}
 function open(title,html,kind='info'){
  clearPeek()
  modal.classList.toggle('danger',kind==='act'&&discarding())
  modal.dataset.kind=kind
  modal.innerHTML='<button class="close" aria-label="Close">×</button><h2>'+txt(title)+'</h2>'+html
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
 }
 function inspect(c,k){
  const actions=state.question?.options.map((o,i)=>o.hand===k&&k>=0?button(o,i):'').join('')
  open(actions&&discarding()?'Discard '+c.name+'?':c.name,`<div class="zoom">${cardHTML(c)}</div>${actions&&discarding()?'<p>This card will leave your hand without using its power.</p>':''}${actions||''}`,actions?'act':'info')
 }
 function button(o,i){
  if(discarding()&&Number.isInteger(o.hand))return '<button data-action="'+i+'" class="action">Discard '+esc(state.hand[o.hand].name)+'</button>'
  const t=Number.isInteger(o.target)?who(o.target):''
  return `<button data-action="${i}" class="action">${o.card?'<img src="'+url(+o.card.art)+'" alt="">':''}<span><b>${t&&!alias(o.label).includes(t)?t+' · ':''}${txt(o.label)}</b>${o.desc?'<small>'+txt(o.desc)+'</small>':''}</span></button>`
 }

 const spotName=s=>'AB'[Math.floor(s/3)]+(s%3+1)
 const paired=(a,b)=>a&&b&&a.id!==b.id&&a.suit===b.suit
 const ids=row=>row.map(x=>x?.id??null)
 const total=row=>M.score(ids(row))
 function breakdown(row){
  const base=row.reduce((n,c)=>n+(c?.stars||0),0),extra=M.bonuses(ids(row))
  const facts=extra.map((n,s)=>n?'<li>'+spotName(s)+' · '+row[s].power+' <b>+'+n+' ★</b></li>':'').join('')
  return '<ul class="starList"><li>Printed stars <b>'+base+' ★</b></li><li>Neighbor links <b>+'+(2*M.links(ids(row)))+' ★</b></li>'+facts+'<li>Total <b>'+total(row)+' ★</b></li></ul>'
 }
 function scoreButton(i){
  return '<button class="score" data-points="'+i+'" title="Show score breakdown">'+esc(state.players[i].score)+'</button>'
 }
 function team(i){
  const row=state.players[i].slots,p=state.question
  return '<div class="formation public '+(i?'':'yours')+'">'+row.map((c,s)=>{
   let pick=-1,swap=false,caption=spotName(s)
   if(p?.type==='place'&&!i)pick=p.options.findIndex(o=>o.slot===s)
   if(p?.type==='target'&&i)pick=p.options.findIndex(o=>o.slot===s&&o.target===i)
   if(p?.type==='swap'&&!i)swap=p.options.some(o=>o.a===s||o.b===s)
   if(swap&&swapFrom!=null&&swapFrom!==s)pick=p.options.findIndex(o=>o.a===s&&o.b===swapFrom||o.b===s&&o.a===swapFrom)
   if(pick>=0){
    const preview=row.slice()
    if(swap)[preview[swapFrom],preview[s]]=[preview[s],preview[swapFrom]]
    else preview[s]=i?null:state.played
    const gain=total(preview)-total(row)
    caption=(gain>0?'+':'')+gain+'★'
   }
   const connectors=(s%3!==2&&paired(c,row[s+1])?' east':'')+(s<3&&paired(c,row[s+3])?' south':'')
   const action=pick>=0?'data-pick="'+pick+'"':swap?'data-swap="'+s+'"':''
   return '<div class="position'+connectors+(action?' available':'')+(swap&&swapFrom===s?' selected':'')+'" '+action+'>'+
    (c?card(c):'<button class="vacant" '+(action?'':'disabled')+' aria-label="'+spotName(s)+'">'+spotName(s)+'</button>')+
    (state.players[i].bonuses[s]?'<b class="boost" title="Position bonus">+2</b>':'')+
    (action?'<span>'+caption+'</span>':'')+'</div>'
  }).join('')+'</div>'
 }
 function shop(){
  const p=state.question
  return '<div class="middleCards market">'+state.center.map((c,k)=>{
    const j=p?.type==='buy'?p.options.findIndex(o=>o.market===k):-1
    return '<div class="offer '+(j>=0?'available" data-pick="'+j:'')+'">'+card(c)+'<span>$'+c.price+'</span></div>'
  }).join('')+'</div>'
 }
 function reviewPick(k){
  const p=state.question,o=p.options[k]
  const c=p.type==='place'?state.played:p.type==='target'?state.players[o.target].slots[o.slot]:p.type==='buy'?state.center[o.market]:null
  const outgoing=p.type==='place'?state.players[0].slots[o.slot]:null
  const title=p.type==='buy'?'Recruit for $'+c.price+'?':p.type==='place'?'Play at '+spotName(o.slot)+'?':p.type==='target'?'Target '+who(o.target)+'?':'Swap '+spotName(o.a)+' and '+spotName(o.b)+'?'
  const hint=outgoing?outgoing.name+' goes to your discard.':p.type==='buy'?'Joins your discard pile. Draw after reshuffling.':''
  let forecast=''
  if(p.type!=='buy'){
   const row=state.players[o.target??0].slots.slice()
   if(p.type==='swap')[row[o.a],row[o.b]]=[row[o.b],row[o.a]]
   else row[o.slot]=p.type==='target'?null:c
   forecast='<details class="projection"><summary>See '+(p.type==='target'?who(o.target)+'’s':'your')+' projected score</summary>'+breakdown(row)+'</details>'
   if(p.type==='swap'){
    forecast='<div class="swapShow">'+[o.a,o.b].map(s=>row[s]?'<div class="zoom">'+cardHTML(row[s])+'</div>':'<span>Empty</span>').join('')+'</div>'+forecast
   }
  }
  open(title,(c?'<div class="zoom">'+cardHTML(c)+'</div>':'')+(hint?'<p>'+hint+'</p>':'')+forecast+button(o,k),'act')
 }
 function player(i){
  const p=state.players[i],active=state.active===i
  return `<article class="seat p${i} ${active?'lit':''}"><div class="profile">${i?'<img src="cards/p'+(i-1)+'.webp" alt="">':'<b class="avatar">H</b>'}<div><h3>${who(i)} <small>${human(i)?'LIVE':'AI'}</small></h3><div class="detail">${txt(p.detail)}</div></div>${p.slots?scoreButton(i):'<strong class="score">'+esc(p.score)+'</strong>'}</div>
  ${p.slots?team(i):p.cards?.length?stack(p.cards,'public'):''}
  <div class="bubble">${human(i)?active?'Making a choice…':'At the table':txt(state.lines[i]||'Waiting for my turn.')}</div></article>`
 }
 function logLine(e){
  if(e.quote)return '<div class="line quote"><div><b>'+who(e.i)+'</b> “'+txt(e.msg)+'”</div></div>'
  return `<div class="line">${e.card?card(e.card):''}<div><b>${who(e.i)}</b> ${txt(e.msg)}</div></div>`
 }
 function render(){
  root.classList.toggle('discarding',discarding())
  clearPeek()
  if(!modal.open)refs=[]
  const v=state,p=v.question,a=v.active,my=v.players[me],won=v.winners?.length
  const title=won?v.winners.map(who).join(' & ')+(v.winners.length===1&&v.winners[0]!==me?' wins!':' win!'):p?txt(p.title):who(a)+'’s turn'
  const opts=p?.options||[], handOpts=opts.some(o=>Number.isInteger(o.hand))
  const direct=o=>key==='lineup'&&!o.pass&&(
    (['place','target'].includes(p.type)&&Number.isInteger(o.slot))||
    (p.type==='swap'&&Number.isInteger(o.a))||(p.type==='buy'&&Number.isInteger(o.market)))
  const next=opts.map((o,i)=>Number.isInteger(o.hand)||direct(o)?'':button(o,i)).join('')
  root.innerHTML=`
  <div class="mat"><div class="headline"><b>Round ${v.round}</b><strong>${esc(meta.goal)}</strong>
  ${'<label class="paces">Pace <select id="speed">'+['Normal','Learn','Fast','Step'].map(x=>'<option '+(speed===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'}</div>
  <div class="rivals">${[1,2,3].map(i=>player(i)).join('')}</div>
  ${key==='lineup'?`<div class="arena pitch">
   <div class="lineupHome"><div class="myrow"><h3>You ${scoreButton(0)}</h3><span>${txt(my.detail)}</span></div>${team(0)}</div>
   <div class="shop"><div class="section"><h2>Market</h2><button id="deckView">Deck ${g.deck[0].length} · Discard ${g.trash[0].length}</button></div>${shop()}</div>
   </div>`:`<div class="arena">
  <div class="section"><h2>${txt(v.caption)}</h2><span>${txt(v.status)}</span></div>
  ${v.center.length?stack(v.center,'middleCards'):'<div class="middleCards"><div class="backcard" aria-label="Deck">D</div></div>'}
  ${['deal','match','draft','boom'].includes(key)?'':'<p class="tableNote">'+txt(v.note)+'</p>'}
  <div class="myrow"><h3>You · ${esc(my.score)}</h3><span>${txt(my.detail)}</span></div>
  ${stack(my.cards,'public yours')}</div>`}
  <div class="cue ${p||won?'yours':''}"><h2>${title}</h2><span>${won?esc(meta.goal):p?.type==='swap'&&swapFrom!=null?'Choose a second spot to swap with '+spotName(swapFrom):p?txt(p.hint):''}</span>
  ${key==='lineup'&&p?.type==='place'?'<button id="changeDes">Change card</button>':''}
  ${won?'<button id="again">Play again</button>':!won&&speed==='Step'&&!human(a)?'<button id="step">Next move</button>':''}</div>
  ${next?'<div class="options">'+next+'</div>':''}
  <div class="handarea"><div class="rail"><h2>Your hand</h2><p>${discarding()?'Pick a card to discard, then confirm.':handOpts?'Choose a highlighted card.':'Tap a card to read it.'}</p></div>
  <div class="stack hand">${v.hand.map((c,k)=>card(c,opts.some(o=>o.hand===k)?'selectable':handOpts?'dim':'',k)).join('')||'<span>No cards in hand</span>'}</div></div>
  </div><aside><div class="section"><h2>Game feed</h2><button id="morelog">History</button></div>
  <div class="feed" aria-live="polite">${v.log.slice(0,24).map(logLine).join('')||'Tap a highlighted card to preview your move. Rivals explain their plays here.'}</div></aside>
  <div class="foot">${esc(meta.title)} · Solo · Inspired by ${esc(meta.inspiration)}</div>`
  if($('#changeDes'))$('#changeDes').onclick=()=>{if(!cancelReveal)advance(-1)}
  if($('#deckView'))$('#deckView').onclick=()=>{
   const draw=g.deck[0].slice().sort((a,b)=>a-b).map(id=>M.cards[id])
   const trash=g.trash[0].map(id=>M.cards[id])
   open('Your deck','<p>Draw order is hidden. Your discard pile reshuffles when you run out.</p>'+'<h3>Draw pile · '+draw.length+'</h3>'+stack(draw,'gallery')+'<h3>Discard · '+trash.length+'</h3>'+stack(trash,'gallery'))
  }
  $('#speed')?.addEventListener('change',e=>{speed=e.target.value;render();schedule()})
  $('#step')?.addEventListener('click',botStep)
  $('#again')?.addEventListener('click',start)
  $('#morelog').onclick=historyLog
 }
 function historyLog(){open('Play log',state.log.map(logLine).join('')||'No plays yet.')}
 $('#history').onclick=historyLog
 $('#welcome').onclick=()=>{
  if(showingIntro||cancelReveal)return
  clearTimeout(timer)
  showingIntro=true
  intro(key,()=>{showingIntro=false;schedule()})
 }
 $('#rules').onclick=()=>open(meta.title,guide(key,'<div class="rules"><b>'+esc(meta.goal)+'</b>'+meta.rules.map(t=>'<p>'+esc(t)+'</p>').join('')+'</div><details><summary>Card guide</summary>'+stack(meta.guide,'gallery')+'</details>'))
 $('#reset').onclick=()=>{
  open('Deal again?','<p>Start a fresh game at this table.</p><button id="deal" class="gold">New game</button>')
  $('#deal').onclick=start
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.matches('.close'))modal.close()
  if(b.dataset.points!=null){
   const i=+b.dataset.points
   open(i?who(i)+'’s score':'Your score',breakdown(state.players[i].slots)+'<p>Each green link is worth two stars. Gold markers show active position bonuses.</p>')
   return
  }
  const pick=b.closest('[data-pick]'),swap=b.closest('[data-swap]')
  if(pick){reviewPick(+pick.dataset.pick);return}
  if(swap){clearPeek();swapFrom=swapFrom===+swap.dataset.swap?null:+swap.dataset.swap;render();return}
  if(b.dataset.ref!=null)inspect(refs[b.dataset.ref],+b.dataset.hand)
  if(b.dataset.action!=null)submit(+b.dataset.action)
 })
 function clearPeek(){peek?.remove()}
 document.addEventListener('pointerover',e=>{
  const el=e.target.closest('[data-ref]')
  if(cancelReveal||!el||e.pointerType==='touch')return
  clearPeek()
  peek=document.createElement('div');peek.className='zoom preview'
  peek.innerHTML=cardHTML(refs[el.dataset.ref])
  ;(el.closest('dialog')||document.body).append(peek)
  const rect=el.getBoundingClientRect(),w=peek.offsetWidth
  peek.style.left=Math.max(6,rect.right+w+12<innerWidth?rect.right+8:rect.left-w-8)+'px'
  peek.style.top=Math.max(6,Math.min(innerHeight-w*1.4-8,rect.top+rect.height/2-w*.7))+'px'
 })
 for(const event of ['pointerout','click','scroll','keydown'])document.addEventListener(event,clearPeek,true)
 start()
}
