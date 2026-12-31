import {countSteps,bonusReason} from './score-count.mjs'
import {riffStage} from './riff.mjs'
import {checkResult,showLeaderboard} from './leaderboard.mjs'
import {presence,knownName,joinAfter,soloFinished} from './presence.mjs'
import {pickFromDeck} from './test-deck.mjs'
import {chefStack} from './lineup-cards.mjs?v=111'
import {offerReview} from './final-review.mjs'
import {diningPreview} from './dining-preview.mjs'
import {tableChat} from './table-chat.mjs'
import {revealGuesses} from './investor-reveal.mjs'
import {playButton,playFilm} from './play-film.mjs?v=83'
import {lastRally} from './last-rally.mjs?v=82'
import {decisionTime} from './pace.mjs?v=65'
import {positionPreview} from './hover-position.mjs?v=114'
import {dealFaces,playerIcon} from './faces.mjs'
import {tableMenu} from './table-menu.mjs?v=102'
import {prompt as actionPrompt,showPrompt,targetPrompt} from './prompts.mjs?v=110'
import {teach} from './teach.mjs?v=108'
import {warmCards,warmDetail} from './warm.mjs?v=55'
import {takeout,guardPulse} from './impact.mjs?v=86'
import {rallyTable} from './rally.mjs?v=57'
import {openRival} from './rival.mjs?v=107'
import {setupNavigation} from './navigation.mjs?v=49'
import {newGame,resumeGame,clearGame} from './checkpoint.mjs?v=104'
import {icon} from './icons.mjs?v=43'
import {browseCards} from './fan.mjs?v=83'
import {showCount,showWinner} from './count-show.mjs?v=107'
import {specialDecision,bindGuess} from './decisions.mjs?v=107'
import {installReading,readCard} from './longpress.mjs?v=95'
import {lawnLoss,removalLoss,swapHint,previewFinalPlay,previewPlacement,selectFinalTeam,finalTable,teamOrigins,slideTeam,teamSources} from './final.mjs?v=107'
import {tuckFlight,focusTransition,cueChange,handOrder,drawGroups,renderFans,animateTable,dealOpening,fanHand,handPositions} from './table-motion.mjs?v=101'
import {installDrag} from './drag.mjs?v=112'
import {dreamFace,dreamArt,ruleHTML,sword,bolt} from './dream-face.mjs?v=111'
import {audioControls} from './sound.mjs?v=88'
import {updateTurn,updateTicker} from './turn.mjs?v=83'
import {intro} from './intro.mjs?v=108'
import {reveal,markLanding} from './reveal.mjs?v=87'
import * as game from './lineup.mjs?v=112'
const $=s=>document.querySelector(s),root=$('#board'),modal=$('#modal')
const key='lineup'
// Clear the retired device ID and offline queue even on an offline launch.
try{
 for(const part of ['device','pending','deal','off'])localStorage.removeItem('des.stats.'+part)
}catch{}
if(location.protocol.startsWith('http')){
 const route=new URL(location.href)
 if(route.searchParams.has('game')){route.searchParams.delete('game');history.replaceState(null,'',route)}
}
// Safari can send a native pinch gesture even with touch-action on the table.
document.addEventListener("gesturestart",event=>event.preventDefault(),{passive:false})
const query=new URLSearchParams(location.search)
if(query.has('leaderboard'))showLeaderboard(root,Number(query.get('leaderboard')))
else launch(game)
warmCards()
function launch(M){
 const {meta}=M
 const focusChoice=setupNavigation(root)
 let online=document.documentElement.hasAttribute('data-online')
 let spectating=false
 let soloChat,room,roomNames,playerFaces,dealNumber,selection,queued,myName
 const six=!online&&new URLSearchParams(location.search).get('limit')==='6'
 // While the final count is still to come, keep the table looking unfinished:
 // no results card and no revealed scores until the count dialog opens.
 let countPending=false,countDone=false,finishCount
 // Ready votes use table order, while cards and avatars use viewer-relative seats.
 let readyInfo=null,readyTimer,remoteTie,tiebreak
 const readyGate=()=>countPending&&readyInfo&&readyInfo.ready.length<players
 const showScores=()=>!!state?.winners.length&&!countPending
 const sound=audioControls($('nav'))
 const roundInfo=tableMenu($('header nav'),online)
 document.title=meta.title
 $('nav').hidden=online
 root.className='game lineup'
 let g,session,q,pending,timer,state,dealt,speed='Normal',sent=false,refs=[],peek,peekSource=null
 let mix=null,swapFrom=null,finalHand=null,finalPair=null,showingIntro=false,cancelReveal,epoch=0
 {
  try{
   const saved=localStorage.getItem('des.pace')
   // Step (manual bot moves) is a QA-only pace. Players never see it.
   if(['Normal','Fast','Learn'].includes(saved)||saved==='Step'&&localStorage.getItem('des.qa')==='1')speed=saved
  }catch{}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else schedule()})
 }
 const me=0, human=i=>i===me
 const avatar=i=>playerIcon(playerFaces[i])
 const who=i=>(roomNames||M.names)[i]
 const duel=rallyTable(who,sound,avatar)
 const riff=riffStage({who,avatar,sound,submit,art:dreamArt(22),
  mountChat:el=>(online?room:soloChat)?.mountRiff(el)})
 const requested=Number(new URLSearchParams(location.search).get('players'))
 let players=Number.isInteger(requested)&&requested>=2&&requested<=6?requested:4
 const alias=s=>String(s??'').replace(/\bHost\b/g,'you')
 const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const txt=s=>esc(alias(s))
 // The room only receives committed placements. Previewing a card locally
 // keeps dragging synchronous and never tells other players what you chose.
 function networkMove(idx){
  const p=state.question
  if(!p)return
  if(selection&&idx===-1){
   state=selection.view
   selection=null
   sent=false
   render()
   return
  }
  if((p.type==='play'||p.type==='endTurn')&&p.options[idx]?.hand!=null){
   const {id,hand}=p.options[idx]
   const question=M.placePrompt(ids(state.players[0].slots),id,state.closing,p.extra,hand,state.rules,p.type==='endTurn')
   selection={view:state,index:idx}
   state={...state,phase:'place',question,played:state.hand[hand]}
   sent=false
   render()
   return
  }
  sent=true
  root.setAttribute('aria-busy','true')
  room.move(selection?[selection.index,idx]:idx)
 }
 function roomState(data,alreadyScored=false){
  if(cancelReveal){queued=data;return}
  spectating=data.status==='watching'
  document.body.classList.toggle('spectating',spectating)
  const {v,names,trash,watch,frames,highlight}=data.snapshot
  if(spectating)Object.assign(v,{spectating:true,waiting:data.waiting})
  const fresh=$('nav').hidden||dealNumber!==data.game
  const followingTie=!fresh&&remoteTie&&data.tie
  remoteTie=data.tie
  if(followingTie){
   // An opponent may lock in while we're still watching the count.
   tiebreak?.sync(remoteTie)
   return
  }
  // A check-in changes only that seat. Keep the board, focus and local
  // button intact until the last vote starts the count.
  if(!fresh&&readyGate()&&data.ready?.length<players){
   for(const seat of data.ready)confirmReady(seat)
   return
  }
  if(fresh){
   tiebreak?.close()
   tiebreak=null
   state=null
   // A host can deal while a slower device is still counting.
   finishCount?.()
   finishCount=null
   $('.playFilm[open]')?.close()
   modal.close()
   dealNumber=data.game
   players=names.length
   root.dataset.players=players
   root.style.setProperty('--rivals',players-1)
   $('nav').hidden=false
  }
  root.removeAttribute('aria-busy')
  roomNames=names
  playerFaces=names.map((_,i)=>{
   const seat=(data.me+i)%names.length
   return data.faces?.[seat]??seat
  })
  myName=data.names[data.me]
  if(fresh)countDone=alreadyScored||remoteTie?.champion!=null
  readyInfo=Array.isArray(data.ready)?{ready:data.ready.slice(),me:data.me}:null
  selection=mix=swapFrom=finalHand=finalPair=null
  g={log:v.log,trash}
  session={frames,highlight,finishId:data.finishId,me:data.me}
  q=v.question||watch
  const newEvents=state?Math.max(0,v.log.length-state.log.length):0
  receive({...v,newEvents,pace:'Normal'})
  if(!spectating&&fresh&&v.round===1&&v.log.length===1){
   const hand=$('.handarea')
   if(v.question&&hand?.getBoundingClientRect().bottom>innerHeight+4)hand.scrollIntoView({block:'nearest',behavior:'instant'})
   dealOpening(root,sound,'Normal',3,v,who)
  }
 }
 function start(){
  clearTimeout(readyTimer)
  readyInfo=null
  countPending=false
  countDone=false
  if(online)return room.room()
  soloChat?.dispose()
  soloChat=null
  duel.close();riff.close()
  clearTimeout(timer)
  modal.close()
  stopReveal()
  showingIntro=true
  const saved=session?null:resumeGame(M,{six,players:requested>=2&&requested<=6?requested:undefined})
  if(saved)players=saved.g.seats.length
  intro(key,(n,keep)=>{
   const resuming=keep&&saved
   const first=g&&n===players?(g.starter+1)%players:0
   players=resuming?saved.g.seats.length:n
   if(location.protocol.startsWith('http')){
    const path=new URL(location.href)
    path.searchParams.set('players',players)
    path.searchParams.delete('rivals')
    history.replaceState(null,'',path)
   }
   if(!resuming)clearGame()
   session=resuming?saved:newGame(M,{players,first,six,mixed:true})
   if(!resuming)session.saveDeal()
   playerFaces=dealFaces(session.seed,players)
   myName=knownName()||M.names[me]
   presence('ai',{name:myName,face:playerFaces[me]})
   // Solo messages use the same ticker, without a room or network request.
   soloChat=tableChat((text,after)=>soloChat.update({me,faces:playerFaces},[{seat:me,text,after,id:soloChat.last+1}]))
   soloChat.update({me,faces:playerFaces},[])
   ;({g,dealt}=session)
   root.dataset.players=players
   root.style.setProperty('--rivals',players-1)
   state=null
   mix=null;swapFrom=null;finalHand=null;finalPair=null
   plan()
   showingIntro=false
   // A short phone can otherwise open with just the card titles on screen.
   // Frame the first hand once, before any deal animation measures its path.
   // Later scrolling belongs to the player.
   if(!resuming&&state.question?.type==='play'&&innerHeight<750){
    const area=root.querySelector('.handarea')
    if(area&&area.getBoundingClientRect().bottom>innerHeight+4)
     area.scrollIntoView({block:'nearest',behavior:'instant'})
   }
   if(!resuming)dealOpening(root,sound,speed,dealt,state,who)
   else if($('#browseChoices'))showFan(state.question)
   schedule()
  },M.cards,dreamFace,six,players,saved?.g.round,openFriends,!!state?.winners.length,sound?.mow)
 }
 function losesGrowth(slot){
  const c=mix?.[slot]
  const anchored=state.rules>=6&&c?.growth||state.rules>=14&&c?.meal
  return anchored&&(finalPair?.includes(slot)||state.players[0].slots[slot]?.id!==c.id)
 }
 function updateSwapHint(hint){
  const lost=mix.filter((c,s)=>losesGrowth(s))
  if(!lost.length&&swapFrom!=null&&mix[swapFrom])lost.push(mix[swapFrom])
  const lawn=state.rules>=6?lost.reduce((n,c)=>n+(c.growth||0),0):0
  const dining=state.rules>=14?lost.reduce((n,c)=>n+(c.mealBonus||0),0):0
  const warning=lawn&&dining?'Dining −'+dining+'★ · Lawn Care −'+lawn+'★':
   dining?'Dining loses '+dining+'★ if it moves.':lawnLoss(lawn)
  swapHint(root.querySelector('.personal .cue'),hint,warning)
 }
 function mixIndex(){
  return state.question.options.findIndex(o=>o.row.every((id,s)=>id===(mix[s]?.id??null)))
 }
 function advance(idx){
  mix=null;swapFrom=null;finalHand=null;finalPair=null
  clearTimeout(timer)
  if(online)return networkMove(idx)
  plan(session.advance(idx))
 }
 function plan(newEvents=0){
  ;({q,pending}=session)
  // The bot has already picked privately. Resolve its half of a human
  // Rally before drawing the next frame, preserving the saved move order.
  if(speed!=='Step'&&q?.type==='rps'&&q.i!==me&&q.j===me){
   newEvents+=session.advance(pending)
   ;({q,pending}=session)
  }
  // No extra pause or tell when a rival secretly keeps a Security.
  const hidden=e=>e.i!==me&&e.msg==='let the attack through.'
  if(newEvents)newEvents-=g.log.slice(0,newEvents).filter(hidden).length
  receive({...M.view(g,me),turn:g.turn,phase:q?.type,finalIndex:q?.finalIndex,
   responder:q?.type==='block'&&q.i!==me?q.i:null,active:q?.type==='block'&&q.i!==me?g.turn:q?.i,question:q?.i===me?q:null,winners:g.winners,
   // A power can finish and the next player's draw can happen in the same step.
   // Capture only the two visible moments, never any opponent's card identities.
   openCount:g.hands[g.turn].length,
   closingCount:newEvents&&state&&state.turn!==g.turn?g.hands[state.turn].length:null,
   newEvents,pace:speed,log:g.log.filter(e=>!hidden(e)).map(e=>M.eventFor(e,me))})
  schedule()
 }
 function schedule(){
  if(online)return
  clearTimeout(timer)
  if(showingIntro||cancelReveal||!q||human(q.i)||speed==='Step')return
  timer=setTimeout(botStep,decisionTime(q,speed))
 }
 function botStep(){
  if(online)return
  if(showingIntro||cancelReveal||!q||human(q.i))return
  if(modal.open||(document.hidden||$('.cardReader'))){schedule();return}
  // Multiplayer submits hand and placement together. Leave the original
  // fan, ticker and slots undisturbed while a bot picks a destination.
  if(speed!=='Step'&&q.type==='play'&&q.options[pending].hand!=null){
   const events=session.advance(pending)
   ;({q,pending}=session)
   if(!events&&q?.type==='place'&&!human(q.i))schedule()
   else plan(events)
   return
  }
  advance(pending)
 }
 // A second tap at the same location must not choose the new response
 // revealed beneath this button. Keyboard and other locations stay live.
 let lastJump,jumpPress
 window.addEventListener('pointerdown',e=>{
  if(e.isPrimary)jumpPress=e.target.closest('#jump')
  const card=e.target.closest('[data-ref]')
  if(card)warmDetail(refs[card.dataset.ref]?.id)
 },true)
 window.addEventListener('click',e=>{
  if(!e.detail)return
  // A timed bot can finish while a finger is down. Chromium may deliver
  // the tap to the response (or Play again) now under the released finger.
  const retargeted=jumpPress&&!jumpPress.isConnected&&!e.target.closest('#jump')
  jumpPress=null
  const repeated=lastJump&&performance.now()-lastJump.time<380&&
   Math.hypot(e.clientX-lastJump.x,e.clientY-lastJump.y)<22
  lastJump=null
  if(retargeted||repeated){
   e.preventDefault()
   e.stopImmediatePropagation()
  }
 },true)
 function toMyMove(e){
  if(!e.currentTarget.isConnected||showingIntro||cancelReveal||sent||modal.open||document.hidden||$('.cardReader'))return
  if(!q||q!==session.q||human(q.i))return
  clearTimeout(timer)
  sent=true
  // Use the ordinary stream and pending choices for every move, including
  // reaction windows, public history, hidden passes and checkpoint writes.
  while(session.q&&!human(session.q.i))session.advance(session.pending)
  if(e.detail)lastJump={time:performance.now(),x:e.clientX,y:e.clientY}
  // No intermediate event batch. The landing decision (or final count)
  // still gets normal focus, announcement and controls.
  plan()
 }
 // A tap that lands while a rival's cards are still sliding into place must
 // not be lost. Finish the slide, then take the choice.
 let settling=null
 function submit(idx){
  if(settling&&cancelReveal&&!sent&&!showingIntro){
   const pending=settling
   pending.forEach(a=>{try{a.finish()}catch{}})
   Promise.allSettled(pending.map(a=>a.finished)).then(()=>setTimeout(()=>submit(idx)))
   return
  }
  if(showingIntro||cancelReveal||sent||!state.question||!Number.isInteger(idx)||idx<0||idx>=state.question.options.length)return
  if(state.question.type==='rps')duel.lock(idx)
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
 // Both game modes rotate the local seat to zero. Arm once per actual
 // handoff, even when the same player answers several questions in a turn.
 let turnPending=false
 function announceTurn(){
  if(!turnPending||state.turn!==me||state.active!==me||!state.question)return
  turnPending=false
  sound?.play('turn')
 }
 function announcePhase(final,done){
  clearPeek()
  const area=root.querySelector('.rivals')
  const intro=document.createElement('dialog')
  intro.className=final?'attackIntro optimizationIntro':'attackIntro'
  intro.setAttribute('aria-labelledby','attackIntroTitle')
  const symbol=final?'<i></i><i></i><i></i>':sword+bolt
  intro.innerHTML=`<div><span aria-hidden="true">${symbol}</span>
   <b id="attackIntroTitle">${final?'Final Optimization':'Attacks are live!'}</b>
   ${final?'<p id="phaseDetail">No more powers will activate.</p>':''}
   <button type="button" class="ui-primary" autofocus>Got it</button></div>`
  if(final)intro.setAttribute('aria-describedby','phaseDetail')
  function fit(){
   const r=area.getBoundingClientRect()
   // An unusually shallow or hidden board still needs a reachable dismissal.
   const height=Math.max(final?(r.width>=515?62:112):r.width>=515?62:92,r.height)
   intro.style.cssText='left:'+r.left+'px;top:'+Math.max(0,Math.min(r.top,innerHeight-height))+'px;width:'+r.width+'px;height:'+height+'px'
  }
  let autoClose
  const watch=new ResizeObserver(fit)
  function open(){
   if(document.hidden)return
   document.removeEventListener('visibilitychange',open)
   document.body.append(intro)
   fit()
   intro.showModal()
   watch.observe(area)
   window.addEventListener('resize',fit)
   sound?.play(final?'optimization':'attacksLive')
   if(spectating)autoClose=setTimeout(()=>intro.querySelector('button').click(),2200)
  }
  function close(){
   clearTimeout(autoClose)
   document.removeEventListener('visibilitychange',open)
   watch.disconnect()
   window.removeEventListener('resize',fit)
   intro.close()
   intro.remove()
  }
  intro.oncancel=e=>e.preventDefault()
  intro.querySelector('button').onclick=()=>{close();done()}
  if(document.hidden)document.addEventListener('visibilitychange',open)
  else open()
  return close
 }
 function receive(v){
  stopReveal()
  const ticket=epoch
  // Include a first connection at the opening of the phase, but never repeat for later seats.
  let enteringFinal=state?.phase!=='finalSwap'&&v.phase==='finalSwap'&&(state!=null||v.finalIndex===0)
  let enteringAttacks=v.peaceful&&!v.closing&&!enteringFinal&&state?.round<=M.PEACE_ROUNDS&&v.round===M.PEACE_ROUNDS+1
  const arriving=v.question&&(!state?.question||state.round!==v.round||state.turn!==v.turn)
  function announce(){
   if(showingIntro)return
   if($('#browseChoices')&&!modal.open)showFan(v.question)
   if(v.question||v.pace==='Step')focusChoice(v)
   if(!sound)return
   if(v.winners.length)sound.play(v.winners.includes(me)?'win':'finish')
   else if(arriving&&$('.cue').dataset.signal==='move')sound.play('respond')
  }
  const shifts=[]
  let guessConfirm
  function conclude(){
   if(readyGate()){
    if(!online)waitForRivals()
    return
   }
   if(countPending){
    const settle=champion=>{
     if(state!==v)return
     if(champion!=null)v.winners=[champion]
     const results=()=>{
      if(state!==v)return
      countPending=false
      if(!online)soloFinished()
      countDone=true
      if(spectating){
       const label=$('.spectatorStatus')
       if(label){
        label.classList.add('spectatorWinner')
        label.textContent=who(winner)+' wins! · '+v.players[winner].score
       }
       return
      }
      render()
      $('.matchFinal').scrollIntoView({block:'start'})
     }
     if(v.winners.length!==1){results();announce();return}
     const winner=v.winners[0]
     sound?.play(winner===me?'win':'finish')
     finishCount=showWinner(v,winner,winner===me?myName:who(winner),avatar(winner),results)
    }
    const counted=()=>{
     if(state!==v)return
     if(v.winners.length<2||online&&!remoteTie)return settle()
     tiebreak=lastRally({v,who,sound,avatar,
      remote:remoteTie,send:room?.rally,finish:settle})
    }
    if(motion)finishCount=showCount(v,who,sound,counted)
    else counted()
   }else announce()
  }
  const apply=(wait=false)=>{
   const old=state
   if(!online&&v.winners.length&&!old?.winners?.length){
    readyInfo={ready:[],me,done:conclude}
    v.countOrder=v.players.map((_,k)=>(g.first+k)%players)
   }
   // Motion preferences only change the reveal. Every seat still votes.
   countPending=!!(v.winners.length&&!countDone)
   const origins=old?handPositions(root,old.hand):null
   // A local preview is already in the new order. If confirmed quickly,
   // continue any unfinished movement instead of playing it all over again.
   const teams=new Map()
   if(old&&motion&&!showingIntro)for(const e of events){
    if(!e.swap&&!e.msg.startsWith('rearranged '))continue
    const i=e.i
    const row=i===me?v.players[i].slots:old.players[i].slots
    teams.set(i,{start:teamOrigins(root,i,row),pair:i===me?null:e.swap})
   }
   // Only visible teammates fly into a meal. Never expose a hidden tuck.
   const tucks=[]
   if(old&&motion&&!showingIntro)for(const e of events){
    if(e.mowed!=null&&e.i===me)tucks.push(tuckFlight(root,e))
    if(e.eat!=null)for(const from of e.food??M.neighbors[e.eat]){
     if(old.players[e.i].slots[from]&&!v.players[e.i].slots[from])
      tucks.push(tuckFlight(root,{i:e.i,from,eat:e.eat}))
    }
   }
   if(!old||old.round!==v.round||old.turn!==v.turn)turnPending=v.turn===me&&!enteringFinal&&!enteringAttacks
   state=v;sent=false;render(old,events)
   if(old&&motion&&!showingIntro&&events.length)celebrateCombos(root,old,v)
   // A steal redraws the next form while the card is still flying to hand.
   // Let the player adjust the number, but only enable Confirm when it works.
   if(wait&&v.question?.type==='guess'){
    guessConfirm=root.querySelector('#guessForm [type=submit]')
    if(guessConfirm)guessConfirm.disabled=true
   }
   for(const tuck of tucks)tuck?.()
   if(origins)fanHand(root,v,origins,events)
   if(!showingIntro)animateTable(root,old,v,events,sound,who)
   for(const [i,{start,pair}] of teams)shifts.push(...slideTeam(root,start,v.players[i].slots,v.pace,pair))
   if(!wait){
    // The local preview already showed this move. Let the player skip
    // ahead immediately while their confirmation settles.
    if(enteringFinal||enteringAttacks||shifts.length&&(online||v.winners.length||!teams.has(me)))finish()
    else conclude()
   }
  }
  if(modal.open&&['act','read'].includes(modal.dataset.kind))modal.close()
  // Animate only cards announced in the public log, never a private peek or pick.
  const events=v.log.slice(0,v.newEvents||0).reverse()
  for(const e of events)if(e.mowed!=null||e.mow)sound?.mow()
  const motion=!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches
  const point=events.find(e=>e.point)
  const impact=events.find(e=>e.msg.startsWith('removed '))
  function finish(){
   if(ticket!==epoch)return
   // Do not cover the last move with the scoring panel before it lands.
   if(shifts.length){
    const pending=shifts.splice(0)
    cancelReveal=()=>pending.forEach(a=>a.cancel())
    settling=pending
    Promise.allSettled(pending.map(a=>a.finished)).then(()=>{if(settling===pending)settling=null;finish()})
    return
   }
   if(enteringAttacks||enteringFinal){
    const final=enteringFinal
    enteringAttacks=enteringFinal=false
    cancelReveal=announcePhase(final,()=>{
     if(ticket!==epoch)return
     // Let the first player's private chime follow the shared fanfare.
     turnPending=v.turn===me
     if(!queued&&$('.ticker strong.yourTurn'))announceTurn()
     finish()
    })
    return
   }
   cancelReveal=null
   if(guessConfirm)guessConfirm.disabled=false
   if(queued){
    const next=queued
    queued=null
    roomState(next)
   }else{conclude();schedule()}
  }
  const duet=events.find(e=>e.riff)
  if(duet&&state&&!document.hidden){
   clearPeek()
   cancelReveal=riff.reveal(duet,v,()=>{
    if(ticket===epoch){apply(true);finish()}
   })
   return
  }
  // Only the guesser stops to see the counts before choosing a card.
  // Everyone else follows the public result in the ticker.
  const reports=spectating?[]:events.filter(e=>e.audit&&e.i===me)
  if(reports.length&&state&&!modal.open&&!showingIntro&&!document.hidden){
   clearPeek()
   cancelReveal=revealGuesses(reports,who,avatar,sound,()=>{
    if(ticket===epoch){apply(true);finish()}
   })
   return
  }
  if(point&&state&&!modal.open&&!showingIntro&&!document.hidden&&
    !spectating&&(point.i===me||point.point.opponent===me)&&!events.some(e=>e.card)){
   clearPeek()
   cancelReveal=duel.reveal(point,v.pace,()=>{
    if(ticket===epoch){apply(true);finish()}
   })
   return
  }
  const localBlock=e=>e.blocked!=null&&e.i===me&&deniedQuestion&&state?.question===deniedQuestion
  const remaining=events.filter(e=>!localBlock(e))
  if(!impact||!motion)sound?.action(remaining)
  // A DJ trade publicly identifies both cards even though the log has no
  // single card field. Animate the outgoing teammate and the hand offer.
  const plays=remaining.filter(e=>e.card||e.trade&&e.target!=null)
  if(!plays.length||!state||modal.open||showingIntro)return apply()
  clearPeek()
  const group=plays.filter(e=>/^(revealed|started with) /.test(e.msg))
  const simultaneous=group.length===4
  // One poll may include both the attack and its resolution. Keep the loss
  // visible on the seat that owned the card, even if the attacker has moved on.
  const loss=plays.find(e=>e.target===me&&e.slot!=null&&(e.removed!=null||/^(removed|stole) /.test(e.msg)))
  const event=simultaneous?group[0]:loss||plays.find(e=>e.revealed)||plays.find(e=>/^(crashed|blocked a crash)/.test(e.msg))||plays[0]
  const {i,msg}=event
  // Our final replacement is already in its destination. Retire the hand
  // immediately and let the next seat act independently of the accent.
  if(!spectating&&event.final&&i===me&&plays.length===1){
   apply()
   if(motion)markLanding(root.querySelector('.yours [data-slot="'+event.slot+'"] .playing'),0,v.pace==='Fast')
   return
  }
  // The board records the old meal for scoring history. Only the bare
  // Dining card travels to the new hand, including on a DJ exchange.
  const movingFace=face=>face?.meal&&(event.trade||msg.startsWith('stole '))
   ?scoring().getCard(M.baseId(face.id)):face
  const c=event.trade?scoring().getCard(event.gift):movingFace(event.card)
  const drawn=drawGroups(events).find(g=>g.i===i)?.count??0
  const discarded=msg.startsWith('discarded ')
  const danger=discarded||/^(removed|stole|replaced) /.test(msg)||/^(crashed|repeated|missed)/.test(msg)
  const backs=$('.p'+i+' .hiddenCards')
  const seat=i===me?spectating?'#tableIdentity':'.myrow':'.p'+i+(backs?.offsetWidth?' .hiddenCards':' .profile')
  const spot=(player,slot)=>$((player?'.p'+player:'.pitch')+' [data-slot="'+slot+'"]')
  const targetCard=event.target!=null&&event.gift==null&&spot(event.target,event.slot)?.querySelector('.playing')
  if(event===impact&&targetCard&&motion){
   const shot=state.log.find(e=>e.i===i&&e.placed===10)
   const actor=shot&&spot(i,shot.slot)?.querySelector('.playing:has(.art10)')
   if(actor){
    cancelReveal=takeout({actor,target:targetCard,local:event.target===me,
     sound,pace:v.pace,land:()=>{
      apply(true)
      return {actor:spot(i,shot.slot)?.querySelector('.playing'),vacancy:spot(event.target,event.slot)?.querySelector('.vacant')}
     },finish})
    return
   }
   sound?.action(events)
  }
  // Even without both visible cards, narrate the knockout in the ticker.
  if(event===impact&&(!motion||!loss||!targetCard))return apply()
  const selected=i===me&&event.hand!=null&&$('.hand [data-hand="'+event.hand+'"]')
  const departure=(event.gift!=null||event.old!=null)?spot(event.target??i,event.slot)?.querySelector('.playing'):null
  const donor=msg.startsWith('asked for ')&&events.find(e=>e.delta===-1)
  const fromHand=donor&&(donor.i===me
   ? (donor.hand!=null&&$('.hand [data-hand="'+donor.hand+'"]'))||findCard('.hand',c)||$('.myrow')
   : $('.p'+donor.i+' .hiddenCards')?.offsetWidth?$('.p'+donor.i+' .hiddenCards'):$('.p'+donor.i+' .profile'))
  const staged=i===me&&event.slot!=null&&spot(i,event.slot)?.querySelector('.finalPreview')
  const source=staged||fromHand||targetCard||selected||(simultaneous||/^(revealed|flipped|drew|crashed|repeated|blocked a crash|recovered)/.test(msg)?$('.arena'):
    (i===me&&findCard('.hand',c))||$(seat))
  let title=simultaneous?'Everyone reveals':who(i)+(discarded?' · Discard':msg.startsWith('played ')?' · Play':' · '+esc(c.name))
  const hit=event.target??-1
  let result=simultaneous?group.map(e=>who(e.i)+' · '+esc(e.card.name)).join(' / '):
    events.slice(events.indexOf(event)).filter(e=>e===event||!e.msg.startsWith('drew ')).slice(0,2).map(e=>who(e.i)+' '+txt(e.msg)).join(' · ')
  let content=(simultaneous?group:[event]).map(e=>'<div class="zoom">'+cardHTML(movingFace(e.card??c))+'</div>').join('')
  {
   const dest=event.gift!=null?hit:i
   const out=scoring().getCard(event.removed??event.old)
   const played=scoring().getCard(event.placed)??c
   if(event.revealed){
    title=!event.delta?'Bend the Rules':'Bend the Rules → '+whose(i)+' hand'
    result=esc(c.name)
   }else if(event.stacked){
    title=who(i)+' · Final play'
    content=transfer(c,whose(i)+' stack','team')
    result='Chef now has a stack of '+M.stackSize(event.placed)+'. Scoring only. No play power.'
   }else if(event.trade){
    title=who(i)+' · DJ swap'
    content=transfer(movingFace(out),whose(i)+' hand','take')+transfer(c,whose(hit)+' team','team')
    result=(out.height>1?'All '+out.height+' cards in the stack go into '+(i?whose(i):'your')+' hand. ':'')+'No play powers fire.'
    sound?.play('pass')
   }else if(discarded){
    title=whose(i)+' hand → Discard pile'
    result='Hand limit · '+c.name+' leaves without using a power.'
   }else if(out){
    title=event.gift!=null?who(i)+' · On the House':who(i)+' · Replace'
    content=transfer(out,'Discard pile','discard')+transfer(played,whose(dest)+' team','team')
    result=event.final?'Final replacement · Scoring only. No play power.':event.gift!=null?giftText(c):effectText(c,dest,state.question?.extra)
   }else if(hit>=0){
    const steal=event.delta>0
    title=whose(hit)+' team → '+(steal?whose(i)+' hand':'Discard pile')
    result=who(i)+' '+(steal?'took ':'discarded ')+(c.height>1?chefStack(c.height):c.name)+'.'+(steal?' No power until played.':'')
   }else if(msg.startsWith('asked for ')){
    // Legacy requests can also carry the offer flag on a miss.
    title='Gluten-free Menu → '+whose(i)+' hand'
    result=txt(who(i)+' '+msg)
   }else if(event.offer){
    title=M.cards[M.SANTA].power+' → '+whose(i)+' hand'
    result=who(i)+' '+txt(msg)
   }else if(event.recovered&&event.slot!=null){
    title='Discard pile → '+whose(i)+' team'
    result=c.name+' fills an empty spot. No play power.'
   }else if(msg.startsWith('recovered ')){
    title='Discard pile → '+whose(i)+' hand'
    result=c.name+' can be played later.'
   }else if(msg.startsWith('played ')){
    if(played.height>1)content='<div class="zoom">'+cardHTML(played)+'</div>'
    title=whose(i)+' team · '+c.name
    result=drawn>1?who(i)+' drew '+drawn+' cards.':effectText(c,i,state.question?.extra)
   }
  }
  // Move only public cards with known origins. The Skipper collision
  // and Rally result have their own paths above. Keep the narrated
  // sequence for teaching or multiple simultaneous events.
  const fromTeam=msg.startsWith('stole ')||msg.startsWith('removed ')
  const placing=event.slot!=null&&(event.trade||event.final||event.gift!=null||msg.startsWith('played '))
  const direct=(plays.length===1||!!loss)&&!['Learn','Step'].includes(v.pace)&&
   (placing||fromTeam||discarded||donor?.i===me||msg.startsWith('recovered '))
  if(direct){
   // Move only the top Chef from hand. The stack belongs to the slot.
   const outgoing=event.removed??event.old
   const moving=outgoing==null?[c]:[movingFace(scoring().getCard(outgoing)),c]
   // Fly the board portrait we already warmed. Fetching a close-up here
   // can leave only the blurred placeholder visible for the entire flip.
   content=moving.map(face=>'<div class="zoom">'+dreamFace(face)+'</div>').join('')
  }
  cancelReveal=showPlay({event,content,title,result,source,departure,direct,kind:danger?'danger':'',fast:v.pace==='Fast',pause:v.pace==='Step',
   land(){
    if(ticket!==epoch)return
    apply(true)
    if(simultaneous)return $('.arena')
    {
     if(event.trade){
      const hand=i?$(seat)||$('.p'+i+' .profile'):$('.hand [data-hand="'+event.hand+'"]')||$('.myrow')
      return [hand,spot(hit,event.slot)]
     }
     if(event.slot!=null&&(event.final||event.recovered||msg.startsWith('played ')||event.blocked!=null||event.gift!=null)){
      const incoming=spot(event.gift!=null?hit:i,event.slot)
      if(event.blocked!=null&&motion)guardPulse(incoming,event.targetSlot,v.pace)
      return event.old!=null||event.removed!=null?[null,incoming]:incoming
     }
     if(discarded||msg.startsWith('removed '))return null
     if(/^(revealed|stole|recovered|asked for) /.test(msg)){
      const last=v.hand.length-drawn-1
      return i?$(seat)||$('.p'+i+' .profile'):$('.hand [data-hand="'+last+'"]')||$('.myrow')
     }
    }
    const row=i===me?'.yours':'.p'+i+' .public'
    return findCard(row,c)||$(seat)
   },
   finish
  })
 }
 // A local Deny and a confirmed block on another device use the same
 // full takeover, even if a direct flight would normally skip the spotlight.
 function showPlay(options){
  const {event}=options
  if(event.blocked==null)return reveal(options)
  return reveal({...options,direct:false,title:'DENIED',result:'',
   content:'<div class="zoom">'+cardHTML(event.card)+'</div>'})
 }
 function cardHTML(c,hint=''){return dreamFace(c,c.stars,true,hint)}
 function card(c,cls='',hand=-1,points,result){
  const id=refs.push(c)-1
  // A pending recovery is inspectable, but has no hand index for drags or flights.
  const binding=hand===null?'aria-current="true" draggable="false"':`data-hand="${hand}" draggable="${hand>=0}"`
  return `<button class="playing ${cls}" ${result?'aria-describedby="'+result+'" ':''}aria-label="${esc(c.name+(c.height>1?', stack of '+c.height+' cards':'')+' '+c.badge+' '+(c.suit||c.power)+' · '+c.condition)}" data-ref="${id}" ${binding}>${dreamFace(c,points)}</button>`
 }
 function open(title,html,kind='info'){
  clearPeek()
  modal.classList.toggle('danger',kind==='act'&&discarding())
  modal.dataset.kind=kind
  modal.setAttribute('aria-label',alias(title))
  modal.innerHTML='<button class="close" aria-label="Close">×</button><h2>'+txt(title)+'</h2>'+html
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
 }
 function inspect(c,k,el){
  // A final replacement always goes through the chosen spot and confirmation.
  const finale=state.question?.type==='finalSwap'
  const actions=finale?'':state.question?.options.map((o,i)=>o.hand===k&&k>=0?button({...o,desc:null},i):'').join('')
  const p=state.question
  if(actions&&['trim','offer','gift'].includes(p.type)){
   const idx=p.options.findIndex(o=>o.hand===k)
   const title=p.type==='trim'?'Discard '+c.name+'?':p.type==='offer'?
    'Give '+c.name+' to '+who(p.j)+'?':'Replace '+state.players[p.j].slots[p.slot].name+' with '+c.name+'?'
   stageChoice(el,idx,title,{trim:'Discard',offer:'Give',gift:'Replace'}[p.type])
   return
  }
  if(actions){
   open(c.name,'<div class="zoom">'+cardHTML(c)+'</div>'+actions,'act')
   return
  }
  clearPeek()
  readCard(modal,el,c.name,cardHTML(c))
 }
 function button(o,i){
  if(discarding()&&Number.isInteger(o.hand))return '<button data-action="'+i+'" class="action">Discard '+esc(state.hand[o.hand].name)+'</button>'
  const t=Number.isInteger(o.target)?who(o.target):''
  return `<button data-action="${i}" class="action"><span><b>${t&&!alias(o.label).includes(t)?t+' · ':''}${txt(o.label)}</b>${o.desc?'<small>'+txt(o.desc)+'</small>':''}</span></button>`
 }

 // Skipping a card's power is never a primary choice. It is a quiet grey
 // button that asks for confirmation before anything is submitted.
 function skip(k,label){
  return k<0?'':'<button type="button" class="skipAction" data-skip="'+k+'">'+esc(label)+'</button>'
 }
 function confirmSkip(trigger){
  const k=Number(trigger.dataset.skip)
  const label=state.question?.options[k]?.label
  const hint={
   'Skip attack':'Keep your team and hand.',
   'Skip extra play':'No extra card or draw.',
   'Skip mowing':'Lawn Care loses 1★.'
  }[label]
  stageChoice(trigger,k,(label||'Skip this power')+'?','Skip',hint,'skipConfirm')
 }

 const ids=row=>Object.assign(row.map(x=>x?.id??null),{spots:M.layout(row)})
 const scoring=()=>M.scoringFor(state?.rules)
 const total=row=>scoring().score(ids(row))
 function cardMath(row,s){
  const r=ids(row), neighbors=M.around(r,s)
  const {builds,plus,echoes,localScore,rail,doubleCount}=scoring()
  const supporters=neighbors.filter(k=>builds(r[s],r[k],M.vertical(r,s,k)))
  const boosts=neighbors.filter(k=>M.doubles(r[k],r[s],M.vertical(r,s,k)))
  const names=spots=>spots.map(k=>row[k].name.replace(' Des','')).join(' + ')
  const added=plus(r,s)
  const subtotal=row[s].stars+(added?' + '+added:'')
  const echo=echoes(r,s)
  const math=boosts.length||echo?(added?'('+subtotal+')':subtotal)+' × 2'.repeat(doubleCount(boosts.length+Number(echo))):subtotal
  const gm=supporters.filter(k=>r[k]===23).length
  return {n:localScore(r,s),math,addedBy:gm?bonusReason(countSteps(row,state.rules)[s]):added&&r[s]===20?'+3 in the top right':added&&r[s]===(state.rules>=43?21:22)?'+4 for 1★ → 2★ → 3★':rail(r[s],s)?'+'+added+' in the left column':added?'+'+added+' from '+(row[s].height>1?'the Pancake Stack':row[s].meal?row[s].power:row[s].growth?'mowing':row[s].still?'holding the pose':names(supporters)):'',
   source:echo?'×2 from another Concert':doubleCount(boosts.length)>1?boosts.map(k=>'×2 from '+names([k])).join(' · '):boosts.length?'×2 from '+names(boosts)+(boosts.length>1?' · one double':''):''}
 }
 function breakdown(row){
  const r=ids(row)
  const tiles=row.map((c,s)=>{
   if(!c)return '<li class="openSpace">Empty</li>'
   const {n,math,source}=cardMath(row,s)
   return '<li><div><img alt="" src="'+dreamArt(c.id)+'"><strong>'+n+' ★</strong></div><b>'+esc(c.name.replace(' Des',''))+'</b><span>'+math+'</span>'+(source?'<small>'+esc(source)+'</small>':'')+'</li>'
  }).join('')
  const sum=scoring().score(r)
  return '<div class="localScore"><p>Score in any order. Diagonals never count.</p><ol>'+tiles+'</ol>'+
   '<div class="mathTotal"><strong>Total '+sum+' ★</strong></div>'+
   '<div class="mathKey"><p><b>Add first</b> Count position, neighbor and stack bonuses. Check printed stars only.</p>'+
   '<p><b>Double last</b> Double the subtotal for each qualifying Ref and Captain.</p></div></div>'
 }
 function scoreButton(i){
  if(!showScores()||!i&&mix)return ''
  const amount=state.players[i].score
  return '<button class="score" data-points="'+i+'" title="See each Des’s score">'+esc(amount)+'</button>'
 }
 function openHandCard(b,reuse=false){
  const k=+b.dataset.hand,c=state.hand[k],request=state.question
  const options=M.placePrompt(ids(state.players[0].slots),c.id,state.closing,request.extra,k,state.rules,request.type==='endTurn'||request.stackOnly).options
  const hint=c.attack&&!c.blockable&&openingHint(c,state)?'Unlocks in round '+(M.PEACE_ROUNDS+1):''
  readCard(modal,b,c.name,cardHTML(c,hint),{
   switchCard:next=>openHandCard(next,true),
   slots:swapFrom==null?[...new Set(options.map(o=>o.slot))]:[],
   play:(slot,rect)=>{
    if(request!==state.question)return
    selectDes(k)
    if(slot==null)return
    const p=state.question
    if(p?.type!=='place')return
    const pick=p.options.findIndex(o=>o.slot===slot)
    if(pick>=0)placement(pick,rect?{getBoundingClientRect:()=>rect,matches:()=>false}:null)
   },
   drag:(event,rect)=>request===state.question&&isDragging.fromFocus(event,b,rect)
  },reuse)
 }
 // Confirm the placement and its mandatory meal together.
 function chooseMeal(k,origin){
  if(sent||showingIntro||cancelReveal)return true
  const {options}=state.question,{slot}=options[k]
  const team=state.players[0].slots,old=team[slot]
  const preview=diningPreview(ids(team),slot,state.rules)
  if(!preview.choices.length)return false
  const target=root.querySelector('.yours [data-pick="'+k+'"] button')
  const hint=removalLoss(old)||(old?'Replace '+(old.height>1?chefStack(old.height):old.name)+'.':'')
  stageChoice(target,k,preview.title,'Confirm',hint,'diningChoice',origin)
  const cue=root.querySelector('.diningChoice'),commit=cue.querySelector('.commitMove')
  const detail=cue.querySelector('small')||cue.querySelector('div').appendChild(document.createElement('small'))
  detail.id='mealHint'
  commit.setAttribute('aria-describedby',detail.id)
  root.querySelector('.personal .hand').inert=true
  const buttons=new Map()
  function update(){
   const meal=preview.meal,n=meal?.discarded
   for(const [s,b] of buttons)b.setAttribute('aria-pressed',String(preview.picked(s)))
   cue.querySelector('b').textContent=preview.title
   detail.textContent=[hint,n?'Discard '+n+' tucked card'+(n===1?'':'s')+'.':''].filter(Boolean).join(' ')
   detail.hidden=!detail.textContent
   const idx=preview.manual?options.findIndex(o=>o.slot===slot&&o.spare===preview.keep):k
   commit.disabled=!meal||idx<0
   if(commit.disabled)delete commit.dataset.action
   else commit.dataset.action=idx
   commit.textContent=meal?'Eat +'+meal.mealBonus+'★':'Confirm'
  }
  for(const cell of root.querySelectorAll('.yours [data-slot]')){
   const s=+cell.dataset.slot
   if(slot===s)continue
   delete cell.dataset.pick
   const adjacent=preview.choices.includes(s)
   cell.classList.toggle('available',adjacent&&preview.manual)
   if(!adjacent){
    cell.inert=true
    if(!team[s])cell.querySelector('.vacant').textContent=''
    continue
   }
   const b=cell.querySelector('button')
   cell.classList.add('mealOption')
   buttons.set(s,b)
   b.setAttribute('aria-label','Eat '+(team[s].height>1?chefStack(team[s].height):team[s].name))
   if(!preview.manual)b.setAttribute('aria-disabled','true')
   b.onclick=e=>{
    e.stopPropagation()
    if(sent||!preview.manual)return
    preview.toggle(s)
    update()
    sound?.play('pickup')
   }
  }
  update()
  return true
 }
 function chooseChef(destination){
  const to=+destination.dataset.slot,hand=destination.dataset.stackHand
  const options=state.question.options
  const sources=options.filter(o=>o.mergeTo===to)
  function fromHand(){
   selectDes(+hand)
   const q=state.question
   if(q?.type==='place'&&q.c===13){
    const k=q.options.findIndex(o=>o.slot===to)
    if(k>=0)placement(k)
   }
  }
  if(!sources.length)return fromHand()
  const cue=root.querySelector('.personal .cue')
  const cancel=()=>{
   if(sent)return
   render()
   root.querySelector('.yours [data-slot="'+to+'"] button')?.focus({preventScroll:true})
  }
  function confirmMerge(option){
   if(sent||cue.querySelector('.commitMove'))return
   const where=['top left','top center','top right','bottom left','bottom center','bottom right']
   const k=options.indexOf(option)
   stageChoice(destination.querySelector('button'),k,'Stack at '+where[to]+'?','Stack','Free move. Opens '+where[option.mergeFrom]+'.','mergeChoice')
   root.querySelector('.yours [data-slot="'+option.mergeFrom+'"]').classList.add('onMenu')
   cue.querySelector('.cancelMove').onclick=cancel
  }
  root.classList.add('merging')
  if(sources.length===1&&!hand)return confirmMerge(sources[0])
  cue.classList.add('moveChoice','mergeChoice')
  cue.innerHTML='<div role="status"><b>Which Chef?</b><small>Tap another Chef to stack here.</small></div>'+
   '<button class="cancelMove ui-secondary">Cancel</button>'+
   (hand?'<button class="ui-primary" id="stackFromHand">From hand</button>':'')
  cue.querySelector('.cancelMove').onclick=cancel
  destination.querySelector('.mowTag').textContent='Here'
  for(const option of sources){
   const source=root.querySelector('.yours [data-slot="'+option.mergeFrom+'"]')
   source.querySelector('.mowTag').textContent='Move'
   source.querySelector('button').onclick=()=>confirmMerge(option)
  }
  cue.querySelector('.cancelMove').focus({preventScroll:true})
  if(hand)cue.querySelector('#stackFromHand').onclick=()=>{render();fromHand()}
 }
 function chooseEat(button,k){
  if(sent||showingIntro||cancelReveal)return
  const {meal,food,discarded,eat}=state.question.options[k]
  const warning=discarded?'Discard '+discarded+' card'+(discarded===1?'':'s')+' tucked under Lawn Care.':''
  stageChoice(button,k,'Eat '+meal+' card'+(meal===1?'':'s')+' for +'+2*meal+'★?','Eat!',warning,'buffetChoice')
  root.classList.add('eating')
  for(const s of food)root.querySelector('.yours [data-slot="'+s+'"]').classList.add('onMenu')
  root.querySelector('.cancelMove').onclick=()=>{
   if(sent)return
   render()
   root.querySelector('.yours [data-slot="'+eat+'"] button')?.focus({preventScroll:true})
  }
 }
 function perfectLawn(){
  if(sent||showingIntro||cancelReveal)return
  if(state.question?.type==='place')advance(-1)
  const title=root.querySelector('.personal .cue h2')
  if(!title||title.hasAttribute('data-perfect'))return
  const notice=document.createElement('h2')
  notice.dataset.perfect=''
  notice.setAttribute('role','status')
  title.replaceWith(notice)
  notice.textContent='Your lawn is perfect!'
  setTimeout(()=>notice.replaceWith(title),2000)
 }
 function chooseMow(slot,quiet=false){
  if(sent||showingIntro||cancelReveal)return
  clearPeek()
  root.classList.add('mowing')
  const lawn=root.querySelector('.yours [data-mow="'+slot+'"]')
  lawn.classList.add('mowDestination')
  lawn.querySelector('.mowTag').hidden=true
  const cue=root.querySelector('.personal .cue')
  cue.classList.remove('moveChoice','skipConfirm')
  cue.innerHTML='<h2 role="status">'+(state.rules>=6?'Mow for +1★, then draw 1':'Pick a card to mow for +1★')+'</h2><button id="cancelMow" class="ui-secondary">Cancel</button>'
  state.question.options.forEach((o,k)=>{
   if(o.mow!==slot)return
   const card=root.querySelector(o.from!=null?'.yours [data-slot="'+o.from+'"] .playing':'.hand [data-hand="'+o.reserve+'"]')
   card.dataset.tuck=k
   card.classList.remove('dim')
   card.setAttribute('aria-label','Mow the lawn with '+o.label+' for 1 star')
  })
  lawn.querySelector('button').setAttribute('aria-label','Cancel mowing')
  if(!quiet)sound?.play('pickup')
 }
 // A placement preview temporarily replaces the play prompt. Keep the
 // engine's legal sacrifices for this exact prompt, including duplicate hands.
 const playPrompts=new WeakMap()
 function mowingOptions(){
  const q=state.question
  return (q?.type==='place'?playPrompts.get(q):q)?.options??[]
 }
 function previewTuck(slot,hand,rect=null){
  // A direct drag may have opened the ordinary play preview. Go back
  // to the original hand before resolving the optional tuck instead.
  if(state.question?.type==='place')advance(-1)
  const k=state.question?.options.findIndex(o=>o.mow===slot&&o.reserve===hand)
  if(k>=0)stageTuck(k,rect)
 }
 function stageTuck(k,rect){
  const o=state.question?.options[k]
  if(o?.mow==null||sent||cancelReveal||showingIntro)return
  if(!root.classList.contains('mowing'))chooseMow(o.mow,true)
  const lawn=root.querySelector('.mowDestination button')
  const source=root.querySelector('[data-tuck="'+k+'"]')
  if(!lawn||!source)return
  const count=(state.players[me].slots[o.mow].growth||0)+1
  const name=scoring().getCard(o.id).name.replace(/ Des$/,'')
  const fly=!matchMedia('(prefers-reduced-motion: reduce)').matches&&
   tuckFlight(root,{mowed:o.mow,hand:o.reserve,from:o.from},rect)
  stageChoice(lawn,k,'Give up '+name+'?','Mow +1★','Draw 1 card. The tucked power won’t activate.','tuckChoice')
  const cue=root.querySelector('.tuckChoice')
  cue.querySelector('.cancelMove').onclick=cancelMow
  const play=state.question
  if(play.type==='play'&&o.reserve!=null&&state.players[0].slots.every(Boolean)&&
     play.options.some(option=>option.hand===o.reserve)){
   const replace=document.createElement('button')
   replace.className='ui-secondary replaceLawn'
   replace.textContent='Replace…'
   replace.setAttribute('aria-label','Preview replacing Lawn Care')
   replace.onclick=e=>{
    e.stopPropagation()
    if(sent||play!==state.question)return
    selectDes(o.reserve)
    const p=state.question
    if(p?.type!=='place'||p.hand!==o.reserve)return
    const pick=p.options.findIndex(option=>option.slot===o.mow)
    if(pick>=0)placement(pick,null,true)
   }
   cue.querySelector('.commitMove').before(replace)
  }
  source.classList.add('inPreview')
  lawn.innerHTML=dreamFace(scoring().getCard(M.lawnId(count)))
  lawn.setAttribute('aria-label','Lawn Care, '+count+' tucked. Cancel mowing.')
  if(fly)fly()
 }
 function cancelMow(){
  if(sent)return
  const slot=root.querySelector('.mowDestination')?.dataset.slot
  render()
  root.querySelector('[data-mow="'+slot+'"] button')?.focus({preventScroll:true})
 }
 // Keep the reaction local until placement so the engine still commits one
 // legal choice. Observers get the public reveal only on that commitment.
 let deniedQuestion=null
 function denyAttack(){
  const p=state.question
  if(sent||cancelReveal||p?.type!=='block'||p===deniedQuestion)return
  clearPeek()
  const event={blocked:p.c,i:me,card:scoring().getCard(5)}
  sound?.playCard(event.card.id)
  const source=root.querySelector('.defenderReady')
  cancelReveal=showPlay({
   event,source,
   land:()=>source,
   finish(){
    cancelReveal=null
    if(state.question===p){
     deniedQuestion=p
     render()
     root.querySelector('.yours [data-pick] button')?.focus({preventScroll:true})
    }
    if(queued){
     const next=queued
     queued=null
     roomState(next)
    }
   }
  })
 }
 function team(i){
  const row=!i&&mix?mix:state.players[i].slots,p=state.question,r=ids(row),extra=scoring().bonuses(r)
  const remix=!i&&!!mix,placing=!i&&p?.type==='place',blocking=!i&&p?.type==='block'&&deniedQuestion===p
  const stackOption=!i&&!mix&&state.rules>=26&&!state.closing&&(p?.type==='play'||p?.type==='endTurn')?
   p.options.find(o=>o.id===13&&o.hand!=null):null
  return '<div data-owner="'+i+'" class="formation public '+(i?'':'yours')+'">'+M.positions(r).map(({slot:s,point})=>{
   const c=row[s]
   const selfProtected=state.rules>=46&&c?.id===23
   const lock=!(p?.type==='target'&&!M.cards[p.c].blockable)&&!state.winners.length&&state.phase!=='finalSwap'&&!state.closing&&(selfProtected||M.isProtected(r,s))
    ?'<i class="protectedCard" role="img" aria-label="'+(selfProtected?'Protected from attacks':'Protected by Security')+'">'+icon(5)+'</i>':''
   let pick=-1
   if(!i&&p?.type==='recoverTo')pick=p.options.findIndex(o=>o.slot===s)
   if(blocking)pick=p.options.findIndex(o=>o.block==='place'&&o.slot===s)
   if(remix&&finalHand!=null)pick=p.options.findIndex(o=>o.hand===finalHand&&o.slot===s)
   if(placing)pick=p.options.findIndex(o=>o.point===point)
   if(p?.type==='target'&&i)pick=p.options.findIndex(o=>o.slot===s&&o.target===i)
   // Show only printed values until an arrangement is committed.
   const eat=!i&&p?p.options.findIndex(o=>o.eat===s):-1
   const ready=!i&&!mix&&p?.options.some(o=>o.mow===s)
   const capped=!i&&!mix&&(state.rules>=15||state.rules===4)&&c?.growth>=M.LAWN_CAP&&
    (p?.type==='play'||p?.type==='endTurn'||placing&&pick<0)
   const stackHere=!i&&!mix&&c?.height&&(stackOption||p?.options.some(o=>o.mergeTo===s))
   const ability=stackHere?'data-stack-hand="'+(stackOption?.hand??'')+'" ':capped?'data-perfect-lawn ':eat>=0?'data-eat="'+eat+'" ':ready?'data-mow="'+s+'" ':''
   const pose=!i&&p?.type==='finalSwap'&&c?.id===M.YOGA&&!finalPair&&swapFrom==null&&
    finalHand==null&&p.options[0].row.includes(M.stillId)
   const candidate=p?.type==='disrupt'&&i===focusedRival&&p.options.some(o=>o.target===i&&(o.a===s||o.b===s))
   const action=candidate?'data-floor="'+s+'"'+([firstSwap,secondSwap].includes(s)?' data-chosen="'+(secondSwap!=null&&s===Math.max(firstSwap,secondSwap)?'right':'left')+'"':''):pick>=0?'data-pick="'+pick+'"':!i&&(state.rules>=46||c?.id!==23||p?.type==='finalSwap'&&state.rules>=45)&&(!p?.swapOnly||!!c)&&(remix||p?.optimize)&&finalHand==null&&!finalPair?'data-mix="'+s+'"':''
   const taking=p?.targetFirst&&p.type==='tradeOut'&&p.target===i&&p.slot===s
   const threat=p?.slot===s&&(!i&&p.type==='block'&&!blocking||p.type==='gift'&&p.j===i)
   const location='grid-column:'+(s%3+1)+';grid-row:'+(Math.floor(s/3)+1)
   const label=(blocking&&pick>=0?'Place Security here':p?.type==='recoverTo'&&pick>=0?(p.c===23?'Play here':'Recover here'):placing&&pick>=0?'Play here':remix?'Swap here':'Empty spot')+' · '+(s<3?'top ':'bottom ')+['left','center','right'][s%3]
   return '<div '+ability+'data-slot="'+s+'" data-point="'+point+'" style="'+location+'" class="position'+(action?' available':'')+(remix&&(swapFrom===s||finalPair?.includes(s))?' selected':'')+(taking||swapFrom===s&&remix&&c?' lifted':'')+(remix&&losesGrowth(s)?' growthLost':'')+(threat?' underAttack':'')+'" '+action+'>'+
    (c?card(c,showScores()&&!remix&&extra[s]?'boosted':'',-1,c.stars+(remix||!showScores()?0:extra[s])):'<button class="vacant" '+(action?'':'tabindex="-1"')+' aria-label="'+label+'">'+(action?'+':'')+'</button>')+lock+(pose?'<span class="poseTag">+'+M.STILL+'★ if no change</span>':'')+(stackHere||ready||eat>=0?'<span class="mowTag" aria-hidden="true">'+(stackHere?'Stack?':ready?'Mow?':'Eat?')+'</span>':'')+'</div>'
  }).join('')+'</div>'
 }
 function placement(k,origin=null,replaceLawn=false){
  const p=state.question
  if(p?.type==='recoverTo'){
   const {slot,id}=p.options[k]
   if(id===M.DINER&&chooseMeal(k,origin))return
   const old=state.players[0].slots[slot]
   const cell=root.querySelector('.yours [data-pick="'+k+'"]')
   const incoming=scoring().getCard(id)
   if(state.rules>=32&&id===13&&old?.height){
    const placed=M.pile(ids(state.players[0].slots),slot,id)
    confirmStack(cell.querySelector('button'),k,origin)
    previewPlacement(root,cell,root.querySelector('.hand .recoveredCard'),scoring().getCard(placed),origin)
    return
   }
   const name=old?.height>1?chefStack(old.height):old?.name
   const warning=removalLoss(old)
   stageChoice(cell.querySelector('button'),k,old?'Replace '+name+' with '+incoming.name+'?':(p.c===23?'Play ':'Recover ')+incoming.name+' here?',old?'Replace':p.c===23?'Play':'Recover',warning,warning?'openingChoice':'')
   previewPlacement(root,cell,root.querySelector('.hand .recoveredCard'),incoming)
   return
  }
  if(p?.targetFirst&&p.type==='target'){
   clearPeek()
   sound?.play('pickup')
   submit(k)
   return
  }
  if(p?.trade&&p.type==='target'){
   if(modal.open)modal.close()
   const active=root.querySelector('.swapAttack')
   if(active?.dataset.action===String(k)){
    active.remove()
    const brief=root.querySelector('.targetBrief')
    brief.classList.remove('swapReady')
    brief.querySelector('b').textContent=cardPicker.title
    const selected=root.querySelector('.seat [data-pick].lifted')
    selected.classList.remove('lifted')
    selected.querySelector('button').setAttribute('aria-pressed','false')
    return
   }
   const take=scoring().getCard(p.options[k].id)
   for(const cell of root.querySelectorAll('.seat [data-pick]')){
    const chosen=Number(cell.dataset.pick)===k
    cell.classList.toggle('lifted',chosen)
    cell.querySelector('button').setAttribute('aria-pressed',String(chosen))
   }
   const brief=root.querySelector('.targetBrief')
   brief.querySelector('b').textContent='Take '+(take.height>1?chefStack(take.height):take.name)
   if(!brief.querySelector('.swapAttack')){
    brief.classList.add('swapReady')
    brief.insertAdjacentHTML('beforeend','<button class="swapAttack ui-primary">Confirm</button>')
   }
   brief.querySelector('.swapAttack').dataset.action=k
   sound?.play('pickup')
   return
  }
  if(p?.type==='finalSwap'){
   if(!Number.isInteger(p.options[k]?.hand))return
   previewFinalPlay(root,p.options[k],k,origin,state.rules)
   sound?.play('pickup')
   return
  }
  if(p?.type==='block'){
   if(deniedQuestion===p)stageChoice(root.querySelector('.yours [data-pick="'+k+'"] button'),k,'Place Security here?','Confirm')
   return
  }
  if(p?.type==='place'&&!replaceLawn){
   const slot=p.options[k].slot
   if(mowingOptions().some(o=>o.reserve===p.hand&&o.mow===slot))
    return previewTuck(slot,p.hand,origin?.getBoundingClientRect())
  }
  if(p?.type==='place'&&p.c===M.DINER&&state.rules>=14&&!state.closing&&chooseMeal(k,origin))return
  if(p?.type==='place'&&!state.players[0].slots[p.options[k].slot]){
   const hint=doctorHint(state.played,state)||openingHint(state.played,state)
   const slot=root.querySelector('.yours [data-pick="'+k+'"] button')
   return stageChoice(slot,k,'Play '+state.played.name+'?','Play',hint,hint?'openingChoice':'',origin)
  }
  reviewPick(k,origin)
 }
 // Closing allows any card to fill a gap. Final Optimization that follows
 // still excludes Security, even when the deck ran out.
 function canSelectHand(k){
  const p=state.question
  if(p?.stackOnly)return state.hand[k]?.id===13
  if(p?.type==='endTurn')return p.options.some(o=>o.hand===k)
  if(state.rules>=49&&[14,20].includes(state.hand[k]?.id)&&['play','place'].includes(p?.type))
   return mowingOptions().some(o=>o.hand===k||o.reserve===k)
  if(p?.swapOnly||p?.optimize&&(mix||p.extra))return false
  if(p?.type==='finalSwap')return !finalPair&&p.options.some(o=>o.hand===k)
  return state.closing||state.rules>=2||state.hand[k]?.id!==5
 }
 function selectDes(k,dragging=false){
  if(sent||cancelReveal||showingIntro||!canSelectHand(k))return
  clearPeek()
  if(state.question?.type==='finalSwap'){
   finalHand=k
   sound?.play('pickup')
   if(dragging)swapFrom=null
   if(swapFrom!=null){
    const slot=swapFrom
    swapFrom=null
    render()
    const pick=state.question.options.findIndex(o=>o.hand===k&&o.slot===slot)
    if(pick>=0)placement(pick)
   }else render()
   return
  }
  if(state.question?.type==='place')advance(-1)
  if(!['play','endTurn'].includes(state.question?.type))return
  const play=state.question
  const j=play.options.findIndex(o=>o.hand===k)
  if(j>=0){
   sound?.play('pickup')
   submit(j)
   if(state.question?.type==='place')playPrompts.set(state.question,play)
  }
 }
 function doctorHint(c,v){
  // Replacing a teammate creates a discard before Doctor resolves.
  return !v.closing&&c?.id===0&&!v.center.length&&v.players[0].slots.includes(null)
   ?'No cards to recover from the discard pile. Doctor can still join your team.':''
 }
 function openingHint(c,v){
  if(!v.closing&&c?.id===M.DINER&&M.diningFull(v.players[0].slots,v.players[0].slots.indexOf(null),v.rules))
   return 'Dining won’t eat because your team will be full.'
  if(v.closing||!c?.attack)return ''
  if(!v.peaceful||v.round>M.PEACE_ROUNDS){
   return c.id===11&&v.hand.length===1?'Bartender won’t attack. You have no other card to give.':''
  }
  if(c.id===21)return 'You can swap your teammates. The attack is skipped.'
  if(c.id===1)return 'You can rearrange your team. The attack is skipped and won’t trigger later.'
  if(!c.blockable)return c.power+' won’t trigger now or later if you play this card.'
  return c.name+' can’t attack if played now. The attack won’t carry over.'
 }
 const smallTeamNotice='No attacks on teams of less than 2.'
 function placementHint(c,v){
  if(c.id===0)return doctorHint(c,v)
  if(openingHint(c,v))return ''
  if(c.id===3&&v.rules===24&&!v.closing&&v.players[0].slots.filter(Boolean).length===5)
   return 'Swap two teammates or keep. Then draw 1.'
  if(c.id===3&&!v.hand.some((h,k)=>k!==v.question.hand&&(v.rules>=2||h.id!==5)))
   return v.rules>=19?'No extra play. You still draw 1 card.':'No other Des to play. You won’t draw for FastPass.'
  if(c.attack&&v.players.slice(1).every(r=>!M.attackableTeam(r.slots,v.rules)))return smallTeamNotice
  const targets=v.players.slice(1).some(r=>r.slots.some(Boolean))
  if(!targets){
   if(c.id===12)return 'You can still guess hand sizes. There are no teammates to steal yet.'
   if(c.id===10||c.id===11)return 'Rival teams are empty. '+c.name+' will just join your team.'
   if(c.id===1)return 'Rearrange your team. There’s nobody to swap with yet.'
   if(c.id===8)return 'Rival teams are empty. Only your rival can win a card in this Rally.'
  }
  return ''
 }
 function swapCommand(){
  if(finalPair)return 'Swap these cards?'
  if(finalHand!=null)return 'Place '+state.hand[finalHand].name
  if(swapFrom!=null)return mix[swapFrom]?'Swap with '+mix[swapFrom].name:'Choose a teammate'
  return state.question.optimize?mix?'Swap two teammates':state.question.title:'Final Optimization'
 }
 function cornerHint(){
  const p=state.question
  if(p?.harmony&&!mix)return p.hint
  if(p?.type==='offer')return p.c===16?'Choose a card to give '+who(p.j)+'.':'No '+scoring().getCard(p.request).name+'. Choose a card to give '+who(p.j)+'.'
  if(p?.type==='tradeOut')return p.hint
  if(p?.type==='recoverTo')return p.hint
  if(p?.type==='trim')return ''
  if(p?.optimize||p?.type==='finalSwap'){
   if(finalPair)return ''
   if(p.optimize&&swapFrom==null)return mix?'Choose the first teammate.':p.hint
   if(swapFrom!=null)return 'Pick another teammate.'
   if(finalHand!=null)return p.options.some(o=>o.stack&&o.hand===finalHand)?'Stack or replace.':'Choose who leaves.'
   return 'Last chance to make a change.'
  }
  if(state.closing)return 'Deck empty. Scoring powers only.'
  if(p?.type==='place'&&p.c===13)return p.hint
  if(p?.type==='place'&&state.players[0].slots.every(Boolean))return 'Replace a teammate.'
  if(p?.type==='remix')return p.hint
  if(p?.type==='endTurn')return ''
  if(p?.type==='play'&&p.options.length===1&&p.options[0].pass)return p.hint
  if(p?.type==='play'&&p.extra)return 'Play a Des, resolve his power, then draw 1. Or skip both.'
  if(p?.type==='play'&&p.options.some(o=>o.pass)){
   return state.players[0].slots.every(Boolean)?'Replace a teammate or pass.':''
  }
  if(p?.type==='play')return p.skippedDraw?p.hint:''
  if(p?.type==='target'){
   if(p.c===12)return 'Correct guess! Take any teammate from '+whose(p.j)+' team. Security can’t stop Due Diligence.'
   const hint=p.trade?'Swap '+scoring().getCard(p.gift).name+' with a highlighted rival teammate.':p.hint
   const guarded=state.players.some((player,i)=>i&&(p.j==null||p.j===i)&&player.slots.some((c,s)=>c&&M.isProtected(ids(player.slots),s)))
   return hint+(guarded?' Locked cards are protected.':'')
  }
  if(p?.type==='rps')return ''
  return p?.hint
 }
 function whose(i){return i||spectating?who(i)+'’s':'Your'}
 function giftText(c){
  if(c.id===23&&state.rules>=47)return 'Protected from attacks. No deck pick.'
  if(c.id===23&&state.rules===46)return 'Adjacent teammates get +2★. No deck pick.'
  if(c.timing==='guard')return 'A gifted Security guards adjacent teammates.'
  if(c.timing==='score')return ruleHTML(c)
  return esc(c.power)+' won’t activate.'
 }
 function effectText(c,i,extra=false){
  if(openingHint(c,state))return ''
  if(c.id===3&&extra&&state.question?.optimize)return 'Swap two teammates or keep. Then draw 1.'
  if(c.id===3&&extra)return state.rules>=19?'Another FastPass!':'Another FastPass! Draw 1 for each completed extra play.'
  if(c.timing==='score')return ''
  if(state.closing)return 'Deck empty. Only scoring powers apply.'
  if(c.id===5)return 'Security guards adjacent teammates. He and other Security cards can still be targeted.'
  return who(i)+(i?' uses ':' use ')+c.power+' now.'
 }
 function transfer(c,destination,kind){
  return '<div class="transferCard '+kind+'"><div class="zoom">'+cardHTML(c)+'</div><b>→ '+esc(destination)+'</b></div>'
 }
 // Keep the chosen card in its slot. Re-selecting another card changes
 // the preview only. A single explicit confirmation commits the move.
 function stageChoice(el,k,title,label,hint='',kind='',origin=null){
  if(!el||sent||cancelReveal)return
  if(modal.open)modal.close()
  clearPeek()
  const strip=root.querySelector('.targetBrief')||root.querySelector('.personal .cue')
  root.querySelectorAll('.stagedCard').forEach(c=>{c.classList.remove('stagedCard');c.removeAttribute('aria-pressed')})
  const skip=kind==='skipConfirm'
  if(!skip){
   el.classList.add('stagedCard')
   el.setAttribute('aria-pressed','true')
  }
  strip.classList.remove('skipConfirm','openingChoice')
  if(kind)strip.classList.add(kind)
  strip.classList.add('moveChoice')
  strip.innerHTML='<div role="status"><b>'+esc(title)+'</b>'+(hint?'<small>'+esc(hint)+'</small>':'')+'</div>'+
   '<button class="cancelMove ui-secondary">Cancel</button><button class="commitMove '+(skip?'ui-quiet':'ui-primary')+'" data-action="'+k+'">'+esc(label)+'</button>'
  if(kind==='openingChoice'){
   strip.querySelector('small').id='attackWarning'
   strip.querySelector('.commitMove').setAttribute('aria-describedby','attackWarning')
  }
  const p=state.question
  if(!skip&&(p.type==='place'||p.type==='block')){
   // Block plays the first Security, matching the engine even with duplicates.
   const defending=p.type==='block'
   const hand=defending?state.hand.findIndex(c=>c.id===5):p.hand
   const source=root.querySelector('.hand [data-hand="'+hand+'"]')
   const placed=defending?5:M.pile(ids(state.players[0].slots),p.options[k].slot,p.c)
   previewPlacement(root,el.closest('[data-slot]'),source,scoring().getCard(placed),origin)
  }
  const cancel=strip.querySelector('.cancelMove')
  cancel.onclick=()=>{
   if(sent)return
   const selector=skip?'[data-skip="'+k+'"]':el.closest('[data-pick]')?`[data-pick="${k}"] button`:`.hand [data-hand="${el.dataset.hand}"]`
   render()
   root.querySelector(selector)?.focus({preventScroll:true})
  }
  if(kind)cancel.focus({preventScroll:true})
  sound?.play('pickup')
 }
 function changeTarget(){
  if(!cancelReveal&&!sent&&M.canCancel(state.question))advance(-1)
 }
 function stageRemix(el,k){
  const p=state.question
  const take=state.players[p.target].slots[p.slot]
  const name=take.height>1?chefStack(take.height):take.name.replace(/ Des$/,'')
  const give=state.hand[+el.dataset.hand].name.replace(/ Des$/,'')
  stageChoice(el,k,'Take '+name,'Confirm','Give '+give+(take.meal?'. Meal discarded.':''))
  const cue=root.querySelector('.cue')
  const back=cue.querySelector('.cancelMove')
  if(!back)return
  back.id='changeTarget'
  back.textContent='Change'
  back.setAttribute('aria-label','Change target')
  back.onclick=changeTarget
  cue.querySelector('.commitMove').classList.add('swapAttack')
 }
 function confirmStack(target,k,origin){
  return stageChoice(target,k,'Add to Chef’s stack?','Stack','Stacking doesn’t count as a move.','',origin)
 }
 function reviewPick(k,origin){
  const p=state.question,o=p.options[k],placing=p.type==='place',j=o.target??0
  const outgoing=state.players[j].slots[o.slot]
  const incoming=placing?state.played:null,steal=(p.c===8||p.c===12)&&!placing
  const target=root.querySelector('[data-pick="'+k+'"] button')
  const subject=outgoing.height>1?chefStack(outgoing.height):outgoing.name
  if(p.type==='target'&&p.c===10){
   if(sent||cancelReveal||!target)return
   clearPeek()
   sound?.play('pickup')
   const spot=(o.slot<3?'Top ':'Bottom ')+['left','center','right'][o.slot%3]
   const stack=outgoing.height>1?'Stack of '+outgoing.height:outgoing.meal||outgoing.growth?
    'Stack of '+(1+(outgoing.meal||outgoing.growth)):''
   const owner=[who(j),spot,stack].filter(Boolean).join(' · ')
   readCard(modal,target,'Take out '+subject+'? '+owner,cardHTML(outgoing),{
    owner,confirm:'Take out',cancel:'Cancel takeout',
    play(){if(state.question===p)submit(k)}
   },modal.open)
   return
  }
  if(!placing&&p.c===11)return stageChoice(target,k,'Replace '+subject+'?','Next','Choose a card from your hand.')
  if(placing&&incoming.id===13&&outgoing.height)return confirmStack(target,k,origin)
  if(placing){
   const warning=[openingHint(incoming,state),removalLoss(outgoing)].filter(Boolean).join(' ')
   return stageChoice(target,k,'Replace '+subject+' with '+incoming.name+'?','Replace',
    warning,warning?'openingChoice':'',origin)
  }
  stageChoice(target,k,(steal?'Take ':'Discard ')+subject+'?',steal?'Take':'Discard',steal?(outgoing.meal?'Meal discarded. Take at '+outgoing.stars+'★.':'Into your hand.'):'')
 }
 const fanIndex=new WeakMap()
 function showFan(p){
  if(p.type==='search')return pickFromDeck(p,submit,scoring().cards,state.rules>=46)
  browseCards({p,trash:g.trash,cards:scoring().cards,who,modal,open,sound,initial:fanIndex.get(p)??0,
   remember:i=>fanIndex.set(p,i)})
 }
 function decision(p){
  if(!p)return ''
  if(p.type==='riff')return ''
  if(p.type==='search')return '<button class="action" id="browseChoices">Choose a card</button>'
  const opts=p.options
  const tailored=specialDecision({...p,rivals:players-1},who,state)
  if(tailored)return tailored
  {
   if(p.type==='target'&&p.trade)return '<button id="changeOffer">Change card</button>'
   if(p.type==='tradeOut')return skip(opts.findIndex(o=>o.pass),'Skip attack')
   if(p.type==='recoverTo')return '<button type="button" id="keepRecovered" class="ui-quiet" data-action="'+opts.findIndex(o=>o.hand===true)+'">Keep in hand</button>'
   if(p.type==='offer'||p.type==='rival')return ''
   if(p.type==='endTurn')return ''
   if(p.type==='mow')return skip(opts.findIndex(o=>o.pass),'Skip mowing')
   if(p.type==='trim'||p.optimize||p.type==='play'&&!p.extra)return ''
   if(p.type==='remix'){
    const k=mixIndex()
    return '<button id="undoMix">Reset</button><button class="action" id="lockMix" data-action="'+k+'">Confirm</button>'
   }
   if(['request','inspect','recover'].includes(p.type)){
    return '<button id="browseChoices">'+(p.type==='request'?'Choose a Des':p.type==='recover'?'Browse discard pile':'View '+whose(p.j)+' hand')+'</button>'
   }
   if(p.type==='target'||p.type==='place')return ''
  }
  return opts.map((o,i)=>o.eat!=null||o.mow!=null||o.mergeFrom!=null||Number.isInteger(o.hand)?'':o.pass&&p.type==='play'&&p.extra?skip(i,'Skip'):button(o,i)).join('')
 }
 // Focusing a team is local. Only a legal slot can advance the attack.
 let targetQuestion,focusedRival,cardPicker,firstSwap,secondSwap
 function player(i){
  const p=state.players[i],active=state.active===i
  const question=state.question
  const choosing=question?.type==='rival'
  const attacking=choosing?scoring().cards[question.c].attack:question?.type==='target'&&question.j==null
  const tooSmall=attacking&&!M.attackableTeam(p.slots,state.rules)
  const k=choosing?state.question.options.findIndex(o=>o.target===i):-1
  const overview=cardPicker?.overview
  const cardTarget=cardPicker?.rival===i
  const eligible=overview&&question.options.some(o=>o.target===i)
  const label=overview?'Choose '+who(i)+'’s team':choosing?([8,22].includes(state.question.c)?'Challenge ':state.question.c===7?'Inspect ':state.question.c===16?'Ask a gift from ':'Ask ')+who(i):'View '+who(i)+'’s team'
  const pick=tooSmall||cardTarget?'disabled':overview?eligible?'data-focus-rival="'+i+'"':'disabled':!choosing?'data-rival="'+i+'"':k<0?'disabled':'data-choose-rival="'+k+'"'
  const auditing=state.question?.type==='guess'&&state.question.target===i
  return `<article class="seat p${i} ${cardTarget?'cardTarget':''} ${tooSmall?'belowMinimum':''} ${eligible||k>=0?'canChoose':choosing?'unavailable':''} ${active?'lit':''} ${auditing?'counting':''}">
   <div class="profile"><h3><button type="button" class="rivalName" ${pick} aria-label="${esc(label)}" title="${esc(label)}">${playerIcon(playerFaces[i])}<span class="playerName">${who(i)}</span></button></h3>
   <span class="teamCount" aria-label="${p.slots.filter(Boolean).length} of 6 played">${p.slots.filter(Boolean).length}/6</span>
   <div class="hiddenCards" aria-hidden="true"></div>
   ${readyGate()?readyStatus(i):choosing?'':scoreButton(i)}</div><div class="rivalMat" ${choosing||overview||tooSmall?'inert':''}>${team(i)}</div>${tooSmall?'<span class="attackMinimum">'+smallTeamNotice+'</span>':''}</article>`
 }
 // Mirrors the room's Ready updates without touching the deal or bot RNG.
 function waitForRivals(){
  const remaining=g.seats.filter(i=>i!==me&&!readyInfo.ready.includes(i))
  if(!remaining.length)return
  const delay=remaining.length===players-1?1200:520
  readyTimer=setTimeout(()=>{
   const i=remaining[Math.floor(Math.random()*remaining.length)]
   confirmReady(i)
   if(readyGate())waitForRivals()
  },(delay+Math.random()*650)*(speed==='Fast'?.35:1))
 }
 function confirmReady(i){
  if(!readyGate()||readyInfo.ready.includes(i))return
  readyInfo.ready.push(i)
  if(!readyGate())return readyInfo.done()
  // Don't rebuild a button under the player's finger when a rival checks in.
  const relative=(i-readyInfo.me+players)%players
  if(!relative)root.querySelector('.readyGate').innerHTML=readyAction()
  else root.querySelector('.p'+relative+' .seatStatus').outerHTML=readyStatus(relative)
 }
 function readyStatus(i){
  // Online votes use room seats, while the board starts at the viewer.
  const ready=readyInfo.ready.includes((readyInfo.me+i)%players)
  return '<span class="seatStatus'+(ready?' isReady':'')+'" role="status" aria-label="'+esc(who(i))+'">'+
   (ready?'Ready':'Waiting')+'</span>'
 }
 function readyAction(){
  return readyInfo.ready.includes(readyInfo.me)?
   '<span class="readyWait isReady" role="status">You’re ready</span>':
   '<button type="button" id="readyCount" class="ui-primary">Ready</button>'
 }
 function swapControls(p){
  if(!p?.optimize&&p?.type!=='finalSwap')return ''
  if(p.optimize&&!mix){
   const pass=p.options.findIndex(o=>o.pass)
   return '<div class="swapActions"><button id="passTurn" data-action="'+pass+'">'+(p.extra?'Keep':'Pass')+'</button><button class="ui-secondary" id="startSwap">Swap</button></div>'
  }
  const k=finalPair?p.options.findIndex(o=>o.a===finalPair[0]&&o.b===finalPair[1]):0
  const undo=(p.optimize&&!p.swapOnly)||finalPair||swapFrom!=null||finalHand!=null?'<button id="undoMix">'+(finalPair?'Undo':'Cancel')+'</button>':''
  const confirm=(!p.optimize||p.swapOnly||finalPair)&&swapFrom==null&&finalHand==null?'<button id="lockMix" data-action="'+k+'">'+(finalPair?'Confirm swap':'Keep my team')+'</button>':''
  return '<div class="swapActions">'+undo+confirm+'</div>'
 }
 // Reserve another row only when a single fan would leave too little
 // of each card exposed to tap. Match the actual tracks to that budget.
 function fitFan(strip){
  const n=strip.querySelectorAll('.playing').length
  const capacity=Math.max(7,Math.floor((strip.clientWidth-26)/37))
  const rows=Math.max(1,Math.ceil(n/capacity))
  root.classList.toggle('fullHand',rows>1)
  strip.style.setProperty('--rows',rows)
  strip.style.setProperty('--cols',Math.max(1,Math.ceil(n/rows)))
  strip.classList.toggle('twoRows',rows>1)
 }
 const fanObserver=new ResizeObserver(entries=>{
  for(const {target} of entries)if(target.isConnected)fitFan(target)
 })
 function render(previous=state,events=[]){
  // The controls rerender between a hand tap and a placement. Keep the
  // same group of cards in reach when the hand is wider than the table.
  root.classList.remove('mowing','eating','merging')
  duel.clearSteps()
  const focusId=document.activeElement.id
  const oldHand=$('.personal .hand')
  const scrollX=oldHand?.scrollLeft||0
  const oldOrder=oldHand?.dataset.order
  const order=handOrder(state.hand,previous?.hand,events,oldHand?[...oldHand.querySelectorAll('[data-hand]')].map(el=>+el.dataset.hand):[])
  root.classList.toggle('discarding',discarding())
  clearPeek()
  if(!modal.open)refs=[]
  const v=state,p=v.question,a=v.active,my=v.players[me],won=!spectating&&v.winners?.length&&!countPending
  const finale=v.phase==='finalSwap'
  if(p?.type==='floor'&&!mix)mix=M.clone(my.slots)
  const rallying=!spectating&&(p?.type==='rps'||(!p&&q?.type==='rps'&&q.j===me))
  const placingSecurity=p?.type==='block'&&p===deniedQuestion
  const action=placingSecurity?{title:'Place Security',hint:''}:actionPrompt(p,v,who,swapFrom==null?null:mix[swapFrom]||{})
  const pass=p?.type==='play'&&!p.extra?p.options.findIndex(o=>o.pass):-1
  // Passing can also mean the only cards left are Security cards.
  const playTitle=p?.harmony?'Free move':pass<0?'Play a card':my.slots.includes(null)?'Play Security':'Your team is full'
  const endTitle=p?.type==='endTurn'&&p.options.some(o=>o.hand!=null||o.mergeFrom!=null)?
   (p.options.some(o=>o.mow!=null)?'Stack or mow?':'Stack a Chef?'):p?.options.some(o=>o.eat!=null)?
   p.options.some(o=>o.mow!=null)?'Eat or mow?':'Eat at the Buffet?':'Mow for +1★?'
  const title=readyGate()?'Ready for final scoring?':countPending?'Final count':won?'':action?esc(action.title):p?finale||p.optimize?esc(swapCommand()):p.type==='endTurn'?endTitle:p.type==='play'&&!v.closing&&p.options.length>1?playTitle:txt(p.title):v.responder!=null?who(v.responder)+' is thinking...':a==null?'Final scoring':a===0&&!spectating?'Waiting for a response':who(a)+'’s turn'
  const opts=p?.options||[], handOpts=!finalPair&&opts.some(o=>Number.isInteger(o.hand))
  if((p?.type==='remix'||p?.type==='finalSwap')&&!mix)mix=M.clone(my.slots)
  const inspecting=p?.type==='inspect'
  const next=placingSecurity||rallying||finale||inspecting||p?.type==='tradeOut'||p?.type==='target'?'':decision(p)
  // Keep the seats in place. Card targets and inspections get a separate prompt.
  const disrupt=p?.type==='disrupt'
  const target=(disrupt||p?.type==='target'||inspecting)&&M.cards[p.c]
  if(targetQuestion!==p){
   targetQuestion=p
   focusedRival=firstSwap=secondSwap=null
  }
  cardPicker=disrupt?{overview:focusedRival==null,rival:focusedRival,canChange:focusedRival!=null,
   title:focusedRival==null?'Choose who to attack.':firstSwap==null?'Choose the first teammate.':secondSwap==null?'Choose the second teammate.':'Swap these teammates?'}:targetPrompt(p,focusedRival)
  const finishFocus=focusTransition(root,p,roundInfo)
  const targetCopy=inspecting?who(p.j)+'’s hand':cardPicker?.title
  const targetDetail=inspecting?'Tap to inspect.':p?.type==='target'&&p.c===12?'Ignores Security.':
   p?.trade&&!p.targetFirst&&cardPicker?.overview?action.hint:''
  const targetControl=disrupt&&secondSwap!=null?'<button type="button" class="ui-primary" id="confirmFloor">Swap</button>':
   disrupt&&focusedRival==null?'<button class="ui-secondary" id="skipFloor">Skip attack</button>':cardPicker?.canChange?'<button type="button" id="changeRival" class="ui-secondary">Change team</button>':
   p?.targetFirst?skip(opts.findIndex(o=>o.pass),'Skip attack'):
   p?.trade?'<button id="changeOffer">Change card</button>':''
  const brief=target?`<div class="targetBand"><div class="targetBrief" role="status">
   ${inspecting?'':`<img alt="" src="${dreamArt(p.gift??p.c)}">`}
   <div><b>${esc(targetCopy)}</b>${targetDetail?'<span>'+esc(targetDetail)+'</span>':''}</div>
   ${targetControl}</div></div>`:''
  document.title=(won?'Results · ':p?.type==='block'?'Defend · ':p?(v.turn===me?'Your turn · ':'Your move · '):'')+meta.title
  const step=!online&&!won&&!p&&speed==='Step'?`<div class="botMoves">
   <button id="step" title="Advance one move">Next move</button>
   <button id="jump" title="Skip ahead to your next decision, including reactions">To my move</button>
  </div>`:''
  const emptyHand=!spectating&&v.rules>=27&&!p&&!v.hand.length&&v.turn!==me&&!v.closing&&!finale&&
   !v.winners?.length&&!countPending&&!step&&v.players.some(player=>player.slots.includes(null))
  const tip=p?.type==='finalSwap'?(handOpts?'Tap or drag to replace':''):
   p?.type==='play'&&!v.closing&&v.rules<2&&v.hand.every(c=>c.id===5)?'Defend only':
   six&&p?.type==='trim'?'Tap a card to discard':p?.type==='place'?'Tap to switch cards':''
  const showRule=p?.type==='place'&&!state.closing&&p.c!==13&&!my.slots.every(Boolean)
  const hint=action?esc(action.hint):showRule?placementHint(v.played,v):p?txt(cornerHint()):''
  root.classList.toggle('closingRound',!!v.closing&&!won&&!finale)
  root.classList.toggle('finalSwap',finale)
  root.classList.toggle('optimizing',!!p?.optimize)
  root.classList.toggle('opening',!!v.peaceful&&v.round<=M.PEACE_ROUNDS)
  root.dataset.phase=disrupt?'target':p?.type||(won?'finished':readyGate()?'countReady':'waiting')
  root.classList.toggle('pickingTeam',!!target)
  root.classList.toggle('takingOffer',!!p?.trade)
  // One row calculation drives both the team split and the fan geometry.
  // The discard remains pending until confirmed. Only the local fan previews it.
  const recovered=p?.type==='recoverTo'?scoring().getCard(p.id):null
  const fanSize=v.hand.length+(recovered?1:0)
  fanObserver.disconnect()
  root.classList.remove('fullHand')
  const noAttacks=v.peaceful&&!v.closing&&v.round<=M.PEACE_ROUNDS
  roundInfo.innerHTML=won?'Results':readyGate()?'Final scoring':finale?
   '<b>Final Optimization</b>':
   'Round '+v.round+(noAttacks?' · No attacks':'')
  if(online){
   $('#reset').title=spectating?'Stop watching':'Your seat · '+myName
   $('#reset').textContent=spectating?'Stop watching':'Game'
  }
  const oldTicker=previous&&root.querySelector('.ticker')
  root.innerHTML=`
  <div class="mat">
  <h2 class="accessibleLabel">Teams</h2>${brief}<div class="rivals">${v.players.slice(1).map((_,k)=>player(k+1)).join('')}</div>
  <div class="zones" ${target?'inert':''}><section class="shared" aria-label="Game status">
   <div class="ticker" role="status" aria-atomic="true"></div>
  </section>
  <section class="personal" aria-label="Your play area"><div class="arena pitch" aria-label="Your team" ${p?.type==='rival'?'inert':''}>
   <div class="lineupHome"><div class="myrow"><h3>Your team <small>${my.slots.filter(Boolean).length}/6</small> ${scoreButton(0)}</h3></div>${team(0)}</div>
   </div>
  ${emptyHand?'<div class="emptyHandNote" role="status"><strong>Empty hand</strong>You’ll draw 2 cards next turn.</div>':''}
  <div class="cue ${p||won?'yours':''}"><h2>${title}</h2>${hint||finale||p?.optimize||p?.type==='remix'?'<span>'+hint+'</span>':''}
  ${p?.type==='tradeOut'?p.targetFirst?'<button class="ui-secondary" id="changeTarget">Change target</button>':skip(opts.findIndex(o=>o.pass),'Skip attack'):''}
  ${swapControls(p)}
  ${p?.type==='endTurn'?'<button id="passTurn" data-action="0">End turn</button>':''}
  ${pass>=0&&!p.optimize?'<button id="passTurn" data-action="'+pass+'">Pass</button>':''}
  ${p?.type==='place'?'<button title="Change card" aria-label="Change card" id="changeDes">Change card</button>':''}
  ${readyGate()?'<div class="readyGate">'+readyAction()+'</div>':step}</div>
  ${rallying?'<button type="button" class="openRally" hidden>Return to Rally</button>':''}
  ${next?'<div class="options">'+next+'</div>':''}
  <div class="handarea" aria-label="Your hand" ${p?.type==='rival'?'inert':''}><div class="handHeading"><h2>Your hand <small>${fanSize}</small></h2><span>${tip}</span><span class="touchHint">${'Hold to read'}</span></div><div class="rail"><h2>Your hand</h2><p>${discarding()?'Pick a card to discard, then confirm.':p?.type==='place'?'Tap another card to switch.':handOpts?'Choose a highlighted card.':'Tap a card to read it.'}</p></div>
  <div class="stack hand">${order.map(k=>card(v.hand[k],finalHand===k?'held':p?.type==='block'?(v.hand[k].id===5?'selectable':'dim'):['play','place','finalSwap','endTurn'].includes(p?.type)&&!canSelectHand(k)?'dim':(p?.type==='place'||p?.type==='target'&&p.trade)&&p.hand===k?'held':opts.some(o=>o.hand===k)?'selectable':handOpts?'dim':'',k)).join('')}${recovered?card(recovered,'held recoveredCard',null):''}</div></div>
  </section></div>
  </div>
  ${won&&online?`<div id="replayInterest" role="status">${esc(room.replayMessage())}</div>`:''}
  ${won?`<button type="button" id="again" class="ui-primary">
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10a9 9 0 1 1 1.5 7M3 4v6h6"/></svg>
    Play Again</button>`:''}`
  {
   if(!won&&(!countPending||spectating)&&!target){
    const tag=document.createElement('div')
    tag.id='tableIdentity'
    tag.innerHTML=avatar(me)+'<bdi></bdi>'
    tag.lastElementChild.textContent=myName
    tag.title=myName
    if(v.turn===me){
     tag.className='onTurn'
     tag.style.setProperty('--ponder-delay',-(performance.now()%4800)+'ms')
    }
    $('.personal').prepend(tag)
   }
   if(inspecting){
    const rivals=root.querySelector('.rivals')
    for(const seat of rivals.querySelectorAll('.seat'))seat.inert=true
    const choices=p.options.map(({card:c},k)=>'<div data-inspect="'+k+'">'+card(c)+'</div>')
    rivals.insertAdjacentHTML('beforeend',`<div class="inspectSpread"><div class="inspectHand" role="group" aria-label="${esc(targetCopy)}">${choices.join('')}</div></div>`)
    const hand=rivals.querySelector('.inspectHand'),n=choices.length
    for(const button of hand.querySelectorAll('button'))button.setAttribute('aria-haspopup','dialog')
    if(n>1){
     const nav=root.querySelector('.targetBrief'),detail=nav.querySelector('span')
     const arrow=(dir,label)=>`<button type="button" aria-label="${label} card" class="inspectStep"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M${12-dir*4} 5l${dir*7} 7 ${-dir*7} 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`
     nav.insertAdjacentHTML('afterbegin',arrow(-1,'Previous'))
     nav.insertAdjacentHTML('beforeend',arrow(1,'Next'))
     const [prev,next]=nav.querySelectorAll('button')
     let at=-1
     function update(){
      const k=Math.round(hand.scrollLeft/(hand.scrollWidth-hand.clientWidth)*(n-1))||0
      if(k===at)return
      at=k
      prev.disabled=k===0
      next.disabled=k===n-1
      detail.textContent=(k+1)+' of '+n+' · Tap to inspect'
     }
     function step(dir){
      const k=Math.max(0,Math.min(n-1,at+dir))
      hand.scrollTo({left:k*(hand.scrollWidth-hand.clientWidth)/(n-1),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
     }
     hand.onscroll=update
     prev.onclick=()=>step(-1)
     next.onclick=()=>step(1)
     hand.onkeydown=e=>{
      if(!['ArrowRight','ArrowLeft'].includes(e.key))return
      e.preventDefault()
      const dir=e.key==='ArrowRight'?1:-1
      hand.children[at+dir]?.querySelector('button').focus({preventScroll:true})
      step(dir)
     }
     update()
    }
   }else renderFans(root,v,previous,events,who)
   if(spectating){
    const area=root.querySelector('.personal')
    area.setAttribute('aria-label',whose(0)+' play area')
    area.querySelector('.pitch').setAttribute('aria-label',whose(0)+' team')
    area.querySelector('.myrow h3').textContent=whose(0)+' team'
    area.querySelector('.handarea').remove()
    area.insertAdjacentHTML('beforeend','<div class="spectatorBar"><span class="spectatorStatus"></span><button id="stopWatching">Stop watching</button></div>')
    area.querySelector('.spectatorStatus').textContent=v.waiting?'Waiting for a seat':'You’ll join next game'
    $('#stopWatching').onclick=()=>room.stopWatching()
   }else{
   const strip=$('.personal .hand')
   strip.dataset.order=v.hand.map(c=>c.id).join(',')
   if(scrollX&&oldOrder===strip.dataset.order)strip.scrollLeft=scrollX
   const hand=[...root.querySelectorAll('.hand .playing')]
   // A block always uses the first copy, even if the hand has several.
   if(p?.type==='block')strip.querySelector('.selectable')?.classList.add('defenderReady')
   const n=hand.length
   if(n>7&&!won){
    fitFan(strip)
    fanObserver.observe(strip)
   }else{
    strip.style.setProperty('--rows',1)
    strip.style.setProperty('--cols',Math.max(1,n))
   }
   hand.forEach((el,k)=>{
    const pos=(2*k-n+1)/Math.max(2,n-1) * (p&&!rallying?1:.4)
    el.style.setProperty('--lean',pos*3.3+'deg')
    el.style.setProperty('--arc',Math.round(pos**2*5)+'px')
   })
   }
   if(won){
    root.querySelector('.handarea').innerHTML=finalTable(v,who,total,(c,points,boosted,result)=>card(c,boosted?'boosted':'',-1,points,result),avatar,playButton(session.highlight,who,avatar))
    if(v.finalPosition)offerReview(root,v.finalPosition,v.rules,M.reviewFinal)
    checkResult(root,session,myName).catch(()=>{})
   }
   for(const slot of root.querySelectorAll('.position .playing')){
    const cell=slot.parentElement
    const owner=Number(cell.parentElement.dataset.owner),index=Number(cell.dataset.slot)
    const c=(owner===0&&mix?mix:v.players[owner].slots)[index]
    const location=(index<3?'top ':'bottom ')+['left','center','right'][index%3]
    const target=cell.hasAttribute('data-pick')?(owner?'Target. ':'Choose spot. '):''
    const locked=cell.querySelector('.protectedCard')?cell.querySelector('.protectedCard').getAttribute('aria-label')+'. ':''
    const value=showScores()&&(owner||!mix)?cardMath(v.players[owner].slots,index).n:null
    const pts=value===null?'':value+' stars. '
    if(cell.hasAttribute('data-mix'))slot.setAttribute('aria-pressed',String(cell.classList.contains('selected')))
    const pose=cell.querySelector('.poseTag')?'Keep your entire team unchanged for '+M.STILL+' extra stars. ':''
    slot.setAttribute('aria-label',(cell.hasAttribute('data-eat')?'Eat? ':'')+pose+target+whose(owner)+' team, '+location+'. '+locked+c.name+'. '+
     (c.height>1?'Stack of '+c.height+' cards. ':c.meal?c.meal+' consumed. ':c.growth?c.growth+' face-down cards. ':'')+pts+c.stars+' printed stars. '+c.power+'. '+c.condition)
   }
  }
  if($('#startSwap'))$('#startSwap').onclick=()=>{
   if(sent||cancelReveal||showingIntro)return
   mix=M.clone(my.slots)
   render()
  }
  if($('#undoMix'))$('#undoMix').onclick=()=>{
   const start=teamOrigins(root,me,mix),pair=finalPair
   mix=p.optimize?null:M.clone(my.slots);swapFrom=null;finalHand=null;finalPair=null
   render()
   if(slideTeam(root,start,mix||my.slots,v.pace,pair).length)sound?.play('pass')
  }
  if($('#guessForm'))bindGuess($('#guessForm'),submit)
  if($('#changeDes'))$('#changeDes').onclick=()=>{if(!cancelReveal)advance(-1)}
  root.querySelector('#changeOffer,#changeTarget')?.addEventListener('click',changeTarget)
  $('#browseChoices')?.addEventListener('click',()=>{if(!cancelReveal)showFan(p)})
  if(!online){
   $('#speed').value=speed
   $('#speed').onchange=e=>{speed=e.target.value;try{localStorage.setItem('des.pace',speed)}catch{}render();schedule()}
  }

  $('#step')?.addEventListener('click',botStep)
  $('#jump')?.addEventListener('click',toMyMove)
  if($('#again')){
   if(online)$('#again').onclick=room.playAgain
   else joinAfter($('#again'),start)
  }
  $('#readyCount')?.addEventListener('click',e=>{
   e.currentTarget.disabled=true
   if(!online)return confirmReady(me)
   e.currentTarget.textContent='Ready ✓'
   room.ready()
  })
  $('#playOfGame')?.addEventListener('click',()=>playFilm(session.highlight,i=>i===me?myName:who(i),avatar,sound,state.rules))
  {
   root.querySelectorAll('[data-stack-hand] button').forEach(b=>b.setAttribute('aria-label','Stack a Chef for free. '+b.getAttribute('aria-label')))
   root.querySelectorAll('[data-mow] button').forEach(b=>b.setAttribute('aria-label','Mow for +1 star. '+b.getAttribute('aria-label')))
   if(p?.type==='remix'){
    const actions=root.querySelector('.personal .options')
    actions.classList.add('swapActions')
    root.querySelector('.cue').append(actions)
   }
   // Keep a single alternative alongside its command. The team and
   // hand no longer move apart to make room for a button between them.
   if(p?.type==='recoverTo'||p?.type==='play'&&p.extra||p?.type==='block'){
    const bar=root.querySelector('.personal > .options')
    if(bar&&(p.type==='block'||bar.querySelectorAll('button').length===1)){
     const deny=bar.querySelector('#denyAttack')
     if(deny)deny.onclick=denyAttack
     bar.classList.add('alternative')
     root.querySelector('.cue').append(bar)
    }
   }
   if(mix)updateSwapHint(action?.hint??cornerHint())
   updateTurn(rallying?{...state,question:null}:state)
   const shared=won||target?null:root.querySelector('.shared')
   const timeline={log:v.log,who,spectating,faces:playerFaces,name:i=>!spectating&&i===me?myName:who(i)}
   if(online)room.mountChat(shared,won?$('#replayInterest'):null,timeline)
   else soloChat?.mount(shared,null,timeline)
   riff.sync(q,v,!online&&speed==='Step'&&!p)
   const milestone=v.closing&&!previous?.closing&&!finale&&!won?'Deck empty · Scoring only':null
   updateTicker(root,oldTicker,events.slice().reverse(),who,playerFaces,v,announceTurn,q,milestone)
   showPrompt(root,action)
   duel.sync(q,!online&&speed==='Step'?root.querySelector('.botMoves'):null)
   // Measure both landing spots before animating the surrounding seats.
   if(events.some(e=>e.trade))queueMicrotask(finishFocus)
   else finishFocus()
   focusChoice(v,focusId)
   if(v.rules<2&&(p?.type==='finalSwap'||(!v.closing&&['play','place'].includes(p?.type)))){
    root.querySelectorAll('.hand .playing').forEach((el,k)=>{
     if(v.hand[+el.dataset.hand]?.id===5){
      el.insertAdjacentHTML('beforeend','<span class="reserve" aria-hidden="true">'+(finale?'Locked':'Hold')+'</span>')
      el.setAttribute('aria-label',(finale?'Unavailable for Final Optimization. ':'Hold for an attack. ')+el.getAttribute('aria-label'))
     }
    })
   }
  }
 }
 $('#welcome').onclick=()=>{
  if(showingIntro||cancelReveal)return
  clearTimeout(timer)
  showingIntro=true
  teach().finally(()=>{showingIntro=false;schedule()})
 }
 $('#reset').onclick=()=>{
  if(online)return room.room()
  open('Deal again?','<p>Start a fresh game.</p><button id="deal" class="gold">New game</button>')
  $('#deal').onclick=start
 }
 document.addEventListener('click',e=>{
  const standing=e.target.closest('.matchFinal [data-standing]')
  if(standing){selectFinalTeam(root,standing.dataset.standing);return}
  const b=e.target.closest('button')
  if(root.classList.contains('merging')&&root.contains(e.target)){
   if(!b||sent)return
   if(b.matches('.mergeChoice .commitMove'))submit(+b.dataset.action)
   return
  }
  if(root.classList.contains('eating')&&root.contains(e.target)){
   if(b?.matches('.buffetChoice .commitMove'))submit(+b.dataset.action)
   else if(b?.closest('[data-eat]'))root.querySelector('.cancelMove')?.click()
   return
  }
  if(root.classList.contains('mowing')&&root.contains(e.target)){
   if(b?.matches('.tuckChoice .commitMove'))submit(+b.dataset.action)
   else if(b?.dataset.tuck!=null&&!root.querySelector('.tuckChoice'))stageTuck(+b.dataset.tuck)
   else if(!sent&&(b?.id==='cancelMow'||b?.closest('.mowDestination')))cancelMow()
   return
  }
  const grid=e.target.closest('.canChoose')
  if(state?.question?.type==='disrupt'){
   if(sent||cancelReveal||showingIntro)return
   const opts=state.question.options
   if(b?.id==='skipFloor')return submit(opts.findIndex(o=>o.pass))
   if(b?.id==='confirmFloor')return submit(opts.findIndex(o=>o.target===focusedRival&&o.a===Math.min(firstSwap,secondSwap)&&o.b===Math.max(firstSwap,secondSwap)))
   const slot=e.target.closest('[data-floor]')
   if(slot){
    const s=Number(slot.dataset.floor)
    if(s===firstSwap){firstSwap=secondSwap;secondSwap=null}
    else if(s===secondSwap)secondSwap=null
    else if(firstSwap==null)firstSwap=s
    else secondSwap=s
    render();return
   }
   if(grid||b?.id==='changeRival'){
    const focus=grid?.querySelector('[data-focus-rival]')
    focusedRival=focus?Number(focus.dataset.focusRival):null
    firstSwap=secondSwap=null
    render();return
   }
  }
  if(state?.question?.type==='target'&&(grid||b?.id==='changeRival')){
   if(sent||cancelReveal||showingIntro)return
   const selector=grid?.querySelector('[data-focus-rival]')
   const old=focusedRival
   focusedRival=selector?Number(selector.dataset.focusRival):null
   clearPeek()
   render()
   if(!selector)root.querySelector('[data-focus-rival="'+old+'"]')?.focus({preventScroll:true})
   return
  }
  if(grid&&state?.question?.type==='rival'){
   if(!cancelReveal&&!sent&&!showingIntro)submit(+grid.querySelector('[data-choose-rival]').dataset.chooseRival)
   return
  }
  if(!b)return
  // Team selection and intentional hold-to-read stay available. Only reject
  // a short pick on a locked slot that the engine excluded from this attack.
  const protectedSlot=b.closest('.cardTarget .position:not([data-pick])')
  if(state?.question?.type==='target'&&protectedSlot?.querySelector('.protectedCard')){
   clearPeek()
   root.querySelector('.targetDenied')?.remove()
   const badge=document.createElement('span')
   badge.className='targetDenied'
   badge.setAttribute('role','status')
   badge.innerHTML=icon(5)+'DENIED'
   protectedSlot.append(badge)
   setTimeout(()=>badge.remove(),850)
   return
  }
  if(b.classList.contains('stagedCard')&&state.question?.targetFirst){
   if(!sent)render()
   return
  }
  if(b.classList.contains('stagedCard')){
   root.querySelector('.cancelMove')?.click()
   return
  }
  const inspected=b.closest('[data-inspect]')
  if(inspected){
   const p=state.question,k=+inspected.dataset.inspect
   if(sent||cancelReveal||p?.type!=='inspect'||modal.open)return
   const c=p.options[k].card,owner=who(p.j)+'’s hand'
   clearPeek()
   sound?.play('pickup')
   readCard(modal,b,'Take '+c.name+'? '+owner,cardHTML(c),{
    owner,confirm:'Take',cancel:'Cancel take',
    play(){if(state.question===p)submit(k)}
   })
   return
  }
  const diner=b.closest('[data-eat]')
  if(diner){chooseEat(b,+diner.dataset.eat);return}
  if(b.id==='startSwap'||b.id==='undoMix')return
  if(!mix&&b.closest('[data-perfect-lawn]')){perfectLawn();return}
  const chef=b.closest('[data-stack-hand]')
  if(chef&&!mix){
   if(sent||cancelReveal||showingIntro)return
   chooseChef(chef)
   return
  }
  const lawn=b.closest('[data-mow]')
  if(!mix&&lawn){chooseMow(+lawn.dataset.mow);return}
  if(b.dataset.rival!=null){
   if(cancelReveal||sent||showingIntro||state.question?.type==='target')return
   const before=state.question
   openRival({
    index:+b.dataset.rival,rows:state.players.map(p=>p.slots.map(c=>c?.id??null)),
    who,modal,open,smallTeamNotice,rules:state.rules,question:['target','rival'].includes(before?.type)?before:null,
    guards:!state.winners.length&&!state.closing&&state.phase!=='finalSwap',
    onPick:k=>{
     if(before!==state.question||cancelReveal||sent)return
     if(before.type==='target')placement(k)
     else submit(k)
    }
   })
   return
  }
  if(b.matches('.close'))modal.close()
  if(b.dataset.skip!=null){if(!cancelReveal&&!sent&&!showingIntro)confirmSkip(b);return}
  if(b.dataset.points!=null){
   const i=+b.dataset.points
   open(i?who(i)+'’s score':'Your score',breakdown(state.players[i].slots))
   return
  }
  const pick=b.closest('[data-pick]'),swap=b.closest('[data-mix]')
  if(pick){placement(+pick.dataset.pick);return}
  if(+b.dataset.hand>=0&&state.question?.type==='tradeOut'){
   const idx=state.question.options.findIndex(o=>o.hand===+b.dataset.hand)
   if(idx>=0&&state.question.targetFirst)return stageRemix(b,idx)
   if(idx>=0){sound?.play('pickup');submit(idx);return}
  }
  if(+b.dataset.hand>=0&&['play','place','finalSwap','endTurn'].includes(state.question?.type)){
   if(!canSelectHand(+b.dataset.hand)){inspect(refs[b.dataset.ref],+b.dataset.hand,b);return}
   const k=+b.dataset.hand
   if(e.detail===0||state.question.type==='finalSwap'||state.question.type==='endTurn'){selectDes(k);return}
   if(cancelReveal||sent||showingIntro||modal.open)return
   clearPeek()
   openHandCard(b)
   return
  }
  if(swap){
   const s=+swap.dataset.mix
   swapSpot(s)
   if(e.detail===0)(finalPair?$('#lockMix'):$('[data-mix="'+s+'"] button'))?.focus({preventScroll:true})
   return
  }
  if(b.dataset.ref!=null)inspect(refs[b.dataset.ref],+b.dataset.hand,b)
  if(b.id==='lockMix'&&mix&&finalHand==null&&mix.some((_,s)=>losesGrowth(s))){
   const question=state.question,index=+b.dataset.action
   const lost=mix.filter((_,s)=>losesGrowth(s))
   const details=lost.map(c=>c.growth?'Lawn Care loses its stack (−'+c.growth+'★).':
    'Dining loses its stack (−'+c.mealBonus+'★).')
   open('Move and lose the stack?', '<p>'+details.join(' ')+'</p>'+
    '<div class="stackDecision"><button class="ui-secondary">Cancel</button><button class="ui-danger">Move anyway</button></div>')
   modal.querySelector('.stackDecision button').onclick=()=>modal.close()
   modal.querySelector('.stackDecision .ui-danger').onclick=()=>{
    modal.close()
    if(state.question===question&&b.isConnected)submit(index)
   }
   return
  }
  if(b.dataset.action!=null)submit(+b.dataset.action)
 })

 // Keep the same six slots and card nodes as they trade places. Only
 // instructions, protection markers and committed choices need to change.
 function refreshRemix(before,pair){
  const p=state.question
  if(p.type!=='remix'&&(pair||finalHand!=null)){render();return}
  const finishCue=cueChange(root)
  const cells=[...root.querySelectorAll('.formation.yours .position')]
  const buttons=cells.map(el=>el.querySelector('button'))
  const sources=teamSources(before,mix,pair)
  const row=ids(mix)
  for(const [slot,cell] of cells.entries()){
   const from=sources[slot]??(pair?.includes(slot)?pair[1-pair.indexOf(slot)]:slot)
   const button=buttons[from]
   const selected=slot===swapFrom
   const pose=cell.querySelector('.poseTag')
   if(pose)pose.hidden=swapFrom!=null
   cell.classList.toggle('growthLost',!!losesGrowth(slot))
   cell.classList.toggle('selected',selected)
   cell.classList.toggle('lifted',selected&&!!mix[slot])
   button.setAttribute('aria-pressed',String(selected))
   if(pair){
    const location=(slot<3?'top ':'bottom ')+['left','center','right'][slot%3]
    const selfProtected=state.rules>=46&&row[slot]===23
    const locked=!state.closing&&(selfProtected||M.isProtected(row,slot))
    const protection=selfProtected?'Protected from attacks':'Protected by Security'
    button.setAttribute('aria-label',mix[slot]?button.getAttribute('aria-label').replace(/(top|bottom) (left|center|right)\. (Protected (?:by Security|from attacks)\. )?/,location+'. '+(locked?protection+'. ':'')):'Swap here · '+location)
    cell.replaceChildren(button)
    if(locked)cell.insertAdjacentHTML('beforeend','<i class="protectedCard" role="img" aria-label="'+protection+'">'+icon(5)+'</i>')
   }
  }
  if(p.optimize||p.type==='finalSwap'){
   $('.cue h2').textContent=swapCommand()
   $('.swapActions').outerHTML=swapControls(p)
   updateSwapHint(cornerHint())
   finishCue()
   if($('#undoMix'))$('#undoMix').onclick=()=>{
    if(p.optimize){mix=null;swapFrom=null;finalPair=null;render()}
    else swapSpot(swapFrom)
   }
   return
  }
  const prompt=actionPrompt(p,state,who,swapFrom==null?null:mix[swapFrom]||{})
  $('.cue h2').textContent=prompt.title
  updateSwapHint(prompt.hint)
  finishCue()
  $('#lockMix').dataset.action=mixIndex()
 }
 function swapSpot(s,startOnly=false,release){
  if(state.rules<46&&(mix||state.players[0].slots)[s]?.id===23&&!(state.question?.type==='finalSwap'&&state.rules>=45)||state.question?.swapOnly&&!state.players[0].slots[s]){release?.();return}
  if(state.question?.optimize&&!mix){
   mix=M.clone(state.players[0].slots)
   for(const label of root.querySelectorAll('.mowTag'))label.hidden=true
  }
  if(!mix||finalPair)return
  const prior=swapFrom,before=mix.slice(),start=teamOrigins(root,me,mix,prior)
  release?.()
  for(const el of root.querySelectorAll('.formation.yours .playing')){
   for(const animation of el.getAnimations())if(['team-shift','team-settle'].includes(animation.id))animation.cancel()
  }
  if(startOnly||swapFrom==null)swapFrom=s
  else{
   if(state.question.type!=='remix'&&s!==prior)finalPair=[Math.min(s,prior),Math.max(s,prior)]
   ;[mix[s],mix[prior]]=[mix[prior],mix[s]]
   swapFrom=null
  }
  const changed=!startOnly&&prior!=null&&s!==prior
  const pair=changed?[s,prior]:null
  refreshRemix(before,pair)
  if(changed)slideTeam(root,start,mix,state.pace,pair)
  if(changed)sound?.play('pass')
 }
 const isDragging=installDrag(root,{
  getState:()=>state,canSelectHand,selectDes,placement,mowingOptions,previewTuck,perfectLawn,swap:swapSpot,clearPeek,
  busy:()=>!!(root.querySelector(".tuckChoice,.diningChoice")||showingIntro||cancelReveal||modal.open||sent)
 })
 installReading(root,el=>cardHTML(refs[el.dataset.ref]),()=>!!(showingIntro||cancelReveal||modal.open||sent))
 function clearPeek(){
  peekSource?.classList.remove('previewSource')
  peekSource=null
  peek?.remove();peek=null
  for(const cell of root.querySelectorAll('.edgeNeighbour'))cell.classList.remove('edgeNeighbour')
 }
 // Only your own team shows adjacent teammates when reading a card.
 function edgesOf(el){
  const cell=el.closest('.formation.yours [data-slot]')
  if(!cell||root.dataset.phase==='target'||cell.classList.contains('available'))return
  for(const index of M.neighbors[+cell.dataset.slot]){
   const near=cell.parentNode.querySelector('[data-slot="'+index+'"]')
   if(near?.querySelector('.playing'))near.classList.add('edgeNeighbour')
  }
 }
 window.addEventListener('resize',clearPeek)
 document.addEventListener('pointermove',previewCard)
 document.addEventListener('focusin',e=>{
  if(e.target.matches('.hand [data-ref]:focus-visible'))previewCard(e)
 })
 document.addEventListener('focusout',e=>{if(e.target===peekSource)clearPeek()})
 function previewCard(e){
  const el=e.target.closest('[data-ref]')
  if(el===peekSource||e.pointerType==='touch')return
  clearPeek()
  if(!el||el.parentElement.querySelector(':scope > .finalPreview,:scope > .targetDenied')||isDragging()||cancelReveal||el.classList.contains('readingSource')||document.querySelector('dialog[open][data-kind=read]'))return
  peekSource=el
  if(el.closest('.rivals'))el.classList.add('previewSource')
  else edgesOf(el)
  peek=document.createElement('div');peek.className='zoom preview'
  peek.innerHTML=cardHTML(refs[el.dataset.ref])
  // Keep the exact face under the pointer visible while the close-up loads.
  const thumb=el.querySelector('.portrait')
  if(thumb?.naturalWidth&&!window.artURL)peek.querySelector('.portrait').style.backgroundImage='url("'+thumb.currentSrc+'")'
  const cell=el.closest('[data-slot]')
  if(cell?.querySelector('.protectedCard'))peek.insertAdjacentHTML('beforeend','<div class="peekProtection">Protected except against Due Diligence</div>')
  if(cell&&!(mix&&cell.closest('.yours'))&&showScores()&&!cell.hasAttribute('data-mix')){
   const {n,math,source,addedBy}=cardMath(state.players[+cell.parentElement.dataset.owner].slots,+cell.dataset.slot)
   if(addedBy||source)peek.insertAdjacentHTML('beforeend','<div class="peekMath"><b>'+math+' = '+n+' ★</b><br>'+esc([addedBy,source].filter(Boolean).join(' · '))+'</div>')
  }
  ;(el.closest('dialog')||document.body).append(peek)
  if(root.contains(el)&&innerWidth>=700)return positionPreview(peek,el,root)
  const rect=el.getBoundingClientRect()
  // Keep the fan exposed while the pointer moves from one card to the next.
  // On shallow screens the full-size preview fits best beside the card.
  const fromHand=el.closest('.hand')
  const above=fromHand&&rect.top>=310
  if(above)peek.style.maxWidth=Math.floor((rect.top-18)/1.4)+'px'
  const w=peek.offsetWidth
  if(above){
   peek.style.left=Math.max(6,Math.min(innerWidth-w-6,rect.left+(rect.width-w)/2))+'px'
   peek.style.top=rect.top-w*1.4-10+'px'
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    peek.animate([{opacity:0,transform:'translateY(14px) scale(.94)'},{opacity:1,transform:'none'}],
     {duration:135,easing:'cubic-bezier(.2,.8,.2,1)'})
   }
   return
  }
  peek.style.left=Math.max(6,rect.right+w+12<innerWidth?rect.right+8:rect.left-w-8)+'px'
  const topPad=6+(peek.querySelector('.peekProtection')?.offsetHeight||0)/2
  peek.style.top=Math.max(topPad,Math.min(innerHeight-w*1.4-(cell?78:8),rect.top+rect.height/2-w*.7))+'px'
 }
 document.addEventListener('keydown',e=>{
  if(!state||sent||document.body.classList.contains('atLobby')||e.target.closest('.rallyChoice'))return
  if(!e.repeat&&!modal.open&&!showingIntro&&!cancelReveal&&!isDragging()&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&
      !e.target.closest('input,select,textarea,[contenteditable]')){
   if(/^[1-9]$/.test(e.key)&&['play','place','tradeOut','gift'].includes(state.question?.type)){
    const card=root.querySelector('.hand [data-hand="'+(+e.key-1)+'"]')
    if(card&&!card.classList.contains('dim'))card.click()
   }
   if(e.key==='ArrowRight'&&!e.defaultPrevented&&!e.target.closest('.hand [data-hand],[data-slot]')&&!state.question&&speed==='Step')botStep()
  }
  if(e.key==='Escape'&&!modal.open&&!showingIntro&&!cancelReveal&&!isDragging()){
   if(root.querySelector('.cancelMove'))root.querySelector('.cancelMove').click()
   else if(root.classList.contains('mowing'))cancelMow()
   else if(state.question&&M.canCancel(state.question))advance(-1)
   else if(finalPair||finalHand!=null||mix&&(swapFrom!=null||state.question?.optimize))$('#undoMix')?.click()
  }
 })
 document.addEventListener('pointerout',e=>{
  if(peekSource&&!peekSource.contains(e.relatedTarget))clearPeek()
 },true)
 for(const event of ['pointercancel','click','scroll','keydown'])document.addEventListener(event,clearPeek,true)
 window.addEventListener('blur',clearPeek)
 async function openFriends(cover,panel){
  const {connect}=await import('./online/lobby.mjs?v=84')
  if(cover){
   if(!panel.isConnected)return
   cover.classList.add('roomSpread')
   panel.hidden=false
  }
  function onWatchEnd(){
   if(!spectating)return
   spectating=false
   document.body.classList.remove('spectating')
   queued=null
   stopReveal()
   state=null
   finishCount?.()
   finishCount=null
   countPending=false
   dealNumber=null
   duel.close();riff.close()
   modal.close()
   $('#reset').textContent='Game'
   root.removeAttribute('data-phase')
  }
  room=connect({onWatchEnd,endpoint:location.origin+'/api/table',cover,onState(data,alreadyScored){
   if(!online){
    online=true
    showingIntro=false
    speed='Normal'
    document.documentElement.setAttribute('data-online','')
    $('#speed')?.closest('.viewSettings').remove()
    $('#reset').textContent='Game'
    cover.close('online')
    cover=null
    state=null
    session=null
   }
   roomState(data,alreadyScored)
  }})
  return room
 }
 if(online){
  speed='Normal'
  $('#reset').textContent='Game'
  openFriends().catch(()=>{root.textContent='Could not load the game. Refresh to try again.'})
 }else start()
}

// Decorative only. Use the same score breakdown as the finale and only
// pulse on the transition into a combo, never on chat, polls or reconnect.
function celebrateCombos(root,old,v){
 if(v.rules<57||old.players.length!==v.players.length)return
 v.players.forEach(({slots},i)=>{
  const before=old.players[i].slots
  if(!slots.some((c,k)=>c?.id!==before[k]?.id))return
  const spot=k=>root.querySelector((i?'.p'+i:'.pitch')+' [data-slot="'+k+'"] .playing')
  if(slots[2]?.id===20&&before[2]?.id!==20){
   const lights='inset 0 0 0 2px white,0 0 12px #ffbf47'
   spot(2)?.animate([{boxShadow:'none'},{boxShadow:lights},{boxShadow:'none'},{boxShadow:lights},{boxShadow:'none'}],{duration:710,delay:240})
  }
  for(const mid of [1,4]){
   const complete=row=>row[mid]?.id===21&&countSteps(row,v.rules)[mid].own
   if(complete(slots)&&!complete(before))for(let n=0;n<3;n++){
    spot(mid-1+n)?.animate([{filter:'none'},{filter:'brightness(1.35) drop-shadow(0 0 5px #41caff)'},{filter:'none'}],{duration:480,delay:230+125*n})
   }
  }
  slots.forEach((c,k)=>{
   if(c?.id===23&&before[k]?.id!==23)
    spot(k)?.animate([{boxShadow:'0 0 0 0 #5affed'},{boxShadow:'0 0 15px 4px #20ffe6aa',offset:.25},{boxShadow:'0 0 25px 17px #20ffe600'}],{duration:800,delay:230})
  })
 })
}
