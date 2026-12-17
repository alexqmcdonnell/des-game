"""Publish the two-page family cover book after building the 3D box manifest.

Run python3 packaging/cover-book.py --back "/path/to/Cards/Card Back.png".
Requires Node, ReportLab, fontTools, Brotli and Pillow.
"""
import argparse
import json
import subprocess
from io import BytesIO
from pathlib import Path

from fontTools.ttLib import TTFont as Font
from PIL import Image
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

root = Path(__file__).resolve().parents[1]
folder = root / 'design/boxes'
site = 'https://alexqmcdonnell.github.io/des-game/'
ink, blue, peach, ivory = '#102139', '#224d70', '#ffbc99', '#fffbf0'
width, height = 1160, 620
panel = 240
bottom = 164

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--back', type=Path, default=Path('/tmp/set30/Cards/Card Back.png'),
                    help='Poker-size raster proof from export-cards.cjs')
back = parser.parse_args().back

covers = json.loads((folder / 'manifest.json').read_text())
casts = {frozenset(c['cast']) for c in covers}
roles = {0, 1, 4, 6, 7, 8, 13}
if (len(covers) != 7 or any(len(c['cast']) != 6 for c in covers)
        or casts != {frozenset(roles - {i}) for i in roles}):
    raise ValueError('Rebuild the seven distinct casts in design/boxes/manifest.json.')
names = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
    "import {cards} from './lineup-cards.mjs';console.log(JSON.stringify(cards.map(c=>c.name.slice(0,-4))))"], cwd=root))
with Image.open(back) as image:
    if image.width * 7 != image.height * 5:
        raise ValueError('Expected a 5:7 card back.')

for family, src in [('Title', 'title/bungee'), ('Body', 'body/bitter'), ('Bold', 'body/bitter-bold')]:
    font = Font(root / f'fonts/samples/{src}.woff2')
    font.flavor = None
    buf = BytesIO()
    font.save(buf)
    fm.registerFont(TTFont(family, BytesIO(buf.getvalue())))

pdf = Canvas(str(root / 'design/lineup/cover-book.pdf'), pagesize=(width, height), invariant=True)
pdf.setTitle('Des of All Trades | Family cover book')
pdf.setAuthor('Des of All Trades')


def box(x, y, w, h, color, radius=0):
    pdf.setFillColor(HexColor(color))
    pdf.roundRect(x, y, w, h, radius, stroke=0, fill=1)


def label(x, y, words, face='Body', size=14, color=ink, align='left'):
    pdf.setFillColor(HexColor(color))
    pdf.setFont(face, size)
    {'left': pdf.drawString, 'right': pdf.drawRightString}[align](x, y, words)


def header(page, title, subtitle):
    box(0, 0, width, height, ivory)
    box(0, 516, width, 104, ink)
    label(34, 577, 'DES OF ALL TRADES', 'Title', 17, peach)
    label(34, 536, title, 'Title', 33, ivory)
    label(1126, 577, f'COVER BOOK     /     0{page}', 'Title', 15, peach, 'right')
    label(1126, 540, subtitle, 'Body', 16, ivory, 'right')
    box(34, 43, 1092, 1, '#d6d0c3')
    label(34, 17, 'Select any cover to spin the box in 3D.', 'Bold', 13, blue)
    label(1126, 17, 'For Des and everyone trying to keep up.', 'Body', 13, blue, 'right')


def cover(c, column):
    x = 34 + column * 284
    h = panel * 1072 / 774
    box(x + 3, bottom - 4, panel, h, '#d8d2c6')
    pdf.drawImage(str(folder / c['front']), x, bottom, panel, h)
    label(x, 131, c['name'], 'Title', 21)
    for k, role in enumerate(c['cast']):
        label(x + (k % 2) * 124, 104 - (k // 2) * 21, names[role], 'Body', 15, blue)
    pdf.linkURL(site + 'boxes.html?box=' + c['id'], (x, 53, x + panel, bottom + h))


def reverse():
    x = 34 + 3 * 284
    h = panel * 1072 / 774
    w = h * 5 / 7
    box(x + 3, bottom - 4, w, h, '#d8d2c6', 13)
    pdf.drawImage(str(back), x, bottom, w, h, mask='auto')
    label(x, 131, 'Card back', 'Title', 21)
    label(x, 104, 'One design for all 72 cards', 'Body', 15, blue)
    label(x, 83, 'Poker size · 2½ × 3½ inches', 'Body', 15, blue)
    label(x, 62, 'Open the card gallery', 'Bold', 14, blue)
    pdf.linkURL(site + 'cards.html', (x, 53, x + panel, bottom + h))


header(1, 'Seven teams of six', 'Which Des gets the night off on each cover?')
for index, item in enumerate(covers[:4]):
    cover(item, index)
pdf.showPage()
header(2, 'The rest of the cast', 'Seven boxes, one deck. Every Des gets a turn.')
for index, item in enumerate(covers[4:]):
    cover(item, index)
reverse()
pdf.showPage()
pdf.save()
