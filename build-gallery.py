"""Package the deck viewer and export its contact sheet.

Run python3 build-gallery.py [output_directory]. Set CHROMIUM_PATH to select
your browser, or install Chromium with Python Playwright. No web server needed.
"""
from pathlib import Path
from argparse import ArgumentParser
import os
import re
import shutil
from bundle import ROOT, css, inline, read, uri

IMPORT = re.compile(r"""from\s*['"]\./([\w-]+)\.mjs(?:\?[^'"]*)?['"]""")
STYLE = re.compile(r"""<link\b[^>]*href=["']([\w.-]+\.css)(?:\?[^'"]*)?["'][^>]*>""", re.I)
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
    html = STYLE.sub(lambda m: '<style>' + css(m[1]) + '</style>', read('cards.html').replace('href="type.html"','href="https://alexqmcdonnell.github.io/des-game/type.html"').replace('href="packaging.html"','href="https://alexqmcdonnell.github.io/des-game/packaging.html"'))
    faces = [f'dream/{i}.webp' for i in range(16)]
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
 background:#f3f6f5!important;color:#142638!important}
body>*:not(#deck):not(.sheetTitle){display:none!important}
body .sheetTitle{display:flex;align-items:center;gap:26px;margin:0 35px;height:112px}
.sheetTitle strong{font:normal 57px/1 DesTitle,sans-serif;letter-spacing:.3px}
.sheetTitle em{color:#08695e}
.sheetTitle span{font:600 25px/1 DesText,sans-serif;color:#08695e;letter-spacing:1px;text-transform:uppercase}
.sheetTitle i{height:2px;flex:1;background:#b5cdca}
body main#deck{width:1470px!important;max-width:none!important;margin:0 auto!important;
 padding:0 0 35px!important;display:grid!important;grid-template-columns:repeat(4,345px)!important;
 grid-auto-rows:483px!important;gap:30px!important}
body main#deck>.back{display:none!important}
body main#deck>*{width:345px!important;height:483px!important;margin:0!important;max-width:none!important;
 max-height:none!important;pointer-events:none!important;transform:none!important}
*{transition:none!important;animation:none!important}
"""


def sheet(html, output):
    from playwright.sync_api import sync_playwright
    errors = []
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'))
        page = browser.new_page(viewport={'width':1540, 'height':2169}, offline=True, reduced_motion='reduce')
        page.set_default_timeout(45000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        url = 'http://localhost/Des-Card-Gallery.html'
        page.route(url, lambda route: route.fulfill(path=str(html), content_type='text/html; charset=utf-8'))
        page.on('request', lambda req: errors.append(req.url) if req.url != url and not req.url.startswith(('data:', 'blob:')) else None)
        page.goto(url)
        page.wait_for_selector('#deck .back', state='attached')
        page.add_style_tag(content=SHEET_STYLE)
        page.evaluate("""async () => {
          const h = document.createElement('div')
          h.className='sheetTitle'
          h.innerHTML='<strong>Des <em>Dream Team</em></strong><i></i><span>16 Deses · 72 cards</span>'
          document.body.prepend(h)
          const images = [...document.querySelectorAll('#deck img')]
          if (images.length !== 16) throw Error('Expected 16 illustrations')
          await Promise.all(images.map(img => {
            img.loading='eager'
            return img.decode()
          }))
          await document.fonts.ready
          const tiles = [...document.querySelectorAll('#deck > button')]
          if (tiles.length !== 16 || document.querySelector('#deck .back').offsetWidth) throw Error('Expected only 16 visible card faces')
          tiles.forEach((tile,k)=>{
            const r=tile.getBoundingClientRect()
            if (r.x !== 35+375*(k%4) || r.y !== 112+513*Math.floor(k/4) || r.width !== 345 || r.height !== 483)
              throw Error('Unexpected tile bounds for face '+k+': '+JSON.stringify(r))
          })
        }""")
        if errors:
            raise ValueError('Gallery failed offline: '+str(errors[:3])[:500])
        page.screenshot(path=str(output),full_page=True)
        browser.close()
    print(f'{output} • {output.stat().st_size:,} bytes')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('output_directory',type=Path,nargs='?',default=ROOT.parent)
    parser.add_argument('--html-only',action='store_true',help='Create the viewer without running Playwright')
    args = parser.parse_args()
    dest = args.output_directory.resolve()
    dest.mkdir(parents=True,exist_ok=True)
    viewer = dest / 'Des-Card-Gallery.html'
    build(viewer)
    if not args.html_only:
        sheet(viewer, dest / 'Des-Card-Sheet.png')
