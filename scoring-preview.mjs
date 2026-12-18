// Score tiles use the same full, readable face as a card in the hand.
// Keep the preview inside its modal so the native dialog layer can't hide it.
import {dreamFace} from './dream-face.mjs?v=83'
import {positionPreview} from './hover-position.mjs'

export function scoringPreview(dialog,selector,cardFor){
 let source,peek,hold,swallow=false
 function hideFace(){
  peek?.remove()
  source=peek=null
 }
 function clear(){
  clearTimeout(hold?.timer)
  hold=null
  hideFace()
 }
 function show(el){
  if(el===source)return
  const card=el&&cardFor(el)
  hideFace()
  if(!card||!dialog.open)return
  source=el
  peek=document.createElement('div')
  peek.className='zoom preview scoringPeek'
  peek.setAttribute('aria-hidden','true')
  peek.innerHTML=dreamFace(card,card.stars,true)
  // Paint the decoded thumbnail while the larger portrait loads.
  const thumb=el.querySelector('img')
  if(thumb?.naturalWidth&&!window.artURL)peek.querySelector('.portrait').style.backgroundImage='url("'+thumb.currentSrc+'")'
  dialog.append(peek)
  positionPreview(peek,el,dialog)
 }
 dialog.addEventListener('pointermove',e=>{
  if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>=8)clear()
  if(!e.buttons&&e.pointerType==='mouse')show(e.target.closest(selector))
 })
 dialog.addEventListener('pointerdown',e=>{
  clear()
  swallow=false
  const el=e.target.closest(selector)
  if(!el||e.pointerType!=='touch'||!e.isPrimary||!cardFor(el))return
  hold={x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   show(el)
   swallow=true
  },400)}
 })
 dialog.addEventListener('click',e=>{
  if(!swallow||!e.detail)return
  swallow=false
  e.preventDefault()
  e.stopImmediatePropagation()
 },true)
 dialog.addEventListener('contextmenu',e=>{if(e.target.closest(selector))e.preventDefault()})
 dialog.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))show(e.target.closest(selector))})
 for(const event of ['focusout','pointerleave','pointerup','pointercancel','scroll','close'])dialog.addEventListener(event,clear)
 return clear
}
