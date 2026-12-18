"""Build and check the Des of All Trades review ZIP. Requires Python, Pillow and pypdf.

python3 packaging/review-pack.py /tmp/set30 [--output /path/to/review.zip]

Stage Cards/*.png, lineup.html and Des-of-All-Trades-Gallery.html together.
Print files and notes come from the repository unless a file of the same
name is staged alongside the HTML. The package excludes other staging files.
"""
import argparse
import base64
import mimetypes
import subprocess
import json
import posixpath
import re
import struct
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

from PIL import Image
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
PRINT = ROOT / 'design/lineup'
BOXES = ROOT / 'design/boxes'
TITLE = 'Des-of-All-Trades'
PLAY = '01-Play'
HOME = '02-Print-at-home'
PRESS = '03-Production'
ART = '04-Artwork'
MODELS = '05-Box-models'
NOTES = '06-Notes'
LETTER = (612, 792)
WRAP = (1368, 936)
PDFS = {
    'backs.pdf': (ART, 3, (180,252)),
    'cards.pdf': (HOME, 8, LETTER),
    'home-backs.pdf': (HOME, 1, LETTER),
    'family-guide.pdf': (HOME, 2, LETTER),
    'review-16.pdf': (ART, 16, (180,252)),
    'cover-book.pdf': (ART, 2, (1160, 620)),
    'playtest-report.pdf': (NOTES, 2, LETTER),
    'test-pair.pdf': (NOTES, 1, LETTER),
    'scorepad.pdf': (HOME, 1, LETTER),
    'Des-Minuteman-90-Cards.pdf': (PRESS, 180, (234, 306)),
    'Des-Minuteman-Tuck-Box.pdf': (PRESS, 3, (792, 612)),
    'deck-72.pdf': (PRESS, 144, (180, 252)),
    'printvie-72.pdf': (PRESS, 1, WRAP),
    'printvie-proof.pdf': (PRESS, 1, WRAP),
}
README = """DES OF ALL TRADES
2–6 players  /  90 cards

For Minuteman use only the two Des-Minuteman PDFs in 03-Production.
Print page 1 of the box only. Page 2 is for finishing and page 3 is a reference.
The remaining print documents describe the historical 72-card archive.

Extract this folder and open Start here.html for the table, the art and the print files.

print-all.pdf contains both print formats. Choose your pages before printing.
1–144     72 poker-size fronts and backs, ready to review at trim size
145       Headliner box art at the PrintVie template size
146–147   Family guide, front and back on US Letter. Flip on the long edge.
148       Scorepad on US Letter
149–164   Home deck on eight US Letter sheets, duplex, long-edge flip

01  PLAY
Open Swipe.html to review the 16 fronts. The Grid button shows all cards.
Open lineup.html in a browser to play offline against the computer.
Open Des-of-All-Trades-Gallery.html to browse individual cards and sounds.
Open boxes.html to spin seven boxes or backs.html to try three designs.
Guide.html and Report.html at the top level work offline, too.

02  PRINT AT HOME
Read family-guide.pdf to get started. Print cards.pdf once on eight
US Letter sheets at 100% actual size. Each sheet has nine cards.
Use opaque sleeves, or print home-backs.pdf on the reverse of every
sheet. Check alignment on one sheet before printing the rest. Trim to
2.5 × 3.5 inches. Print scorepad.pdf and bring a pencil.

03  PRODUCTION
deck-72.pdf contains 144 poker-size pages, alternating front and back.
printvie-72.pdf is the clean Headliner box wrap. The six other print
wraps are in Other-boxes. Use printvie-proof.pdf only to
check the fold and cut positions. Ask the printer about the horizontal
line below the front fold, the 26.5 mm stack and any bleed requirements.
The playing cards are at trim size, with no extra bleed.

04  ARTWORK
cover-book.pdf compares the seven teams and links to the live 3D boxes.
card-lineup.png shows all 16 roles. Cards contains one 300 ppi PNG per
design and a common back. Back options are in Backs. Use one design
for every card. The print book uses the reversible Lattice.
Originals holds the 16 portraits and seven unlettered covers.

05  BOX MODELS
Open a .glb file in a 3D viewer to turn the box. Textures are embedded.

06  NOTES
playtest-report.pdf gives the key findings on one two-sided sheet.
test-pair.pdf is an optional experiment for another night. Use two
opaque sleeves to swap the printed roles. Keep 72 cards in the deck.
The official print book already has everything you need to play.
To rerun the simulations, use the complete GitHub checkout with history.
Read Report.html for the findings and try the ten-star puzzle.
Start with lineup.md for the full rules. NIGHT-DECK.md compares deck mixes.
FAMILY-MIX.md covers Rally loops. PLAYNOTES.md describes actual plays. Open these files in a text editor
or Markdown viewer. Links to the online project require internet access.
"""


