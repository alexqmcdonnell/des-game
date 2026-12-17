// Serve the repository at localhost:4175, then run
// node packaging/poster-export.cjs [edition ...] && python3 packaging/poster-print.py
// Node 22+ and Playwright Chromium. Optional POSTER_DIR and CHROMIUM_PATH overrides.
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const assert=require('node:assert/strict')
const {crc32}=require('node:zlib')

const output=path.resolve(process.env.POSTER_DIR||path.join(__dirname,'../../output/posters'))
const url=new URL('packaging-archive.html',process.env.GAME_URL||'http://localhost:4175/')

// The reverse is the same 300 ppi size and 0.135 inch corner radius as the faces.
function cardDensity(png){
  const phys=Buffer.alloc(21)
  phys.writeUInt32BE(9)
  phys.write('pHYs',4)
  phys.writeUInt32BE(11811,8)
  phys.writeUInt32BE(11811,12)
  phys[16]=1
  phys.writeUInt32BE(crc32(phys.subarray(4,17)),17)
  const out=[png.subarray(0,33),phys]
  for(let i=33;i<png.length;){
    const end=i+12+png.readUInt32BE(i)
    if(png.toString('ascii',i+4,i+8)!=='pHYs')out.push(png.subarray(i,end))
    i=end
  }
  return Buffer.concat(out)
}

async function render(page,slug,side){
  const width=side==='back'?750:1000
  const height=width*7/5
  await page.evaluate(async({slug,side,width,height})=>{
    const {front,back}=await import('./packaging/ensemble.mjs')
    const element=document.querySelector('#plate')
    element.style.cssText='overflow:hidden;width:'+width+'px;height:'+height+'px;border-radius:'+(side==='back'?'40.5px':'0')
    element.innerHTML=side==='front'?front(slug):back(slug)
    const svg=element.querySelector(':scope>svg')
    if(!svg)throw Error('Missing root SVG for '+slug)
    svg.style.cssText='width:100%;height:100%;display:block'
    const images=[...svg.querySelectorAll('image')]
    if(side==='front'&&!images.length)throw Error('Missing poster illustration for '+slug)
    await Promise.all(images.map(image=>image.decode()))
    await document.fonts.ready
    await new Promise(resolve=>requestAnimationFrame(resolve))
  },{slug,side,width,height})
  const png=await page.locator('#plate').screenshot({omitBackground:true,animations:'disabled'})
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height])
  if(side==='back')assert.equal(png[25],6,'Expected transparent corners')
  fs.writeFileSync(path.join(output,slug+'-'+side+'.png'),side==='back'?cardDensity(png):png)
}

async function main(){
  const executablePath=process.env.CHROMIUM_PATH ||
    (!fs.existsSync(chromium.executablePath())&&fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)
  const browser=await chromium.launch({executablePath})
  try{
    fs.mkdirSync(output,{recursive:true})
    const page=await browser.newPage({viewport:{width:1000,height:1400}})
    await page.goto(url.href)
    await page.addStyleTag({content:`
      @font-face{font-family:Bungee;src:url(fonts/samples/title/bungee.woff2) format('woff2')}
      html,body{margin:0!important;padding:0!important;background:transparent!important;
        display:block!important;width:100%!important;max-width:none!important}
    `})
    const editions=await page.evaluate(async()=>{
      const {editions}=await import('./packaging/ensemble.mjs')
      document.body.innerHTML='<div id="plate"></div>'
      const fonts=await Promise.all(['Bungee','DesTitle'].map(f=>document.fonts.load('48px '+f)))
      if(fonts.some(f=>!f.length))throw Error('Expected Bungee and DesTitle')
      return editions
    })
    const selected=process.argv.length>2?process.argv.slice(2):editions
    for(const slug of selected){
      assert(editions.includes(slug)&&/^[a-z]+$/.test(slug),'Unknown edition: '+slug)
      await render(page,slug,'front')
      await render(page,slug,'back')
      console.log('Exported '+slug+' • 1000×1400 cover, 750×1050 reverse')
    }
  }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
