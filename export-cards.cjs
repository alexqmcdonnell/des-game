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
  'check-only': {type:'boolean'},
  'png-only': {type:'boolean'},
  help: {type:'boolean', short:'h'}
}})
const dir = path.resolve(args.dir)
const output = args.zip ? path.resolve(args.zip) : path.join(dir, 'Des-of-All-Trades-Card-Pack.zip')
const extras = ['Des-of-All-Trades-Cards.pdf', 'Des-of-All-Trades-Scorepad.pdf', 'Des-of-All-Trades-Gallery.html', 'Des-of-All-Trades-Sheet.png', 'Des-of-All-Trades-Packaging.png', 'Des-of-All-Trades-Boxes.pdf', 'Des-of-All-Trades-Backs.pdf']

// PNG density is pixels per meter. Set 300 dpi without resampling the artwork.
function printPNG(png) {
  assert.equal(png.readUInt32BE(16), 750, 'Expected a 750 px wide card')
  assert.equal(png.readUInt32BE(20), 1050, 'Expected a 1050 px tall card')
  assert.equal(png[25], 2, 'Expected an opaque RGB print master')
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

// Runs inside Chromium, after the gallery's fonts and portraits have loaded.
// Measure the rendered text as well as its container. A fixed-height grid
// cell can still look the right size when an extra line spills out of it.
function validateFaces(expected) {
  const buttons = document.querySelectorAll('#deck > button.playing')
  const errors = []
  let minPower = Infinity, minDescription = Infinity
  for (const [i, button] of buttons.entries()) {
    const {name, stars, power, condition} = expected[i]
    const get = selector => button.querySelector(selector)
    const title = get('.topline span'), score = get('.topline b')
    const ability = get('.ability b'), description = get('.ability span')
    const face = get('.fullArt').getBoundingClientRect()
    const panel = get('.ability').getBoundingClientRect()
    const problems = []
    if (face.width !== 240 || face.height !== 336) problems.push('expected 2.5 × 3.5 inches')
    // Top of hat or crown and bottom of the key detail, as fractions of
    // each uncropped master. Recheck these points whenever the art changes.
    const landmarks = {5:[.205,.55],7:[.238,.604],9:[.176,.55],12:[.188,.45],16:[.262,.70],17:[.244,.657],18:[.057,.58],19:[.227,.718]}
    const marks = landmarks[expected[i].id]
    if (marks) {
      const image = get('.portrait').getBoundingClientRect()
      const y = fraction => image.top + image.height * fraction
      if (y(marks[0]) < face.top + .18 * face.height)
        problems.push('head or hat too close to the title')
      if (y(marks[1]) > panel.top - .01 * face.height)
        problems.push('key artwork too close to the rules')
    }
    const range = document.createRange()
    for (const [label, el, content] of [
      ['name',title,name], ['stars',score,String(stars)],
      ['ability',ability,power], ['description',description,condition]
    ]) {
      if (!el.checkVisibility({opacityProperty:true, visibilityProperty:true}) ||
          el.innerText.replace(/\s+/g,' ').trim() !== content) {
        problems.push(label+' missing or different from lineup-cards.mjs')
        continue
      }
      range.selectNodeContents(el)
      const ink = range.getBoundingClientRect(), box = el.getBoundingClientRect()
      const header = el === title || el === score
      const bounds = header ? face : panel
      const bottom = header ? face.top+face.height*.16 : bounds.bottom
      // Chromium text ranges include font leading outside tight line boxes.
      if (ink.width <= 0 || ink.height <= 0 ||
          ink.left < bounds.left - .5 || ink.right > bounds.right + .5 ||
          ink.top < bounds.top - 1 || ink.bottom > bottom + 1 ||
          (!header && (ink.left < box.left - .5 || ink.right > box.right + .5 ||
                       ink.top < box.top - 2 || ink.bottom > box.bottom + 2))) {
        problems.push(label+' overflows its print area')
      }
      if (el === title && Math.max(ink.right,box.right) > score.getBoundingClientRect().left - 2)
        problems.push('name too close to stars')
    }
    if (ability.getBoundingClientRect().bottom > description.getBoundingClientRect().top + .5)
      problems.push('ability and description overlap')
    const size = el => parseFloat(getComputedStyle(el).fontSize)
    const a = size(title)/size(ability), d = size(title)/size(description)
    minPower = Math.min(minPower,a)
    minDescription = Math.min(minDescription,d)
    if (a < 1.30 - 1e-5 || d < 1.55 - 1e-5)
      problems.push('name is '+a.toFixed(3)+'× ability and '+d.toFixed(3)+'× description, expected at least 1.30× and 1.55×')
    if (problems.length) errors.push(name+' — '+problems.join(', '))
  }
  if (errors.length) throw Error('Card print checks failed\n'+errors.join('\n'))
  return buttons.length+' faces verified at poker trim. Minimum name size ratios: '+
    minPower.toFixed(3)+'× ability, '+minDescription.toFixed(3)+'× description.'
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
      /* The cutter rounds the stock. Continue each face's frame color to trim. */
      #deck > button.playing {border:0!important;padding:0!important;background:#08192c!important}
      #deck > .back {background-color:#081c34!important}
      /* Keep the gallery's rounded inset. Cover the outer antialiasing
         inside the solid 3.7cqw navy margin without touching the keyline. */
      #deck > * {border-radius:0!important}
      #deck > *::after {content:"";position:absolute;inset:0;pointer-events:none;
        border:3cqw solid #08192c}
      #deck > .back::after {border-color:#081c34}
      #deck > *,#deck .fullArt {
        animation:none!important;transition:none!important;transform:none!important;
        box-shadow:none!important;filter:none!important;outline:none!important}
    `})
    await page.mouse.move(900,680)
    await page.evaluate(async expected => {
      const deck = document.querySelector('#deck')
      const buttons = [...deck.querySelectorAll(':scope > button.playing:has(.fullArt)')]
      // The gallery is alphabetical. Restore the print sequence before assigning portraits.
      buttons.sort((a,b)=>Number(a.dataset.cardId)-Number(b.dataset.cardId))
      // Include the shared back only in the print layout.
      const back = document.createElement('div')
      back.className = 'back'
      if (buttons.length !== expected.length) throw Error('Unexpected gallery size: '+buttons.length)
      document.body.replaceChildren(deck)
      deck.replaceChildren(...buttons, back)
      await Promise.all([...deck.querySelectorAll('img')].map(async (img, i) => {
        // The web gallery uses lighter tiles. Always print the full portrait.
        img.loading = 'eager'
        img.src = 'dream/' + expected[i].id + '.webp'
        await img.decode()
        if (img.naturalWidth < 750) throw Error('Undersized print portrait: '+expected[i].name)
      }))
      await document.fonts.ready
    }, cards)
    console.log(await page.evaluate(validateFaces,cards))
    if (args['check-only']) return
    // Keep only the first face painted, with no other artwork underneath.
    await page.addStyleTag({content:'#deck > :not(:first-child) {display:none!important}'})
    const deck = page.locator('#deck')
    for (const file of files) {
      const card = deck.locator(':scope > :first-child')
      const png = await card.screenshot({omitBackground:false,animations:'disabled'})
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
    console.log(`node export-cards.cjs [--url URL] [--dir PATH] [--zip FILE] [--png-only | --check-only]
  --url       Gallery URL, default http://localhost:4175/cards.html
  --dir       Input and output directory, default the repository's parent
  --zip       Archive path, default Des-of-All-Trades-Card-Pack.zip under --dir
  --png-only  Write just the Cards folder. Skip the ZIP and companion files.
  --check-only  Verify text, fit and font sizes without writing files.
  CHROMIUM_PATH overrides the Playwright browser executable.
The ZIP includes the Cards folder plus these files from --dir:
  ${extras.join('\n  ')}`)
    return
  }
  const {cards} = await import('./lineup-cards.mjs')
  const files = cards.map(c => path.join('Cards', c.name+'.png'))
  assert.equal(new Set(files).size,20,'Expected 20 distinct card names')
  files.push(path.join('Cards','Card Back.png'))
  if (!args['check-only']) fs.mkdirSync(path.join(dir,'Cards'),{recursive:true})
  await render(cards,files)
  if (args['check-only'] || args['png-only']) return
  const {options}=await import('./packaging/options.mjs')
  const backs=options.map(({name,number})=>path.join('Backs',number+' - '+name+'.png'))
  for (const file of [...extras,...backs]) {
    if (!fs.statSync(path.join(dir,file),{throwIfNoEntry:false})?.size)
      throw Error('Missing companion file '+path.join(dir,file)+'. Use --png-only to export individual cards.')
  }
  // Build a fresh archive so renamed cards never leave obsolete entries.
  fs.mkdirSync(path.dirname(output),{recursive:true})
  const tmp = fs.mkdtempSync(path.join(path.dirname(output),'.card-pack-'))
  try {
    const archive = path.join(tmp,'cards.zip')
    execFileSync('zip',['-q',archive,...extras,...files,...backs],{cwd:dir})
    fs.renameSync(archive,output)
    console.log(output)
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true})
  }
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
