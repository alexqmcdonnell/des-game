const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
  const p=await browser.newPage({viewport:{width:816,height:1056},deviceScaleFactor:3.125})
  p.setDefaultTimeout(6000)
  p.on('pageerror',e=>console.log(e.message))
  await p.goto((process.env.GAME_URL||'http://localhost:4173/')+'?game=lineup&ui=16')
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
   .note{margin:28px 14px;padding:16px 12px;align-self:center;color:#102236;font:14px/1.45 system-ui,sans-serif}
   .note b{display:block;color:#08695e;font:30px/1.1 comic;margin-bottom:12px}
   .note strong{font-size:11px;text-transform:uppercase;letter-spacing:1.75px;color:#546967}
  `})
  const info=await p.evaluate(async()=>{
   document.title='Des Dream Team • 17 cards • US Letter'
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
    if(k)grid.insertAdjacentHTML('beforeend','<div class="note"><strong>Print reference</strong><b>Des Dream Team</b>17 unique Deses<br>2½ × 3½ inches each<p>Print on US Letter at actual size (100%). Cut through the centers of the crosses.</p>For an 85-card deck, print five copies of both sheets.</div>')
    document.body.append(sheet)
   }
   await Promise.all([...document.images].map(img=>img.decode()))
   await document.fonts.ready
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
  assert.equal(info.length,17)
  for(const [i,x,y,w,h] of info)assert.deepEqual([x,y,w,h],[48+i%3*240,24+Math.floor(i/3)*336+Math.floor(i/9)*48,240,336])
  console.log(info.map(a=>a.join(' ')).join('\n'))
  await p.pdf({path:process.argv[2]||'design/lineup/cards.pdf',preferCSSPageSize:true,format:'Letter',scale:1,printBackground:true,displayHeaderFooter:false})
 }finally{await browser.close()}
})()
