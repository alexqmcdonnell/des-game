import {scoredCells} from './final.mjs'
import {dreamFace} from './dream-face.mjs'
import {scoringFor,RULES} from './lineup.mjs'
import {countSteps,scoreReason,scoreFormula} from './score-count.mjs'
export const trophy='<svg class="hofCup" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#ffe7a2" stroke-width="5"><path d="M15 13H5Q5 34 26 34M49 13H59Q59 34 38 34"/></g><path fill="#ffb740" d="M14 7h36c0 17-2 28-14 33v9l10 4v5H18v-5l10-4v-9C16 35 14 24 14 7Z"/><path fill="#ffdc71" d="M14 7h18v33C18 36 15 26 14 7"/><path fill="#fff5cc" d="M12 5h40v5H12zM18 52h28v3H18zM32 14l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/></svg>'
export const arrow='<svg aria-hidden="true" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="#20e1d2"/><path d="M8 16h15m-7-7 7 7-7 7" fill="none" stroke="#091e37" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/></svg>'
export function announce(host,name,rank,open){
 const b=document.createElement('button')
 b.className='hofAward'
 b.type='button'
 b.innerHTML=trophy+'<span><span></span><strong>#'+rank+' game of all time!</strong></span>'+arrow
 b.querySelector('span span').textContent=name+' played the'
 b.setAttribute('aria-label',name+' played the #'+rank+' game of all time! View Leaderboard')
 b.onclick=()=>open(rank)
 host.append(b)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(let k=0;k<36;k++){
   const bit=document.createElement('i')
   bit.style.cssText='left:'+(k%2?12:89)+'%;background:'+['#0bdccc','#fda838','#ffdb63','#46adff','#fc5483'][k%5]
   b.append(bit)
   const dx=(k%2?1:-1)*(Math.random()*155-50),dy=45+Math.random()*85
   const anim=bit.animate([{transform:'translate(0,0)',opacity:0},{offset:.22,opacity:1},{offset:.53,transform:'translate('+dx*.7+'px,-'+dy+'px) rotate(230deg)',opacity:1},{transform:'translate('+dx+'px,80px) rotate(570deg)',opacity:0}],{duration:900+k*12,delay:200+k%5*45})
   anim.onfinish=()=>bit.remove()
  }
 }
}
const done=new WeakMap()

export async function checkResult(root,session,name){
 const column=root.querySelector('.scoreColumn')
 if(!column||(!session.finishId&&!session.finish))return
 const host=document.createElement('div')
 host.className='hofSlot'
 host.setAttribute('role','status')
 column.querySelector('.standingsHead').before(host)
 if(!done.has(session)){
  const url='/api/leaderboard'+(session.finishId?'?deal='+session.finishId:'')
  const request=session.finishId?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...session.finish(),name})}
  done.set(session,fetch(url,{...request,headers:{...request.headers,'X-Des-Rules':String(RULES)}}).then(response=>{
   if(!response.ok)throw Error('Scores unavailable')
   return response.json()
  }))
 }
 // Start the entrance clock independently of the network and Coach Des.
 const [list]=await Promise.all([done.get(session),new Promise(resolve=>setTimeout(resolve,1150))])
 if(!host.isConnected)return
 list.forEach((entry,index)=>{
  if(entry.seat==null)return
  announce(host,entry.seat===(session.me??0)?'You':entry.name,index+1,rank=>{
   const dialog=document.createElement('dialog')
   dialog.className='hofModal'
   dialog.innerHTML='<button type="button">← Results</button><iframe title="Leaderboard" src="/index.html?leaderboard='+rank+'"></iframe>'
   document.body.append(dialog)
   dialog.querySelector('button').onclick=()=>dialog.close()
   dialog.onclose=()=>dialog.remove()
   dialog.showModal()
  })
 })
}

export async function showLeaderboard(root,rank){
 document.title='Leaderboard · Des of All Trades'
 document.body.className='podium'
 document.querySelector('body>header')?.remove()
 root.className='lineup'
 root.innerHTML=(parent===top?'<a class="leagueHome" href="index.html">← Main menu</a>':'')+
  '<div class="galleryTitle">'+trophy+'<h1>Leaderboard</h1><p>Top 5 teams of all time</p></div><div class="league">Loading…</div>'
 const list=root.querySelector('.league')
 const inspect=document.createElement('dialog')
 inspect.id='inspect'
 inspect.innerHTML='<button aria-label="Close">×</button><div class="art"></div><div class="reason"><b></b><span></span></div>'
 inspect.querySelector('button').onclick=()=>inspect.close()
 inspect.onclick=e=>{if(e.target===inspect)inspect.close()}
 root.append(inspect)
 try{
  const response=await fetch('/api/leaderboard',{headers:{'X-Des-Rules':String(RULES)}})
  if(!response.ok)throw Error()
  const records=await response.json()
  list.replaceChildren()
  records.forEach(({name,score,team,rules,bot,finished,opponents},i)=>{
   const cards=team.map(id=>scoringFor(rules).getCard(id))
   const panel=document.createElement('article')
   panel.className='teamBox'+(i===0?' gold':'')+(rank===i+1?' focusTeam':'')
   panel.innerHTML='<div class="titleRow"><span class="positionTag">#'+(i+1)+'</span><h2></h2><b>'+score+' ★</b></div>'+
    '<div class="finalTeam">'+scoredCells(cards,rules,i,(c,stars,boost,desc)=>
     '<button class="playing" aria-label="'+c.name+'" aria-describedby="'+desc+'">'+dreamFace(c,stars)+'</button>')+'</div>'
   panel.querySelector('h2').textContent=name+(bot?' · AI':'')
   const date=finished?new Date(finished).toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'numeric'}):''
   const rivals=opponents?.length?'vs '+opponents.join(', '):finished?'vs friends':''
   if(date||rivals){
    const detail=document.createElement('p')
    detail.className='teamDetails'
    detail.textContent=[date,rivals].filter(Boolean).join(' · ')
    panel.querySelector('.titleRow').after(detail)
   }
   panel.querySelectorAll('.finalSlot').forEach((cell,pos)=>{
    if(!cards[pos])return
    cell.onclick=()=>{
     const steps=countSteps(cards,rules)
     inspect.querySelector('.art').innerHTML=dreamFace(cards[pos],cards[pos].stars,true)
     inspect.querySelector('.reason b').textContent=scoreFormula(steps[pos])
     inspect.querySelector('.reason span').textContent=scoreReason(steps[pos],steps,cards)
     inspect.showModal()
    }
   })
   list.append(panel)
  })
  list.querySelector('.focusTeam')?.scrollIntoView({block:'center'})
 }catch{list.textContent='Couldn’t load scores. Check your connection and reload.'}
}