def require(ok, message):
    if not ok:
        raise ValueError(message)


def collect(stage):
    def staged(file):
        override = stage / file.name
        return override if override.exists() else file

    files = {f'{PLAY}/{name}': stage / name
             for name in ('lineup.html', TITLE+'-Gallery.html','boxes.html','backs.html')}
    files['print-all.pdf'] = PRINT / 'print-all.pdf'
    for key in ('caps','roles','lattice'):
        for suffix in ('.svg','.png','-letter.pdf'):
            name = key + suffix
            files[f'{ART}/Backs/{name}'] = ROOT/'design/backs'/name
            if suffix.endswith('.pdf'):
                PDFS[name] = (ART, 1, LETTER)
    roles = json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import {cards} from './lineup-cards.mjs';console.log(JSON.stringify(cards))"],cwd=ROOT))
    for role in roles:
        i = role['id']
        files[f"{ART}/Originals/Cards/{role['name']}.png"] = ROOT/'artwork/tall'/f'{i}.png'
    files[f"{NOTES}/Sound-credits.md"] = ROOT/'sounds/CREDITS.md'

    for name, (folder, _, _) in PDFS.items():
        if name.endswith('-letter.pdf') or name.endswith('.pdf') and (PRINT / 'wraps' / name).is_file():
            continue
        if name == 'backs.pdf':
            folder = f'{ART}/Backs'
        files[f'{folder}/{name}'] = ROOT/'print'/name if name.startswith('Des-Minuteman-') else staged(PRINT / name)
    files[f'{ART}/card-lineup.png'] = staged(PRINT / 'card-lineup.png')
    for name in ('lineup.md', 'NIGHT-DECK.md', 'PLAYNOTES.md', 'FAMILY-MIX.md', 'LINEUP-MATRIX.md', 'TABLE-DIARY.md', 'FAIR-START.md', 'ATTACKS.md', 'RALLY.md'):
        files[f'{NOTES}/{name}'] = staged(ROOT / name)
    for study in ('swings.mjs','swings.jsonl','swings-v31.jsonl','full-teams.md','full-teams.mjs','mixed-table.md','mixed-table.mjs',
                  'slide','late-swap','targeting','swing-decks','rally-cooldown.mjs','RALLY-COOLDOWN.md','rally-three.mjs','count-confirmation','standings','defender'):
        file=ROOT/'simulations'/study
        for sub in sorted(file.rglob('*')) if file.is_dir() else (file,):
            if sub.is_file() and sub.suffix in {'.md','.mjs','.json','.jsonl','.csv'}:
                files[f'{NOTES}/'+sub.relative_to(ROOT).as_posix()]=sub
    cards = sorted((stage / 'Cards').glob('*.png'))
    require(len(cards) == 17 and sum(p.name.endswith(' Des.png') for p in cards) == 16
            and stage / 'Cards/Card Back.png' in cards,
            f'Expected 16 Des faces and Card Back.png in {stage / "Cards"}')
    for card in cards:
        files[f'{ART}/Cards/{card.name}'] = card
    # Include only the current seven teams, even when testing in an older checkout.
    listed = json.loads((BOXES / 'manifest.json').read_text(encoding='utf8'))
    models = sorted(BOXES / item['glb'] for item in listed)
    require(len(models) == 7 and len({frozenset(i['cast']) for i in listed}) == 7,
            'Expected seven different six-person casts')
    for entry in listed:
        art = entry['id'] + '.png'
        files[f'{ART}/Originals/Boxes/{art}'] = ROOT/'artwork/posters'/art
        if entry['id'] == listed[0]['id']:
            continue
        slug = entry['id'] + '.pdf'
        files[f'{PRESS}/Other-boxes/{slug}'] = PRINT / 'wraps' / slug
        PDFS[slug] = (PRESS, 1, WRAP)
    for model in models:
        files[f'{MODELS}/{model.name}'] = model
    require(len({p.name.casefold() for p in models}) == len(models), 'Duplicate model name')
    missing = [str(p) for p in files.values() if not p.is_file() or not p.stat().st_size]
    require(not missing, 'Missing or empty files\n'+'\n'.join(missing))
    return files


