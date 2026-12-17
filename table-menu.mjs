// Keep the controls mounted across moves, including while a guest reconnects.
export function tableMenu(nav,online){
 const menu=document.createElement('div')
 menu.id='tableSettings'
 menu.hidden=true
 menu.setAttribute('aria-label','Game settings')
 menu.setAttribute('role','group')
 const button=document.createElement('button')
 button.id='tableMenu'
 button.setAttribute('aria-expanded','false')
 button.setAttribute('aria-controls',menu.id)
 button.setAttribute('aria-label','Game menu')
 button.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>'
 const reset=nav.querySelector('#reset')
 const view=document.createElement('div')
 view.className='viewSettings'
 view.innerHTML='<label>Scores <select aria-label="When to show scores" id="scoring"><option value="end">At end</option><option value="live">Live</option></select></label>'+
 (online?'':'<label>Pace <select aria-label="Pace" id="speed"><option>Normal</option><option>Learn</option><option>Fast</option><option>Step</option></select></label>')
 menu.append(...[...nav.children].filter(el=>el!==reset),view)
 nav.append(button,menu)
 const set=open=>{
  menu.hidden=!open
  button.setAttribute('aria-expanded',String(open))
 }
 button.onclick=()=>set(menu.hidden)
 menu.addEventListener('click',e=>{
  if(e.target.closest('button:not(#sound),a')){set(false);button.focus()}
 })
 document.addEventListener('pointerdown',e=>{
  if(!menu.hidden&&!menu.contains(e.target)&&!button.contains(e.target))set(false)
 },true)
 document.addEventListener('keydown',e=>{
  if(menu.hidden)return
  if(e.key==='Escape'){e.stopPropagation();set(false);button.focus()}
  else if(e.key!=='Tab'&&e.target.closest('#tableSettings'))e.stopPropagation()
 },true)
 nav.addEventListener('focusout',e=>{
  if(e.relatedTarget&&!nav.contains(e.relatedTarget))set(false)
 })
 const round=document.createElement('div')
 round.className='roundInfo'
 nav.before(round)
 return round
}
