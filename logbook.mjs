// The feed already arrives newest first. Measure the actual cards, dialogue
// and Audit slips instead of guessing how many entries fit on a phone.
export function showHistory({log,logLine,open,modal}){
 const content=log.length?log.map(logLine):['<p>No plays yet.</p>']
 open('Play log',`
  <div class="logWindow" role="region" aria-label="Plays, newest first"></div>
  <div class="logNav">
   <button type="button" class="logNewer"><span aria-hidden="true">←</span> Newer</button>
   <output aria-live="polite"></output>
   <button type="button" class="logOlder">Older <span aria-hidden="true">→</span></button>
  </div>`,'history')
 const find=s=>modal.querySelector(s)
 const windowEl=find('.logWindow'),nav=find('.logNav')
 const back=find('.logNewer'),next=find('.logOlder'),label=find('.logNav output')
 const entries=content.map((html,index)=>{
  const entry=document.createElement('div')
  entry.className='logItem'
  entry.dataset.entry=index
  entry.innerHTML=html
  return entry
 })
 let page=0,pages=[]
 function go(index){
  const target=Math.max(0,Math.min(index,pages.length-1))
  const focused=document.activeElement
  pages[page].inert=true
  page=target
  pages[page].inert=false
  nav.hidden=pages.length===1
  label.textContent=(page+1)+' / '+pages.length
  back.disabled=page===0
  next.disabled=page===pages.length-1
  if(focused===back&&back.disabled)next.focus({preventScroll:true})
  if(focused===next&&next.disabled)back.focus({preventScroll:true})
 }
 function paginate(){
  if(!windowEl.isConnected||!modal.open)return
  const anchor=pages[page]?.firstElementChild.dataset.entry
  windowEl.replaceChildren(...entries)
  // Read all normal heights in one pass before changing the layout.
  const cap=Math.floor(parseFloat(getComputedStyle(windowEl).maxHeight))
  const heights=entries.map(entry=>entry.getBoundingClientRect().height)
  const sheets=[]
  let used=0
  function add(entry,height){
   if(!sheets.length||used+height>cap){
    const sheet=document.createElement('div')
    sheet.className='logPage'
    sheet.inert=true
    sheets.push(sheet)
    used=0
   }
   sheets.at(-1).append(entry)
   used+=height
  }
  entries.forEach((entry,k)=>{
   if(heights[k]<=cap||!entry.querySelector('.feedText'))return add(entry,heights[k])
   // A very long quote at large text sizes can need its own continuation.
   // Keep the original intact for rotation and repeat the speaker each time.
   const copy=entry.cloneNode(true)
   entry.replaceWith(copy)
   const text=copy.querySelector('.feedText')
   let left=Array.from(text.textContent)
   while(left.length){
    let low=1,high=left.length
    while(low<high){
     const n=Math.ceil((low+high)/2)
     text.textContent=left.slice(0,n).join('')
     if(copy.getBoundingClientRect().height<=cap)low=n
     else high=n-1
    }
    if(low<left.length){
     const space=left.lastIndexOf(' ',low-1)
     if(space>low/2)low=space+1
    }
    text.textContent=left.splice(0,low).join('')
    add(copy.cloneNode(true),copy.getBoundingClientRect().height)
   }
   copy.remove()
  })
  pages=sheets
  windowEl.replaceChildren(...pages)
  page=0
  go(anchor==null?0:pages.findIndex(sheet=>sheet.querySelector('[data-entry="'+anchor+'"]')))
 }
 back.onclick=()=>go(page-1)
 next.onclick=()=>go(page+1)
 const events=new AbortController(),options={signal:events.signal}
 modal.addEventListener('keydown',e=>{
  if(!windowEl.isConnected||e.altKey||e.ctrlKey||e.metaKey)return
  const keys={ArrowLeft:page-1,ArrowRight:page+1,Home:0,End:pages.length-1}
  if(!Object.hasOwn(keys,e.key))return
  e.preventDefault()
  go(keys[e.key])
 },options)
 let touch
 windowEl.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null}
 windowEl.ontouchend=e=>{
  if(!touch)return
  const dx=e.changedTouches[0].clientX-touch.clientX
  if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-touch.clientY))go(page+(dx<0?1:-1))
  touch=null
 }
 window.addEventListener('resize',paginate,options)
 modal.addEventListener('close',()=>events.abort(),{once:true})
 paginate()
 if(document.fonts?.status==='loading')document.fonts.ready.then(paginate)
}
