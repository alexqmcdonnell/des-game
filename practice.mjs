import {getCard,RULES,clone} from './lineup.mjs'
import {dreamFace,star} from './dream-face.mjs'
import {teach} from './teach.mjs?v=108'
import {cueChange} from './table-motion.mjs'
import {offerReview,animateFinalMove} from './final-review.mjs'
import {installDrag} from './drag.mjs'
import {finalInput,yogaIndicator} from './final-input.mjs'
import {scoredCells,teamSources} from './final.mjs'
import {readCard} from './longpress.mjs'
import {restorePuzzle,recordMove,dealPractice,checkPractice} from './practice-puzzles.mjs'

import {backArrow,arrow} from './intro.mjs?v=108'
const place=['top left','top middle','top right','bottom left','bottom middle','bottom right']
const short=id=>getCard(id).name.replace(/ Des$/,'')
const changed=m=>!m||m.pass?[]:m.a!=null?[m.a,m.b]:[m.slot]

export function openPractice(sound){
 const panel=document.createElement('dialog')
 panel.className='practice'
 panel.setAttribute('aria-label','Puzzles')
 panel.innerHTML=`<div class="practiceBar"><button aria-label="Back" data-exit>${backArrow}</button><h2>Puzzles</h2><div class="puzzleRun" aria-live="polite">
 <span class="streakFire" aria-hidden="true"><span>🔥</span></span>
 <span>Streak <strong></strong></span><small></small></div></div>
 <div class="practiceCoach matchFinal"></div>
 <div class="practiceMat"><div class="practiceCue"></div>
 <div class="practiceField lineupHome"><div class="finalTeam" aria-label="Your team"></div></div>
 <div class="practiceBottom"></div></div>`
 document.querySelector('#board').append(panel)
 const reader=document.querySelector('#modal')
 const find=s=>panel.querySelector(s)
 const field=find('.finalTeam'),bottom=find('.practiceBottom'),cue=find('.practiceCue')
 const coach=find('.practiceCoach'),bar=find('.puzzleRun')
 let puzzle,state,preview,result,version=0,checking=false
 const heat=()=>Math.min(stats.streak,10)/10
 const key='des.practice.v1'
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const valid=n=>Number.isSafeInteger(n)&&n>=0
 let stats=valid(saved.streak)&&valid(saved.best)&&saved.streak<=saved.best?
  {streak:saved.streak,best:saved.best}:{streak:0,best:0}
 function save(){
  const pending=result?{}:{row:puzzle.row,hand:puzzle.hand}
  try{localStorage.setItem(key,JSON.stringify({...stats,...pending}))}catch{}
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const card=(id,i)=>`<button type="button" class="playing${i>=6&&!result?' selectable':''}" ${i>=6?'data-hand="'+(i-6)+'"':''} data-index="${i}" data-face="${id}" aria-label="${short(id)}, ${i<6?place[i]:'in hand'}">${dreamFace(getCard(id))}</button>`
 const handCards=played=>puzzle.hand.map((id,i)=>i===played?'':cell(id,i+6)).join('')
 const cell=(id,i)=>'<div class="finalSlot">'+card(id,i)+'</div>'
 function deal(resume){
  puzzle=resume||dealPractice()
  find('.replayHand')?.remove()
  preview=result=null
  state={rules:RULES,question:{type:'finalSwap',options:puzzle.moves},hand:puzzle.hand.map(getCard),players:[{slots:puzzle.row.map(getCard)}]}
  Object.assign(draft,{mix:clone(state.players[0].slots),swapFrom:null,finalHand:null,finalPair:null})
  field.classList.add('formation','yours')
  field.dataset.owner=0
  field.innerHTML=puzzle.row.map(cell).join('')
  bottom.innerHTML='<div class="practiceHand hand" role="group" aria-label="Hand">'+handCards()+'</div>'
  field.inert=false
  delete panel.dataset.replaying
  save()
  panel.classList.remove('graded')
  coach.replaceChildren()
  cue.replaceChildren()
  draw(true)
  if(!reduced.matches)dealCards()
 }
 function dealCards(){
  // Move the entire slot so Yoga's reminder and stack layers arrive together.
  const hand=find('.practiceHand')
  const slots=[...field.children,...hand.children]
  const rects=slots.map(slot=>slot.getBoundingClientRect())
  const center=rects[7].left+rects[7].width/2
  slots.forEach((slot,i)=>{
   const r=rects[i],held=i>=6
   const x=held?center-r.left-r.width/2:(1-i%3)*r.width*.58
   const y=r.height*(held ? .56 : .79)
   const turn=held?(7-i)*5:(i%3-1)*6-4
   slot.animate([
    {opacity:0,transform:`translate(${x}px,${y}px) rotate(${turn}deg) scale(.78)`},
    {opacity:1,offset:.42},
    {transform:'translateY(-2%) scale(1.015)',offset:.82},
    {opacity:1,transform:'none'}
   ],{id:'puzzle-deal',delay:45+i*40,duration:275,fill:'backwards',easing:'cubic-bezier(.2,.7,.25,1)'})
  })
 }
 function draw(initial=false){
  const {row}=puzzle
  bar.querySelector('strong').textContent=stats.streak
  bar.querySelector('small').textContent='Best '+stats.best
  bar.style.setProperty('--heat',heat())
  bar.classList.toggle('hot',stats.streak>0)
  if(result){
   field.classList.remove('formation','yours')
   paint(preview.row)
   if(!result.perfect){
    field.insertAdjacentHTML('afterend','<div class="practiceHand replayHand" inert>'+handCards(preview.hand)+'</div>')
    fade([find('.replayHand')],false)
   }
   cue.innerHTML=result.perfect?`<strong>Perfect · <b>${result.best} ${star}</b></strong>`:
    `<button data-view="mine" aria-pressed="true">Your move <b>${result.actual} ${star}</b></button>
     <button data-view="best" aria-pressed="false">Best move <b>${result.best} ${star}</b></button>`
   bottom.innerHTML=`<button class="practiceAction" data-next>Next puzzle ${arrow}</button>`
   mark(changed(preview))
   return
  }
  const {swapFrom,finalHand,finalPair}=draft
  // Keep faces mounted through selection and move the existing nodes on swap.
  const cells=[...field.children]
  const buttons=cells.map(c=>c.querySelector('button'))
  const sources=teamSources(buttons.map(b=>getCard(+b.dataset.face)),draft.mix,finalPair)
  for(const [i,cell] of cells.entries()){
   const b=buttons[sources[i]??i]
   if(cell.firstChild!==b)cell.prepend(b)
   cell.querySelector('.finalPreview')?.remove()
   const tag=cell.querySelector('.poseTag')
   const pose=yogaIndicator(draft.mix[i],state.question,draft)
   if(!pose)tag?.remove()
   else if(!tag)cell.insertAdjacentHTML('beforeend',pose)
   cell.classList.add('position')
   cell.dataset.slot=i
   b.dataset.index=i
   b.setAttribute('aria-label',short(draft.mix[i].id)+', '+place[i])
   delete cell.dataset.mix
   delete cell.dataset.pick
   if(!finalPair&&finalHand==null)cell.dataset.mix=i
   if(finalHand!=null){
    const k=puzzle.moves.findIndex(o=>o.hand===finalHand&&o.slot===i)
    if(k>=0)cell.dataset.pick=k
   }
   const selected=i===swapFrom||!!finalPair?.includes(i)
   b.classList.toggle('chosen',selected)
   b.setAttribute('aria-pressed',String(selected))
   cell.classList.toggle('growthLost',!!input.losesGrowth(i))
  }
  for(const el of bottom.querySelectorAll('[data-hand]')){
   el.classList.remove('inPreview')
   el.classList.toggle('chosen',+el.dataset.hand===finalHand)
   el.classList.toggle('selectable',!finalPair)
  }
  const finishCue=initial?null:cueChange(panel,'.practiceCue')
  const home=!finalPair&&swapFrom==null&&finalHand==null
  cue.innerHTML='<h2>'+(home?'Find the best move.':input.swapCommand())+'</h2><span></span>'+input.swapControls(state.question)
  input.updateSwapHint(finalPair?'':swapFrom!=null?'Pick another teammate.':finalHand!=null?'Choose who leaves.':'')
  finishCue?.()
 }
 function paint(ids){
  let i=0
  field.innerHTML=scoredCells(ids.map(getCard),RULES,'practice',c=>card(c.id,i++))
 }
 function mark(indices){
  for(const i of indices)find('[data-index="'+i+'"]').classList.add('chosen')
 }
 const draft={}
 const life=new AbortController()
 const busy=()=>!!(result||checking||reader.open||!panel.open)
 const input=finalInput({
  root:panel,modal:reader,draft,getState:()=>state,render:draw,refreshRemix:draw,submit:grade,
  open(title,html){
   reader.dataset.kind='info'
   reader.setAttribute('aria-label',title)
   reader.innerHTML='<h2>'+title+'</h2>'+html
   reader.showModal()
  },
  sound,clone,clearPeek(){},busy,
  dragFromFocus:(...args)=>drag.fromFocus(...args),
  selectDes:(...args)=>input.chooseHand(...args),placement:(...args)=>input.previewPlay(...args)
 })
 const drag=installDrag(panel,{
  layer:panel,signal:life.signal,getState:()=>state,busy,
  canSelectHand:k=>!draft.finalPair&&puzzle.moves.some(o=>o.hand===k),
  selectDes:input.chooseHand,placement:input.previewPlay,swap:input.swapSpot,clearPeek(){}
 })
 function settleTeam(from){
  const to=field.getBoundingClientRect()
  if(!reduced.matches&&to.width)field.animate([
   {transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scale('+from.width/to.width+')'},
   {transform:'none'}],{duration:300,easing:'ease-out'})
 }
 async function grade(k){
  if(result||checking)return
  preview=puzzle.moves[k]
  if(!preview)return
  checking=true
  field.inert=cue.inert=bottom.inert=true
  const review=checkPractice(puzzle,preview)
  const previousBest=stats.best
  stats=recordMove(stats,review.perfect)
  result=review
  save()
  await fade([cue,bottom],true)
  if(!panel.open)return
  const played=field.getBoundingClientRect()
  cue.replaceChildren()
  bottom.replaceChildren()
  field.querySelectorAll('.poseTag').forEach(tag=>tag.remove())
  panel.classList.add('checking')
  settleTeam(played)
  const host=await offerReview(panel,puzzle,RULES,()=>review,{mount:coach,checkMs:1000,betterText:'Better move available!'})
  if(!host||!panel.open)return
  checking=false
  field.inert=cue.inert=bottom.inert=false
  const from=field.getBoundingClientRect()
  panel.classList.remove('checking')
  panel.classList.add('graded')
  sound?.play(review.perfect?'win':'score')
  draw()
  settleTeam(from)
  fade([bottom,cue],false)
  if(review.perfect){
   if(stats.best>previousBest)bar.querySelector('small').textContent='New best!'
   if(!reduced.matches){
    bar.querySelector('strong').animate([{scale:'.65'},{scale:'1.5',offset:.42},{scale:'1'}],{duration:440})
    const fire=bar.querySelector('.streakFire'),power=heat(),count=5+Math.round(12*power)
    fire.animate([{rotate:'-8deg'},{rotate:'10deg',scale:String(1.15+.32*power),offset:.34},
     {rotate:'-5deg',scale:'1.06',offset:.7},{rotate:'0deg',scale:'1'}],{duration:400+power*320})
    for(let i=0;i<count;i++){
     const spark=document.createElement('i')
     fire.append(spark)
     const t=i*Math.PI/(count-1),r=(17+power*20)*(i%2?.72:1)
     const fly=spark.animate([{opacity:0},{opacity:1,offset:.22},
      {opacity:0,translate:Math.round(r*Math.cos(t))+'px '+Math.round(-r*.75*Math.sin(t))+'px',scale:'.4'}],
      {duration:420+power*230,delay:i*12,easing:'ease-out'})
     fly.onfinish=()=>spark.remove()
    }
   }
  }
  find('[data-next]').focus({preventScroll:true})
  if(!review.perfect){
   const pending=version
   if(!reduced.matches)await new Promise(resolve=>setTimeout(resolve,650))
   if(panel.open&&pending===version&&!reader.open)compare(true)
  }
 }
 async function compare(best){
  if(panel.dataset.replaying)return
  const token=++version,active=()=>panel.open&&version===token
  const move=best?result.move:preview
  panel.dataset.replaying='true'
  field.inert=true
  for(const button of cue.children)button.setAttribute('aria-pressed',String((button.dataset.view==='best')===best))
  // Leave unchanged faces visible when rewinding to the starting position.
  const row=best?puzzle.row:move.row
  const changedSlots=row.flatMap((id,i)=>+field.children[i].querySelector('[data-face]').dataset.face===id?[]:[i])
  const fan=find('.replayHand')
  const changing=()=>[fan,...changedSlots.map(i=>field.children[i])]
  await fade(changing(),true)
  if(!active())return
  paint(row)
  fan.innerHTML=handCards(best?undefined:move.hand)
  const source=best&&move.hand!=null?fan.querySelector('[data-hand="'+move.hand+'"]').parentElement:null
  if(!best)mark(changed(move))
  await fade(changing(),false)
  if(!active())return
  if(best)await animateFinalMove({grid:field,row:puzzle.row,move,source,active,
   score:find('[data-view=best] b'),finish(){
    paint(move.row)
    if(source){
     const rest=[...fan.children].filter(el=>el!==source)
     const left=rest.map(el=>el.offsetLeft)
     source.remove()
     if(!reduced.matches)rest.forEach((el,i)=>el.animate([
      {transform:'translateX('+(left[i]-el.offsetLeft)+'px)'},{transform:'none'}
     ],{duration:230,easing:'ease-out'}))
    }
   }})
  if(!active())return
  field.inert=false
  delete panel.dataset.replaying
 }
 // One opacity track per element. A fresh deal never inherits the
 // in-turn instruction animation or a delayed replay from the last one.
 async function fade(elements,out){
  if(reduced.matches)return
  await Promise.allSettled(elements.map(el=>el.animate(
   [{opacity:out?getComputedStyle(el).opacity:0},{opacity:out?0:1}],
   {duration:out?150:240,easing:'ease-in-out'}).finished))
 }
 async function nextPuzzle(){
  checking=true
  ++version
  await fade([coach,field,cue,bottom,find('.replayHand')].filter(Boolean),true)
  if(!panel.open)return
  const oldTop=find('.practiceMat').getBoundingClientRect().top
  deal()
  checking=false
  const mat=find('.practiceMat')
  const distance=oldTop-mat.getBoundingClientRect().top
  if(!reduced.matches&&distance>0)mat.animate([
   {clipPath:'inset('+distance+'px 0 0 round 20px)'},{clipPath:'inset(0 round 20px)'}
  ],{duration:260,easing:'ease-out'})
  if(!reduced.matches)cue.animate([{opacity:0},{opacity:1}],{delay:distance>0?170:0,fill:'backwards',duration:240})
 }
 panel.onclick=e=>{
  e.stopPropagation()
  const b=e.target.closest('button')
  if(!b||b.closest('dialog')!==panel)return
  if(b.hasAttribute('data-exit')){panel.close();return}
  if(checking)return
  if(b.hasAttribute('data-next'))nextPuzzle()
  else if(b.dataset.view)compare(b.dataset.view==='best')
  else if(b.id==='undoMix')input.undo()
  else if(b.id==='lockMix'){if(!input.confirmLoss(b))grade(+b.dataset.action)}
  else if(b.dataset.index!=null){
   const i=+b.dataset.index
   const slot=b.closest('[data-slot]')
   if(slot?.hasAttribute('data-pick'))return input.previewPlay(+slot.dataset.pick)
   if(slot?.hasAttribute('data-mix'))return input.chooseTeam(i,b,e)
   if(i>=6&&!draft.finalPair)return e.detail?input.openHandCard(b):input.chooseHand(i-6)
   const c=getCard(+b.dataset.face)
   readCard(reader,b,c.name,dreamFace(c,c.stars,true))
  }
 }
 panel.onkeydown=e=>e.stopPropagation()
 panel.oncancel=e=>{
  if(!result&&find('#undoMix')){e.preventDefault();input.undo()}
 }
 panel.onclose=()=>{
  life.abort()
  if(reader.dataset.kind==='read'||reader.querySelector('.stackDecision'))reader.close()
  panel.remove()
 }
 panel.showModal()
 // The first deal should be seen after the tour, not run underneath it.
 teach({firstOnly:true,puzzles:true}).then(()=>{
  if(panel.open)deal(restorePuzzle(saved))
 })
}
