import {getCard,scoringFor} from './lineup-cards.mjs?v=60'
import {dreamArt} from './dream-face.mjs?v=60'
import {teamSources} from './final.mjs?v=82'

const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function playButton(play,who,avatar){
 if(!play)return ''
 return `<button type="button" id="playOfGame" aria-haspopup="dialog">
  <img alt="" src="${dreamArt(play.card)}"><span><b>Play of the Game</b>
  <small>${avatar(play.actor)}<span>${escape(who(play.actor))}</span> · ${play.swing}★ swing</small></span>
  <svg aria-hidden="true" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="currentColor"/><path d="M12 9v14l11-7Z" fill="var(--ui-ink)"/></svg>
 </button>`
}

// Rebuild each affected lineup from the public snapshots. Matching copies
// stay in place, so a single swap or removal remains easy to follow.
export function playFilm(play,who,avatar,sound,rules){
 const {localScore}=scoringFor(rules)
 const dialog=document.createElement('dialog')
 dialog.className='playFilm'
 dialog.setAttribute('aria-labelledby','filmTitle')
 const {actor,card,kind,stages}=play
 const name=getCard(card).name.replace(/ Des$/,'')
 const action={swap:'rearranged the team',eat:rules===12?'ate at the Buffet':'used Gluten-Free Menu',mow:'mowed the lawn',counter:'won the Rally',pose:'held the pose'}[kind]||'played '+name
 const title=avatar(actor)+escape(who(actor))+' '+action
 dialog.innerHTML=`<div class="filmHead"><div><small>${play.final?'Final Optimization':'Round '+play.round} · ${play.swing}★ swing</small>
  <h2 id="filmTitle">Play of the Game</h2></div><button aria-label="Close replay"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M5 5l14 14M5 19 19 5"/></svg></button></div>
  <div class="filmAction">${title}</div><div class="filmStage"></div>
  <div class="filmScore" aria-live="polite"></div>
  <footer><div class="filmMarks"></div><button class="ui-primary">Replay</button></footer>`
 const el=s=>dialog.querySelector(s)
 const grid=el('.filmStage'),score=el('.filmScore')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let timer
 function stop(){clearTimeout(timer)}
 dialog.onclose=()=>{stop();dialog.remove()}
 el('.filmHead button').onclick=()=>dialog.close()
 el('footer button').onclick=()=>{stop();scene(0)}
 document.body.append(dialog)
 dialog.showModal()
 function scene(index){
  const {i,old,row,from,to}=stages[index]
  const delta=to-from
  const label=avatar(i)+escape(who(i))
  el('.filmMarks').innerHTML=stages.length>1?stages.map((_,k)=>'<i class="'+(index===k?'current':'')+'"></i>').join(''):''
  score.innerHTML=`<span>${label}</span><b>${from}★</b>`
  grid.innerHTML='<div></div>'.repeat(6)
  const source=teamSources(old.map(getCard),row.map(getCard))
  // Name the card that disappears, even when a steal is the only change.
  const lost=old.find((id,k)=>id!=null&&!source.includes(k))
  const caption=el('.filmAction')
  if(i!==actor&&lost!=null){
   caption.innerHTML=label+' lost '+getCard(lost).name.replace(/ Des$/,'')
  }else if(i!==actor&&kind==='blocked'){
   caption.innerHTML=label+' blocked '+name
  }else caption.innerHTML=title
  function tile(ids,k){
   const c=getCard(ids[k])
   if(!c)return
   const node=document.createElement('div')
   node.className='filmCard'
   node.innerHTML=`<img alt="${c.name}" src="${dreamArt(c.id)}"><b>${localScore(ids,k)}★</b>`
   grid.children[k].append(node)
   return node
  }
  const before=old.map((_,k)=>tile(old,k))
  if(index===0&&!reduce){
   const feature=document.createElement('div')
   feature.className='filmFeature'
   feature.innerHTML=`<img alt="" src="${dreamArt(card)}"><b>${name}</b>`
   grid.append(feature)
   feature.animate([{opacity:0,transform:'translateY(18%) rotate(-11deg) scale(.82)'},
    {opacity:1,transform:'rotate(-5deg)',offset:.23},
    {opacity:1,transform:'rotate(2deg) scale(1.06)',offset:.69},
    {opacity:0,transform:'translateY(-12%) scale(1.25)'}],
    {duration:1320,easing:'ease-out'}).onfinish=()=>feature.remove()
  }
  sound?.play('shuffle')
  timer=setTimeout(()=>{
   const duration=reduce?0:1220
   const next=row.map((id,k)=>{
    if(id==null)return
    const start=source[k]
    if(start===k)return before[k]
    const node=tile(row,k)
    node.classList.add('arriving')
    if(!reduce){
     const a=grid.children[start]?.getBoundingClientRect(),b=node.getBoundingClientRect()
     const initial=a?'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px)':'translateY(-65%) rotate(-14deg) scale(1.38)'
     node.animate([{transform:initial,opacity:a?1:0},{opacity:1,offset:.34},
      {transform:'translateY(-5px) rotate(2deg) scale(1.09)',offset:.8},{transform:'none'}],
      {duration,easing:'cubic-bezier(.28,.1,.24,1)'})
    }
    return node
   })
   before.forEach((node,k)=>{
    if(!node||source[k]===k)return
    if(reduce||source.includes(k))return node.remove()
    node.animate([{},{transform:'rotate(9deg) scale(1.12)',offset:.3},
     {transform:'translate(32%,55%) rotate(22deg) scale(.82)',opacity:0}],{duration:950,fill:'forwards'})
   })
   timer=setTimeout(()=>{
    next.forEach((node,k)=>{
     if(!node)return
     const points=localScore(row,k)
     if(points!==localScore(old,k)||source[k]!==k){
      node.querySelector('b').textContent=points+'★'
      node.classList.add('changed')
     }
    })
    score.innerHTML=`<span>${label}</span><b>${from} → ${to}★</b><strong>${delta>0?'+':''}${delta}</strong>`
    sound?.play(delta>0?'countBonus':'countBank')
    if(index+1<stages.length)timer=setTimeout(()=>scene(index+1),1450)
   },duration)
  },index===0&&!reduce?1840:850)
 }
 scene(0)
}
