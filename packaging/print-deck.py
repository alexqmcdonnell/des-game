"""Build a 90-card duplex PDF from the PNGs made by export-cards.cjs.

Run python3 packaging/print-deck.py after node export-cards.cjs --png-only.
Dependencies: Node, Python with Pillow, ReportLab and pypdf.
"""
import argparse
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image, ImageChops
from pypdf import PdfReader
from reportlab import rl_config
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
SIZE = (180, 252)  # 2.5 x 3.5 in, at 72 points/inch
PIXELS = (750, 1050)  # 300 pixels/inch
BACK = 'Card Back.png'


def sequence():
    # Read the actual role names, order and quantities from the game.
    query = "import {cards} from './lineup-cards.mjs';console.log(JSON.stringify(cards))"
    cards = json.loads(subprocess.check_output(
        ['node', '--input-type=module', '-e', query], cwd=ROOT))
    faces = [c['name'] + '.png' for c in cards for _ in range(c['count'])]
    if len(faces) != 90 or len(set(faces)) != 20:
        raise ValueError('Expected 90 cards across 20 roles')
    return [side for front in faces for side in (front, BACK)]


def verify(pdf, folder, sides):
    # Check all 180 placements, comparing each unique embedded RGB image and
    # its square edges to the uncompressed pixels in the source PNG.
    reader = PdfReader(pdf)
    if len(reader.pages) != len(sides):
        raise ValueError('Page count differs from deck')
    checked = {}
    for number, (page, name) in enumerate(zip(reader.pages, sides), 1):
        if (page.rotation or any(tuple(box) != (0, 0, *SIZE) for box in
                                 (page.mediabox, page.cropbox, page.trimbox))):
            raise ValueError(f'Page {number} is not poker size')
        operations = page.get_contents().operations
        matrices = [tuple(args) for args, op in operations if op == b'cm']
        images = [args[0] for args, op in operations if op == b'Do']
        if (matrices != [(1, 0, 0, 1, 0, 0), (180, 0, 0, 252, 0, 0)]
                or len(images) != 1):
            raise ValueError(f'Unexpected image placement on page {number}')
        image = page['/Resources']['/XObject'][images[0]]
        ref = image.indirect_reference.idnum
        if ref not in checked:
            with Image.open(folder / name) as png:
                if ((image['/Width'], image['/Height']) != PIXELS or
                        '/SMask' in image or '/Mask' in image or png.mode != 'RGB' or
                        image.get_data() != png.tobytes()):
                    raise ValueError(f'Page {number} differs from {name}')
                navy = '#081c34' if name == BACK else '#08192c'
                # Verify every pixel in the outermost strip, including all four corners.
                w, h = PIXELS
                for rect in [(0,0,w,4), (0,h-4,w,h), (0,0,4,h), (w-4,0,w,h)]:
                    edge = png.crop(rect)
                    if ImageChops.difference(edge, Image.new('RGB',edge.size,navy)).getbbox():
                        raise ValueError(f'Page {number} has a gap in its navy border')
            checked[ref] = name
        if checked[ref] != name:
            raise ValueError(f'Wrong side on page {number}, expected {name}')


def letter_backs(output, png):
    """Center nine backs on the same trim marks as print-dream.cjs."""
    c = Canvas(str(output), pagesize=(612, 792), invariant=True)
    c.setTitle('Des of All Trades | US Letter | Card backs')
    c.setAuthor('Des of All Trades')
    for x in (36, 216, 396):
        for y in (18, 270, 522):
            c.drawImage(str(png), x, y, *SIZE, mask='auto')
    c.setStrokeColorRGB(.37, .4, .44)
    c.setLineWidth(.4125)
    for x in (36, 216, 396, 576):
        for y in (18, 270, 522, 774):
            c.line(x - 3.75, y, x + 3.75, y)
            c.line(x, y - 3.75, x, y + 3.75)
    c.showPage()
    c.save()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cards', type=Path, default=ROOT.parent / 'Cards')
    parser.add_argument('--output', type=Path, default=ROOT / 'design/lineup/deck-90.pdf')
    parser.add_argument('--letter-backs', type=Path, help='Optional nine-up reverse sheet for US Letter')
    args = parser.parse_args()
    sides = sequence()
    for name in set(sides):
        with Image.open(args.cards / name) as png:
            if png.format != 'PNG' or png.size != PIXELS:
                raise ValueError(f'Expected a 750 x 1050 PNG for {name}')
    args.output.parent.mkdir(exist_ok=True, parents=True)
    rl_config.useA85 = False
    with TemporaryDirectory(dir=args.output.parent) as tmp:
        pdf = Path(tmp) / 'deck.pdf'
        canvas = Canvas(str(pdf), pagesize=SIZE, invariant=True, pageCompression=1,
                        pdfVersion=(1, 4))
        canvas.setTitle('Des of All Trades | 90 cards')
        canvas.setAuthor('Des of All Trades')
        for side in sides:
            canvas.drawImage(str(args.cards / side), 0, 0, *SIZE, mask='auto')
            canvas.showPage()
        canvas.save()
        verify(pdf, args.cards, sides)
        pdf.replace(args.output)
    if args.letter_backs:
        args.letter_backs.parent.mkdir(exist_ok=True, parents=True)
        letter_backs(args.letter_backs, args.cards / BACK)
    print(f'Verified {len(sides)} pages at 300 ppi in {args.output}')


if __name__ == '__main__':
    main()
