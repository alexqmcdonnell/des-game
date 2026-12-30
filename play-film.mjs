import {baseId,scoringFor} from './lineup-cards.mjs?v=60'
import {dreamArt} from './dream-face.mjs?v=83'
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

// The camera always sits behind the player who made the move. Keep the
// other seats in table order, even for a counter where only a rival changes.
export function playFilm(play,who,avatar,sound,rules){
 const {actor,card,kind,stages,table,targets=[]}=play
 const {localScore,score,getCard}=scoringFor(rules)
 const isSteal=[1,8,12].includes(card)
 const name=id=>getCard(baseId(id)).name.replace(/ Des$/,'')
 const player=i=>escape(who(i))
 const action={swap:'Rearranged the team',eat:rules===12?'Buffet':'Gluten-Free Menu',mow:'Mowed the lawn',
  counter:'Won the Rally',pose:'Held the pose'}[kind]||'Played '+name(card)
 const dialog=document.createElement('dialog')
 dialog.className='playFilm'
 dialog.setAttribute('aria-labelledby','filmTitle')
 dialog.innerHTML=`<div class="filmHead"><div><small>${player(actor)} · ${play.final?'Final Optimization':'Round '+play.round}</small>
  <h2 id="filmTitle">Play of the Game</h2></div><button aria-label="Close replay"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M5 5l14 14M5 19 19 5"/></svg></button></div>
  <div class="filmStage"></div>
  <footer><div class="filmScore" aria-live="polite"></div><button class="ui-primary">Replay</button></footer>`
 const stage=dialog.querySelector('.filmStage'),hud=dialog.querySelector('.filmScore')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let timer
 function stop(){
  clearTimeout(timer)
  dialog.getAnimations({subtree:true}).forEach(a=>a.cancel())
 }
 dialog.onclose=()=>{stop();dialog.remove()}
 dialog.querySelector('.filmHead button').onclick=()=>dialog.close()
 dialog.querySelector('footer button').onclick=()=>{stop();run()}
 document.body.append(dialog)
 dialog.showModal()

 const wait=ms=>new Promise(done=>{timer=setTimeout(done,reduce?Math.min(ms,440):ms)})
 function move(node,frames,duration,easing='cubic-bezier(.35,0,.15,1)'){
  if(!reduce)node.animate(frames,{duration,easing})
 }
 function face(id,value){
  const c=getCard(id)
  return `<div class="filmCard"><img alt="${name(id)}" src="${dreamArt(id)}"><span>${name(id)}</span>
    ${c.height>1?'<em>×'+c.height+'</em>':''}<b>${value}★</b></div>`
 }
 function seat(i){
  const row=table[i]
  const cells=row.map((id,k)=>`<div>${id==null?'':face(id,localScore(row,k))}</div>`).join('')
  return `<section class="filmSeat ${i===actor?'filmActor':''}" data-seat="${i}">
   <div class="filmLabel">${avatar(i)}<span>${player(i)}</span><b data-total>${score(row)}★</b></div>
   <div class="filmGrid">${cells}</div></section>`
 }

 async function run(){
  const rivals=Array.from({length:table.length-1},(_,k)=>(actor+k+1)%table.length)
  const cols=rivals.length===4?2:Math.min(3,rivals.length)
  stage.innerHTML=`<div class="filmCamera" style="--rows:${Math.ceil(rivals.length/cols)};--cols:${cols}">
   <div class="filmRivals">${rivals.map(seat).join('')}</div>${seat(actor)}</div>`
  const camera=stage.firstElementChild
  const area=i=>camera.querySelector('[data-seat="'+i+'"]')
  const cells=i=>area(i).querySelector('.filmGrid').children
  const home=cells(actor)
  // Measure in table coordinates so cards and camera can move together.
  function box(el){
   const root=camera.getBoundingClientRect(),r=el.getBoundingClientRect()
   const z=root.width/camera.offsetWidth
   return {x:(r.left+r.width/2-root.left)/z,y:(r.top+r.height/2-root.top)/z,w:r.width/z,h:r.height/z}
  }
  const w=camera.offsetWidth,h=camera.offsetHeight
  function focus({x,y},z){
   const pan=(v,size)=>Math.max(size*(1-z),Math.min(0,size/2-v*z))
   return `translate(${pan(x,w)}px,${pan(y,h)}px) scale(${z})`
  }
  function pan(transform,ms,via){
   if(reduce)return
   const from=camera.style.transform||'none'
   camera.style.transform=transform
   move(camera,[from,via,transform].filter(Boolean).map(transform=>({transform})),ms,'ease-in-out')
  }
  // A foreground copy flies independently of the grid. Slow through the
  // middle of the arc before dropping into the slot on the contact beat.
  function flight(html,a,b,ms,tilt){
   if(reduce)return
   const prop=document.createElement('div')
   prop.className='filmFlight'
   prop.innerHTML=html
   prop.style.width=a.w+'px'
   camera.append(prop)
   const frame=(x,y,width,angle)=>({transform:`translate(${x}px,${y}px) translate(-50%,-50%) rotate(${angle}deg) scale(${width/a.w})`})
   const apex=frame((a.x+b.x)/2,(a.y+b.y)/2-h*.056,Math.max(a.w,b.w)*1.12,tilt)
   prop.animate([frame(a.x,a.y,a.w,-tilt),{...apex,offset:.44},
    frame(a.x*.36+b.x*.64,a.y*.36+b.y*.64-h*.047,Math.max(a.w,b.w)*1.08,tilt*.8),
    frame(b.x,b.y,b.w,0)],{duration:ms,easing:'ease-in-out',fill:'both'}).onfinish=()=>prop.remove()
  }
  // Hold on contact long enough to recognize the target, then throw
  // the card off the table (or pull a stolen card back to this seat).
  function impact(at){
   if(reduce)return
   for(let n=0;n<10;n++){
    const spark=document.createElement('i')
    spark.className='filmSpark'
    const length=at.w*(n%2?.88:1.22)
    const ray=distance=>'rotate('+(n*36+12)+'deg) translateY(-'+distance+'px)'
    spark.style.left=at.x+'px'
    spark.style.top=at.y+'px'
    camera.append(spark)
    spark.animate([{transform:ray(at.w*.19),opacity:0},{transform:ray(length*.76),opacity:1,offset:.3},
     {transform:ray(length)+' scaleY(.12)',opacity:0}],{duration:620,easing:'ease-out'}).onfinish=()=>spark.remove()
   }
  }
  const owner=stages.find(s=>s.i===actor)
  const origin=play.slot??owner?.row.findIndex((id,k)=>id!=null&&baseId(id)===card&&owner.old[k]!==id)
  const launch=home[origin]
  for(const step of play.setup??[]){
   const cell=home[step.slot],end=box(cell)
   const html=face(step.card,getCard(step.card).stars)
   hud.innerHTML=`<span>${player(actor)}</span><b>Played ${name(step.card)}</b>`
   sound?.play('shuffle')
   flight(html,{x:w*.5,y:h+end.w,w:end.w*1.5},end,720,-8)
   await wait(720)
   cell.innerHTML=html
   await wait(240)
  }
  hud.innerHTML=`<span>${player(actor)}</span><b>${action}</b>`
  sound?.play('shuffle')
  await wait(460)
  for(const {i,old,row,from,to} of stages){
   const grid=cells(i),rival=i!==actor
   const source=teamSources(old.map(baseId).map(getCard),row.map(baseId).map(getCard))
   const removed=old.findIndex((id,k)=>id!=null&&!source.includes(k))
   const target=targets.find(t=>t.i===i)?.slot??removed
   const blocked=rival&&kind==='blocked'
   const point=rival?grid[target]:launch
   const center=box(point||area(i))
   const zoom=Math.min(2.75,Math.max(1.25,Math.min(w*.4,h*.31)/center.w))
   const contact=focus(center,rival?zoom:1.32)
   const attack=rival&&point&&!blocked
   const incoming=!rival&&play.slot!=null&&kind!=='swap'
   if(rival){
    const outcome=blocked?'Blocked '+name(card):removed>=0?'Lost '+name(old[removed]):'Team changed'
    hud.innerHTML=`<span>${player(i)}</span><b>${outcome}</b>`
    const start=box(launch||home[4])
    const end={...center,y:center.y+center.w*.47,w:center.w*.83}
    const travel=stages.length>3?810:1320
    if(point&&kind!=='counter')flight(face(card,getCard(card).stars),start,end,travel,9)
    pan(contact,travel,focus({x:(start.x+end.x)/2,y:(start.y+end.y)/2},1.18))
    sound?.play('pickup')
    await wait(travel)
   }else if(incoming){
    const width=Math.min(w*.46,h*.36)
    flight(face(card,getCard(card).stars),{x:w*.5,y:h+width*.55,w:width},center,1340,-8)
    pan(contact,1340,focus({x:w*.5,y:h*.76},1.08))
    await wait(1340)
   }else{
    pan(focus(box(area(i)),1.23),520)
    await wait(520)
   }
   sound?.play(blocked?'block':attack?isSteal?'steal':'discard':'play')
   if(point){
    move(point,[{boxShadow:'0 0 0 0 #fff'}, {boxShadow:'0 0 20px 5px #20e1d2'}, {boxShadow:'0 0 0 10px transparent'}],660)
    if(attack){
     impact(center)
     move(stage,[{translate:'0 0'},{translate:'-3px 4px'},{translate:'2px -2px'},{translate:'0 0'}],240)
     move(point,[{transform:'none'},{transform:'rotate(5deg) scale(1.14)'}],195)
     if(!reduce)await wait(190)
    }
   }
   const before=Array.from(grid,cell=>cell.firstElementChild)
   before.forEach((node,k)=>{
    if(!node||source.includes(k))return
    if(!rival&&play.setup?.some(step=>step.slot===k&&step.card===row[k]))return
    const start=box(grid[k])
    if(!reduce){
     if(rival&&isSteal)flight(node.outerHTML,start,{x:w/2,y:h+start.h,w:start.w*1.55},900,-10)
     else if(!rival&&card===9&&point&&point!==grid[k])flight(node.outerHTML,start,{...center,w:center.w*.8},720,6)
     else flight(node.outerHTML,start,{x:start.x+w*.27,y:-start.h,w:start.w*1.5},920,22)
    }
   })
   for(const [k,cell] of Array.from(grid).entries()){
    const id=row[k],src=source[k]
    const initial=id==null?0:src==null?getCard(id).stars:localScore(old,src)
    cell.innerHTML=id==null?'':face(id,initial)
    if(id==null)continue
    if(src!=null&&src!==k){
     const a=box(grid[src]),b=box(cell)
     const dx=a.x-b.x,dy=a.y-b.y
     move(cell.firstChild,[{transform:`translate(${dx}px,${dy}px)`},
      {transform:`translate(${dx*.5-dy*.19}px,${dy*.5+dx*.19}px) scale(1.12) rotate(5deg)`},{transform:'none'}],940)
    }else if(src==null||id!==old[k]){
     move(cell.firstChild,[{transform:'scale(1.1)'},{transform:'scale(.94)'},{transform:'none'}],480)
    }
   }
   await wait(stages.length>3?360:690)
   for(const [k,id] of row.entries()){
    if(id==null)continue
    const value=localScore(row,k)
    const tile=grid[k].firstChild,b=tile.querySelector('b')
    if(value!==localScore(old,k)||source[k]!==k||old[k]!==id){
     tile.classList.add('changed')
     b.textContent=value+'★'
     move(b,[{scale:'1'},{scale:'1.48'},{scale:'1'}],570)
    }
   }
   const delta=to-from
   const label=area(i).querySelector('[data-total]')
   label.textContent=to+'★'
   hud.innerHTML=`<span>${player(i)}</span><b>${from} → ${to}★</b><strong class="${delta<0?'loss':''}">${delta>0?'+':''}${delta}★</strong>`
   move(hud.lastChild,[{opacity:0,scale:'1.65'},{opacity:1,scale:'.95'},{scale:'1'}],500)
   if(delta){
    const popup=document.createElement('div')
    popup.className='filmPop'+(delta<0?' loss':'')
    popup.textContent=hud.lastChild.textContent
    const anchor=point||grid[1]
    anchor.append(popup)
    move(popup,[{opacity:0,transform:'translateY(35%) scale(.65)'},{opacity:1,transform:'scale(1.12)',offset:.28},
     {opacity:1,transform:'none',offset:.78},{opacity:0,transform:'translateY(-25%)'}],stages.length>3?790:1120)
    sound?.play(delta>0?'countBonus':'countBank')
   }
   await wait(stages.length>3?790:1120)
   camera.querySelector('.filmPop')?.remove()
  }
  pan('none',790)
  await wait(860)
  hud.innerHTML=`<span>${player(actor)}</span><b>Point swing</b><strong>+${play.swing}★</strong>`
  move(hud.lastChild,[{opacity:0,scale:'1.7'},{opacity:1,scale:'1'}],480)
  sound?.play('countDouble')
 }
 run()
}
