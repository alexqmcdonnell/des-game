// Node 22+, Playwright Chromium. Serve the repo at localhost:4175, then run
// node packaging/backs.cjs [output-directory] [gallery-url]
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {crc32} = require('node:zlib')
const {chromium} = require('playwright')
const dir = path.resolve(process.argv[2] || path.join(__dirname,'../..'))
const gallery = process.argv[3] || 'http://localhost:4175/cards.html'

// Replace any existing pHYs chunk with the nearest integral 300 ppi density.
function printPNG(png) {
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[25]], [750,1050,6])
  const density = Buffer.alloc(21)
  density.writeUInt32BE(9)
  density.write('pHYs',4)
  density.writeUInt32BE(11811,8)
  density.writeUInt32BE(11811,12)
  density[16] = 1
  density.writeUInt32BE(crc32(density.subarray(4,17)),17)
  const chunks = [png.subarray(0,33),density]
  for (let pos=33; pos<png.length;) {
    const end = pos+12+png.readUInt32BE(pos)
    if (png.toString('ascii',pos+4,pos+8)!=='pHYs') chunks.push(png.subarray(pos,end))
    pos=end
  }
  return Buffer.concat(chunks)
}

// Place the same raster in all nine cells so SVG references cannot cross
// between copies. The centered grid mirrors onto itself for either duplex flip.
async function sheets(images) {
  document.title='Des Dream Team • Card backs • US Letter'
  document.body.replaceChildren()
  const marks=[]
  for (const x of [48,288,528,768]) for (const y of [24,360,696,1032])
    marks.push('M'+(x-5)+' '+y+'h10 M'+x+' '+(y-5)+'v10')
  for (const src of images) {
    const sheet=document.createElement('section')
    sheet.innerHTML='<div></div><svg viewBox="0 0 816 1056"><path d="'+marks.join(' ')+'" stroke="#5e6770" fill="none" stroke-width=".55"/></svg>'
    for (let i=0;i<9;i++) {
      const img=new Image()
      img.src=src
      sheet.firstChild.append(img)
    }
    document.body.append(sheet)
  }
  await Promise.all([...document.images].map(img=>img.decode()))
  return [...document.images].map(img=>{
    const {x,y,width,height}=img.getBoundingClientRect()
    return [x,y,width,height,img.naturalWidth,img.naturalHeight]
  })
}

async function main() {
  const executablePath=process.env.CHROMIUM_PATH ||
    (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  const browser=await chromium.launch({executablePath})
  try {
    const p=await browser.newPage({viewport:{width:816,height:1056},deviceScaleFactor:300/96})
    await p.goto(gallery)
    await p.waitForSelector('#deck .fullArt')
    const styles=await p.evaluate(async()=>{
      document.body.innerHTML='<div id="proof"></div>'
      return Promise.all([1,2,3,4,5,6].map(async i=>{
        const {option}=await import('./packaging/'+i+'.mjs')
        const {name,back}=option()
        return {name,back}
      }))
    })
    await p.addStyleTag({content:`
      @page{size:letter portrait;margin:0}
      html,body{background:transparent!important;display:block!important;margin:0!important;
        padding:0!important;width:8.5in!important;height:auto!important;overflow:visible!important}
      *{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}
      #proof,section img{display:block;width:2.5in;height:3.5in;overflow:hidden}
      #proof{border-radius:.135in!important}
      #proof svg{display:block}
      section{width:8.5in;height:11in;position:relative;break-after:page}
      section:last-child{break-after:auto}
      section div{position:absolute;left:.5in;top:.25in;display:grid;gap:0;
        grid-template-columns:repeat(3,2.5in);grid-auto-rows:3.5in}
      section svg{position:absolute;inset:0;width:100%;height:100%}
    `})
    fs.mkdirSync(path.join(dir,'Backs'),{recursive:true})
    const images=[]
    for (const [i,{name,back}] of styles.entries()) {
      await p.evaluate(async svg=>{
        const proof=document.getElementById('proof')
        proof.innerHTML=svg
        if (proof.querySelector('svg')?.getAttribute('viewBox')!=='0 0 500 700')
          throw Error('Expected poker back')
        await Promise.all([...proof.querySelectorAll('image')].map(el=>{
          const image=new Image()
          image.src=el.href.baseVal
          return image.decode()
        }))
        await document.fonts.ready
      },back)
      const png=printPNG(await p.locator('#proof').screenshot({omitBackground:true}))
      const file=path.join(dir,'Backs',(i+1)+' - '+name+'.png')
      fs.writeFileSync(file,png)
      images.push('data:image/png;base64,'+png.toString('base64'))
      console.log(file)
    }
    await p.emulateMedia({media:'print'})
    const positions=await p.evaluate(sheets,images)
    assert.equal(positions.length,54)
    for (const [i,rect] of positions.entries())
      assert.deepEqual(rect,[48+i%3*240,24+Math.floor(i/3)*336+Math.floor(i/9)*48,240,336,750,1050])
    const pdf=path.join(dir,'Dream-Team-Backs.pdf')
    await p.pdf({path:pdf,preferCSSPageSize:true,format:'Letter',scale:1,printBackground:true,displayHeaderFooter:false})
    console.log(pdf)
  } finally {
    await browser.close()
  }
}
main().catch(err=>{console.error(err);process.exitCode=1})
