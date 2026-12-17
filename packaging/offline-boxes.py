"""Build offline boxes.html and backs.html in STAGE for the ZIP's 01-Play folder.

Run: python3 packaging/offline-boxes.py /tmp/set30
The galleries embed their own previews. Downloads refer to the ZIP's sibling
folders, so extract the full archive before opening the pages.
"""
import argparse
import base64
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
BOXES = ROOT / 'design/boxes'
BACKS = '../04-Artwork/Backs/'


def data_uri(path, mime):
    return 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode('ascii')


def replace_one(source, pattern, replacement):
    """Fail the build if a hosted template changed under an offline patch."""
    result, count = re.subn(pattern, lambda _: replacement, source, flags=re.M)
    if count != 1:
        raise ValueError(f'Expected one occurrence of {pattern}, found {count}')
    return result


def page(name, stylesheet):
    source = (ROOT / name).read_text(encoding='utf-8')
    css = (ROOT / stylesheet).read_text(encoding='utf-8')
    css = re.sub(r'url\((fonts/[^)]+\.woff2)\)',
                 lambda m: 'url(' + data_uri(ROOT / m[1], 'font/woff2') + ')', css)
    source = replace_one(source, r'<link rel="stylesheet" href="[^"]+">', '<style>' + css + '</style>')
    return (source.replace('href="./"', 'href="lineup.html"')
            .replace('href="cards.html"', 'href="Des-of-All-Trades-Gallery.html"')
            .replace('href="review.html">Review', 'href="../Start%20here.html">Home'))


def backs_page():
    source = page('backs.html', 'review.css')
    for name in ('caps', 'roles', 'lattice'):
        uri = data_uri(ROOT / 'design/backs' / (name + '.svg'), 'image/svg+xml')
        source = replace_one(source, rf'src="design/backs/{name}\.svg(?:\?[^"]*)?"', f'src="{uri}"')
    return (source.replace('href="design/backs/', 'href="' + BACKS)
            .replace('href="design/lineup/backs.pdf', 'href="' + BACKS + 'backs.pdf'))


def boxes_page():
    source = page('boxes.html', 'boxes.css')
    source = replace_one(source, r' *<button id="share".*?</button>', '')
    js = (ROOT / 'boxes.mjs').read_text(encoding='utf-8')
    # File URLs cannot reliably fetch ES modules or modify URL parameters.
    # Keep the live interaction code, with a private copy of its card definitions.
    cards = (ROOT / 'lineup-cards.mjs').read_text(encoding='utf-8')
    cards = re.sub(r'^export ', '', cards, flags=re.M)
    js = replace_one(js, r'^import .*lineup-cards\.mjs.*$', 'const cards=(()=>{\n' + cards + '\nreturn cards\n})()')
    js = replace_one(js, r'^const manifest=.*\nconst asset=.*$', 'const asset=value=>value')
    js = replace_one(js, r'^function updateLink\(\)\{[\s\S]*?^\}', '')
    js = js.replace(" history.replaceState(null,'',path)", '').replace(' updateLink()', '')
    js = replace_one(js, r"^byId\('share'\)\.onclick=[\s\S]*?^\}", '')
    js = replace_one(js, r"^ byId\('printWrap'\)\.href=.*$",
                     " byId('printWrap').href='../03-Production/'+(b.id===featured[0]?'printvie-72':'Other-boxes/'+b.id)+'.pdf'")

    models = json.loads((BOXES / 'manifest.json').read_text(encoding='utf-8'))
    for model in models:
        for side in ('front', 'back', 'left', 'right', 'top', 'bottom', 'thumb'):
            model[side] = data_uri(BOXES / model[side], 'image/jpeg')
        model['glb'] = '../05-Box-models/' + model['id'] + '.glb'
    embedded = json.dumps(models, separators=(',', ':')).replace('<', r'\u003c')
    js = replace_one(js, r'^ const result=await fetch\(manifest,.*\n.*\n const list=await result\.json\(\)',
                     ' const list=' + embedded)
    if re.search(r"^import |import\.meta|fetch\(|byId\('share'\)|history\.replaceState", js, flags=re.M):
        raise ValueError('Hosted dependencies remain in the offline box viewer')
    return replace_one(source, r'<script type="module" src="boxes\.mjs[^"]*"></script>',
                       '<script>\n(async()=>{\n' + js + '\n})()\n</script>')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('stage', type=Path)
    stage = parser.parse_args().stage
    stage.mkdir(parents=True, exist_ok=True)
    for filename, html in [('boxes.html', boxes_page()), ('backs.html', backs_page())]:
        target = stage / filename
        target.write_text(html, encoding='utf-8')
        print(f'{target} ({target.stat().st_size:,} bytes)')
