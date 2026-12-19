// Follow a keyboard player's choices across board replacements. Pointer and
// touch players retain normal browser focus and scroll behaviour.
export function setupNavigation(root) {
 let keyboard=false,frame
 window.addEventListener('pointerdown',()=>{keyboard=false},true)
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.repeat)return
  keyboard=true
  if(!root.contains(e.target)||!e.key.startsWith('Arrow'))return
  const hand=e.target.closest('.hand [data-hand]')
  const cell=e.target.closest('[data-slot]')
  if(!hand&&!cell)return
  const shift={ArrowLeft:-1,ArrowRight:1,ArrowDown:3,ArrowUp:-3}[e.key]
  if(!shift)return
  const list=Array.from((hand||cell).parentNode.children)
  const start=list.indexOf(hand||cell)
  const next=start+shift
  if(hand&&Math.abs(shift)>1)return
  if(cell&&Math.abs(shift)===1&&Math.floor(next/3)!==Math.floor(start/3))return
  const target=hand?list[next]:list[next]?.querySelector('button:not([tabindex="-1"])')
  if(!target||target.disabled)return
  e.preventDefault()
  target.focus()
 },true)

 return function focusChoice({question,phase,winners},previousId){
  cancelAnimationFrame(frame)
  if(!keyboard)return
  frame=requestAnimationFrame(()=>{
   if(!keyboard||document.querySelector('dialog[open],.spotlight'))return
   if(document.activeElement!==document.body&&document.activeElement!==root)return
   const type=question?.type
   const selectors=[]
   if(previousId==='scoring'||previousId==='speed')selectors.push('#'+previousId)
   if(winners.length)selectors.push('#replayCount')
   if(!question)selectors.push('#step')
   if(type==='inspect')selectors.push('[data-inspect] button')
   if(type==='target')selectors.push('[data-focus-rival]','.cardTarget [data-pick] button')
   if(type==='rival')selectors.push('.seat button[data-choose-rival]')
   if(type==='guess')selectors.push('#guessForm input')
   if(['place','block','recoverTo','target','finalSwap','remix'].includes(type)){
    selectors.push('[data-pick] button','[data-mix] button')
   }
   if(['play','tradeOut','offer','trim','gift'].includes(type))selectors.push('.hand .selectable')
   if(question)selectors.push('#lockMix','.options button:not(:disabled)','#passTurn')
   for(const s of selectors){
    const node=root.querySelector(s)
    if(!node||!node.offsetWidth)continue
    node.focus({preventScroll:true})
    node.scrollIntoView({block:'nearest',inline:'nearest'})
    break
   }
  })
 }
}
