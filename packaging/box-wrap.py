"""Place the six edition.cjs masters on the PrintVie 72-card tuck template.

From the repository root, render the masters with node packaging/edition.cjs --72,
then run python3 packaging/box-wrap.py. By default Headliner supplies the shop
artwork and a separate position proof. Other editions get clean wraps only.

For a single local test with fold guides, for example:
    python3 packaging/box-wrap.py premiere --output /tmp/wraps --proofs

Requires Python 3, Pillow, ReportLab and PyMuPDF. All dimensions use the same
150 dpi template coordinates as printvie.py. Print the clean PDF at 100%.
"""

import argparse
import runpy
import sys
from pathlib import Path

import fitz
from PIL import Image

sys.dont_write_bytecode = True
import printvie as die

# Use the exact fold rectangles that the 3D exporter uses to sample artwork.
models = runpy.run_path(str(Path(__file__).with_name('build-models.py')))
FACES, EDITIONS = models['FACES'], models['EDITIONS']
SIZES = {'front': (774, 1072), 'back': (774, 1072),
         'left': (310, 1072), 'right': (310, 1072),
         'top': (774, 310), 'bottom': (774, 310)}


def inspect(folder):
    """Check the full-resolution inputs and sample the solid rear stock color."""
    if (folder / 'count.json').read_text().strip() != '72':
        raise ValueError('Render PrintVie panels with node packaging/edition.cjs --72')
    for face, expected in SIZES.items():
        path = folder / (face + '.png')
        with Image.open(path) as image:
            if image.size != expected:
                raise ValueError(f'{path} is {image.size}, expected {expected}')
            if face == 'back':
                # The unprinted edge is independent of text, portraits and trim.
                strip = image.crop((0, 0, image.width, 8)).convert('RGB')
                ink = max(strip.getcolors(strip.width * strip.height))[1]
                # Centered notch reaches ~84 source pixels below the top fold.
                pocket = image.crop((306, 0, 468, 91)).convert('RGB')
                if pocket.getcolors(1) is None:
                    print(f'Check {folder.name} back title near the thumb notch.',
                          file=sys.stderr)
    return '#%02x%02x%02x' % ink


def artwork(folder, ink):
    die.start()
    # Color the entire bleed, including glue flap, dust flaps and both tongues.
    # An outer stroke covers the perimeter even with raster edge rounding.
    die.fill(ink)
    die.pen(ink, 4)
    die.c.drawPath(die.bleed, stroke=1, fill=1)
    die.c.clipPath(die.bleed, stroke=0)
    for face, ((left, top, right, bottom), *_) in FACES.items():
        # The six PNGs are in sheet orientation. Only the GLB export rotates
        # the bottom panel for viewing from below. Never rotate it twice.
        die.image(folder / (face + '.png'), left, top, right - left, bottom - top)
    return die.finish()


def save(target, art, guides=None):
    target.parent.mkdir(parents=True, exist_ok=True)
    with fitz.open() as doc:
        page = doc.new_page(width=1368, height=936)
        layer = doc.add_ocg('addYourDesign', on=1)
        page.show_pdf_page(page.rect, art, 0, oc=layer)
        if guides is not None:
            layer = doc.add_ocg('hiddenLayerWhenFinished', on=1)
            page.show_pdf_page(page.rect, guides, 0, oc=layer)
        doc.set_metadata({
            'title': 'Des of All Trades | PrintVie 72 | ' + target.stem,
            'subject': 'Position proof only' if guides is not None
                       else '19 x 13 inch sheet, unscaled 72-card tuck template',
        })
        doc.save(target, garbage=4, deflate=True)
    print(target)


def export(source, output, editions, proofs=False):
    # Validate every requested master before replacing existing press files.
    colors = {slug: inspect(source / slug) for slug in editions}
    with die.proof() as guides:
        for slug, ink in colors.items():
            lead = slug == EDITIONS[0]
            clean = output / ('printvie-72.pdf' if lead else f'wraps/{slug}.pdf')
            proof = output / ('printvie-proof.pdf' if lead else f'wraps/{slug}-proof.pdf')
            with artwork(source / slug, ink) as art:
                save(clean, art)
                if lead or proofs:
                    save(proof, art, guides)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('editions', nargs='*', help='Edition folder names. Defaults to all seven.')
    parser.add_argument('--input', type=Path, default=die.ROOT.parent / 'box-variations')
    parser.add_argument('--output', type=Path, default=die.ROOT / 'design/lineup')
    parser.add_argument('--proofs', action='store_true', help='Include a separate proof for every edition.')
    args = parser.parse_args()
    if any(not name.isalnum() for name in args.editions):
        parser.error('Use plain edition names.')
    export(args.input, args.output, args.editions or EDITIONS, args.proofs)
