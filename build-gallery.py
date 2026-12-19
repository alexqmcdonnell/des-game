"""Package the deck viewer and export its contact sheet.

Run python3 build-gallery.py [output_directory]. Set CHROMIUM_PATH to select
your browser, or install Chromium with Python Playwright. No web server needed.
DES_KIT=1 sets relative links for the extracted review ZIP instead of desgame.ca.
"""
from pathlib import Path
from argparse import ArgumentParser
import os
import re
import shutil
from bundle import ROOT, STYLE, css, inline, read, uri

IMPORT = re.compile(r"""from\s*['"]\./([\w-]+)\.mjs(?:\?[^'"]*)?['"]""")
SCRIPT = re.compile(r"""<script\b[^>]*src=["'](?:\./)?deck\.mjs(?:\?[^'"]*)?["'][^>]*>\s*</script>""", re.I)


def sources():
    modules = {}
    pending = set()

    def visit(name):
        if name in modules:
            return
        if name in pending:
            raise ValueError(f"Circular dependency in {name}.mjs")
        pending.add(name)
        code = read(name + ".mjs")
        for other in IMPORT.findall(code):
            visit(other)
        modules[name] = code
        pending.remove(name)

    visit('deck')
    return modules


def build(output):
    # Leave the viewer's markup and event handlers intact. Only dependency
    # locations change when launching the downloaded file.
    html = STYLE.sub(lambda m: '<style>' + css(m[1]) + '</style>', read('cards.html'))
    html = html.replace('apple-touch-icon.png', uri('apple-touch-icon.png'))
    # A single downloaded gallery links back to the site. The full kit
    # instead resolves links relative to the extracted 01-Play directory.
    kit = os.getenv('DES_KIT') == '1'
    local = {
        './': 'lineup.html', 'boxes.html': 'boxes.html', 'backs.html': 'backs.html',
        'review.html': '../Start%20here.html', 'print/Des-Minuteman-90-Cards.pdf': '../03-Production/Des-Minuteman-90-Cards.pdf'
    }

    def link(match):
        target = match[1]
        dest = (local[target.partition('?')[0]] if kit else
                'https://desgame.ca/' + target.removeprefix('./'))
        return f'href="{dest}"'

    html = re.sub(r'<a\b[^>]*>', lambda tag: re.sub(r'href="([^"]+)"', link, tag[0]), html)
    faces = [f'dream/{i}.webp' for i in range(20)] + [f'sounds/{i}.mp3' for i in [*range(16),17,18,19]]
    script = '<script type="module">\nconst art = ' + inline({p: uri(p) for p in faces}) + """
window.artURL = path => art[path]
const modules = """ + inline(sources()) + r"""
const urls = Object.create(null)
for (const [name, code] of Object.entries(modules)) {
  const js = code.replace(/from\s*['"]\.\/([\w-]+)\.mjs(?:\?[^'"]*)?['"]/g,
    (_, id) => 'from "' + urls[id] + '"')
  urls[name] = URL.createObjectURL(new Blob([js], {type:'text/javascript'}))
}
await import(urls.deck)
</script>"""
    html, count = SCRIPT.subn(lambda _: script, html)
    if count != 1:
        raise ValueError('Expected one deck.mjs entry point in cards.html')
    output.write_text(html, encoding='utf-8')
    print(f'{output} • {output.stat().st_size:,} bytes')


