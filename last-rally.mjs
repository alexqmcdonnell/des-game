import {throwGlyph} from './decisions.mjs?v=84'
import {startTie,throwTie,tieView} from './tiebreak.mjs?v=82'

const signs=['Rock','Paper','Scissors']

// Both modes use the same public view. A throw may arrive while this
// device is still watching the count or the previous point.
export function lastRally({v,who,avatar,sound,remote,send,finish}){
 const local=remote?null:startTie(v.winners,v.countOrder)
 const dialog=document.createElement('dialog')
 dialog.className='rallyChoice lastRally'
 dialog.setAttribute('aria-labelledby','rallyTitle')
 dialog.oncancel=e=>e.preventDefault()
 const side='<div class="duelSide"><b></b><span class="winDots" aria-hidden="true"><i></i><i></i></span><div class="duelSign" aria-hidden="true"></div><span class="duelName"></span></div>'
 dialog.innerHTML=`<div class="rallyHeading"><div><b id="rallyTitle">One last rally</b>
  <span id="rallyGoal">Tied at ${v.players[v.winners[0]].score} · First to two wins</span></div></div>
  <div class="duelRow">${side}<strong></strong>${side}</div>
  <div class="rallyPoints" role="status"><b></b><small></small></div>
  <div class="rallyThrows">${signs.map((name,k)=>`<button type="button" data-action="${k}">${throwGlyph(name)}<b>${name}</b><small>Beats ${signs[(k+2)%3].toLowerCase()}</small></button>`).join('')}</div>`
 const buttons=[...dialog.querySelectorAll('button')]
 let current,shown=0,holding,botTimer,choice
 const view=()=>tieView(local,0,v.players.length)
 function close(){
  clearTimeout(holding)
  clearTimeout(botTimer)
  dialog.close()
  dialog.remove()
 }
 function draw(result){
  const {pair,wins,winner,throws}=result||current
  const mine=pair.indexOf(0)
  const canPick=!result&&mine>=0&&!current.locked[mine]
  dialog.dataset.stage=result?'result':'choose'
  dialog.querySelector('.duelRow strong').textContent=wins.join('–')
  dialog.querySelectorAll('.duelSide').forEach((el,k)=>{
   const name=el.querySelector('b')
   name.innerHTML=avatar(pair[k])
   name.append(who(pair[k]))
   el.querySelectorAll('i').forEach((dot,j)=>dot.classList.toggle('won',j<wins[k]))
   el.classList.toggle('tookPoint',winner===k)
   const sign=signs[throws?.[k]]
   el.querySelector('.duelSign').innerHTML=sign?throwGlyph(sign):current.locked[k]?'✓':'?'
   el.querySelector('.duelName').textContent=sign||(current.locked[k]?'Locked in':'Choosing…')
  })
  const won=winner==null?'':pair[winner]===0?'You win':who(pair[winner])+' wins'
  dialog.querySelector('.rallyPoints b').textContent=result?
   winner==null?(mine<0?'Draw!':'Draw! Throw again'):won+(wins[winner]===2?' the rally!':' the point'):
   canPick?'Choose your throw':mine<0?'Watching the rally':'Throw locked in'
  dialog.querySelector('.rallyPoints small').textContent=result?
   winner==null?'No point awarded':signs[throws[winner]]+' beats '+signs[throws[1-winner]].toLowerCase():current.remaining>2?current.remaining+' players left · Winner advances':'Winner takes the game'
  dialog.querySelector('.rallyThrows').hidden=mine<0
  buttons.forEach((b,k)=>{
   b.disabled=!canPick
   b.setAttribute('aria-pressed',String(k===(result?throws[mine]:choice)))
  })
 }
 function sync(next){
  current=next
  if(holding)return
  if(current.point>shown){
   shown=current.point
   choice=null
   draw(current.last)
   sound?.play('rally')
   holding=setTimeout(()=>{holding=null;sync(current)},current.last.wins.includes(2)?1800:1250)
   return
  }
  if(current.champion!=null){
   close()
   finish(current.champion)
   return
  }
  if(!current.locked[current.pair.indexOf(0)])choice=null
  draw()
  if(local&&!botTimer){
   const bots=current.pair.filter((i,k)=>i&&!current.locked[k])
   if(!bots.length)return
   const picks=bots.map(i=>[i,Math.floor(Math.random()*3)])
   botTimer=setTimeout(()=>{
    botTimer=null
    for(const [i,pick] of picks)throwTie(local,i,pick)
    sync(view())
   },750+Math.random()*650)
  }
 }
 buttons.forEach((b,k)=>b.onclick=()=>{
  choice=k
  buttons.forEach(btn=>{btn.disabled=true;btn.setAttribute('aria-pressed',String(btn===b))})
  sound?.play('pickup')
  if(local){
   throwTie(local,0,k)
   sync(view())
  }else send(current.point,k)
 })
 document.body.append(dialog)
 dialog.showModal()
 sync(remote||view())
 return {sync,close}
}
