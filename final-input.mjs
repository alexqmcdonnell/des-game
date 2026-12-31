import {readCard} from './longpress.mjs'
import {lawnLoss,swapHint,teamOrigins,slideTeam,previewFinalPlay} from './final.mjs'
import {dreamFace} from './dream-face.mjs'

import {YOGA,STILL,stillId} from './lineup.mjs'

export function yogaIndicator(card,question,draft){
 if(card?.id!==YOGA||question?.type!=='finalSwap'||draft.finalPair||
    draft.swapFrom!=null||draft.finalHand!=null||!question.options[0].row.includes(stillId))return ''
 return '<span class="poseTag">+'+STILL+'★ if no change</span>'
}

// Match and Practice own separate drafts. Both use the same readers, destination
// picks, previews, swaps and commit gate. Only the destination of submit differs.
export function finalInput({root,modal,draft,getState,render,refreshRemix,submit,open,sound,
 clearPeek,busy,dragFromFocus,clone,handOptions,openingHint,selectDes,placement}){
 const $=s=>root.querySelector(s)
 const me=0
 const cardHTML=(c,hint)=>dreamFace(c,c.stars,true,hint)
 function losesGrowth(slot){
  const c=draft.mix?.[slot]
  const anchored=getState().rules>=6&&c?.growth||getState().rules>=14&&c?.meal
  return anchored&&(draft.finalPair?.includes(slot)||getState().players[0].slots[slot]?.id!==c.id)
 }
 function updateSwapHint(hint){
  const lost=draft.mix.filter((c,s)=>losesGrowth(s))
  if(!lost.length&&draft.swapFrom!=null&&draft.mix[draft.swapFrom])lost.push(draft.mix[draft.swapFrom])
  const lawn=getState().rules>=6?lost.reduce((n,c)=>n+(c.growth||0),0):0
  const dining=getState().rules>=14?lost.reduce((n,c)=>n+(c.mealBonus||0),0):0
  const warning=lawn&&dining?'Dining −'+dining+'★ · Lawn Care −'+lawn+'★':
   dining?'Dining loses '+dining+'★ if it moves.':lawnLoss(lawn)
  swapHint($('.personal .cue')||$('.swapActions').parentElement,hint,warning)
 }
 function openHandCard(b,reuse=false){
  const k=+b.dataset.hand,c=getState().hand[k],request=getState().question
  const final=request.type==='finalSwap'
  const options=final?request.options.filter(o=>o.hand===k):
   handOptions(c,k,request)
  const hint=final?'':openingHint(c)
  readCard(modal,b,c.name,cardHTML(c,hint),{
   switchCard:next=>openHandCard(next,true),
   slots:draft.swapFrom==null?[...new Set(options.map(o=>o.slot))]:[],
   play:(slot,rect)=>{
    if(request!==getState().question)return
    selectDes(k)
    if(slot==null)return
    const p=getState().question
    if(p?.type!==(final?'finalSwap':'place'))return
    const pick=p.options.findIndex(o=>o.slot===slot&&(!final||o.hand===k))
    if(pick>=0)placement(pick,rect?{getBoundingClientRect:()=>rect,matches:()=>false}:null)
   },
   drag:(event,rect)=>request===getState().question&&dragFromFocus(event,b,rect)
  },reuse)
 }
 function swapCommand(){
  if(draft.finalPair)return 'Swap these cards?'
  if(draft.finalHand!=null)return 'Place '+getState().hand[draft.finalHand].name
  if(draft.swapFrom!=null)return draft.mix[draft.swapFrom]?'Swap with '+draft.mix[draft.swapFrom].name:'Choose a teammate'
  return getState().question.optimize?draft.mix?'Swap two teammates':getState().question.title:'Final Optimization'
 }
 function swapControls(p){
  if(!p?.optimize&&p?.type!=='finalSwap')return ''
  if(p.optimize&&!draft.mix){
   const pass=p.options.findIndex(o=>o.pass)
   return '<div class="swapActions"><button id="passTurn" data-action="'+pass+'">'+(p.extra?'Keep':'Pass')+'</button><button class="ui-secondary" id="startSwap">Swap</button></div>'
  }
  const k=draft.finalPair?p.options.findIndex(o=>o.a===draft.finalPair[0]&&o.b===draft.finalPair[1]):0
  const undo=(p.optimize&&!p.swapOnly)||draft.finalPair||draft.swapFrom!=null||draft.finalHand!=null?'<button id="undoMix">'+(draft.finalPair?'Undo':'Cancel')+'</button>':''
  const confirm=(!p.optimize||p.swapOnly||draft.finalPair)&&draft.swapFrom==null&&draft.finalHand==null?'<button id="lockMix" data-action="'+k+'">'+(draft.finalPair?'Confirm swap':'Keep my team')+'</button>':''
  return '<div class="swapActions">'+undo+confirm+'</div>'
 }
 function swapSpot(s,startOnly=false,release){
  if(getState().rules<46&&(draft.mix||getState().players[0].slots)[s]?.id===23&&!(getState().question?.type==='finalSwap'&&getState().rules>=45)||getState().question?.swapOnly&&!getState().players[0].slots[s]){release?.();return}
  if(getState().question?.optimize&&!draft.mix){
   draft.mix=clone(getState().players[0].slots)
   for(const label of root.querySelectorAll('.mowTag'))label.hidden=true
  }
  if(!draft.mix||draft.finalPair)return
  const prior=draft.swapFrom,before=draft.mix.slice(),start=teamOrigins(root,me,draft.mix,prior)
  release?.()
  for(const el of root.querySelectorAll('.formation.yours .playing')){
   for(const animation of el.getAnimations())if(['team-shift','team-settle'].includes(animation.id))animation.cancel()
  }
  if(startOnly||draft.swapFrom==null)draft.swapFrom=s
  else{
   if(getState().question.type!=='remix'&&s!==prior)draft.finalPair=[Math.min(s,prior),Math.max(s,prior)]
   ;[draft.mix[s],draft.mix[prior]]=[draft.mix[prior],draft.mix[s]]
   draft.swapFrom=null
  }
  const changed=!startOnly&&prior!=null&&s!==prior
  const pair=changed?[s,prior]:null
  refreshRemix(before,pair)
  if(changed)slideTeam(root,start,draft.mix,getState().pace,pair)
  if(changed)sound?.play('pass')
 }
 function chooseHand(k,dragging=false){
   draft.finalHand=k
   sound?.play('pickup')
   if(dragging)draft.swapFrom=null
   if(draft.swapFrom!=null){
    const slot=draft.swapFrom
    draft.swapFrom=null
    render()
    const pick=getState().question.options.findIndex(o=>o.hand===k&&o.slot===slot)
    if(pick>=0)placement(pick)
   }else render()
   return
 }
 function previewPlay(k,origin){
  const p=getState().question
   if(!Number.isInteger(p.options[k]?.hand))return
   previewFinalPlay(root,p.options[k],k,origin,getState().rules)
   sound?.play('pickup')
   return
 }
 function undo(){
  const v=getState(),my=v.players[0],p=v.question
   const start=teamOrigins(root,me,draft.mix),pair=draft.finalPair
   draft.mix=p.optimize?null:clone(my.slots);draft.swapFrom=null;draft.finalHand=null;draft.finalPair=null
   render()
   if(slideTeam(root,start,draft.mix||my.slots,v.pace,pair).length)sound?.play('pass')
 }
 function chooseTeam(s,b,e){
   const request=getState().question
   if(e.detail&&request?.type==='finalSwap'&&draft.swapFrom==null&&draft.mix[s]){
    if(busy())return
    clearPeek()
    readCard(modal,b,draft.mix[s].name,cardHTML(draft.mix[s]),{
     confirm:'Swap',
     play(){if(request===getState().question)swapSpot(s)}
    })
    return
   }
   swapSpot(s)
   if(e.detail===0)(draft.finalPair?$('#lockMix'):$('[data-mix="'+s+'"] button'))?.focus({preventScroll:true})
   return
 }
 function confirmLoss(b){
  if(b.id==='lockMix'&&draft.mix&&draft.finalHand==null&&draft.mix.some((_,s)=>losesGrowth(s))){
   const question=getState().question,index=+b.dataset.action
   const lost=draft.mix.filter((_,s)=>losesGrowth(s))
   const details=lost.map(c=>c.growth?'Lawn Care loses its stack (−'+c.growth+'★).':
    'Dining loses its stack (−'+c.mealBonus+'★).')
   open('Move and lose the stack?', '<p>'+details.join(' ')+'</p>'+
    '<div class="stackDecision"><button class="ui-secondary">Cancel</button><button class="ui-danger">Move anyway</button></div>')
   modal.querySelector('.stackDecision button').onclick=()=>modal.close()
   modal.querySelector('.stackDecision .ui-danger').onclick=()=>{
    modal.close()
    if(getState().question===question&&b.isConnected)submit(index)
   }
   return true
  }
 }
 return {losesGrowth,updateSwapHint,swapSpot,swapControls,swapCommand,openHandCard,chooseHand,chooseTeam,previewPlay,undo,confirmLoss}
}