# Reflow the live cards for the sheet only. Each face is exactly 345 by 483.
SHEET_STYLE = """
html,body{margin:0!important;padding:0!important;width:1540px!important;min-height:0!important;
 background:#f7f6ef!important;color:#101f36!important}
body>*:not(#deck):not(.sheetTitle){display:none!important}
body .sheetTitle{display:flex;align-items:center;gap:26px;margin:0 35px;height:112px}
.sheetTitle .wordmark{display:block;width:auto;height:74px;--mark-sub:#215566}
.sheetTitle span{font:700 24px/1 Bitter,serif;color:#101f36}
.sheetTitle i{height:2px;flex:1;background:#b9e4fb}
body main#deck{width:1470px!important;max-width:none!important;margin:0 auto!important;
 padding:0 0 35px!important;display:grid!important;grid-template-columns:repeat(4,345px)!important;
 grid-auto-rows:483px!important;gap:30px!important}
body main#deck>*{width:345px!important;height:483px!important;margin:0!important;max-width:none!important;
 max-height:none!important;pointer-events:none!important;transform:none!important}
*{transition:none!important;animation:none!important}
"""


def sheet(html, output):
    from playwright.sync_api import sync_playwright
    errors = []
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))
        page = browser.new_page(viewport={'width':1540, 'height':2682}, offline=True, reduced_motion='reduce')
        page.set_default_timeout(45000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        url = 'http://localhost/Des-of-All-Trades-Gallery.html'
        page.route(url, lambda route: route.fulfill(path=str(html), content_type='text/html; charset=utf-8'))
        page.on('request', lambda req: errors.append(req.url) if req.url != url and not req.url.startswith(('data:', 'blob:')) else None)
        page.goto(url)
        page.wait_for_selector('#deck > button.playing', state='attached')
        page.add_style_tag(content=SHEET_STYLE)
        page.evaluate("""async () => {
          const h = document.createElement('div')
          h.className='sheetTitle'
          h.innerHTML='<i></i><span>20 Deses · 90 cards</span>'
          h.prepend(document.querySelector('.wordmark').cloneNode(true))
          document.body.prepend(h)
          const images = [...document.querySelectorAll('#deck img')]
          if (images.length !== 20) throw Error('Expected 20 illustrations')
          await Promise.all(images.map(img => {
            img.loading='eager'
            img.decoding='sync'
            return img.decode()
          }))
          // Force both regular and bold faces to decode, even for unused weights.
          await Promise.all([...document.fonts].map(face => face.load()))
          await document.fonts.ready
          const tiles = [...document.querySelectorAll('#deck > button')]
          if (tiles.length !== 20 || document.querySelector('#deck').childElementCount !== tiles.length) throw Error('Expected only 20 visible card faces')
          tiles.forEach((tile,k)=>{
            const r=tile.getBoundingClientRect()
            if (r.x !== 35+375*(k%4) || r.y !== 112+513*Math.floor(k/4) || r.width !== 345 || r.height !== 483)
              throw Error('Unexpected tile bounds for face '+k+': '+JSON.stringify(r))
          })
        }""")
        if errors:
            raise ValueError('Gallery failed offline: '+str(errors[:3])[:500])
        # Chromium can postpone painting decoded portraits on the first frame.
        # Check for the actual illustration in every tile before publishing.
        from PIL import Image
        from io import BytesIO
        for attempt in range(8):
            page.evaluate('() => new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))')
            proof = page.screenshot(full_page=True)
            with Image.open(BytesIO(proof)) as rendered:
                missing = []
                for i in range(20):
                    x, y = 35+375*(i%4), 112+513*(i//4)
                    if rendered.crop((x+40,y+95,x+305,y+290)).getcolors(128) is not None:
                        missing.append(i)
            if not missing:
                output.write_bytes(proof)
                break
        else:
            raise ValueError(f'Unpainted card illustrations on sheet: {missing}')
        browser.close()
    print(f'{output} • {output.stat().st_size:,} bytes')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('output_directory',type=Path,nargs='?',default=ROOT.parent)
    parser.add_argument('--html-only',action='store_true',help='Create the viewer without running Playwright')
    args = parser.parse_args()
    dest = args.output_directory.resolve()
    dest.mkdir(parents=True,exist_ok=True)
    viewer = dest / 'Des-of-All-Trades-Gallery.html'
    build(viewer)
    if not args.html_only:
        sheet(viewer, dest / 'Des-of-All-Trades-Sheet.png')