def validate(path):
    if path.suffix == '.pdf':
        if path.name == 'print-all.pdf':
            pages = PdfReader(path).pages
            sizes = [(180, 252)] * 144 + [WRAP] + [LETTER] * 19
            require(len(pages) == len(sizes) and all(tuple(page.mediabox) == (0,0,*sz)
                    for page,sz in zip(pages,sizes)), 'Rebuild the mixed-size print book')
            return
        _, count, size = PDFS[path.name]
        reader = PdfReader(path)
        require(len(reader.pages) == count, f'{path} requires {count} pages')
        for i, page in enumerate(reader.pages):
            sheet = WRAP if path.name == 'Des-Minuteman-Tuck-Box.pdf' and i == 2 else size
            require(tuple(page.mediabox) == (0, 0, *sheet) and not page.rotation,
                    f'Unexpected page dimensions in {path}')
    elif path.suffix == '.png':
        with Image.open(path) as image:
            require(image.format == 'PNG', f'Expected PNG in {path}')
            if path.name != 'card-lineup.png' and 'artwork' not in path.parts:
                require(image.size == (750, 1050), f'Expected 750 × 1050 pixels in {path}')
            image.verify()
    elif path.suffix == '.glb':
        data = path.read_bytes()
        magic, version, length, size, chunk = struct.unpack_from('<4sIII4s', data)
        require((magic, version, length, chunk) == (b'glTF', 2, len(data), b'JSON'),
                f'Invalid GLB in {path}')
        doc = json.loads(data[20:20+size])
        require(len(doc['images']) == 6 and all('bufferView' in im for im in doc['images'])
                and all('uri' not in b for b in doc['buffers']), f'Missing embedded art in {path}')
    elif path.suffix == '.html':
        text = path.read_text(encoding='utf8')
        if path.name in ('boxes.html', 'backs.html'):
            require('data:image/' in text and 'fetch(' not in text, f'Incomplete offline gallery {path}')
            return
        entry = 'arcade' if path.name == 'lineup.html' else 'deck'
        require(f'import(urls.{entry})' in text and 'data:image/' in text
                and text.rstrip().lower().endswith('</html>'), f'Incomplete offline build in {path}')


def notes(path, files):
    # Retarget references in the ZIP copy only. Keep online links and anchors.
    if path.is_relative_to(ROOT/'simulations'):
        return path.read_text(encoding='utf8').replace('../../design/lineup/test-pair.pdf','../../test-pair.pdf')
    links = {Path(dest).name: posixpath.relpath(dest, NOTES) for dest in files}


    def rewrite(match):
        target, _, anchor = match.group(1).partition('#')
        if not target or ':' in target:
            return match.group()
        link = links.get(Path(target).name)
        if not link:
            link = 'https://github.com/alexqmcdonnell/des-game/blob/main/'+target
        return ']('+link+('#'+anchor if anchor else '')+')'

    return re.sub(r'\]\(([^()\s]+)\)', rewrite, path.read_text(encoding='utf8'))


