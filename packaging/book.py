"""Assemble the print book without scaling or rasterizing a PDF page.

Run `python3 packaging/book.py` after rebuilding the six source PDFs in
design/lineup. Requires Node.js, pypdf 6 and Pillow. Output is print-all.pdf
in that directory. The production deck starts on page 1. For home printing,
select only pages 149–164 at actual size, duplex, flipping on the long edge.
"""

import json
import subprocess
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject

ROOT = Path(__file__).resolve().parents[1]
PRINT = ROOT / 'design/lineup'
POKER, WRAP, LETTER = (180, 252), (1368, 936), (612, 792)
SECTIONS = [
    ('deck-72', 144, POKER, 'Production deck · 72 cards · 2½ × 3½ in'),
    ('printvie-72', 1, WRAP, 'PrintVie box wrap · 19 × 13 in'),
    ('family-guide', 2, LETTER, 'Family guide · Front and back'),
    ('scorepad', 1, LETTER, 'Scorepad · US Letter'),
    ('cards', 8, LETTER, 'Home alternative · US Letter · pages 149–164'),
    ('home-backs', 1, LETTER, None),
]


def require(ok, message):
    if not ok:
        raise ValueError(message)


def roles():
    js = "import {cards} from './lineup-cards.mjs';console.log(JSON.stringify(cards))"
    cards = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js], cwd=ROOT))
    order = [card['name'] for card in cards for _ in range(card['count'])]
    require(len(order) == 72 and len(set(order)) == 16 and order[0] == 'Doctor Des',
            'Expected 72 cards in 16 roles, beginning with Doctor Des')
    return order


def dimensions(page, size, label):
    require(not page.rotation and page.user_unit == 1 and all(
        tuple(box) == (0, 0, *size) for box in (page.mediabox, page.cropbox, page.trimbox)
    ), f'Unexpected page size or rotation on {label}')


def wrap_art_only(book):
    layers = book.root_object['/OCProperties']['/OCGs']
    require([x.get_object()['/Name'] for x in layers] == ['addYourDesign'],
            'Expected the PrintVie artwork layer only. Check for proof lines.')


def placements(page, count):
    names = [args[0] for args, op in page.get_contents().operations if op == b'Do']
    require(len(names) == count, f'Expected {count} card images on this page')
    return names


def pixels(obj):
    """Compare Chrome and ReportLab images, ignoring RGB hidden by transparency."""
    size = (750, 1050)
    require(obj['/Subtype'] == '/Image' and (obj['/Width'], obj['/Height']) == size
            and obj['/BitsPerComponent'] == 8, 'Expected a 300 ppi poker face')
    image = Image.frombytes('RGB', size, obj.get_data())
    image.putalpha(Image.frombytes('L', size, obj['/SMask'].get_data()))
    return sha256(image.convert('RGBa').tobytes()).digest()


def build():
    order = roles()
    sides = [name for role in order for name in (role, 'Back')]
    books = {}
    for name, count, size, _ in SECTIONS:
        reader = books[name] = PdfReader(PRINT / (name + '.pdf'))
        require(len(reader.pages) == count, f'Expected {count} pages in {name}.pdf')
        for n, page in enumerate(reader.pages, 1):
            dimensions(page, size, f'{name}.pdf page {n}')
    wrap_art_only(books['printvie-72'])

    writer = PdfWriter()
    writer.pdf_header = '%PDF-1.7'
    writer.add_metadata({'/Title': 'Des of All Trades · Print book', '/Author': 'Des of All Trades'})
    bookmarks, originals, artwork, hashes = [], [], {}, {}
    parents = []

    def mark(label, parent=None):
        index = len(writer.pages)
        bookmarks.append((label, index))
        parents.append(parent)
        return len(bookmarks) - 1

    def copy(page, size, expected=()):
        writer.add_page(page)
        originals.append((page.get_contents().get_data(), size, expected))

    mark_deck = mark(SECTIONS[0][3])
    for i, (page, side) in enumerate(zip(books['deck-72'].pages, sides)):
        ref = page['/Resources']['/XObject'].raw_get(placements(page, 1)[0])
        if side not in artwork:
            if side != 'Back':
                mark(side, mark_deck)
            artwork[side] = ref
            hashes[side] = pixels(ref.get_object())
        require(artwork[side] == ref, f'Wrong card order at production page {i+1}')
        copy(page, POKER, [side])
    require(len(set(hashes.values())) == 17, 'Expected 16 different fronts and one back')

    for name, _, size, title in SECTIONS[1:4]:
        mark(title)
        for sheet in books[name].pages:
            copy(sheet, size)
    # Keep the source artwork layer visible and printable in the combined file.
    oc = books['printvie-72'].root_object['/OCProperties']
    writer.root_object[NameObject('/OCProperties')] = oc.clone(writer)

    # Reuse the same production images for every copy, including Letter sheets.
    # The original Letter content streams keep all nine placements and cut marks.
    home = mark(SECTIONS[4][3])
    matched = {}
    for sheet, front in enumerate(books['cards'].pages):
        start = sheet * 9
        mark(f'Sheet {sheet+1} · cards {start+1}–{start+9}', home)
        for page, names in [(front, order[start:start+9]), (books['home-backs'].pages[0], ['Back']*9)]:
            images = page['/Resources']['/XObject']
            for key, side in zip(placements(page, 9), names):
                ref = images.raw_get(key)
                if ref == artwork[side]:
                    continue
                if ref not in matched:
                    matched[ref] = pixels(ref.get_object())
                require(matched[ref] == hashes[side], f'Sheet {sheet+1} differs from {side}')
                images[key] = artwork[side]
            copy(page, LETTER, names)

    # Resolve bookmarks only once their destination pages have been copied.
    outline = []
    for (title, index), parent in zip(bookmarks, parents):
        target = None if parent is None else outline[parent]
        outline.append(writer.add_outline_item(title, index, parent=target, is_open=False))

    output = PRINT / 'print-all.pdf'
    with TemporaryDirectory(dir=PRINT) as folder:
        temp = Path(folder) / output.name
        writer.write(temp)
        verify(temp, bookmarks, originals, hashes)
        temp.replace(output)
    print(f'{output} · {output.stat().st_size/1048576:.1f} MiB · 164 pages · {len(bookmarks)} bookmarks')


def verify(path, bookmarks, originals, hashes):
    book = PdfReader(path)
    require(len(book.pages) == len(originals) == 164, 'Missing pages')
    wrap_art_only(book)

    def destinations(items):
        for item in items:
            if isinstance(item, list):
                yield from destinations(item)
            else:
                yield item.title, book.get_destination_page_number(item)

    require(list(destinations(book.outline)) == bookmarks, 'Unexpected bookmark destinations')
    refs = {}
    for n, (page, (content, size, names)) in enumerate(zip(book.pages, originals), 1):
        dimensions(page, size, f'output page {n}')
        require(page.get_contents().get_data() == content, f'Page {n} placement changed')
        if not names:
            continue
        for key, side in zip(placements(page, len(names)), names):
            ref = page['/Resources']['/XObject'].raw_get(key)
            if side not in refs:
                require(pixels(ref.get_object()) == hashes[side], f'Wrong image on page {n}')
                refs[side] = ref
            require(refs[side] == ref, f'Wrong or duplicated card artwork on page {n}')


if __name__ == '__main__':
    build()
