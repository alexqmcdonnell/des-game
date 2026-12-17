// Generate a small web contact sheet and thumbnails from finished print assets.
const {chromium}=require('playwright')
const fs=require('node:fs')
const manifest=JSON.parse(fs.readFileSync('design/boxes/manifest.json'))
const base=process.argv[2]||'http://127.0.0.1:4173/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try {
  const p=await browser.newPage({viewport:{width:1152,height:820}})
  await p.goto(new URL('cards.html',base).href,{waitUntil:'commit'})
  async function show(html){
   await p.setContent('<style>*{margin:0}body{background:#e8edef;display:grid;gap:12px;grid-template-columns:repeat(4,270px);padding:18px;justify-content:center}img{display:block;width:270px;height:386px;object-fit:contain;filter:drop-shadow(0 2px 3px #0c234234)}</style>'+html)
   await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  }
  await show(manifest.map(b=>'<img src="design/boxes/'+b.front+'">').join('')+'<img src="dream/team-back.svg">')
  await p.screenshot({path:'design/lineup/comparison.jpg',quality:92})
  await p.setViewportSize({width:240,height:336})
  await show('<style>body{background:transparent;display:block;padding:0}img{width:240px;height:336px;filter:none}</style><img src="design/lineup/faces/DJ%20Des.png">')
  await p.screenshot({path:'design/lineup/dj-preview.png',omitBackground:true})
 } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
