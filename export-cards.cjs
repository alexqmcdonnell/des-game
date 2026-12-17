// Requires Node 22+, Playwright Chromium, and the zip command for packaging.
// Serve the repository with python3 -m http.server 4175, then run
// node export-cards.cjs --help for paths and options.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const {parseArgs} = require('node:util')
const {crc32} = require('node:zlib')

const {values: args} = parseArgs({options: {
  url: {type:'string', default:'http://localhost:4175/cards.html'},
  dir: {type:'string', default:path.resolve(__dirname, '..')},
  zip: {type:'string'},
  'png-only': {type:'boolean'},
  help: {type:'boolean', short:'h'}
}})
const dir = path.resolve(args.dir)
const output = args.zip ? path.resolve(args.zip) : path.join(dir, 'Dream-Team-Card-Pack.zip')
const extras = ['Dream-Team-Cards.pdf', 'Dream-Team-Scorepad.pdf', 'Des-Card-Gallery.html', 'Des-Card-Sheet.png']

// PNG density is pixels per meter. Set 300 dpi without resampling the artwork.
function printPNG(png) {
  assert.equal(png.readUInt32BE(16), 750, 'Expected a 750 px wide card')
  assert.equal(png.readUInt32BE(20), 1050, 'Expected a 1050 px tall card')
  assert.equal(png[25], 6, 'Expected RGBA with transparent corners')
  const density = Buffer.alloc(21)
  density.writeUInt32BE(9)
  density.write('pHYs', 4)
  density.writeUInt32BE(11811, 8)
  density.writeUInt32BE(11811, 12)
  density[16] = 1
  density.writeUInt32BE(crc32(density.subarray(4, 17)), 17)
  const chunks = [png.subarray(0, 33), density]
  for (let pos = 33; pos < png.length;) {
    const end = pos + 12 + png.readUInt32BE(pos)
    if (png.toString('ascii', pos + 4, pos + 8) !== 'pHYs') chunks.push(png.subarray(pos, end))
    pos = end
  }
  return Buffer.concat(chunks)
}

async function render(cards, files) {
  const {chromium} = require('playwright')
  const executablePath = process.env.CHROMIUM_PATH ||
    (!fs.existsSync(chromium.executablePath()) && fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  const browser = await chromium.launch({executablePath})
  try {
    // CSS inches use 96 px. Capture at print density instead of scaling a thumbnail.
    const page = await browser.newPage({viewport:{width:960,height:720}, deviceScaleFactor:300/96})
    page.setDefaultTimeout(15000)
    await page.goto(args.url)
    await page.waitForSelector('#deck > button.playing .fullArt')
    await page.addStyleTag({content:`
      html,body,#deck {margin:0!important;padding:0!important;background:transparent!important}
      #deck {position:fixed!important;inset:0!important;display:block!important}
      #deck > * {position:absolute!important;left:0!important;top:0!important;
        width:2.5in!important;height:3.5in!important;max-width:none!important;
        max-height:none!important;margin:0!important;box-sizing:border-box!important}
      #deck > button.playing {border:0!important;padding:0!important;background:transparent!important}
      #deck > *,#deck .fullArt {
        animation:none!important;transition:none!important;transform:none!important;
        box-shadow:none!important;filter:none!important;outline:none!important}
    `})
    await page.mouse.move(900,680)
    await page.evaluate(async expected => {
      const deck = document.querySelector('#deck')
      const buttons = [...deck.querySelectorAll(':scope > button.playing:has(.fullArt)')]
      const back = deck.querySelector(':scope > .back')
      if (!back) throw Error('Missing card back')
      if (buttons.length !== expected.length) throw Error('Unexpected gallery size: '+buttons.length)
      document.body.replaceChildren(deck)
      deck.replaceChildren(...buttons, back)
      await Promise.all([...deck.querySelectorAll('img')].map(img => {
        img.loading = 'eager'
        return img.decode()
      }))
      await document.fonts.ready
      for (const [i, button] of buttons.entries()) {
        const {name, stars, power, condition} = expected[i]
        const text = selector => button.querySelector(selector).innerText.replace(/\s+/g,' ').trim()
        if (text('.topline span') !== name || text('.topline b') !== String(stars) ||
            text('.ability b') !== power || text('.ability span') !== condition)
          throw Error('Gallery does not match lineup-cards.mjs for '+name)
        const rect = selector => button.querySelector(selector).getBoundingClientRect()
        const ability = button.querySelector('.ability')
        if (rect('.topline span').right > rect('.topline b').left ||
            rect('.ability span').bottom > rect('.ability').bottom + 0.5 ||
            rect('.ability span').top < rect('.ability b').bottom - 1 ||
            ability.scrollWidth > ability.clientWidth)
          throw Error('Card text overflows on '+name)
      }
    }, cards)
    // Keep only the first face painted, including at its transparent corners.
    await page.addStyleTag({content:'#deck > :not(:first-child) {display:none!important}'})
    const deck = page.locator('#deck')
    for (const file of files) {
      const card = deck.locator(':scope > :first-child')
      const png = await card.screenshot({omitBackground:true,animations:'disabled'})
      fs.writeFileSync(path.join(dir,file),printPNG(png))
      console.log(file)
      await card.evaluate(el => el.remove())
    }
  } finally {
    await browser.close()
  }
}

async function main() {
  if (args.help) {
    console.log(`node export-cards.cjs [--url URL] [--dir PATH] [--zip FILE] [--png-only]
  --url       Gallery URL, default http://localhost:4175/cards.html
  --dir       Input and output directory, default the repository's parent
  --zip       Archive path, default Dream-Team-Card-Pack.zip under --dir
  --png-only  Write just the Cards folder. Skip the ZIP and companion files.
  CHROMIUM_PATH overrides the Playwright browser executable.
The ZIP includes the Cards folder plus these files from --dir:
  ${extras.join('\n  ')}`)
    return
  }
  const {cards} = await import('./lineup-cards.mjs')
  const files = cards.map(c => path.join('Cards', c.name+'.png'))
  assert.equal(new Set(files).size,16,'Expected 16 distinct card names')
  files.push(path.join('Cards','Card Back.png'))
  fs.mkdirSync(path.join(dir,'Cards'),{recursive:true})
  await render(cards,files)
  if (args['png-only']) return
  for (const file of extras) {
    if (!fs.statSync(path.join(dir,file),{throwIfNoEntry:false})?.size)
      throw Error('Missing companion file '+path.join(dir,file)+'. Use --png-only to export individual cards.')
  }
  // Build a fresh archive so renamed cards never leave obsolete entries.
  fs.mkdirSync(path.dirname(output),{recursive:true})
  const tmp = fs.mkdtempSync(path.join(path.dirname(output),'.card-pack-'))
  try {
    const archive = path.join(tmp,'cards.zip')
    execFileSync('zip',['-q',archive,...extras,...files],{cwd:dir})
    fs.renameSync(archive,output)
    console.log(output)
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true})
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