def home(page="review.html"):
    """Use the same review page for print and screen. Embed every preview."""
    html = (ROOT/page).read_text()
    css = (ROOT/'review.css').read_text()

    def uri(name):
        file = ROOT / name.split('?')[0].replace('%20',' ')
        mime = mimetypes.guess_type(file.name)[0]
        return 'data:' + mime + ';base64,' + base64.b64encode(file.read_bytes()).decode('ascii')

    css = re.sub(r'url\((fonts/[^)]+)\)', lambda m:'url('+uri(m[1])+')',css)
    html = re.sub(r'<link rel="stylesheet" [^>]+>',lambda _: '<style>'+css+'</style>',html)
    html = re.sub(r'src="([^"]+)"',lambda m:'src="'+uri(m[1])+'"',html)
    if page=='swipe.html':
        html = re.sub(r'url\((fonts/[^)]+)\)',lambda m:'url('+uri(m[1])+')',html)
        html = html.replace('design/lineup/faces/',ART+'/Cards/')
        html = re.sub(r"^ im\.src=(.*?\+)'\.png\?v=.*$", r" im.src=\1'.png'", html, flags=re.M)
    def link(m):
        raw = m[1]
        target = raw.split('?')[0]
        name = Path(target).name
        if target == 'review.html':
            target='Start%20here.html'
        elif target in ('report.html','guide.html','swipe.html'):
            target=target.capitalize() + ('#'+raw.split('#',1)[1] if '#' in raw else '')
        elif target == './':
            target = PLAY+'/lineup.html'
        elif target in ('cards.html','boxes.html','backs.html'):
            target = PLAY+'/'+(TITLE+'-Gallery.html' if target=='cards.html' else target)
        elif target == 'design/lineup/print-all.pdf':
            target = name
        elif target == 'design/lineup/card-lineup.png':
            target = ART+'/'+name
        elif name in PDFS:
            target = PDFS[name][0]+'/'+name
        elif target.startswith('https://github.com/alexqmcdonnell/des-game/blob/main/simulations/'):
            target=NOTES+'/simulations/'+target.split('/simulations/')[1]
        elif target.startswith('https://github.com/') and name.endswith('.md'):
            target = NOTES+'/'+name
        else:
            target = raw
        return 'href="'+target+'"'
    html = re.sub(r'href="([^"]+)"',link,html)
    html = html.replace('Game notes <small>GitHub</small>', 'Game notes').replace('Game notes on GitHub','Game notes')
    return re.sub(r'<!-- online-only -->[\s\S]*?<!-- /online-only -->','',html)


def build(stage, output):
    files = collect(stage)
    for path in files.values():
        validate(path)
    require(output.suffix.lower() == '.zip', 'Output must end in .zip')
    output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=output.parent) as tmp:
        archive = Path(tmp) / output.name
        with ZipFile(archive, 'w', compression=ZIP_DEFLATED, compresslevel=4) as dest:
            dest.writestr(TITLE+'/README.txt', README)
            dest.writestr(TITLE+'/Start here.html',home())
            dest.writestr(TITLE+'/Guide.html',home('guide.html'))
            dest.writestr(TITLE+'/Report.html',home('report.html'))
            dest.writestr(TITLE+'/Swipe.html',home('swipe.html'))
            for name, source in sorted(files.items()):
                target = TITLE+'/'+name
                if source.suffix == '.html' and source.name in ('lineup.html', TITLE+'-Gallery.html'):
                    html = source.read_text().replace('https://desgame.ca/review.html','../Start%20here.html')
                    html = html.replace('https://desgame.ca/boxes.html','boxes.html')
                    html = html.replace('href="https://desgame.ca/"','href="../Start%20here.html"')
                    dest.writestr(target,html)
                elif source.suffix == '.md':
                    dest.writestr(target, notes(source, files))
                else:
                    compression = ZIP_STORED if source.suffix in ('.glb', '.png') else ZIP_DEFLATED
                    dest.write(source, target, compress_type=compression)
        with ZipFile(archive) as check:
            require(len(check.infolist()) == len(files)+5, 'Incorrect file count')
            corrupt = check.testzip()
            require(corrupt is None, f'ZIP checksum failed for {corrupt}')
        archive.replace(output)
    print(f'Checked {len(files)+5} files in {output} ({output.stat().st_size / 1e6:.1f} MB)')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('staging', type=Path)
    cli.add_argument('--output', type=Path, default=ROOT.parent / (TITLE+'.zip'))
    args = cli.parse_args()
    try:
        build(args.staging, args.output)
    except (OSError, ValueError) as error:
        cli.error(str(error))
