"""Build or verify the Minuteman duplex deck from the same faces as Swipe."""
import argparse
from pathlib import Path
from runpy import run_path
from tempfile import TemporaryDirectory

import fitz
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
FACES = ROOT/'design/lineup/faces'
OUTPUT = ROOT/'print/Des-Minuteman-90-Cards.pdf'
deck = run_path(str(ROOT/'packaging/print-deck.py'))
PAGE = fitz.Rect(0, 0, 234, 306)
TRIM = fitz.Rect(27, 27, 207, 279)
BLEED = fitz.Rect(18, 18, 216, 288)
# Crop marks stop 3 pt short of the bleed and 4 pt short of the paper edge.
MARKS = [(x, y, x + dx, y + dy)
         for a, b in ((27, -1), (207, 1)) for c, d in ((27, -1), (279, 1))
         for x, y, dx, dy in ((a + b*12, c, b*11, 0), (a, c + d*12, 0, d*11))]


def navy(name):
    return (8, 28, 52) if name == deck['BACK'] else (8, 25, 44)


def build(path, sides):
    images = {}
    with fitz.open() as doc:
        doc.set_metadata(dict(title='Des of All Trades | Minuteman | 90 cards',
                              subject='Alternating fronts and backs. Print at 100%. Trim to 2.5 x 3.5 inches.'))
        for name in sides:
            page = doc.new_page(width=PAGE.width, height=PAGE.height)
            page.set_trimbox(TRIM)
            page.set_bleedbox(BLEED)
            page.draw_rect((-1, -1, 235, 307), color=None, fill=tuple(v/255 for v in navy(name)))
            if name in images:
                page.insert_image(TRIM, xref=images[name])
            else:
                images[name] = page.insert_image(TRIM, filename=str(FACES/name))
            for x, y, u, v in MARKS:
                page.draw_line((x, y), (u, v), color=(.82,), width=.45)
        doc.save(path, garbage=4, deflate=True, no_new_id=True)


def verify(path, sides):
    seen = {}
    with fitz.open(path) as doc:
        if len(doc) != len(sides):
            raise ValueError('Expected 180 pages')
        for page, expected in zip(doc, sides):
            label = f'Page {page.number+1} ({expected})'
            if (page.rotation or page.rect != PAGE or page.mediabox != PAGE or
                    page.trimbox != TRIM or page.bleedbox != BLEED):
                raise ValueError(f'{label} has incorrect trim or bleed')
            bg, *marks = page.get_drawings()
            if (not bg['rect'].contains(PAGE) or tuple(round(x*255) for x in bg['fill']) != navy(expected)
                    or [(*a, *b) for mark in marks for op, a, b in mark['items'] if op == 'l'] != MARKS):
                raise ValueError(f'{label} needs full navy and eight crop marks')
            image, = page.get_image_info(xrefs=True)
            ref = image['xref']
            if image['transform'] != (180, 0, 0, 252, 27, 27) or not ref:
                raise ValueError(f'{label} has a misplaced face')
            if ref not in seen:
                with Image.open(FACES/expected) as png:
                    if (png.mode != 'RGB' or png.size != deck['PIXELS'] or
                            (image['width'],image['height']) != png.size or
                            doc.xref_stream(ref) != png.tobytes()):
                        raise ValueError(f'{label} differs from its 300 ppi gallery face')
                    w, h = png.size
                    for rect in [(0,0,w,4), (0,h-4,w,h), (0,0,4,h), (w-4,0,w,h)]:
                        edge = png.crop(rect)
                        if edge.getcolors(1) != [(edge.width*edge.height, navy(expected))]:
                            raise ValueError(f'{label} has a break in the navy edge')
                seen[ref] = expected
            if seen[ref] != expected:
                raise ValueError(f'{label} contains {seen[ref]}')
    print('Verified 90 alternating pairs, 20 roles, exact face and back pixels, navy, trim, bleed and crop marks.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='Verify the existing PDF without rebuilding')
    sides = deck['sequence']()
    if parser.parse_args().check:
        verify(OUTPUT, sides)
    else:
        with TemporaryDirectory(dir=OUTPUT.parent) as stage:
            pdf = Path(stage)/OUTPUT.name
            build(pdf, sides)
            verify(pdf, sides)
            pdf.replace(OUTPUT)
