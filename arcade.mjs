import {installDrag} from './drag.mjs?v=16'
import {icon} from './icons.mjs?v=16'
import {audioControls} from './sound.mjs?v=16'
import {updateTurn} from './turn.mjs?v=16'
const dreamArt=id=>window.artURL?.('dream/'+id+'.webp')??'dream/'+id+'.webp?v=16'
import {guide} from './guide.mjs?v=16'
import {intro} from './intro.mjs?v=16'
import {reveal} from './reveal.mjs?v=16'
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
 <div class="games">${Object.entries(catalog).map(([id,[title,ref,art,hook,color]])=>`<a class="cover" href="?game=${id}" style="--accent:${color}">${id==='lineup'?'<img src="'+dreamArt(5)+'" alt="">':'<img src="'+url(art)+'" alt="">'}<div><small>Inspired by ${ref}</small><h3>${title}</h3><p>${hook}</p></div><b>Play</b></a>`).join('')}
 <a class="cover" href="sevens.html"><img src="${url(4)}" alt=""><div><small>Des original</small><h3>Three Sevens</h3><p>Use powers and shared tricks to make three different trios worth seven.</p></div><b>Play</b></a></div>`
}else{
 const mod=await import('./'+key+'.mjs?v=16')
 launch(mod)
}
function launch(M){
 const {meta}=M
 const sound=key==='lineup'?audioControls($('nav')):null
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
  if(showingIntro)intro(key,()=>{showingIntro=false;if(state.question)sound?.play('turn');schedule()})
 }
 // The clock starts when the play animation has landed. Swaps, resets
 // and pace changes redraw the board without extending the deadline.
 let mixDeadline=0,mixTimeout
 function mixIndex(){
  return state.question.options.findIndex(o=>o.row.every((id,s)=>id===(mix[s]?.id??null)))
 }
 function mixSeconds(){
  return mixDeadline?Math.max(0,Math.ceil((mixDeadline-Date.now())/1000)):30
 }
 function lockExpiredMix(){
  if(!mixDeadline||Date.now()<mixDeadline)return false
  const index=mixIndex()
  sound?.play('time')
  g.log.unshift({i:me,msg:'ran out of time. Remix locked in the current layout.'})
  submit(index)
  return true
 }
 function startMix(){
  if(mixDeadline||!mix||state.question?.type!=='remix')return
  mixDeadline=Date.now()+30000
  $('#welcome').disabled=true
  function tick(){
   if(!mixDeadline||lockExpiredMix())return
   const n=mixSeconds(),clock=$('#mixClock')
   if(clock){
    clock.textContent='0:'+String(n).padStart(2,'0')
    clock.classList.toggle('urgent',n<=5)
   }
   if(n<=5)sound?.play('tick')
   mixTimeout=setTimeout(tick,Math.max(1,mixDeadline-Date.now()-(n-1)*1000))
  }
  tick()
 }
 function advance(idx){
  clearTimeout(mixTimeout)
  mixDeadline=0
  $('#welcome').disabled=false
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
  receive({...M.view(g,me),turn:g.turn,phase:q?.type,active:q?.i,question:q?.i===me?q:null,winners:g.winners,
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
  const arriving=v.question&&(!state?.question||state.round!==v.round||state.turn!==v.turn)
  function announce(){
   if(key==='lineup')startMix()
   if(showingIntro||!sound)return
   if(v.winners.length)sound.play(v.winners.includes(me)?'win':'finish')
   else if(arriving)sound.play($('.cue').dataset.signal==='move'?'respond':'turn')
  }
  const apply=(wait=false)=>{state=v;sent=false;render();if(!wait)announce()}
  if(modal.open&&modal.dataset.kind==='act')modal.close()
  // Animate only cards announced in the public log, never a private peek or pick.
  const events=v.log.filter(e=>!e.quote).slice(0,v.newEvents||0).reverse()
  sound?.action(events)
  if(key==='lineup'){
   const move=events.find(e=>e.msg.startsWith('rearranged '))
   if(move){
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
  const discarded=msg.startsWith('discarded ')
  const danger=discarded||/^(removed|stole|replaced) /.test(msg)||/^(crashed|repeated|missed)/.test(msg)
  const seat=i===me?'.myrow':'.p'+i+' .profile'
  const targetCard=key==='lineup'&&event.target!=null&&findCard(event.target?'.p'+event.target+' .formation':'.pitch .formation',M.cards[event.removed]||c)
  const source=targetCard|| (simultaneous||/^(flipped|drew|crashed|repeated|blocked a crash|recovered)/.test(msg)?$('.arena'):
    (i===me&&findCard('.hand',c))||$(seat))
  let title=simultaneous?'Everyone reveals':who(i)+(discarded?' · Discard':msg.startsWith('played ')?' · Play':' · '+esc(c.name))
  const diff=key==='lineup'&&msg.startsWith('played ')?changes(state.players[i].slots,v.players[i].slots):''
  const bonus=diff.includes('·')?diff:''
  const hit=key==='lineup'?event.target??-1:-1
  let result=bonus?who(i)+' '+txt(msg)+' '+bonus:simultaneous?group.map(e=>who(e.i)+' · '+esc(e.card.name)).join(' / '):
    events.slice(events.indexOf(event)).filter(e=>e===event||!e.msg.startsWith('drew ')).slice(0,2).map(e=>who(e.i)+' '+txt(e.msg)).join(' · ')
  let content=(simultaneous?group:[event]).map(e=>'<div class="zoom">'+cardHTML(e.card)+'</div>').join('')
  if(key==='lineup'){
   const dest=event.gift!=null?hit:i
   const out=M.cards[event.removed??event.old]
   if(event.blocked!=null){
    title=who(i)+' · Attack blocked'
    content=(out?transfer(out,'Discard pile','discard'):'')+transfer(c,whose(i)+' team','team')
    result=who(i)+' stopped '+M.cards[event.blocked].name+'. Defender stays on the team.'+(event.blocked===11?' The gift stays in hand.':'')
   }else if(out){
    title=event.gift!=null?who(i)+' · On the House':who(i)+' · Replace'
    content=transfer(out,'Discard pile','discard')+transfer(c,whose(dest)+' team','team')
    result=event.gift!=null?giftText(c):effectText(c,dest,state.question?.extra)
   }else if(hit>=0){
    const steal=event.delta>0
    title=whose(hit)+' team → '+(steal?whose(i)+' hand':'Discard pile')
    result=who(i)+' '+(steal?'took ':'discarded ')+c.name+'. '+(steal?'No power until played. ':'')+who(hit)+' · '+state.players[hit].score+' → '+v.players[hit].score
   }else if(msg.startsWith('recovered ')){
    title='Discard pile → '+whose(i)+' hand'
    result=c.name+' can be played later.'
   }
  }
  cancelReveal=reveal({content,title,result,source,kind:danger?'danger':'',fast:v.pace==='Fast',pause:v.pace==='Step',
   land(){
    if(ticket!==epoch)return
    apply(true)
    if(simultaneous)return $('.arena')
    if(key==='lineup'){
     if(hit>=0&&msg.startsWith('replaced '))return findCard(hit?'.p'+hit+' .formation':'.pitch .formation',c)
     if(event.blocked!=null)return $((i?'.p'+i:'.pitch')+' [data-slot="'+event.slot+'"]')
     if(msg.startsWith('removed '))return $('.middleCards')
     if(msg.startsWith('recovered '))return i?$(seat):findCard('.hand',c)
     if(/^stole /.test(msg))return i?$(seat):findCard('.hand',c)
     if(msg.startsWith('played '))return findCard(i?'.p'+i+' .formation':'.pitch .formation',c)||$(seat)
    }
    const row=i===me?'.yours':'.p'+i+' .public'
    return findCard('.middleCards',c)||(!discarded&&findCard(row,c))||findCard('.feed',c)||$(seat)
   },
   finish(){if(ticket===epoch){cancelReveal=null;announce();schedule()}}
  })
 }
 function cardHTML(c){
  if(key==='lineup'){
   const title=c.name==='Home Inspector Des'?'Home<br>Inspector<small> Des</small>':esc(c.name.slice(0,-4))+'<small> Des</small>'
   return `<div class="fullArt art${c.id}" style="--tone:${c.color}">
    <img class="portrait" src="${dreamArt(c.id)}" alt="" draggable="false">
    <div class="topline"><span>${title}</span><b>${c.stars}<svg viewBox="0 0 24 24" aria-label="stars"><path fill="currentColor" d="m12 1 3.4 7.2 7.8 1.1-5.6 5.5 1.3 7.8-6.9-3.7-6.9 3.7 1.3-7.8L.8 9.3l7.8-1.1z"/></svg></b></div>
    <div class="ability"><b>${icon(c.id)}${esc(c.power)}</b><span>${esc(c.condition)}</span></div>
   </div>`
  }
  const a=+c.art, color=/^#[0-9a-f]{6}$/i.test(c.color)?c.color:'#245284'
  return `<div class="poker ${c.condition?'combo':''}" style="--suit:${color}"><div class="nameplate" style="font-size:${Math.min(12,145/c.name.length)}cqw">${esc(c.name)}</div><img src="${url(a>=0&&a<15?a:1)}" alt=""><b class="pip" style="font-size:${Math.min(20,39/String(c.badge).length)}cqw">${esc(c.badge)}</b><strong>${esc(c.suit)}</strong><span style="font-size:${c.text.length>86?6.2:c.text.length>59?7:8}cqw">${esc(c.text)}${c.condition?'<em>'+esc(c.condition)+'</em>':''}</span></div>`
 }
 function card(c,cls='',hand=-1){
  const id=refs.push(c)-1
  return `<button class="playing ${cls}" aria-label="${esc(c.name+' '+c.badge+' '+(c.suit||c.power)+(key==='lineup'?' · '+c.condition:''))}" data-ref="${id}" data-hand="${hand}" draggable="${key==='lineup'&&hand>=0}">${cardHTML(c)}</button>`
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
  if(key==='lineup'&&state.question?.type==='gift'&&actions){
   open('Give '+c.name+'?', '<div class="transferCards">'+transfer(c,'Rival’s team','team')+'</div><p>'+esc(giftText(c))+' Choose a rival Des to replace.</p>'+actions,'act')
   return
  }
  if(key==='lineup'){
   const timing=c.timing==='score'?'Score from the current layout. Check printed stars only.':
    c.timing==='guard'?'To block, play Defender from hand beside the target. He stays on your team and can’t block again.':
    'Use once when you play him from your hand onto your team.'
   open(c.name,'<div class="zoom">'+cardHTML(c)+'</div><p>'+timing+'</p>'+(actions||''),actions?'act':'info')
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
 function breakdown(row,audit=0){
  const r=ids(row)
  const tiles=row.map((c,s)=>{
   if(!c)return '<li class="openSpace">Empty</li>'
   const neighbors=M.around(r,s),boosts=neighbors.filter(k=>M.doubles(r[k],r[s],M.vertical(r,s,k)))
   const n=M.localScore(r,s)
   const multiplier=boosts.length?' × 2':''
   const addends=neighbors.filter(k=>M.builds(r[s],r[k])).map(()=>r[s]===6?1:2)
   const added=addends.reduce((a,b)=>a+b,0)
   const subtotal=c.stars+(added?' + '+added:'')
   const math=multiplier&&added?'('+subtotal+')'+multiplier:subtotal+multiplier
   const source=boosts.length?boosts.map(k=>row[k].name.replace(' Des','')).join(' + ')+(boosts.length>1?' · one double':''):''
   return '<li><div><img alt="" src="'+dreamArt(c.id)+'"><strong>'+n+' ★</strong></div><b>'+esc(c.name.replace(' Des',''))+'</b><span>'+math+'</span>'+(source?'<small>'+esc(source)+'</small>':'')+'</li>'
  }).join('')
  const sum=M.score(r)
  return '<div class="localScore"><p>Score each Des in any order.</p><ol>'+tiles+'</ol>'+
   '<div class="mathTotal"><span>Team <b>'+sum+'</b></span> + <span>Audit <b>'+audit+'</b></span> = <strong>Total '+(sum+audit)+' ★</strong></div>'+
   '<p class="hitCount">'+(audit/2)+' correct × 2 = '+audit+' Audit stars</p>'+
   '<div class="mathKey"><p><b>Add first</b> Count every matching neighbor. Check printed stars only.</p>'+
   '<p><b>Double last</b> Double this Des’s subtotal once, even with both Ref and Cruise.</p></div></div>'
 }
 function scoreButton(i){
  const amount=!i&&mix?total(mix)+state.players[i].audit+' ★':state.players[i].score
  return '<button class="score" data-points="'+i+'" title="See each Des’s score">'+esc(amount)+'</button>'
 }
 function team(i){
  const row=!i&&mix?mix:state.players[i].slots,p=state.question,r=ids(row),extra=M.bonuses(r)
  const remix=!i&&p?.type==='remix',placing=!i&&p?.type==='place',blocking=!i&&p?.type==='block'
  return '<div class="formation public '+(i?'':'yours')+'">'+M.positions(r).map(({slot:s,point})=>{
   const c=row[s]
   let pick=-1,caption=''
   if(blocking)pick=p.options.findIndex(o=>o.block==='place'&&o.slot===s)
   if(placing)pick=p.options.findIndex(o=>o.point===point)
   if(p?.type==='target'&&i)pick=p.options.findIndex(o=>o.slot===s&&o.target===i)
   if(pick>=0||remix&&swapFrom!=null&&s!==swapFrom){
    const preview=pick>=0?M.put(row,s,i?M.cards[p.gift]||null:blocking?M.cards[5]:state.played,point):M.clone(row)
    if(remix)[preview[swapFrom],preview[s]]=[preview[s],preview[swapFrom]]
    const gain=total(preview)-total(row)
    caption=(gain>0?'+':'')+gain+'★'
   }
   const linked=d=>c&&M.around(r,s).some(t=>r.spots[t]===point+d&&
    (M.builds(r[s],r[t])||M.builds(r[t],r[s])||M.doubles(r[s],r[t],d===100)||M.doubles(r[t],r[s],d===100)))
   const connectors=(linked(1)?' east':'')+(linked(100)?' south':'')
   const action=pick>=0?'data-pick="'+pick+'"':remix?'data-mix="'+s+'"':''
   const threat=!i&&p?.type==='block'&&p.slot===s
   const location='grid-column:'+(s%3+1)+';grid-row:'+(Math.floor(s/3)+1)
   const label=(blocking&&pick>=0?'Block here · '+caption:placing&&pick>=0?'Play here · '+caption:remix?'Swap here':'Empty spot')+' · '+(s<3?'top ':'bottom ')+['left','center','right'][s%3]
   return '<div data-slot="'+s+'" data-point="'+point+'" style="'+location+'" class="position'+connectors+(action?' available':'')+(remix&&swapFrom===s?' selected':'')+(threat?' underAttack':'')+'" '+action+'>'+
    (c?card(c):'<button class="vacant" '+(action?'':'tabindex="-1"')+' aria-label="'+label+'">'+(caption||(i?'':'+'))+'</button>')+
    (extra[s]?'<b class="boost" title="Total for this card">'+(c.stars+extra[s])+'★</b>':'')+
    (caption&&c?'<span>'+caption+'</span>':'')+'</div>'
  }).join('')+'</div>'
 }
 function placement(k){
  const p=state.question
  if(p?.type==='block'){
   const before=state.players[0].slots,old=before[p.options[k].slot]
   const preview=M.put(before,p.options[k].slot,M.cards[5])
   const after=total(preview)+state.players[0].audit
   const protectedName=before[p.slot].name
   const show=(old?transfer(old,'Discard pile','discard'):'')+transfer(M.cards[5],'Your team','team')
   open('Save '+protectedName+'?', '<div class="transferCards">'+show+'</div><p class="transferHint">Defender takes this spot. He can’t block again.</p>'+
    '<details class="projection"><summary>Your score · '+state.players[0].score+' → '+after+' ★</summary>'+breakdown(preview,state.players[0].audit)+'</details>'+
    button({label:old?'Replace '+old.name+' and block':'Play Defender and block'},k),'act')
   return
  }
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
  const rows=M.seats.map(i=>({i,cards:total(v.players[i].slots),audit:v.players[i].audit,points:parseInt(v.players[i].score)}))
  return '<table class="results"><caption>Final scores</caption><thead><tr><th>Player</th><th>Six Deses</th><th>Audit</th><th>Total</th></tr></thead><tbody>'+rows.sort((a,b)=>b.points-a.points).map(r=>'<tr class="'+(v.winners.includes(r.i)?'victor':'')+'"><td>'+who(r.i)+'</td><td>'+r.cards+'</td><td>+'+r.audit+'</td><td>'+scoreButton(r.i)+'</td></tr>').join('')+'</tbody></table>'
 }
 function cornerHint(){
  const p=state.question
  if(state.closing)return 'Deck empty. Fill a spot. Only scoring powers apply.'
  if(p?.type==='block')return who(p.attacker)+' attacks with '+M.cards[p.c].name+'. '+(state.players[0].slots.every(Boolean)?'Replace an outlined neighbor with Defender to block.':'Play Defender in an outlined spot to block.')
  if(p?.type==='place'&&p.c===5)return 'Place for 0 stars or hold to block a future attack.'
  if(p?.type==='place')return p.extra&&p.c===3?'No more extra plays this turn.':state.played.condition
  if(p?.type==='remix')return swapFrom==null?'Swap any two spots. At zero, this layout locks.':'Swap with '+(mix[swapFrom]?.name||'the empty spot')+'.'
  if(p?.type==='play'&&p.extra)return 'Play one more Des or skip.'
  if(p?.type==='play'&&state.round===1)return 'Drag a card to your team or tap to select.'
  if(p?.type==='play')return state.players[0].slots.every(Boolean)?'Team full. Choose a Des to replace a teammate.':'Play into an empty spot, then draw 1.'
  return p?.hint
 }
 function whose(i){return i?who(i)+'’s':'Your'}
 function giftText(c){
  if(c.timing==='guard')return 'A gifted Defender scores 0 stars and can’t block.'
  if(c.timing==='score')return 'The gift still scores. '+c.condition
  return 'Gifts score stars. '+c.power+' won’t activate.'
 }
 function effectText(c,i,extra=false){
  if(c.id===3&&extra)return 'FastPass already used. No extra play.'
  if(c.timing==='score')return c.power+' now scores for '+(i?who(i):'you')+'.'
  if(c.id===5)return 'Defender scores 0 stars. Only a Defender in hand can block.'
  return who(i)+(i?' uses ':' use ')+c.power+' now.'
 }
 function transfer(c,destination,kind){
  return '<div class="transferCard '+kind+'"><div class="zoom">'+cardHTML(c)+'</div><b>→ '+esc(destination)+'</b></div>'
 }
 function reviewPick(k){
  const p=state.question,o=p.options[k],placing=p.type==='place',j=o.target??0
  const before=state.players[j].slots,outgoing=before[o.slot]
  const incoming=placing?state.played:M.cards[p.gift],steal=[8,16].includes(p.c)&&!placing
  const title=(incoming?'Replace ':steal?'Steal ':'Discard ')+(j?whose(j)+' ':'')+outgoing.name+'?'
  const show=transfer(outgoing,steal?'Your hand':'Discard pile',steal?'take':'discard')+
   (incoming?transfer(incoming,whose(j)+' team','team'):'')
  const hint=placing?effectText(incoming,j,p.extra):incoming?giftText(incoming):steal?'Use its power when you play it.':'The spot stays empty.'
  const row=M.put(before,o.slot,incoming||null)
  const room=!placing&&M.blockSpots(ids(before),o.slot).length
  const delta=changes(before,row)
  const forecast='<details class="projection"><summary>'+whose(j)+' score · '+state.players[j].score+' → '+(total(row)+state.players[j].audit)+' ★</summary>'+(delta?'<p>'+delta+'</p>':'')+breakdown(row,state.players[j].audit)+'</details>'
  const confirm=placing?'Play '+incoming.name:incoming?'Give '+incoming.name:steal?'Take into hand':'Send to discard'
  open(title,'<div class="transferCards">'+show+'</div><p class="transferHint">'+esc(hint)+'</p>'+forecast+
    (placing?'':room?'<p>A Defender from hand could block here.</p>':'<p>No room for Defender. This attack can’t be blocked.</p>')+button({label:confirm},k),'act')
  modal.classList.toggle('danger',!incoming&&!steal)
 }
 function decision(p){
  if(!p)return ''
  const opts=p.options
  if(key==='lineup'){
   if(p.type==='remix'){
    const k=mixIndex()
    return '<button id="undoMix">Reset positions</button><button class="action" id="lockMix" data-action="'+k+'">Finish Remix · '+(total(mix)+state.players[0].audit)+' ★</button>'
   }
   if(p.type==='guess')return '<form id="guessForm"><input aria-label="Hand size" type="number" min="0" max="80" inputmode="numeric" required value="3"><button class="action">Guess for '+who(p.target)+'</button></form>'
   if(['request','inspect','recover'].includes(p.type)){
    return '<div class="rolePicker">'+opts.map((o,k)=>'<button data-choice="'+k+'"><img src="'+dreamArt(o.id)+'" alt="">'+'<span>'+o.card.name+'</span><b>'+o.card.stars+' ★</b></button>').join('')+'</div>'
   }
   if(p.type==='target'||p.type==='place')return ''
   if(p.type==='rps')return opts.map((o,k)=>button({label:['✊ Rock','✋ Paper','✌ Scissors'][k]},k)).join('')
   if(p.type==='block'){
    const incoming=M.cards[p.gift]
    const detail=incoming?'<div class="giftNote"><img src="'+dreamArt(p.gift)+'" alt=""><span><b>Allow the gift</b> · '+incoming.name+' joins your team.<br>'+esc(giftText(incoming))+'</span></div>':''
    const row=state.players[0].slots
    const through=total(M.put(row,p.slot,incoming||null))+state.players[0].audit
    const k=opts.findIndex(o=>o.block==='pass')
    return detail+button({label:'Let it through · '+through+' ★',desc:opts[k].desc},k)
   }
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
  if(key==='lineup'&&p?.type==='remix'&&!mix)mix=M.clone(my.slots)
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
  <div class="cue ${p||won?'yours':''}"><h2>${title}</h2>${mix?'<time role="timer" aria-label="Remix time remaining" id="mixClock" class="'+(mixSeconds()<=5?'urgent':'')+'">0:'+String(mixSeconds()).padStart(2,'0')+'</time>':''}<span>${won?(key==='lineup'?'All four teams have six Deses.':esc(meta.goal)):p?txt(key==='lineup'?cornerHint():p.hint):''}</span>
  ${key==='lineup'&&p?.type==='place'?'<button id="changeDes">Change card</button>':''}
  ${won?'<button id="again">Play again</button>':!won&&speed==='Step'&&!human(a)?'<button id="step">Next move</button>':''}</div>
  ${next?'<div class="options">'+next+'</div>':''}
  <div class="handarea"><div class="rail"><h2>Your hand</h2><p>${discarding()?'Pick a card to discard, then confirm.':handOpts?'Choose a highlighted card.':'Tap a card to read it.'}</p></div>
  <div class="stack hand">${v.hand.map((c,k)=>card(c,key==='lineup'&&p?.type==='block'?(c.id===5?'selectable':'dim'):key==='lineup'&&p?.type==='place'&&v.played===c?'held':opts.some(o=>o.hand===k)?'selectable':handOpts?'dim':'',k)).join('')||'<span>No cards in hand</span>'}</div></div>
  </div><aside><div class="section"><h2>Game feed</h2><button id="morelog">History</button></div>
  <div class="feed" aria-live="polite">${v.log.slice(0,24).map(logLine).join('')||(key==='lineup'?(p?.type==='place'?'Tap an outlined spot to play. Each number shows how many stars you’ll gain.':'Tap a team score to see how each Des earns stars.'):'Tap a highlighted card to preview your move. Rivals explain their plays here.')}</div></aside>
  <div class="foot">${esc(meta.title)} · Solo · Inspired by ${esc(meta.inspiration)}</div>`
  if(key==='lineup'){
   if(won)root.querySelector('.handarea').innerHTML=results(v)
   const full=v.players.filter(x=>x.slots.every(Boolean)).length
   root.querySelector('.headline strong').textContent=v.closing?'Deck empty · Fill the gaps':won?'All teams complete':full?full+' of 4 teams full · Highest score wins':'Build a team of six · Highest score wins'
  }
  if($('#undoMix'))$('#undoMix').onclick=()=>{if(lockExpiredMix())return;mix=M.clone(my.slots);swapFrom=null;render()}
  if($('#guessForm'))$('#guessForm').onsubmit=e=>{e.preventDefault();submit($('#guessForm input').valueAsNumber)}
  if($('#changeDes'))$('#changeDes').onclick=()=>{if(!cancelReveal)advance(-1)}
  if($('#deckView'))$('#deckView').onclick=()=>{
   open('Discard pile',stack(g.trash.slice().reverse().map(id=>M.cards[id]),'gallery')||'No discards yet.')
  }
  $('#speed')?.addEventListener('change',e=>{speed=e.target.value;render();schedule()})
  $('#step')?.addEventListener('click',botStep)
  $('#again')?.addEventListener('click',start)
  $('#morelog').onclick=historyLog
  if(key==='lineup')updateTurn(state)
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
   open(i?who(i)+'’s score':'Your score',breakdown(!i&&mix?mix:state.players[i].slots,state.players[i].audit))
   return
  }
  const pick=b.closest('[data-pick]'),swap=b.closest('[data-mix]')
  if(pick){placement(+pick.dataset.pick);return}
  if(key==='lineup'&&+b.dataset.hand>=0&&['play','place'].includes(state.question?.type)){
   selectDes(+b.dataset.hand);return
  }
  if(swap){swapSpot(+swap.dataset.mix);return}
  if(b.dataset.choice!=null){
   const k=+b.dataset.choice,p=state.question,o=p.options[k]
   const verb={recover:'Recover ',inspect:'Take ',request:'Ask for '}[p.type]
   const note=p.type==='request'?'If they have it, you get it in hand.':'Play it later to use its power.'
   open(verb+o.card.name+'?', '<div class="transferCards">'+transfer(o.card,'Your hand','take')+'</div><p>'+note+'</p>'+button({label:verb+o.card.name},k),'act')
   return
  }
  if(b.dataset.ref!=null)inspect(refs[b.dataset.ref],+b.dataset.hand)
  if(b.dataset.action!=null)submit(+b.dataset.action)
 })

 function swapSpot(s,startOnly=false){
  if(!mix||lockExpiredMix())return
  if(startOnly||swapFrom==null)swapFrom=s
  else{[mix[s],mix[swapFrom]]=[mix[swapFrom],mix[s]];swapFrom=null}
  render()
 }
 const isDragging=key==='lineup'?installDrag(root,{
  getState:()=>state,selectDes,placement,swap:swapSpot,clearPeek,
  busy:()=>!!(showingIntro||cancelReveal||modal.open||sent)
 }):()=>false
 function clearPeek(){peek?.remove();peek=null}
 document.addEventListener('pointermove',e=>{
  const el=e.target.closest('[data-ref]')
  if(peek||isDragging()||cancelReveal||!el||e.pointerType==='touch')return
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
