import {icon} from './icons.mjs?v=27'
import {browseCards} from './fan.mjs?v=29'
import {showCount} from './count-show.mjs?v=29'
import {scoringExample} from './learn.mjs?v=26'
import {specialDecision} from './decisions.mjs?v=23'
import {feedLine} from './feed.mjs?v=23'
import {installReading} from './longpress.mjs?v=23'
import {finalTable} from './final.mjs?v=29'
import {drawGroups,animateTable,dealOpening,fanHand,slideSwap,handPositions} from './table-motion.mjs?v=24'
import {installDrag} from './drag.mjs?v=29'
import {dreamFace,dreamArt} from './dream-face.mjs?v=29'
import {audioControls} from './sound.mjs?v=25'
import {updateTurn} from './turn.mjs?v=29'
import {guide} from './guide.mjs?v=24'
import {intro} from './intro.mjs?v=29'
import {reveal} from './reveal.mjs?v=23'
const catalog={
 lineup:['Des of All Trades','Party House · UFO 50',10,[
  'Des is a man of many talents. But what is the most optimal combination of his skills?',
  'DJ, diagnose, and defend your way to Des domination. Minutes to learn, a lifetime to optimize.'
 ],'#17385d'],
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
 root.innerHTML=`<div class="intro"><h2>Pick your game</h2><p>Play against computer rivals. Everyone starts with three cards.</p></div>
 <div class="games">${Object.entries(catalog).map(([id,[title,ref,art,hook,color]])=>`<a class="cover" href="?game=${id}" style="--accent:${color}">${id==='lineup'?'<img src="'+(window.artURL?.('packaging/posters/premiere.webp')??'packaging/posters/premiere.webp')+'" alt="">':'<img src="'+url(art)+'" alt="">'}<div><small>Inspired by ${ref}</small><h3>${title}</h3><p>${[hook].flat().join('</p><p>')}</p></div><b>Play</b></a>`).join('')}
 <a class="cover" href="sevens.html"><img src="${url(4)}" alt=""><div><small>Des original</small><h3>Three Sevens</h3><p>Use powers and shared tricks to make three different trios worth seven.</p></div><b>Play</b></a></div>`
}else{
 const mod=await import('./'+key+'.mjs?v=29.1')
 launch(mod)
}
function launch(M){
 const {meta}=M
 const six=key==='lineup'&&new URLSearchParams(location.search).get('limit')==='6'
 const rules=six?meta.rules.map(line=>line.replace('Keep all extras.',
  'If all teams are full, go straight to the final swap. Otherwise everyone with more than six cards chooses which extras to discard face up. Start with the active player and go clockwise. Discards do not use powers.')):meta.rules
 let live=new URLSearchParams(location.search).get('scores')==='live'
 const showScores=(v=state)=>key!=='lineup'||live||!!v?.winners.length
 const sound=key==='lineup'?audioControls($('nav')):null
 document.title=meta.title+' • Des Decisions'
 $('.issue').textContent=meta.title
 $('nav').hidden=false
 root.className='game '+key
 if(key==='lineup'){
  $('.bar h1').innerHTML='<span class="brandCards" aria-hidden="true">★</span> Des <em>of All Trades</em>'
  $('.bar>a').title='Browse games'
  $('#welcome').textContent='How to play'
  $('#rules').textContent='Rules'
  $('#history').textContent='Game log'
  $('#reset').textContent='New game'
 }
 let g,stream,q,pending,timer,state,dealt,speed='Normal',sent=false,refs=[],peek
 let mix=null,swapFrom=null,finalHand=null,finalPair=null,showingIntro=false,cancelReveal,epoch=0
 if(key==='lineup'){
  try{
   const saved=localStorage.getItem('des.pace')
   if(['Normal','Fast','Learn','Step'].includes(saved))speed=saved
  }catch{}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else schedule()})
 }
 const me=0, human=i=>i===me
 const who=i=>key==='lineup'?M.names[i]:['You','Ruby','Miles','Vera'][i]
 const requested=Number(new URLSearchParams(location.search).get('players'))
 let players=key==='lineup'&&Number.isInteger(requested)&&requested>=2&&requested<=6?requested:4
 const alias=s=>String(s??'').replace(/\bHost\b/g,'you')
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const txt=s=>esc(alias(s))
 function start(welcome=true){
  clearTimeout(timer);modal.close()
  stopReveal()
  showingIntro=welcome!==false
  const first=g?(g.starter+1)%players:0
  state=null
  g=key==='lineup'?M.create(Math.random,first,players):M.create(Math.random,first)
  if(key==='lineup')dealt=g.hands[0].length
  g.starter=first
  root.dataset.players=players
  root.style.setProperty('--rivals',players-1)
  if(six)g.handLimit=6
  g.lines=Array(players).fill('')
  stream=M.play(g)
  advance()
  if(showingIntro)intro(key,n=>{
   if(key==='lineup'&&n&&n!==players){
    players=n
    if(location.protocol.startsWith('http')){
     const path=new URL(location.href)
     path.searchParams.set('players',n)
     history.replaceState(null,'',path)
    }
    g=null;showingIntro=false
    start(false)
   }
   showingIntro=false;if(state.question)sound?.play('turn');if(key==='lineup')dealOpening(root,sound,speed,dealt,state,who);schedule()},M.cards,dreamFace,six,players)
 }
 function mixIndex(){
  return state.question.options.findIndex(o=>o.row.every((id,s)=>id===(mix[s]?.id??null)))
 }
 function advance(idx){
  mix=null;swapFrom=null;finalHand=null;finalPair=null
  clearTimeout(timer)
  const before=g.log.length
  const n=stream.next(idx)
  q=n.done?null:n.value
  plan(idx===undefined?0:g.log.length-before)
 }
 function plan(newEvents=0){
  if(q&&!human(q.i)){
   pending=M.bot(key==='lineup'?{...g,log:g.log.filter(e=>!e.quote)}:g,q)
   const say=M.speech?.(g,q,pending)
   g.lines[q.i]=say||q.title
   const silent=key==='lineup'&&['rps','guess'].includes(q.type)&&
    (q.type==='guess'?q.target!==g.seats.find(i=>i!==q.i):q.i!==g.turn||g.log[0]?.msg.includes('threw '))
   if(!silent)g.log.unshift({i:q.i,msg:g.lines[q.i],quote:true})
  }
  receive({...M.view(g,me),turn:g.turn,phase:q?.type,finalIndex:q?.finalIndex,active:q?.i,question:q?.i===me?q:null,winners:g.winners,
   newEvents,pace:speed,log:g.log.slice(0,75),lines:g.lines})
  schedule()
 }
 function schedule(){
  clearTimeout(timer)
  if(!showingIntro&&!cancelReveal&&q&&!human(q.i)&&speed!=='Step')
   timer=setTimeout(botStep,speed==='Fast'?270:speed==='Learn'?5500:
     key==='lineup'&&q.type==='rps'?850:key==='lineup'&&q.type==='guess'?1100:3400)
 }
 function botStep(){
  if(showingIntro||cancelReveal||!q||human(q.i))return
  if(modal.open||key==='lineup'&&(document.hidden||$('.cardReader'))){schedule();return}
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
  const arriving=v.question&&(!state?.question||state.round!==v.round||state.turn!==v.turn)
  function announce(){
   if(showingIntro)return
   if(key==='lineup'&&$('#browseChoices')&&!modal.open)showFan(v.question)
   if(!sound)return
   if(v.winners.length)sound.play(v.winners.includes(me)?'win':'finish')
   else if(arriving)sound.play($('.cue').dataset.signal==='move'?'respond':'turn')
  }
  const apply=(wait=false)=>{
   const old=state
   const origins=key==='lineup'&&old?handPositions(root,old.hand):null
   state=v;sent=false;render()
   if(origins&&events.length)fanHand(root,v,origins)
   if(key==='lineup'&&!showingIntro)animateTable(root,old,v,events,sound,live,who)
   if(key==='lineup'&&v.winners.length&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    showCount(v,who,sound,()=>{render();announce();$('.cue').scrollIntoView({block:'nearest'})})
   }else if(!wait)announce()
  }
  if(modal.open&&modal.dataset.kind==='act')modal.close()
  // Animate only cards announced in the public log, never a private peek or pick.
  const events=v.log.filter(e=>!e.quote).slice(0,v.newEvents||0).reverse()
  sound?.action(events)
  if(key==='lineup'){
   const trade=events.find(e=>e.trade&&e.target!=null)
   if(trade){
    const {i,from,target,slot}=trade
    apply()
    sound.play('pass')
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const cards=[[i,from],[target,slot]].map(([j,s])=>root.querySelector('[data-owner="'+j+'"] [data-slot="'+s+'"] .playing'))
     if(cards.every(Boolean))cards.forEach((card,k)=>{
      const to=card.getBoundingClientRect(),old=cards[1-k].getBoundingClientRect()
      card.animate([{transform:'translate('+(old.x-to.x)+'px,'+(old.y-to.y)+'px) scale('+(old.width/to.width)+')',transformOrigin:'top left',opacity:.55},{transform:'none',opacity:1}],{duration:v.pace==='Fast'?240:680,easing:'ease-out'})
     })
    }
    return
   }
   const move=events.find(e=>e.swap||e.msg.startsWith('rearranged '))
   if(move&&move.i!==me){
    const row=state.players[move.i].slots
    const shifts=row.map((c,s)=>v.players[move.i].slots[s]?.id!==c?.id?s:-1).filter(s=>s>=0)
    apply()
    if(shifts.length>=2&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const places=Array.from({length:6},(_,s)=>root.querySelector((move.i?'.p'+move.i:'.pitch')+' [data-slot="'+s+'"]'))
     const origins=shifts.slice()
     shifts.forEach(s=>{
      const k=origins.findIndex(old=>row[old]?.id===v.players[move.i].slots[s]?.id)
      if(k<0)return
      const a=places[origins.splice(k,1)[0]].getBoundingClientRect(),b=places[s].getBoundingClientRect()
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
  const drawn=key==='lineup'?drawGroups(events).find(g=>g.i===i)?.count??0:0
  const discarded=msg.startsWith('discarded ')
  const danger=discarded||/^(removed|stole|replaced) /.test(msg)||/^(crashed|repeated|missed)/.test(msg)
  const backs=key==='lineup'&&$('.p'+i+' .hiddenCards')
  const seat=i===me?'.myrow':'.p'+i+(backs?.offsetWidth?' .hiddenCards':' .profile')
  const spot=(player,slot)=>$((player?'.p'+player:'.pitch')+' [data-slot="'+slot+'"]')
  const targetCard=key==='lineup'&&event.target!=null&&event.gift==null&&spot(event.target,event.slot)?.querySelector('.playing')
  const selected=key==='lineup'&&i===me&&event.hand!=null&&$('.hand [data-hand="'+event.hand+'"]')
  const departure=key==='lineup'&&(event.gift!=null||event.old!=null)?spot(event.target??i,event.slot)?.querySelector('.playing'):null
  const source=dropOrigin||targetCard||selected||(key==='lineup'&&msg.startsWith('recovered ')?$('.middleCards .playing'):null)|| (simultaneous||/^(flipped|drew|crashed|repeated|blocked a crash|recovered)/.test(msg)?$('.arena'):
    (i===me&&findCard('.hand',c))||$(seat))
  dropOrigin=null
  let title=simultaneous?'Everyone reveals':who(i)+(discarded?' · Discard':msg.startsWith('played ')?' · Play':' · '+esc(c.name))
  const hit=key==='lineup'?event.target??-1:-1
  let result=simultaneous?group.map(e=>who(e.i)+' · '+esc(e.card.name)).join(' / '):
    events.slice(events.indexOf(event)).filter(e=>e===event||!e.msg.startsWith('drew ')).slice(0,2).map(e=>who(e.i)+' '+txt(e.msg)).join(' · ')
  let content=(simultaneous?group:[event]).map(e=>'<div class="zoom">'+cardHTML(e.card)+'</div>').join('')
  if(key==='lineup'){
   const dest=event.gift!=null?hit:i
   const out=M.getCard(event.removed??event.old)
   const played=M.getCard(event.placed)??c
   if(discarded){
    title=whose(i)+' hand → Discard pile'
    result='Hand limit · '+c.name+' leaves without using a power.'
   }else if(event.blocked!=null){
    title=who(i)+' · Attack blocked'
    content=(out?transfer(out,'Discard pile','discard'):'')+transfer(c,whose(i)+' team','team')
    result=who(i)+' stopped '+M.cards[event.blocked].name+'. Defender now protects adjacent teammates.'+(event.blocked===11?' The gift stays in hand.':'')
   }else if(out){
    title=event.gift!=null?who(i)+' · On the House':who(i)+' · Replace'
    content=transfer(out,'Discard pile','discard')+transfer(played,whose(dest)+' team','team')
    result=event.final?'Final replacement · Scoring only. No play power.':event.gift!=null?giftText(c):effectText(c,dest,state.question?.extra)
   }else if(hit>=0){
    const steal=event.delta>0
    title=whose(hit)+' team → '+(steal?whose(i)+' hand':'Discard pile')
    result=who(i)+' '+(steal?'took ':'discarded ')+(c.height>1?'all '+c.height+' Chefs':c.name)+'. '+(steal?'No power until played. ':'')+(live?who(hit)+' · '+state.players[hit].score+' → '+v.players[hit].score:'')
   }else if(event.offer){
    title=whose(i)+' hand · Dinner'
    result=who(i)+' '+txt(msg)
   }else if(msg.startsWith('recovered ')){
    title='Discard pile → '+whose(i)+' hand'
    result=c.name+' can be played later.'
   }else if(msg.startsWith('played ')){
    if(played.height>1)content='<div class="zoom">'+cardHTML(played)+'</div>'
    const old=state.players[i],now=v.players[i]
    const detail=changes(old.slots,now.slots)
    title=live?whose(i)+' team · '+old.score+' → '+now.score:whose(i)+' team · '+c.name
    result=live?[detail,drawn?'Draw '+drawn:''].filter(Boolean).join(' · ')||txt(msg):effectText(c,i,state.question?.extra)
    if(!live&&drawn>1)result=who(i)+' drew '+drawn+' cards.'
   }else if(msg.startsWith('asked for ')){
    title='Gluten-free Menu → '+whose(i)+' hand'
    result=txt(who(i)+' '+msg)

   }
  }
  cancelReveal=reveal({content,title,result,source,departure,kind:danger?'danger':'',fast:v.pace==='Fast',pause:v.pace==='Step',
   land(){
    if(ticket!==epoch)return
    apply(true)
    if(simultaneous)return $('.arena')
    if(key==='lineup'){
     if(event.slot!=null&&(msg.startsWith('played ')||event.blocked!=null||event.gift!=null)){
      const incoming=spot(event.gift!=null?hit:i,event.slot)
      return event.old!=null||event.removed!=null?[$('.middleCards'),incoming]:incoming
     }
     if(discarded||msg.startsWith('removed '))return $('.middleCards')
     if(/^(stole|recovered|asked for) /.test(msg)){
      return i?$(seat):$('.hand [data-hand="'+(v.hand.length-drawn-1)+'"]')||$('.myrow')
     }
    }
    const row=i===me?'.yours':'.p'+i+' .public'
    return findCard('.middleCards',c)||(!discarded&&findCard(row,c))||findCard('.feed',c)||$(seat)
   },
   finish(){if(ticket===epoch){cancelReveal=null;announce();schedule()}}
  })
 }
 function cardHTML(c){
  if(key==='lineup')return dreamFace(c)
  const a=+c.art, color=/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#245284'
  return `<div class="poker ${c.condition?'combo':''}" style="--suit:${color}"><div class="nameplate" style="font-size:${Math.min(12,145/c.name.length)}cqw">${esc(c.name)}</div><img src="${url(a>=0&&a<15?a:1)}" alt=""><b class="pip" style="font-size:${Math.min(20,39/String(c.badge).length)}cqw">${esc(c.badge)}</b><strong>${esc(c.suit)}</strong><span style="font-size:${c.text.length>86?6.2:c.text.length>59?7:8}cqw">${esc(c.text)}${c.condition?'<em>'+esc(c.condition)+'</em>':''}</span></div>`
 }
 function card(c,cls='',hand=-1,points){
  const id=refs.push(c)-1
  return `<button class="playing ${cls}" aria-label="${esc(c.name+(c.height>1?', stack of '+c.height+' cards':'')+' '+c.badge+' '+(c.suit||c.power)+(key==='lineup'?' · '+c.condition:''))}" data-ref="${id}" data-hand="${hand}" draggable="${key==='lineup'&&hand>=0}">${key==='lineup'?dreamFace(c,points):cardHTML(c)}</button>`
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
 function inspect(c,k,el){
  const actions=state.question?.options.map((o,i)=>o.hand===k&&k>=0?button(o,i):'').join('')
  if(six&&state.question?.type==='trim'&&actions){
   open('Discard '+c.name+'?', '<div class="transferCards">'+transfer(c,'Discard pile','discard')+'</div><p>This leaves your hand without using its power.</p>'+actions,'act')
   return
  }
  if(key==='lineup'&&state.question?.type==='offer'&&actions){
   const dest=whose(state.question.j)+' hand'
   open('Give '+c.name+'?', '<div class="transferCards">'+transfer(c,dest,'take')+'</div><p>They can play it on a later turn.</p>'+actions,'act')
   return
  }
  if(key==='lineup'&&state.question?.type==='gift'&&actions){
   const {j,slot}=state.question,team=state.players[j].slots
   const outgoing=team[slot]
   const target=outgoing.height>1?'stack of '+outgoing.height+' Chefs':outgoing.name
   const cards=transfer(outgoing,'Discard pile','discard')+transfer(c,whose(j)+' team','team')
   const hint=M.blockSpots(ids(team),slot).length?' Defender can block both moves.':''
   open('Replace '+whose(j)+' '+target+'?', '<div class="transferCards">'+cards+'</div><p class="transferHint">'+esc(giftText(c)+hint)+'</p>'+actions,'act')
   return
  }
  if(key==='lineup'){
   const timing=c.timing==='score'?'Score from the current layout. Check printed stars only.':
    c.timing==='guard'?'Hold until attacked. You need an empty spot to block. Adjacent means above, below, left or right.':
    'Use once when you play him from your hand onto your team.'
   const cell=el.closest('[data-slot]')
   let explanation='<p>'+timing+'</p>'
   if(cell?.querySelector('.protectedCard'))explanation='<p>Protected by Defender. Rivals can’t target this teammate.</p>'+explanation
   if(cell&&!(mix&&cell.closest('.yours'))&&showScores()){
    const owner=+cell.parentElement.dataset.owner
    const {n,math,source,addedBy}=cardMath(state.players[owner].slots,+cell.dataset.slot)
    const notes=[addedBy,source].filter(Boolean)
    explanation='<p class="cardPoints">'+(notes.length?math+' = ':'')+n+' ★</p>'+
     (notes.length?'<p class="cardReason">'+esc(notes.join(' · '))+'</p>':'')+explanation
   }
   open(c.name,'<div class="zoom">'+cardHTML(c)+'</div>'+explanation+(actions||''),actions?'act':'info')
   return
  }
  open(actions&&discarding()?'Discard '+c.name+'?':c.name,`<div class="zoom">${cardHTML(c)}</div>${actions&&discarding()?'<p>This card will leave your hand without using its power.</p>':''}${actions||''}`,actions?'act':'info')
 }
 function button(o,i){
  if(discarding()&&Number.isInteger(o.hand))return '<button data-action="'+i+'" class="action">Discard '+esc(state.hand[o.hand].name)+'</button>'
  const t=Number.isInteger(o.target)?who(o.target):''
  return `<button data-action="${i}" class="action">${o.card&&key!=='lineup'?'<img src="'+url(+o.card.art)+'" alt="">':''}<span><b>${t&&!alias(o.label).includes(t)?t+' · ':''}${txt(o.label)}</b>${o.desc?'<small>'+txt(o.desc)+'</small>':''}</span></button>`
 }

 const ids=row=>Object.assign(row.map(x=>x?.id??null),{spots:M.layout(row)})
 const total=row=>M.score(ids(row))
 function cardMath(row,s){
  const r=ids(row), neighbors=M.around(r,s)
  const supporters=neighbors.filter(k=>M.builds(r[s],r[k]))
  const boosts=neighbors.filter(k=>M.doubles(r[k],r[s],M.vertical(r,s,k)))
  const names=spots=>spots.map(k=>row[k].name.replace(' Des','')).join(' + ')
  const added=M.plus(r,s)
  const subtotal=row[s].stars+(added?' + '+added:'')
  const math=boosts.length?(added?'('+subtotal+')':subtotal)+' × 2':subtotal
  return {n:M.localScore(r,s),math,addedBy:added?'+'+added+' from '+(row[s].height>1?'extra Chefs':names(supporters)):'',
   source:boosts.length?'×2 from '+names(boosts)+(boosts.length>1?' · one double':''):''}
 }
 function breakdown(row){
  const r=ids(row)
  const tiles=row.map((c,s)=>{
   if(!c)return '<li class="openSpace">Empty</li>'
   const {n,math,source}=cardMath(row,s)
   return '<li><div><img alt="" src="'+dreamArt(c.id)+'"><strong>'+n+' ★</strong></div><b>'+esc(c.name.replace(' Des',''))+'</b><span>'+math+'</span>'+(source?'<small>'+esc(source)+'</small>':'')+'</li>'
  }).join('')
  const sum=M.score(r)
  return '<div class="localScore"><p>Score in any order. Diagonals never count.</p><ol>'+tiles+'</ol>'+
   '<div class="mathTotal"><strong>Total '+sum+' ★</strong></div>'+
   '<div class="mathKey"><p><b>Add first</b> Count every matching neighbor. Check printed stars only.</p>'+
   '<p><b>Double last</b> Double this Des’s subtotal once, even with both Ref and Captain.</p></div></div>'
 }
 function scoreButton(i){
  if(!showScores()||!i&&mix)return ''
  const amount=state.players[i].score
  return '<button class="score" data-points="'+i+'" title="See each Des’s score">'+esc(amount)+'</button>'
 }
 function team(i){
  const row=!i&&mix?mix:state.players[i].slots,p=state.question,r=ids(row),extra=M.bonuses(r)
  const remix=!i&&!!mix,placing=!i&&p?.type==='place',blocking=!i&&p?.type==='block'
  return '<div data-owner="'+i+'" class="formation public '+(i?'':'yours')+'">'+M.positions(r).map(({slot:s,point})=>{
   const c=row[s]
   const lock=!state.winners.length&&state.phase!=='finalSwap'&&!state.closing&&M.isProtected(r,s)
    ?'<i class="protectedCard" role="img" aria-label="Protected by Defender">'+icon(5)+'</i>':''
   let pick=-1
   if(!i&&p?.type==='tradeOut')pick=p.options.findIndex(o=>o.slot===s)
   if(blocking)pick=p.options.findIndex(o=>o.block==='place'&&o.slot===s)
   if(remix&&finalHand!=null)pick=p.options.findIndex(o=>o.hand===finalHand&&o.slot===s)
   if(placing)pick=p.options.findIndex(o=>o.point===point)
   if(p?.type==='target'&&i)pick=p.options.findIndex(o=>o.slot===s&&o.target===i)
   // Show only printed values until an arrangement is committed.
   const action=pick>=0?'data-pick="'+pick+'"':remix&&!finalPair?'data-mix="'+s+'"':''
   const threat=(!i&&p?.trade&&p.type==='target'&&p.from===s)||p?.slot===s&&(!i&&p.type==='block'||p.type==='gift'&&p.j===i)
   const location='grid-column:'+(s%3+1)+';grid-row:'+(Math.floor(s/3)+1)
   const label=(blocking&&pick>=0?'Block here':placing&&pick>=0?'Play here':remix?'Swap here':'Empty spot')+' · '+(s<3?'top ':'bottom ')+['left','center','right'][s%3]
   return '<div data-slot="'+s+'" data-point="'+point+'" style="'+location+'" class="position'+(action?' available':'')+(remix&&(swapFrom===s||finalPair?.includes(s))?' selected':'')+(threat?' underAttack':'')+'" '+action+'>'+
    (c?card(c,showScores()&&!remix&&extra[s]?'boosted':'',-1,c.stars+(remix||!showScores()?0:extra[s])):'<button class="vacant" '+(action?'':'tabindex="-1"')+' aria-label="'+label+'">'+(action?'+':'')+'</button>')+lock+'</div>'
  }).join('')+'</div>'
 }
 let dropOrigin=null
 function placement(k,origin=null){
  const p=state.question
  if(p?.type==='tradeOut'){submit(k);return}
  if(p?.trade&&p.type==='target'){
   const {target,id}=p.options[k],offer=M.getCard(p.gift),take=M.getCard(id)
   open('Trade with '+who(target)+'?', '<div class="transferCards">'+transfer(offer,whose(target)+' team','team')+transfer(take,'Your team','take')+'</div><p>Swap spots across teams. No play powers. '+(state.players[target].slots.every(Boolean)?'A full team can’t block.':'Defender can block.')+' You still remix your team.</p>'+button({label:'Offer trade'},k),'act')
   return
  }
  if(p?.type==='finalSwap'){
   const {id,old}=p.options[k],out=M.getCard(old)
   const cards=transfer(out,'Discard pile','discard')+transfer(M.cards[id],'Your team','team')
   const detail=out.height>1?'Discard all '+out.height+' Chefs. ':''
   open('Final replacement?', '<div class="transferCards">'+cards+'</div><p class="transferHint">'+detail+'Scoring only. No play power or further swap.</p>'+button({label:'Confirm replacement'},k),'act')
   return
  }
  if(p?.type==='block'){
   const before=state.players[0].slots
   const protectedName=before[p.slot]?.name??(p.c===8?'your team':'your hand')
   const show=transfer(M.cards[5],'Your team','team')
   open('Save '+protectedName+'?', '<div class="transferCards">'+show+'</div><p class="transferHint">Block now. Defender stays here and protects adjacent teammates, except other Defenders.</p>'+
    button({label:'Play Defender and block'},k),'act')
   return
  }
  if(p?.type==='place'&&!state.players[0].slots[p.options[k].slot]){dropOrigin=origin;submit(k);dropOrigin=null}
  else reviewPick(k)
 }
 function selectDes(k,dragging=false){
  if(cancelReveal||showingIntro)return
  clearPeek()
  if(state.question?.type==='finalSwap'){
   if(finalPair)return
   finalHand=k
   sound?.play('pickup')
   if(dragging)swapFrom=null
   if(swapFrom!=null){
    const slot=swapFrom
    swapFrom=null
    render()
    placement(state.question.options.findIndex(o=>o.hand===k&&o.slot===slot))
   }else render()
   return
  }
  if(state.question?.type==='place')advance(-1)
  if(state.question?.type!=='play')return
  const j=state.question.options.findIndex(o=>o.hand===k)
  if(j>=0){sound?.play('pickup');submit(j)}
 }
 function changes(before,after){
  const parts=[]
  const x=M.bonuses(ids(before)),y=M.bonuses(ids(after))
  for(let i=0;i<6;i++){
   const old=before[i],next=after[i],a=(old?.stars||0)+x[i],b=(next?.stars||0)+y[i]
   if(old?.id!==next?.id){
    if(old&&a)parts.push(old.name.replace(' Des','')+' −'+a)
    if(next&&b)parts.push(next.name.replace(' Des','')+' +'+b)
   }else if(a!==b)parts.push(next.name.replace(' Des','')+(b>a?' +':' −')+Math.abs(b-a))
  }
  return parts.join(' · ')
 }
 function cornerHint(){
  const p=state.question
  if(p?.type==='offer')return 'No '+M.getCard(p.request).name+'. Choose a card to give '+who(p.j)+'.'
  if(p?.type==='tradeOut')return 'Pick one of your teammates to trade, or skip straight to Remix.'
  if(p?.type==='trim')return 'Keep six. Discards go face up and use no power.'
  if(p?.type==='finalSwap'){
   if(finalHand!=null)return 'Choose a teammate to discard for '+state.hand[finalHand].name+'. Scoring only.'
   if(finalPair)return mix[finalPair[1]].name+' and '+mix[finalPair[0]].name+' will trade places.'
   if(swapFrom!=null)return 'Choose a second Des to swap with '+mix[swapFrom].name+'.'
   return state.hand.length?'Swap two teammates or replace one from hand. Scoring only.':'Swap two teammates or keep your team.'
  }
  if(state.closing)return 'Deck empty. Fill a spot. Only scoring powers apply.'
  if(p?.type==='block')return p.hint+' Place Defender to block now and guard his neighbors.'
  if(p?.type==='place'&&p.c===13)return p.hint
  if(p?.type==='place'&&state.players[0].slots.every(Boolean))return 'Choose a teammate to discard and replace.'
  if(p?.type==='place')return p.extra&&p.c===3?'No second FastPass. Still draw 1 after this play.':state.played.condition
  if(p?.type==='remix')return swapFrom==null?'Swap any two spots. Finish when ready.':'Swap with '+(mix[swapFrom]?.name||'the empty spot')+'.'
  if(p?.type==='play'&&p.options.length===1&&p.options[0].pass)return p.hint
  if(p?.type==='play'&&p.extra)return 'Play another Des, then draw 1. Or skip both.'
  if(p?.type==='play'&&p.options.some(o=>o.pass)){
   const stackable=p.options.some(o=>o.id===13)&&state.players[0].slots.some(c=>c?.height)
   return stackable?'Replace, stack a Chef or pass.':p.hint
  }
  if(p?.type==='play')return 'You drew 1. Choose a Des, then an empty spot.'
  if(p?.type==='target'){
   const hint=p.trade?'Trade '+M.getCard(p.gift).name+' for a highlighted rival teammate.':p.c===12?'Correct guess! Steal from '+whose(p.j)+' team into your hand.':p.hint
   const guarded=state.players.some((player,i)=>i&&(p.j==null||p.j===i)&&player.slots.some((c,s)=>c&&M.isProtected(ids(player.slots),s)))
   return hint+(guarded?' Locked cards are protected.':'')
  }
  if(p?.type==='rps')return 'Choose your throw. First to two wins a steal.'
  return p?.hint
 }
 function whose(i){return i?who(i)+'’s':'Your'}
 function giftText(c){
  if(c.timing==='guard')return 'A gifted Defender scores 0 stars but guards adjacent teammates.'
  if(c.timing==='score')return 'The gift still scores. '+c.condition
  return 'Gifts score stars. '+c.power+' won’t activate.'
 }
 function effectText(c,i,extra=false){
  if(c.id===3&&extra)return 'Draw 1 to finish the first FastPass.'
  if(c.timing==='score')return c.power+' now scores for '+(i?who(i):'you')+'.'
  if(c.id===5)return 'Defender guards adjacent teammates. He and other Defenders can still be targeted.'
  return state.closing?'Deck empty. Skip play powers.':who(i)+(i?' uses ':' use ')+c.power+' now.'
 }
 function transfer(c,destination,kind){
  return '<div class="transferCard '+kind+'"><div class="zoom">'+cardHTML(c)+'</div><b>→ '+esc(destination)+'</b></div>'
 }
 function reviewPick(k){
  const p=state.question,o=p.options[k],placing=p.type==='place',j=o.target??0
  const before=state.players[j].slots,outgoing=before[o.slot]
  const incoming=placing?state.played:null,steal=(p.c===8||p.c===12)&&!placing
  if(!placing&&p.c===11){
   const subject=outgoing.height>1?'stack of '+outgoing.height+' Chefs':outgoing.name
   open('Target '+whose(j)+' '+subject+'?', '<div class="transferCards">'+transfer(outgoing,'Discard pile','discard')+'</div><p>Next, choose a replacement from your hand.</p>'+button({label:'Choose replacement'},k),'act')
   return
  }
  if(placing&&incoming.id===13&&outgoing.height){
   open('Add a Chef?', '<div class="transferCards">'+transfer(incoming,'Your stack','team')+'</div><p>This uses your play. The '+(outgoing.height+1)+' Chefs stay in one spot and move together.</p>'+button({label:'Add to stack'},k),'act')
   return
  }
  const title=(incoming?'Replace ':steal?'Steal ':'Discard ')+(j?whose(j)+' ':'')+outgoing.name+'?'
  const show=transfer(outgoing,steal?'Your hand':'Discard pile',steal?'take':'discard')+
   (incoming?transfer(incoming,whose(j)+' team','team'):'')
  const hint=outgoing.height>1?'All '+outgoing.height+' Chefs go to '+(steal?'your hand.':'the discard pile.'):(placing?effectText(incoming,j,p.extra):steal?'Use its power when you play it.':'The spot stays empty.')
  const room=!placing&&M.blockSpots(ids(before),o.slot).length
  const confirm=placing?'Play '+incoming.name:steal?'Take into hand':'Send to discard'
  open(title,'<div class="transferCards">'+show+'</div><p class="transferHint">'+esc(hint)+'</p>'+
    (placing||p.c===8?'':room?'<p>A Defender from hand could block here.</p>':'<p>No room for Defender. This attack can’t be blocked.</p>')+button({label:confirm},k),'act')
  modal.classList.toggle('danger',!incoming&&!steal)
 }
 const fanIndex=new WeakMap()
 function showFan(p){
  browseCards({p,trash:g.trash,cards:M.cards,who,modal,open,sound,initial:fanIndex.get(p)??0,
   remember:p?i=>fanIndex.set(p,i):null})
 }
 function decision(p){
  if(!p)return ''
  const opts=p.options
  if(key==='lineup'){
   if(p.type==='target'&&p.trade)return '<button id="changeOffer">Change offer</button>'
   if(p.type==='tradeOut')return button({label:'Skip trade · Remix only'},opts.findIndex(o=>o.pass))
   if(p.type==='offer')return ''
   if(p.type==='trim'||p.type==='play'&&!p.extra)return ''
   if(p.type==='remix'){
    const k=mixIndex()
    return '<button id="undoMix">Reset positions</button><button class="action" id="lockMix" data-action="'+k+'">Finish Remix</button>'
   }
   if(p.type==='guess'||p.type==='rps')return specialDecision({...p,rivals:players-1},who)
   if(['request','inspect','recover'].includes(p.type)){
    return '<button id="browseChoices">'+(p.type==='request'?'Choose a Des':p.type==='recover'?'Browse discard pile':'View '+whose(p.j)+' hand')+'</button>'
   }
   if(p.type==='target'||p.type==='place')return ''
   if(p.type==='block'){
    if(p.c===1){
     const take=M.getCard(p.gift),give=state.players[0].slots[p.slot]
     return '<div class="giftNote"><img src="'+dreamArt(take.id)+'" alt=""><span>'+esc(take.name)+' joins your team. '+esc(give.name)+' goes to '+who(p.attacker)+'.</span></div>'+button({label:'Allow trade'},opts.findIndex(o=>o.block==='pass'))
    }
    const incoming=M.cards[p.gift]
    const detail=incoming?'<div class="giftNote"><img src="'+dreamArt(p.gift)+'" alt=""><span><b>Allow the gift</b> · '+incoming.name+' joins your team.<br>'+esc(giftText(incoming))+'</span></div>':''
    const k=opts.findIndex(o=>o.block==='pass')
    return detail+button({label:'Let it through',desc:opts[k].desc},k)
   }
  }
  return opts.map((o,i)=>Number.isInteger(o.hand)?'':button(o,i)).join('')
 }
 function player(i){
  const p=state.players[i],active=state.active===i
  const auditing=state.question?.type==='guess'&&state.question.target===i
  if(key==='lineup')return `<article class="seat p${i} ${active?'lit':''} ${auditing?'counting':''}">
   <div class="profile"><h3><i aria-hidden="true">${who(i)[0]}</i>${who(i)}</h3>
   <span class="teamCount" aria-label="${p.slots.filter(Boolean).length} of 6 played">${p.slots.filter(Boolean).length}/6</span>
   ${scoreButton(i)}</div><div class="rivalMat"><div class="hiddenCards" aria-hidden="true"><i></i><i></i><i></i></div>${team(i)}</div></article>`
  return `<article class="seat p${i} ${active?'lit':''}"><div class="profile">${key==='lineup'?'':i?'<img src="cards/p'+(i-1)+'.webp" alt="">':'<b class="avatar">H</b>'}<div><h3>${who(i)} <small>${human(i)?'LIVE':'AI'}</small></h3><div class="detail">${txt(p.detail)}</div></div>${p.slots?scoreButton(i):'<strong class="score">'+esc(p.score)+'</strong>'}</div>
  ${p.slots?team(i):p.cards?.length?stack(p.cards,'public'):''}
  <div class="bubble">${human(i)?active?'Making a choice…':'At the table':txt(state.lines[i]||'Waiting for my turn.')}</div></article>`
 }
 function logLine(e){
  if(key==='lineup'&&e.audit){
   const {rivals,guess,actual}=e.audit
   const hits=actual.filter((n,k)=>guess[k]===n).length
   return '<div class="auditSlip"><b>'+who(e.i)+' · Audit '+hits+'/'+rivals.length+'</b><span>'+(e.eligible?e.eligible+(e.eligible===1?' target':' targets'):hits?'No team cards':'No matches')+'</span>'+
    '<div><strong>Rival</strong><strong>Guess</strong><strong>Hand</strong>'+
    rivals.map((j,k)=>'<span>'+who(j)+'</span><span>'+guess[k]+'</span><span class="'+(actual[k]===guess[k]?'right':'wrong')+'">'+actual[k]+(actual[k]===guess[k]?' ✓':' ×')+'</span>').join('')+'</div></div>'
  }
  if(key==='lineup')return feedLine(live?e:{...e,msg:e.msg.replace(/ [(][+−-]?\d+ ★[)]\.$/,'.')},who,txt,card)
  if(e.quote)return '<div class="line quote"><div><b>'+who(e.i)+'</b> “'+txt(e.msg)+'”</div></div>'
  return `<div class="line">${e.card?card(e.card):''}<div><b>${who(e.i)}</b> ${txt(e.msg)}</div></div>`
 }
 function finalControls(p){
  if(p?.type!=='finalSwap')return ''
  const k=finalPair?p.options.findIndex(o=>o.a===finalPair[0]&&o.b===finalPair[1]):0
  const undo=finalPair||swapFrom!=null||finalHand!=null?'<button id="undoMix">'+(finalPair?'Undo':'Cancel')+'</button>':''
  const confirm=swapFrom==null&&finalHand==null?'<button id="lockMix" data-action="'+k+'">'+(finalPair?'Confirm swap':'Keep my team')+'</button>':''
  return '<div class="swapActions">'+undo+confirm+'</div>'
 }
 function finalOrder(v){
  const start=(v.active-v.finalIndex+players)%players
  const order=v.players.map((_,k)=>{
   const i=(start+k)%players
   const status=k<v.finalIndex?'done':k===v.finalIndex?'current':'waiting'
   return '<li class="'+status+'" '+(status==='current'?'aria-current="step"':'')+'><b>'+(status==='done'?'✓':k+1)+'</b>'+who(i)+'</li>'
  })
  return '<ol class="swapOrder" aria-label="Final swap order">'+order.join('')+'</ol>'
 }
 function render(){
  root.classList.toggle('discarding',discarding())
  clearPeek()
  if(!modal.open)refs=[]
  const v=state,p=v.question,a=v.active,my=v.players[me],won=v.winners?.length
  const finale=key==='lineup'&&v.phase==='finalSwap'
  const title=won?v.winners.map(who).join(' & ')+(v.winners.length===1&&v.winners[0]!==me?' wins!':' win!'):p?txt(p.title):finale?who(a)+'’s final swap':who(a)+'’s turn'
  const opts=p?.options||[], handOpts=opts.some(o=>Number.isInteger(o.hand))
  if(key==='lineup'&&(p?.type==='remix'||p?.type==='finalSwap')&&!mix)mix=M.clone(my.slots)
  const pass=key==='lineup'&&p?.type==='play'&&!p.extra?opts.findIndex(o=>o.pass):-1
  const next=finale?'':decision(p)
  const step=!won&&!p&&(speed==='Step'||key==='lineup')?'<button id="step" aria-label="Advance one move">Next move <span aria-hidden="true">›</span></button>':''
  const tip=key==='lineup'&&!v.closing&&v.hand.length&&v.hand.every(c=>c.id===5)&&['play','finalSwap'].includes(p?.type)?'Defend only':p?.type==='finalSwap'?'Tap or drag to replace':six&&p?.type==='trim'?'Tap a card to discard':key==='lineup'&&p?.type==='play'?'Drag or tap to play':key==='lineup'&&p?.type==='place'?'Tap to switch cards':''
  root.dataset.scoring=showScores()?'live':'end'
  root.classList.toggle('closingRound',key==='lineup'&&!!v.closing&&!won&&!finale)
  root.classList.toggle('finalSwap',finale)
  root.dataset.phase=p?.type||(won?'finished':'waiting')
  root.innerHTML=`
  <div class="mat"><div class="headline"><b>${finale?'Final swap '+(v.finalIndex+1)+'/'+players:'Round '+v.round}${six&&!finale?'<small class="limitFlag">6 max</small>':''}</b><strong>${esc(meta.goal)}</strong>
  ${key==='lineup'&&!won?'<label class="paces scoring">Score <select id="scoring" aria-label="When to show scores"><option value="end">At end</option><option value="live" '+(live?'selected':'')+'>Live</option></select></label>':''}
  ${won&&key==='lineup'?'<button id="replayCount">Replay count</button>':'<label class="paces">Pace <select id="speed">'+['Normal','Learn','Fast','Step'].map(x=>'<option '+(speed===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'}</div>
  ${key==='lineup'&&v.closing&&!won&&!finale?'<div class="closingNote" role="status">Final turns · Fill one gap at a time. Only scoring powers apply.</div>':''}
  <div class="rivals">${v.players.slice(1).map((_,k)=>player(k+1)).join('')}</div>
  ${key==='lineup'?`<div class="zones"><section class="shared" aria-label="Shared piles">
   <div class="pile"><div class="backcard dreamBack" aria-hidden="true"></div><span title="${g.refilled?'Discards reshuffled once. If this deck runs out, fill gaps without powers.':'Draw pile'}">${g.refilled?'Reshuffled':'Deck'} · ${g.deck.length}</span></div>
   <div class="pile middleCards">${v.center.length?card(v.center[0]):'<div class="emptyPile"></div>'}<button id="deckView">Discard · ${g.trash.length}</button></div>
  </section>
  <section class="personal" aria-label="Your play area"><div class="arena pitch">
   <div class="lineupHome"><div class="myrow"><h3>Your team <small>${my.slots.filter(Boolean).length}/6</small> ${scoreButton(0)}</h3><span>${mix&&live&&!finale?'Score after Remix':''}</span></div>${team(0)}</div>
   </div>`:`<div class="arena">
  <div class="section"><h2>${txt(v.caption)}</h2><span>${txt(v.status)}</span></div>
  ${v.center.length?stack(v.center,'middleCards'):'<div class="middleCards"><div class="backcard" aria-label="Deck">D</div></div>'}
  ${['deal','match','draft','boom'].includes(key)?'':'<p class="tableNote">'+txt(v.note)+'</p>'}
  <div class="myrow"><h3>You · ${esc(my.score)}</h3><span>${txt(my.detail)}</span></div>
  ${stack(my.cards,'public yours')}</div>`}
  <div class="cue ${p||won?'yours':''}"><h2>${title}</h2><span>${won?(key==='lineup'?'Every team has six full spots.':esc(meta.goal)):p?txt(key==='lineup'?cornerHint():p.hint):''}</span>
  ${finalControls(p)}
  ${pass>=0?'<button id="passTurn" data-action="'+pass+'">Pass</button>':''}
  ${key==='lineup'&&p?.type==='place'?'<button id="changeDes">Change card</button>':''}
  ${won?'<button id="again">Play again</button>':step}</div>
  ${next?'<div class="options">'+next+'</div>':''}
  <div class="handarea">${key==='lineup'? `<div class="handHeading"><h2>Your hand <small>${v.hand.length}</small></h2><span>${tip}</span><span class="touchHint">Hold to read</span></div>`:''}<div class="rail"><h2>Your hand</h2><p>${discarding()?'Pick a card to discard, then confirm.':key==='lineup'&&p?.type==='place'?'Tap another card to switch.':handOpts?'Choose a highlighted card.':'Tap a card to read it.'}</p></div>
  <div class="stack hand">${v.hand.map((c,k)=>card(c,finalHand===k?'held':key==='lineup'&&p?.type==='block'?(c.id===5?'selectable':'dim'):key==='lineup'&&!v.closing&&c.id===5&&['play','place','finalSwap'].includes(p?.type)?'dim':key==='lineup'&&p?.type==='place'&&p.hand===k?'held':opts.some(o=>o.hand===k)?'selectable':handOpts?'dim':'',k)).join('')||'<span>No cards in hand</span>'}</div></div>
  ${key==='lineup'?'</section></div>':''}
  </div><aside><div class="section"><h2>Game feed</h2><button id="morelog">History</button></div>
  <div class="feed" aria-live="polite">${v.log.slice(0,24).map(logLine).join('')||(key==='lineup'?(p?.type==='place'?'Tap an outlined spot to play. Neighbors share an edge.':live?'Tap a score for the math.':'Only printed stars show until the final count.'):'Tap a highlighted card to preview your move. Rivals explain their plays here.')}</div></aside>
  <div class="foot">${esc(meta.title)} · Solo · Inspired by ${esc(meta.inspiration)}</div>`
  if(key==='lineup'){
   const hand=[...root.querySelectorAll('.hand .playing')]
   const n=hand.length
   hand.forEach((el,k)=>{
    const pos=(2*k-n+1)/Math.max(2,n-1)
    el.style.setProperty('--lean',pos*3.3+'deg')
    el.style.setProperty('--arc',Math.round(pos**2*5)+'px')
   })
   if(finale&&(!p||!v.hand.length||finalPair))root.querySelector('.handarea').innerHTML=finalOrder(v)
   if(won)root.querySelector('.handarea').innerHTML=finalTable(v,who,scoreButton,total)
   const full=v.players.filter(x=>x.slots.every(Boolean)).length
   root.querySelector('.headline strong').textContent=won?'All teams complete':finale?'All teams full · One swap each':v.closing?'Deck empty · Fill the gaps':full?full+' of '+players+' teams full':'Highest score wins'
  }
  if($('#undoMix'))$('#undoMix').onclick=()=>{mix=M.clone(my.slots);swapFrom=null;finalHand=null;finalPair=null;render()}
  if($('#guessForm'))$('#guessForm').onsubmit=e=>{e.preventDefault();submit($('#guessForm input').valueAsNumber)}
  if($('#changeDes'))$('#changeDes').onclick=()=>{if(!cancelReveal)advance(-1)}
  $('#changeOffer')?.addEventListener('click',()=>{if(!cancelReveal)advance(-1)})
  $('#browseChoices')?.addEventListener('click',()=>{if(!cancelReveal)showFan(p)})
  $('#deckView')?.addEventListener('click',()=>{if(!cancelReveal)showFan(p?.type==='recover'?p:null)})
  $('#scoring')?.addEventListener('change',e=>{live=e.target.value==='live';render();schedule()})
  $('#speed')?.addEventListener('change',e=>{speed=e.target.value;if(key==='lineup')try{localStorage.setItem('des.pace',speed)}catch{}render();schedule()})
  $('#step')?.addEventListener('click',botStep)
  $('#again')?.addEventListener('click',start)
  $('#replayCount')?.addEventListener('click',()=>showCount(v,who,sound,()=>sound?.play(v.winners.includes(me)?'win':'finish')))
  $('#morelog').onclick=historyLog
  if(key==='lineup'){
   updateTurn(state)
  }
 }
 function historyLog(){open('Play log',state.log.map(logLine).join('')||'No plays yet.')}
 $('#history').onclick=historyLog
 $('#welcome').onclick=()=>{
  if(showingIntro||cancelReveal)return
  clearTimeout(timer)
  showingIntro=true
  intro(key,()=>{showingIntro=false;schedule()},M.cards,dreamFace,six)
 }
 $('#rules').onclick=()=>open(meta.title,guide(key,'<div class="rules"><b>'+esc(meta.goal)+'</b>'+rules.map(t=>'<p>'+esc(t)+'</p>').join('')+'</div><details><summary>Card guide</summary>'+stack(meta.guide,'gallery')+'</details>',key==='lineup'?scoringExample(M.cards,dreamArt):'',six))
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
   open(i?who(i)+'’s score':'Your score',breakdown(state.players[i].slots))
   return
  }
  const pick=b.closest('[data-pick]'),swap=b.closest('[data-mix]')
  if(pick){placement(+pick.dataset.pick);return}
  if(key==='lineup'&&+b.dataset.hand>=0&&['play','place','finalSwap'].includes(state.question?.type)){
   if(!state.closing&&state.hand[+b.dataset.hand]?.id===5){inspect(refs[b.dataset.ref],+b.dataset.hand,b);return}
   selectDes(+b.dataset.hand);return
  }
  if(swap){
   const s=+swap.dataset.mix
   swapSpot(s)
   if(e.detail===0)(finalPair?$('#lockMix'):$('[data-mix="'+s+'"] button'))?.focus({preventScroll:true})
   return
  }
  if(b.dataset.ref!=null)inspect(refs[b.dataset.ref],+b.dataset.hand,b)
  if(b.dataset.action!=null)submit(+b.dataset.action)
 })

 function swapSpot(s,startOnly=false){
  if(!mix||finalPair)return
  const prior=swapFrom
  if(startOnly||swapFrom==null)swapFrom=s
  else{
   if(state.question.type==='finalSwap'&&s!==prior)finalPair=[Math.min(s,prior),Math.max(s,prior)]
   ;[mix[s],mix[prior]]=[mix[prior],mix[s]]
   swapFrom=null
  }
  render()
  if(!startOnly&&prior!=null&&s!==prior){
   slideSwap(root,s,prior)
   sound?.play('pass')
  }
 }
 const isDragging=key==='lineup'?installDrag(root,{
  getState:()=>state,selectDes,placement,swap:swapSpot,clearPeek,
  busy:()=>!!(showingIntro||cancelReveal||modal.open||sent)
 }):()=>false
 if(key==='lineup')installReading(root,el=>cardHTML(refs[el.dataset.ref]),()=>!!(showingIntro||cancelReveal||modal.open||sent))
 function clearPeek(){peek?.remove();peek=null}
 document.addEventListener('pointermove',e=>{
  const el=e.target.closest('[data-ref]')
  if(peek||isDragging()||cancelReveal||!el||e.pointerType==='touch')return
  clearPeek()
  peek=document.createElement('div');peek.className='zoom preview'
  peek.innerHTML=cardHTML(refs[el.dataset.ref])
  const cell=key==='lineup'&&el.closest('[data-slot]')
  if(cell?.querySelector('.protectedCard'))peek.insertAdjacentHTML('beforeend','<div class="peekProtection">Protected by Defender</div>')
  if(cell&&!(mix&&cell.closest('.yours'))&&showScores()&&!cell.hasAttribute('data-mix')){
   const {n,math,source,addedBy}=cardMath(state.players[+cell.parentElement.dataset.owner].slots,+cell.dataset.slot)
   if(addedBy||source)peek.insertAdjacentHTML('beforeend','<div class="peekMath"><b>'+math+' = '+n+' ★</b><br>'+esc([addedBy,source].filter(Boolean).join(' · '))+'</div>')
  }
  ;(el.closest('dialog')||document.body).append(peek)
  const rect=el.getBoundingClientRect(),w=peek.offsetWidth
  peek.style.left=Math.max(6,rect.right+w+12<innerWidth?rect.right+8:rect.left-w-8)+'px'
  peek.style.top=Math.max(6,Math.min(innerHeight-w*1.4-(cell?78:8),rect.top+rect.height/2-w*.7))+'px'
 })
 if(key==='lineup')document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!modal.open&&!showingIntro&&!cancelReveal&&!isDragging()){
   if(state.question?.type==='place'||state.question?.type==='target'&&state.question.trade)advance(-1)
   else if(finalPair||finalHand!=null||mix&&swapFrom!=null)$('#undoMix')?.click()
  }
 })
 for(const event of ['pointerout','click','scroll','keydown'])document.addEventListener(event,clearPeek,true)
 start()
}
