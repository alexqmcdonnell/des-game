// From repo root with the gallery served on localhost:4175, run node packaging/tuck.cjs
const { chromium } = require('playwright')
const fs = require('node:fs')
const out = process.argv[2] || require('node:path').resolve(__dirname,'../../Dream-Team-Boxes.pdf')
const css = `
@page{size:letter;margin:0}
*{box-sizing:border-box}
html,body{margin:0;background:white;color:#10243c;font:11pt/1.23 Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
article{width:215.9mm;height:279.2mm;overflow:hidden;position:relative;break-after:page}
article:last-child{break-after:auto}
article>div,article>svg{position:absolute}
h1,h2,p{margin:0}
.heading{left:12mm;right:12mm;top:10mm;border-top:1.2mm solid var(--accent);padding-top:3mm;display:flex;justify-content:space-between;align-items:center}
.eyebrow{font:bold 9pt Arial;letter-spacing:1.4pt}
h1{font:25pt/1.16 bar,sans-serif}
.measure{text-align:center;font-size:10pt}
.measure div{width:50mm;height:3mm;margin:1mm auto;border:solid #10243c;border-width:0 .25mm .25mm}
.how{left:12mm;top:38mm;width:121mm}
.how p,.finish p{margin-bottom:2.5mm}
.legend{display:flex;gap:8mm;align-items:center;margin-top:4mm;font-weight:bold}
.legend span:before{display:inline-block;width:12mm;vertical-align:middle;margin-right:2mm;content:"";border-top:.28mm solid}
.legend span+span:before{border-top-style:dashed}
.finish{left:12mm;top:235mm;width:192mm;border-top:.45mm solid #10243c;padding-top:2mm}
.finish h2{font:16pt bar;margin-bottom:1.5mm}
.art svg{display:block;width:100%;height:100%}
.rear{top:101mm;left:51mm;width:58mm;font-size:9.5pt;line-height:1.19}
.rear .intro{display:flex;gap:3mm;align-items:center;border-bottom:.5mm solid var(--accent);padding-bottom:2mm}
.rear .art{flex:none;width:17mm;height:23.8mm}
.rear h2{font:16pt/1.03 bar;margin-bottom:1.5mm}
.rear p{margin-top:2.3mm}
.rear .intro b{font-size:8pt;letter-spacing:.3pt}
.die{left:0;top:0;width:215.9mm;height:279.4mm}
`
// Template in millimetres. Main strip runs from x=21 to 205, y=94 to 186.
// Both lids hinge on the cover. Each 17 mm tongue slides behind the notched rear.
function sheet({front,spine,back,color,name},i) {
 const art=(svg,x,w)=>`<div class="art ${svg===spine?'spine':'front'}" style="top:94mm;left:${x}mm;width:${w}mm;height:92mm">${svg}</div>`
 const ends=[false,true].map(bottom=>{
  const transform=bottom?'translate(0 280) scale(1 -1)':''
  const ear=x=>`M${x} 94l1.8 -18 3 -3h16.4l3 3 1.8 18`
  const lid='M139 94V68h1.5V56q0 -5 5 -5h53q5 0 5 5v12H205V94'
  const cut=ear(21)+'M47 94H71Q80 104 89 94H113'+ear(113)+lid
  const fold='M21 94H47 M113 94H205 M140.5 68H203.5'
  return `<g transform="${transform}">
   <path d="${ear(21)+ear(113)+lid}" fill="${color}"/>
   <g fill="white" text-anchor="middle" font-family="bar" transform="${bottom?'translate(0 162) scale(1 -1)':''}">
     <text x="172" y="81" font-size="5.6">DES DREAM TEAM</text>
     <text x="172" y="86.5" font-size="3.1" letter-spacing=".35">4 PLAYERS   •   72 CARDS</text>
   </g>
   ${lines(cut,fold)}
  </g>`
 }).join('')
 function lines(cut,fold) {
  return `<g fill="none" stroke-linejoin="round">
   <path d="${cut}" stroke="white" stroke-width=".54"/>
   <path d="${cut}" stroke="#10243c" stroke-width=".22"/>
   <path d="${fold}" stroke="white" stroke-width=".35"/>
   <path d="${fold}" stroke="#10243c" stroke-width=".22" stroke-dasharray="1.2 1"/>
  </g>`
 }
 return `<article style="--accent:${color}">
  <div class="heading"><div><div class="eyebrow">DES DREAM TEAM &nbsp; / &nbsp; BOX 0${i} OF 06</div>
   <h1>${name}</h1></div>
   <div class="measure">Check for 50 mm<div></div></div>
  </div>
  <div class="how">
   <p><b>Print this page only</b> at actual size (100%) on US Letter cardstock. Turn off “Fit to page.” Measure the line above before cutting.</p>
   <p>Fits 72 unsleeved poker cards. The finished box measures approximately 66 × 92 × 26 mm.</p>
   <div class="legend"><span>Cut</span><span>Score &amp; fold</span></div>
  </div>
  ${art(spine,21,26)}${art(spine,113,26)}${art(front,139,66)}
  <div class="rear">
   <div class="intro"><div class="art">${back}</div><div><h2>Build a team.<br>Win on stars.</h2><b>4 players · 72 cards</b></div></div>
   <p><b>Start with 3 cards.</b> Build two rows of three Deses.</p>
   <p><b>On your turn,</b> fill a gap and use your Des’s power. If full, replace a Des or pass. Always draw 1.</p>
   <p><b>All teams full after a turn?</b> Score each Des. Add bonuses before doubling, at most once. Neighbors share an edge.</p>
   <p>Add all six scores. <b>Highest score wins!</b></p>
  </div>
  <svg class="die" viewBox="0 0 215.9 279.4" xmlns="http://www.w3.org/2000/svg">
   <path d="M21 94L11 99V181L21 186" fill="#e4ebef"/>
   <text transform="translate(17.4 140) rotate(-90)" font-family="bar" font-size="3.6" letter-spacing=".5" text-anchor="middle" fill="#10243c">GLUE THIS SIDE</text>
   ${ends}
   ${lines('M21 94L11 99V181L21 186 M205 94V186','M21 94V186 M47 94V186 M113 94V186 M139 94V186')}
  </svg>
  <div class="finish"><h2>Assemble the box</h2>
   <p><b>1.</b> Score the dashed lines with a ruler and a blunt tool. Cut the solid outline, including both thumb notches. Keep all tabs attached. Crease each fold with the print facing out.</p>
   <p><b>2.</b> Glue the shaded tab inside the cover’s free edge. Let it dry. At the bottom, fold the small flaps in first, then tuck the long lid behind the back panel. Load the deck and close the top the same way.</p>
  </div>
 </article>`
}
async function build(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox']})
 try{
  const page=await browser.newPage()
  await page.goto('http://localhost:4175/cards.html',{waitUntil:'networkidle'})
  const options=await page.evaluate(async()=>Promise.all([1,2,3,4,5,6].map(async id=>(await import('./packaging/'+id+'.mjs')).option())))
  const fonts=await page.evaluate(()=>[...document.querySelectorAll('link[rel=stylesheet]')].map(x=>x.outerHTML).join(''))
  await page.setContent(`<!doctype html><meta charset="utf-8"><title>Des Dream Team · Six printable boxes</title>${fonts}<style>${css}</style><body>${options.map((o,i)=>sheet(o,i+1)).join('')}</body>`,{waitUntil:'networkidle'})
  await page.emulateMedia({media:'print'})
  await page.evaluate(async()=>{
   for(const svg of document.querySelectorAll('.spine > svg'))svg.setAttribute("preserveAspectRatio","none")
   await Promise.all([...document.querySelectorAll('image')].map(el=>el.decode()))
   await document.fonts.ready
   for(const el of document.querySelectorAll('.rear,.how,.finish')){
    const mm=el.getBoundingClientRect().height*25.4/96
    const limit={rear:80,how:49,finish:36}[el.className]
    if(mm>limit) throw new Error(el.className+' exceeds '+limit+' mm at '+mm)
   }
  })
  await page.pdf({path:out,format:'Letter',preferCSSPageSize:true,printBackground:true})
  console.log(out,fs.statSync(out).size,'bytes')
 }finally{await browser.close()}
}
build().catch(err=>{console.error(err);process.exitCode=1})
