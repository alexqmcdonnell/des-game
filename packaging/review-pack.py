"""Build and check the Des of All Trades review ZIP. Requires Python, Pillow and pypdf.

python3 packaging/review-pack.py /tmp/set30 [--output /path/to/review.zip]

Stage Cards/*.png, lineup.html and Des-of-All-Trades-Gallery.html together.
Print files and notes come from the repository unless a file of the same
name is staged alongside the HTML. The package excludes other staging files.
"""
import argparse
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
    'cards.pdf': (HOME, 8, LETTER),
    'home-backs.pdf': (HOME, 1, LETTER),
    'family-guide.pdf': (HOME, 1, LETTER),
    'cover-book.pdf': (ART, 2, (1160, 620)),
    'scorepad.pdf': (HOME, 1, LETTER),
    'deck-72.pdf': (PRESS, 144, (180, 252)),
    'printvie-72.pdf': (PRESS, 1, WRAP),
    'printvie-proof.pdf': (PRESS, 1, WRAP),
}
README = """DES OF ALL TRADES
2–6 players  /  72 cards

Extract this folder first.

01  PLAY
Open lineup.html in a browser to play offline against the computer.
Open Des-of-All-Trades-Gallery.html to browse individual cards.

02  PRINT AT HOME
Read family-guide.pdf to get started. Print cards.pdf once on eight
US Letter sheets at 100% actual size. Each sheet has nine cards.
Use opaque sleeves, or print home-backs.pdf on the reverse of every
sheet. Check alignment on one sheet before printing the rest. Trim to
2.5 × 3.5 inches. Print scorepad.pdf and bring a pencil.

03  PRODUCTION
deck-72.pdf contains 144 poker-size pages, alternating front and back.
printvie-72.pdf is the clean Premiere box wrap. The six other print
wraps are in Other-boxes. Use printvie-proof.pdf only to
check the fold and cut positions. Confirm printer specifications first.

04  ARTWORK
cover-book.pdf compares the seven teams and links to the live 3D boxes.
card-lineup.png shows all 16 roles. Cards contains one 300 ppi PNG per
design and a common back. Use the print sheets for playable quantities.

05  BOX MODELS
Open a .glb file in a 3D viewer to turn the box. Textures are embedded.

06  NOTES
Start with lineup.md for the full rules. ATTACKS.md, RALLY.md and PLAYNOTES.md
cover interactions and playtesting. Open these files in a text editor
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
             for name in ('lineup.html', TITLE+'-Gallery.html')}
    for name, (folder, _, _) in PDFS.items():
        files[f'{folder}/{name}'] = staged(PRINT / name)
    files[f'{ART}/card-lineup.png'] = staged(PRINT / 'card-lineup.png')
    for name in ('lineup.md', 'ATTACKS.md', 'PLAYNOTES.md', 'RALLY.md', 'LINEUP-MATRIX.md'):
        files[f'{NOTES}/{name}'] = staged(ROOT / name)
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
        if entry['id'] == 'premiere':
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
        _, count, size = PDFS[path.name]
        reader = PdfReader(path)
        require(len(reader.pages) == count, f'{path} requires {count} pages')
        for page in reader.pages:
            require(tuple(page.mediabox) == (0, 0, *size) and not page.rotation,
                    f'Unexpected page dimensions in {path}')
    elif path.suffix == '.png':
        with Image.open(path) as image:
            require(image.format == 'PNG', f'Expected PNG in {path}')
            if path.name != 'card-lineup.png':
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
        entry = 'arcade' if path.name == 'lineup.html' else 'deck'
        require(f'import(urls.{entry})' in text and 'data:image/' in text
                and text.rstrip().lower().endswith('</html>'), f'Incomplete offline build in {path}')


def notes(path, files):
    # Retarget references in the ZIP copy only. Keep online links and anchors.
    links = {Path(dest).name: posixpath.relpath(dest, NOTES) for dest in files}
    links['backs.pdf'] = links['home-backs.pdf']

    def rewrite(match):
        target, _, anchor = match.group(1).partition('#')
        if not target or ':' in target:
            return match.group()
        link = links.get(Path(target).name)
        if not link:
            link = 'https://github.com/alexqmcdonnell/des-game/blob/main/'+target
        return ']('+link+('#'+anchor if anchor else '')+')'

    return re.sub(r'\]\(([^()\s]+)\)', rewrite, path.read_text(encoding='utf8'))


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
            for name, source in sorted(files.items()):
                target = TITLE+'/'+name
                if source.suffix == '.md':
                    dest.writestr(target, notes(source, files))
                else:
                    compression = ZIP_STORED if source.suffix in ('.glb', '.png') else ZIP_DEFLATED
                    dest.write(source, target, compress_type=compression)
        with ZipFile(archive) as check:
            require(len(check.infolist()) == len(files)+1, 'Incorrect file count')
            corrupt = check.testzip()
            require(corrupt is None, f'ZIP checksum failed for {corrupt}')
        archive.replace(output)
    print(f'Checked {len(files)+1} files in {output} ({output.stat().st_size / 1e6:.1f} MB)')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('staging', type=Path)
    cli.add_argument('--output', type=Path, default=ROOT.parent / (TITLE+'.zip'))
    args = cli.parse_args()
    try:
        build(args.staging, args.output)
    except (OSError, ValueError) as error:
        cli.error(str(error))
