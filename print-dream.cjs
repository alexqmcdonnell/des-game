// Run node print-dream.cjs [filename] against the same server as the card gallery.
// Nine centered Letter sheets match the cut lines in packaging/backs.cjs.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {execFileSync}=require('node:child_process')

function capture(cards) {
 // Reuse the validated 300 ppi gallery export, so a changed power or portrait
 // cannot diverge between the standalone PNGs and the full deck.
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'des-proof-'))
 try {
  const url=new URL('/cards.html',process.env.GAME_URL||'http://localhost:4173/')
  execFileSync(process.execPath,[path.join(__dirname,'export-cards.cjs'),'--png-only','--dir',tmp,'--url',url.href],{stdio:'inherit'})
  return cards.map(c=>'data:image/png;base64,'+fs.readFileSync(path.join(tmp,'Cards',c.name+'.png'),'base64'))
 }finally{fs.rmSync(tmp,{recursive:true,force:true})}
}

async function sheets({faces,deck}) {
 const marks=[]
 for(const x of [48,288,528,768])for(const y of [24,360,696,1032]){
  marks.push('M'+(x-5)+' '+y+'h10 M'+x+' '+(y-5)+'v10')
 }
 for(let k=0;k<deck.length;k+=9){
  const sheet=document.createElement('div')
  sheet.className='sheet'
  sheet.innerHTML='<div class="gallery"></div><svg class="marks" viewBox="0 0 816 1056"><path d="'+marks.join(' ')+'" stroke="#5e6770" fill="none" stroke-width=".55"/></svg>'
  const grid=sheet.firstElementChild
  for(const id of deck.slice(k,k+9)){
   const img=new Image()
   img.src=faces[id]
   grid.append(img)
  }
  if(grid.childElementCount===8)grid.insertAdjacentHTML('beforeend',`
   <div class="helper"><small>KEEP OUT OF DECK</small><h2>Count your stars</h2>
    <p>Neighbors share an edge. Score each Des in any order.</p>
    <p><b>1.</b> Start with printed stars.</p>
    <p><b>2.</b> Add this Des’s bonuses. Check only the stars printed on neighbors.</p>
    <p><b>3.</b> Double the subtotal once if Ref or Cruise applies.</p>
    <strong>Highest team total wins!</strong></div>`)
  document.body.append(sheet)
 }
 await Promise.all([...document.images].map(img=>img.decode()))
 await document.fonts.ready
 const help=document.querySelector('.helper')
 if(help.scrollHeight>help.clientHeight||help.scrollWidth>help.clientWidth)throw Error('Helper overflow')
 return [...document.images].map(img=>{
  const {x,y,width,height}=img.getBoundingClientRect()
  return [x,y,width,height,img.naturalWidth,img.naturalHeight]
 })
}

async function main(){
 const {cards}=await import('./lineup-cards.mjs')
 assert.equal(cards.length,16)
 const deck=cards.flatMap(c=>{
  assert.ok(Number.isInteger(c.count)&&c.count>0,c.name)
  return Array(c.count).fill(c.id)
 })
 assert.equal(deck.length,80)
 const faces=capture(cards)
 const executablePath=process.env.CHROMIUM_PATH ||
   (!fs.existsSync(chromium.executablePath())&&fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
 const browser=await chromium.launch({executablePath})
 try{
  const p=await browser.newPage({viewport:{width:816,height:1056}})
  await p.emulateMedia({media:'print'})
  await p.setContent(`<!doctype html><title>Des Dream Team • 80 cards • US Letter</title><style>
   @page{size:letter portrait;margin:0}
   html,body{margin:0;padding:0;background:white}
   *{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
   .sheet{position:relative;width:8.5in;height:11in;break-after:page}
   .sheet:last-child{break-after:auto}
   .gallery{position:absolute;left:.5in;top:.25in;display:grid;grid-template-columns:repeat(3,2.5in);grid-auto-rows:3.5in;gap:0}
   .gallery img{display:block;width:2.5in;height:3.5in}
   .marks{position:absolute;inset:0;pointer-events:none;width:100%;height:100%}
   .helper{width:240px;height:336px;overflow:hidden;background:#e3f2ed;color:#122b35;border:6px solid #0d4f49;border-radius:13px;padding:13px;font:14px/1.26 system-ui,sans-serif}
   .helper h2{color:#0d4f49;margin:3px 0 10px;font-size:21px}
   .helper p{margin:9px 0}
   .helper small{font:700 11px/1.4 system-ui,sans-serif;letter-spacing:1.5px;color:#27675e}
   .helper strong{display:block;text-align:center;background:white;color:#0d4f49;font:700 14px/2 system-ui,sans-serif;border-radius:6px}
  </style>`)
  const info=await p.evaluate(sheets,{faces,deck})
  assert.equal(info.length,80)
  for(const [i,bounds] of info.entries())assert.deepEqual(bounds,[48+i%3*240,24+Math.floor(i/3)*336+Math.floor(i/9)*48,240,336,750,1050])
  const file=process.argv[2]||'design/lineup/cards.pdf'
  await p.pdf({path:file,preferCSSPageSize:true,format:'Letter',scale:1,printBackground:true,displayHeaderFooter:false})
  console.log('80 cards verified • 9 Letter sheets • '+file)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
