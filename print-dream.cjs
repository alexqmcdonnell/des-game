const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
  const p=await browser.newPage({viewport:{width:816,height:1056},deviceScaleFactor:3.125})
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>console.log(e.message))
  await p.goto((process.env.GAME_URL||'http://localhost:4173/')+'?game=lineup&ui=18')
  await p.click('.qsStart');await p.click('#rules')
  await p.evaluate(()=>{document.querySelector('.gallery .fullArt').closest('details').open=true})
  await p.emulateMedia({media:'print'})
  await p.addStyleTag({content:`
   @page{size:letter portrait;margin:0}
   html,body{display:block!important;margin:0!important;padding:0!important;width:8.5in!important;height:auto!important;overflow:visible!important;background:#fff!important}
   *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;animation:none!important;transition:none!important}
   .sheet{position:relative;width:8.5in;height:11in;break-after:page}
   .sheet:last-child{break-after:auto}
   .sheet .gallery{position:absolute;left:.5in;top:.25in;display:grid;grid-template-columns:repeat(3,2.5in);grid-auto-rows:3.5in;gap:0;width:7.5in;height:10.5in;margin:0;padding:0}
   .sheet .gallery .playing{width:2.5in;height:3.5in;box-shadow:none;transform:none!important}
   .sheet .fullArt{box-shadow:none}
   .sheet .marks{position:absolute;inset:0;pointer-events:none;width:100%;height:100%}
   .helper{box-sizing:border-box;width:240px;height:336px;overflow:hidden;background:#e3f2ed;color:#122b35;border:6px solid #0d4f49;border-radius:12px;padding:13px;font:14px/1.21 system-ui,sans-serif;text-align:left}
   .helper h2{color:#0d4f49;margin:3px 0 10px;font:30px/1 comic}
   .helper p{font:inherit;color:inherit;margin:7px 0}
   .helper small{font:700 11px/1.4 system-ui,sans-serif;letter-spacing:1.5px;color:#27675e}
   .helper .sample{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}
   .helper .sample span{border-radius:4px;background:white;text-align:center;font:17px/1.4 bar,sans-serif;padding:4px 0}
   .helper .sample span:nth-child(2){background:#0d4f49;color:white}
   .helper strong{display:block;text-align:center;background:white;color:#0d4f49;font:18px/1.6 bar,sans-serif;border-radius:6px}
  `})
  const info=await p.evaluate(async()=>{
   document.title='Des Dream Team • 16 cards • US Letter'
   const cards=[...document.querySelectorAll('.gallery .fullArt')].map(c=>c.closest('button').cloneNode(true))
   document.body.replaceChildren()
   for(let k=0;k<2;k++){
    const sheet=document.createElement('div')
    sheet.className='sheet'
    const marks=[]
    for(const x of [48,288,528,768])for(const y of [24,360,696,1032]){
      marks.push('M'+(x-5)+' '+y+'h10 M'+x+' '+(y-5)+'v10')
    }
    sheet.innerHTML='<div class="gallery"></div><svg class="marks" viewBox="0 0 816 1056"><path d="'+marks.join(' ')+'" stroke="#5e6770" fill="none" stroke-width=".55"/></svg>'
    const grid=sheet.firstElementChild
    grid.append(...cards.slice(k*9,k*9+9))
    if(k)grid.insertAdjacentHTML('beforeend',`
     <div class="helper"><small>KEEP OUT OF DECK</small><h2>Count your stars</h2>
      <p>Score in any order. Neighbors share an edge.</p>
      <p><b>1 · Start</b> with this Des’s stars. Read printed stars only.</p>
      <p><b>2 · Add</b> his bonus for each matching neighbor.</p>
      <p><b>3 · Double</b> his subtotal once if Ref or Cruise applies.</p>
      <strong>Team + 2 per Audit tick</strong></div>
     <div class="helper"><small>SCORING EXAMPLE</small><h2>Jockey Des</h2>
      <div class="sample"><span>Ref</span><span>Jockey</span><span>Curling</span><span>Pancake</span><span>Cruise</span><span>Hiker</span></div>
      <p>Start at 2. Add 1 per neighbor. Jockey has three.</p>
      <p>Ref and Cruise both apply. Double Jockey once.</p>
      <strong>(2 + 3) × 2 = 10</strong>
      <p>Cruise still scores 2.</p></div>`)
    document.body.append(sheet)
   }
   await Promise.all([...document.images].map(img=>img.decode()))
   await document.fonts.ready
   for(const h of document.querySelectorAll(".helper"))if(h.scrollHeight>h.clientHeight||h.scrollWidth>h.clientWidth)throw Error("Helper overflow "+h.scrollHeight)
   return cards.map((c,i)=>{
    const {x,y,width,height}=c.querySelector('.fullArt').getBoundingClientRect()
    const img=c.querySelector('img')
    const rect=sel=>c.querySelector(sel).getBoundingClientRect()
    if(rect('.topline span').right>rect('.topline b').left-2 ||
       rect('.ability span').bottom>rect('.ability').bottom ||
       rect('.ability span').top<rect('.ability b').bottom-1 ||
       c.querySelector('.ability').scrollWidth>c.querySelector('.ability').clientWidth)
     throw Error('Card text overflow on '+i)
    return [i,x,y,width,height,img.naturalWidth,img.naturalHeight,c.querySelector('.topline span').innerText,c.querySelector('.ability').scrollWidth-c.querySelector('.ability').clientWidth]
   })
  })
  assert.equal(info.length,16)
  for(const [i,x,y,w,h] of info)assert.deepEqual([x,y,w,h],[48+i%3*240,24+Math.floor(i/3)*336+Math.floor(i/9)*48,240,336])
  console.log(info.map(a=>a.join(' ')).join('\n'))
  await p.pdf({path:process.argv[2]||'design/lineup/cards.pdf',preferCSSPageSize:true,format:'Letter',scale:1,printBackground:true,displayHeaderFooter:false})
 }finally{await browser.close()}
})()
