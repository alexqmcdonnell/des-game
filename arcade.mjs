import {icon} from './icons.mjs'
import {guide} from './guide.mjs?v=14'
import {intro} from './intro.mjs?v=14'
import {reveal} from './reveal.mjs'
const catalog={
 lineup:['Des Dream Team','Party House · UFO 50',10,'Build a six-card team. Double your stars and sabotage rival lineups.','#08695e'],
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
 <div class="games">${Object.entries(catalog).map(([id,[title,ref,art,hook,color]])=>`<a class="cover" href="?game=${id}" style="--accent:${color}">${id==='lineup'?'<div class="shelfGlyph">'+[4,6,5].map(icon).join('')+'</div>':'<img src="'+url(art)+'" alt="">'}<div><small>Inspired by ${ref}</small><h3>${title}</h3><p>${hook}</p></div><b>Play</b></a>`).join('')}
 <a class="cover" href="sevens.html"><img src="${url(4)}" alt=""><div><small>Des original</small><h3>Three Sevens</h3><p>Use powers and shared tricks to make three different trios worth seven.</p></div><b>Play</b></a></div>`
}else{
 const mod=await import('./'+key+'.mjs?v=14')
 launch(mod)
}
function launch(M){
 const {meta}=M
 document.title=meta.title+' • Des Decisions'
 $('.issue').textContent=meta.title
 $('nav').hidden=false
 root.className='game '+key
 let g,stream,q,pending,timer,state,speed='Normal',sent=false,refs=[],peek
 let mix=null,swapFrom=null,showingIntro=false,cancelReveal,epoch=0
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
  mix=null;swapFrom=null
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
    (q.type==='guess'?q.target!==[0,1,2,3].find(i=>i!==q.i):q.i!==g.turn||g.log[0]?.msg.includes('threw '))
   if(!silent)g.log.unshift({i:q.i,msg:g.lines[q.i],quote:true})
  }
  receive({...M.view(g,me),active:q?.i,question:q?.i===me?q:null,winners:g.winners,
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
   const move=events.find(e=>e.msg.startsWith('rearranged '))
   if(move){
    const row=state.players[move.i].slots
    const shifts=row.map((c,s)=>v.players[move.i].slots[s]?.id!==c?.id?s:-1).filter(s=>s>=0)
    apply()
    if(shifts.length>=2&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
     const places=[...root.querySelectorAll((move.i?'.p'+move.i:'.pitch')+' .position')]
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
  const discarded=msg.startsWith('discarded ')
  const danger=discarded||/^(removed|stole|replaced) /.test(msg)||/^(crashed|repeated|missed)/.test(msg)
  const seat=i===me?'.myrow':'.p'+i+' .profile'
  const source=simultaneous||/^(flipped|drew|crashed|repeated|blocked a crash|recovered)/.test(msg)?$('.arena'):
    (i===me&&findCard('.hand',c))||$(seat)
  const title=simultaneous?'Everyone reveals':who(i)+(discarded?' · Discard':msg.startsWith('played ')?' · Play':' · '+esc(c.name))
  const diff=key==='lineup'&&msg.startsWith('played ')?changes(state.players[i].slots,v.players[i].slots):''
  const bonus=diff.includes('·')?diff:''
  const hit=key==='lineup'&&/^(removed|stole|replaced) /.test(msg)?v.players.findIndex((p,j)=>p.slots.some((card,k)=>card!==state.players[j].slots[k])):-1
  const result=hit>=0?who(i)+' '+txt(msg)+' '+who(hit)+' · '+state.players[hit].score+' → '+v.players[hit].score:bonus?who(i)+' '+txt(msg)+' '+bonus:simultaneous?group.map(e=>who(e.i)+' · '+esc(e.card.name)).join(' / '):
    events.slice(events.indexOf(event)).filter(e=>e===event||!e.msg.startsWith('drew ')).slice(0,2).map(e=>who(e.i)+' '+txt(e.msg)).join(' · ')
  const content=(simultaneous?group:[event]).map(e=>'<div class="zoom">'+cardHTML(e.card)+'</div>').join('')
  cancelReveal=reveal({content,title,result,source,kind:danger?'danger':'',fast:v.pace==='Fast',pause:v.pace==='Step',
   land(){
    if(ticket!==epoch)return
    apply()
    if(simultaneous)return $('.arena')
    if(key==='lineup'){
     if(hit>=0&&msg.startsWith('replaced '))return $(hit?'.p'+hit+' .formation':'.pitch .formation')
     if(msg.startsWith('stole '))return i?$(seat):findCard('.hand',c)
     if(msg.startsWith('played '))return findCard(i?'.p'+i+' .formation':'.pitch .formation',c)||$(seat)
    }
    const row=i===me?'.yours':'.p'+i+' .public'
    return findCard('.middleCards',c)||(!discarded&&findCard(row,c))||findCard('.feed',c)||$(seat)
   },
   finish(){if(ticket===epoch){cancelReveal=null;schedule()}}
  })
 }
 function cardHTML(c){
  if(key==='lineup')return `<div class="prototype" style="--tone:${c.color}"><div class="topline"><b>${c.stars} ★</b><span>${c.name.replace(' Des','')}</span></div><div class="glyph">${icon(c.id)}</div><div class="ability"><b>${c.power}</b><span>${c.condition}</span></div></div>`
  const a=+c.art, color=/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#245284'
  return `<div class="poker ${c.condition?'combo':''}" style="--suit:${color}"><div class="nameplate" style="font-size:${Math.min(12,145/c.name.length)}cqw">${esc(c.name)}</div><img src="${url(a>=0&&a<15?a:1)}" alt=""><b class="pip" style="font-size:${Math.min(20,39/String(c.badge).length)}cqw">${esc(c.badge)}</b><strong>${esc(c.suit)}</strong><span style="font-size:${c.text.length>86?6.2:c.text.length>59?7:8}cqw">${esc(c.text)}${c.condition?'<em>'+esc(c.condition)+'</em>':''}</span></div>`
 }
 function card(c,cls='',hand=-1){
  const id=refs.push(c)-1
  return `<button class="playing ${cls}" aria-label="${esc(c.name+' '+c.badge+' '+(c.suit||c.power))}" data-ref="${id}" data-hand="${hand}" draggable="${key==='lineup'&&hand>=0}">${cardHTML(c)}</button>`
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
  return `<button data-action="${i}" class="action">${o.card&&key!=='lineup'?'<img src="'+url(+o.card.art)+'" alt="">':''}<span><b>${t&&!alias(o.label).includes(t)?t+' · ':''}${txt(o.label)}</b>${o.desc?'<small>'+txt(o.desc)+'</small>':''}</span></button>`
 }

 const spotName=s=>'AB'[Math.floor(s/3)]+(s%3+1)
 const ids=row=>row.map(x=>x?.id??null)
 const total=row=>M.score(ids(row))
 function breakdown(row,audit=0){
  const r=ids(row),{base,boost,addition}=M.tally(r)
  const facts=row.map((c,s)=>!c?'':'<li><span>'+spotName(s)+' · '+c.name+'</span><b>'+c.stars+(M.doubled(r,s)?' × 2':'')+(M.plus(r,s)?' + '+M.plus(r,s):'')+' = '+(c.stars+M.bonuses(r)[s])+'</b></li>').join('')
  return '<ol class="counting"><li>Printed stars <b>'+base+'</b></li><li>Doubles <b>+'+boost+'</b></li><li>Neighbors <b>+'+addition+'</b></li><li>Audit <b>+'+audit+'</b></li></ol><ul class="starList">'+facts+'<li>Total including Audit <b>'+(total(row)+audit)+' ★</b></li></ul>'
 }
 function scoreButton(i){
  const amount=!i&&mix?total(mix)+state.players[i].audit+' ★':state.players[i].score
  return '<button class="score" data-points="'+i+'" title="Show score breakdown">'+esc(amount)+'</button>'
 }
 function affected(row,s,t){
  const a=row[s]?.id,b=row[t]?.id
  if(a==null||b==null)return false
  return M.builds(a,b)||M.builds(b,a)||M.doubles(a,b,t-s===3)||M.doubles(b,a,t-s===3)
 }
 function team(i){
  const row=!i&&mix?mix:state.players[i].slots,p=state.question,r=ids(row),extra=M.bonuses(r)
  return '<div class="formation public '+(i?'':'yours')+'">'+row.map((c,s)=>{
   const remix=!i&&p?.type==='remix'
   let pick=-1,caption=''
   if(p?.type==='place'&&!i)pick=p.options.findIndex(o=>o.slot===s)
   if(p?.type==='target'&&i)pick=p.options.findIndex(o=>o.slot===s&&o.target===i)
   const preview=row.slice()
   if(pick>=0)preview[s]=i?M.cards[p.gift]||null:state.played
   if(remix&&swapFrom!=null)[preview[swapFrom],preview[s]]=[preview[s],preview[swapFrom]]
   if(pick>=0||remix&&swapFrom!=null&&s!==swapFrom){
    const gain=total(preview)-total(row)
    caption=(gain>0?'+':'')+gain+'★'
   }
   const connectors=(s%3!==2&&affected(row,s,s+1)?' east':'')+(s<3&&affected(row,s,s+3)?' south':'')
   const action=pick>=0?'data-pick="'+pick+'"':remix?'data-mix="'+s+'"':''
   const guard=c&&M.protectors(r,s).length
   const threat=!i&&p?.type==='block'&&p.slot===s
   return '<div data-slot="'+s+'" class="position'+connectors+(action?' available':'')+(remix&&swapFrom===s?' selected':'')+(threat?' underAttack':'')+'" '+action+'>'+
    (c?card(c):'<button class="vacant" '+(action?'':'tabindex="-1"')+' aria-label="'+spotName(s)+'">'+spotName(s)+'</button>')+
    (guard?'<i class="coverShield" title="Protected by Defender">'+icon(5)+'</i>':'')+
    (extra[s]?'<b class="boost" title="Total for this card">'+(c.stars+extra[s])+'★</b>':'')+
    (caption?'<span>'+caption+'</span>':'')+'</div>'
  }).join('')+'</div>'
 }
 function placement(k){
  const p=state.question
  if(p?.type==='place'&&!state.players[0].slots[p.options[k].slot])submit(k)
  else reviewPick(k)
 }
 function selectDes(k){
  if(cancelReveal||showingIntro)return
  clearPeek()
  if(state.question?.type==='place')advance(-1)
  if(state.question?.type!=='play')return
  const j=state.question.options.findIndex(o=>o.hand===k)
  if(j>=0)submit(j)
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
 function results(v){
  const rows=M.seats.map(i=>({i,...M.tally(ids(v.players[i].slots)),audit:v.players[i].audit,points:parseInt(v.players[i].score)}))
  return '<table class="results"><caption>Final scores</caption><thead><tr><th>Player</th><th>Printed</th><th>Doubles</th><th>Neighbors</th><th>Audit</th><th>Total</th></tr></thead><tbody>'+rows.sort((a,b)=>b.points-a.points).map(r=>'<tr class="'+(v.winners.includes(r.i)?'victor':'')+'"><td>'+who(r.i)+'</td><td>'+r.base+'</td><td>+'+r.boost+'</td><td>+'+r.addition+'</td><td>+'+r.audit+'</td><td>'+scoreButton(r.i)+'</td></tr>').join('')+'</tbody></table>'
 }
 function cornerHint(){
  const p=state.question
  if(p?.type==='place')return state.played.condition
  if(p?.type==='remix')return swapFrom==null?'Tap two spots to swap. Repeat freely, then finish.':'Choose another spot to swap with '+spotName(swapFrom)+'.'
  if(p?.type==='play'&&state.round===1)return 'Tap a Des, then a corner or middle spot.'
  if(p?.type==='play')return 'Tap a Des to preview the stars for each spot.'
  return p?.hint
 }
 function reviewPick(k){
  const p=state.question,o=p.options[k]
  const c=p.type==='place'?state.played:p.type==='target'?state.players[o.target].slots[o.slot]:null
  const outgoing=p.type==='place'?state.players[0].slots[o.slot]:null
  const placing=p.type==='place',j=o.target??0,gift=M.cards[p.gift],before=state.players[j].slots
  const title=placing?'Replace '+outgoing.name+'?':(gift?'Replace ':[8,16].includes(p.c)?'Steal ':'Discard ')+who(j)+'’s '+c.name+'?'
  const hint=placing?outgoing.name+' goes to the discard pile.':gift?'Give '+gift.name+' instead.':''
  const row=before.slice()
  row[o.slot]=placing?c:gift||null
  const covered=!placing&&M.protectors(ids(before),o.slot).length
  const delta=changes(before,row)
  const forecast=(delta?'<p>'+delta+'</p>':'')+(covered?'<p>Defender can block this from the team.</p>':'')+'<details class="projection"><summary>Projected score · '+(total(row)+state.players[j].audit)+' ★</summary>'+breakdown(row,state.players[j].audit)+'</details>'
  const confirm=placing?'Discard '+outgoing.name+' and play '+c.name:gift?'Give '+gift.name:[8,16].includes(p.c)?'Steal '+c.name:'Discard '+c.name
  open(title,'<div class="zoom">'+cardHTML(c)+'</div>'+(hint?'<p>'+hint+'</p>':'')+forecast+button({label:confirm,desc:o.desc},k),'act')
  modal.classList.toggle('danger',placing||p.c===10)
 }
 function decision(p){
  if(!p)return ''
  const opts=p.options
  if(key==='lineup'){
   if(p.type==='remix'){
    const k=opts.findIndex(o=>o.row.every((id,s)=>id===(mix[s]?.id??null)))
    return '<button id="undoMix">Reset positions</button><button class="action" id="lockMix" data-action="'+k+'">Finish Remix · '+(total(mix)+state.players[0].audit)+' ★</button>'
   }
   if(p.type==='guess')return '<form id="guessForm"><input aria-label="Hand size" type="number" min="0" max="80" inputmode="numeric" required value="3"><button class="action">Guess for '+who(p.target)+'</button></form>'
   if(['request','inspect','recover'].includes(p.type)){
    return '<div class="rolePicker">'+opts.map((o,k)=>'<button data-choice="'+k+'">'+icon(o.id)+'<span>'+o.card.name+'</span><b>'+o.card.stars+' ★</b></button>').join('')+'</div>'
   }
   if(p.type==='target'||p.type==='place')return ''
   if(p.type==='rps')return opts.map((o,k)=>button({label:['✊ Rock','✋ Paper','✌ Scissors'][k]},k)).join('')
   if(p.type==='block')return opts.map((o,k)=>button({...o,label:o.block==='pass'?o.label:'Discard Defender · '+(o.block==='hand'?'hand':spotName(o.slot))},k)).join('')
  }
  return opts.map((o,i)=>Number.isInteger(o.hand)?'':button(o,i)).join('')
 }
 function player(i){
  const p=state.players[i],active=state.active===i
  return `<article class="seat p${i} ${active?'lit':''}"><div class="profile">${key==='lineup'?'':i?'<img src="cards/p'+(i-1)+'.webp" alt="">':'<b class="avatar">H</b>'}<div><h3>${who(i)} <small>${human(i)?'LIVE':'AI'}</small></h3><div class="detail">${txt(p.detail)}</div></div>${p.slots?scoreButton(i):'<strong class="score">'+esc(p.score)+'</strong>'}</div>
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
  if(key==='lineup'&&p?.type==='remix'&&!mix)mix=my.slots.slice()
  const next=decision(p)
  root.innerHTML=`
  <div class="mat"><div class="headline"><b>Round ${v.round}</b><strong>${esc(meta.goal)}</strong>
  ${'<label class="paces">Pace <select id="speed">'+['Normal','Learn','Fast','Step'].map(x=>'<option '+(speed===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'}</div>
  <div class="rivals">${[1,2,3].map(i=>player(i)).join('')}</div>
  ${key==='lineup'?`<div class="arena pitch">
   <div class="lineupHome"><div class="myrow"><h3>You ${scoreButton(0)}</h3><span>${mix?'Preview · '+(total(mix)-total(my.slots)>=0?'+':'')+(total(mix)-total(my.slots))+' ★':txt(my.detail)}</span></div>${team(0)}</div>
   <div class="pile"><div class="backcard">D</div><span>Deck · ${g.deck.length}</span></div>
   <div class="pile middleCards">${v.center.length?card(v.center[0]):'<div class="emptyPile"></div>'}<button id="deckView">Discard · ${g.trash.length}</button></div>
   </div>`:`<div class="arena">
  <div class="section"><h2>${txt(v.caption)}</h2><span>${txt(v.status)}</span></div>
  ${v.center.length?stack(v.center,'middleCards'):'<div class="middleCards"><div class="backcard" aria-label="Deck">D</div></div>'}
  ${['deal','match','draft','boom'].includes(key)?'':'<p class="tableNote">'+txt(v.note)+'</p>'}
  <div class="myrow"><h3>You · ${esc(my.score)}</h3><span>${txt(my.detail)}</span></div>
  ${stack(my.cards,'public yours')}</div>`}
  <div class="cue ${p||won?'yours':''}"><h2>${title}</h2><span>${won?(key==='lineup'?(v.players.every(x=>x.slots.every(Boolean))?'All four teams are full.':'Round nine is complete.'):esc(meta.goal)):p?txt(key==='lineup'?cornerHint():p.hint):''}</span>
  ${key==='lineup'&&p?.type==='place'?'<button id="changeDes">Change card</button>':''}
  ${won?'<button id="again">Play again</button>':!won&&speed==='Step'&&!human(a)?'<button id="step">Next move</button>':''}</div>
  ${next?'<div class="options">'+next+'</div>':''}
  <div class="handarea"><div class="rail"><h2>Your hand</h2><p>${discarding()?'Pick a card to discard, then confirm.':handOpts?'Choose a highlighted card.':'Tap a card to read it.'}</p></div>
  <div class="stack hand">${v.hand.map((c,k)=>card(c,key==='lineup'&&p?.type==='place'&&v.played===c?'held':opts.some(o=>o.hand===k)?'selectable':handOpts?'dim':'',k)).join('')||'<span>No cards in hand</span>'}</div></div>
  </div><aside><div class="section"><h2>Game feed</h2><button id="morelog">History</button></div>
  <div class="feed" aria-live="polite">${v.log.slice(0,24).map(logLine).join('')||(key==='lineup'?(p?.type==='place'?'Tap an outlined spot to play. Each number shows how many stars you’ll gain.':'Gold numbers show boosted scores. Tap any score to see the math.'):'Tap a highlighted card to preview your move. Rivals explain their plays here.')}</div></aside>
  <div class="foot">${esc(meta.title)} · Solo · Inspired by ${esc(meta.inspiration)}</div>`
  if(key==='lineup'&&won)root.querySelector('.handarea').innerHTML=results(v)
  if($('#undoMix'))$('#undoMix').onclick=()=>{mix=my.slots.slice();swapFrom=null;render()}
  if($('#guessForm'))$('#guessForm').onsubmit=e=>{e.preventDefault();submit($('#guessForm input').valueAsNumber)}
  if($('#changeDes'))$('#changeDes').onclick=()=>{if(!cancelReveal)advance(-1)}
  if($('#deckView'))$('#deckView').onclick=()=>{
   open('Discard pile',stack(g.trash.slice().reverse().map(id=>M.cards[id]),'gallery')||'No discards yet.')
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
   open(i?who(i)+'’s score':'Your score',breakdown(!i&&mix?mix:state.players[i].slots,state.players[i].audit)+'<p>Double each printed number at most once. Add neighbor bonuses and banked Audit stars last.</p>')
   return
  }
  const pick=b.closest('[data-pick]'),swap=b.closest('[data-mix]')
  if(pick){placement(+pick.dataset.pick);return}
  if(key==='lineup'&&+b.dataset.hand>=0&&['play','place'].includes(state.question?.type)){
   selectDes(+b.dataset.hand);return
  }
  if(swap){
   const s=+swap.dataset.mix
   if(swapFrom==null)swapFrom=s
   else{[mix[s],mix[swapFrom]]=[mix[swapFrom],mix[s]];swapFrom=null}
   render();return
  }
  if(b.dataset.choice!=null){
   const k=+b.dataset.choice,p=state.question,o=p.options[k]
   const verb={recover:'Recover ',inspect:'Take ',request:'Ask for '}[p.type]
   open(verb+o.card.name+'?', '<div class="zoom">'+cardHTML(o.card)+'</div>'+button({label:verb+o.card.name},k),'act')
   return
  }
  if(b.dataset.ref!=null)inspect(refs[b.dataset.ref],+b.dataset.hand)
  if(b.dataset.action!=null)submit(+b.dataset.action)
 })

 let dragging=null
 if(key==='lineup'){
  root.addEventListener('dragstart',e=>{
   const el=e.target.closest('.hand [data-hand]')
   if(!el||!['play','place'].includes(state.question?.type)){e.preventDefault();return}
   clearPeek()
   dragging=+el.dataset.hand
   e.dataTransfer.setData('text/plain',String(dragging))
   e.dataTransfer.effectAllowed='move'
  })
  root.addEventListener('dragover',e=>{
   if(dragging!=null&&e.target.closest('.pitch [data-slot]')){e.preventDefault();e.dataTransfer.dropEffect='move'}
  })
  root.addEventListener('drop',e=>{
   const slot=e.target.closest('.pitch [data-slot]')
   if(dragging==null||!slot)return
   e.preventDefault()
   const s=+slot.dataset.slot
   selectDes(dragging);dragging=null
   if(state.question?.type!=='place')return
   const k=state.question.options.findIndex(o=>o.slot===s)
   if(k>=0)placement(k)
  })
  document.addEventListener('dragend',()=>{dragging=null})
 }
 function clearPeek(){peek?.remove()}
 document.addEventListener('pointerover',e=>{
  const el=e.target.closest('[data-ref]')
  if(dragging!=null||cancelReveal||!el||e.pointerType==='touch')return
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
