"""Place the six Headliner panels on PrintVie's unscaled 32.5 mm tuck die."""
import argparse
from hashlib import sha256
from pathlib import Path
import re

import fitz

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'packaging/templates/printvie-poker-90.pdf'
OUT = ROOT / 'design/lineup'
INK = (26/255, 18/255, 64/255)
# Pixel coordinates on the original embedded 150 ppi template. The two
# covers have slightly different fold heights. Preserve the native offset.
PANELS = {
    'front': (1470.5, 706.5, 1857.5, 1241.5),
    'back': (892, 709, 1278, 1244),
    'left': (1278, 709, 1470.5, 1241.5),
    'right': (1857.5, 709, 2047, 1241.5),
    'top': (1472, 516, 1855.5, 706.5),
    'bottom': (893.5, 1244, 1276.8, 1434.5),
}
# Follow the red contour, including the glue flap, thumb cutout and tongues.
BLEED = """
M 785 718 L 891 691 L 1038 691 C 1052 691 1060 702 1063 715
C 1069 739 1101 739 1107 715 C 1111 699 1119 691 1133 691
L 1263 691 L 1263 665 L 1275 652 L 1279 541 L 1454 541 L 1456 478
C 1456 437 1480 410.5 1518 410.5 L 1810 410.5 C 1849 410.5 1872 437 1872 477
L 1873 541 L 2048 541 L 2053 652 L 2065 665 L 2065 1264 L 2058 1264
L 2058 1409.5 L 1857 1409.5 L 1853 1299 L 1841.5 1287 L 1841.5 1259
L 1486 1259 L 1486 1287 L 1474 1299 L 1470 1409.5 L 1295 1409.5 L 1293 1475
C 1293 1515 1270 1540 1231 1540 L 939 1540 C 900 1540 877 1515 877 1475
L 875.5 1258 L 785 1231
"""


def build(folder):
    if (folder/'count.json').read_text().strip() != '90':
        raise ValueError('Expect 90-card panels')
    if sha256(SOURCE.read_bytes()).hexdigest() != '2d37cd31402bac2346ca508e058bf70f28eb0a45283fa56694318c8d12333507':
        raise ValueError('Recheck the folds before using a different template')
    template = fitz.open(SOURCE)
    sheet = template[0].rect
    box = fitz.Rect(template[0].get_image_info()[0]['bbox'])
    scale = fitz.Rect(0, 0, 2850, 1950).torect(box)
    art = fitz.open()
    page = art.new_page(width=sheet.width, height=sheet.height)
    shape = page.new_shape()
    for op, coords in re.findall(r'([MLC])([^MLC]+)', BLEED):
        values = iter(map(float, coords.split()))
        points = [fitz.Point(x, y)*scale for x, y in zip(values, values)]
        if op == 'L':
            shape.draw_line(start, points[0])
        if op == 'C':
            shape.draw_bezier(start, *points)
        start = points[-1]
    shape.finish(width=6, lineJoin=1, color=INK, fill=INK, closePath=True)
    shape.commit()
    for name, bounds in PANELS.items():
        rect = fitz.Rect(bounds)*scale
        page.insert_image(rect, filename=str(folder/(name+'.png')), keep_proportion=False)
    for image in page.get_image_info():
        rect = fitz.Rect(image['bbox'])
        if min(image['width']/rect.width, image['height']/rect.height)*72 < 299.99:
            raise ValueError('Undersized panel')
    title = 'Des of All Trades | Headliner | PrintVie 90 cards'
    clean = fitz.open()
    press = clean.new_page(width=sheet.width, height=sheet.height)
    press.show_pdf_page(sheet, art, 0, oc=clean.add_ocg('addYourDesign'))
    clean.set_metadata({'title': title, 'author': 'Des of All Trades'})
    clean.save(OUT/'printvie-90.pdf', garbage=4, deflate=True, no_new_id=True)

    # Only the separate proof contains the vendor template. Place both PDF
    # pages at their native size, with the art translucent for registration.
    proof = fitz.open()
    p = proof.new_page(width=sheet.width, height=sheet.height)
    p.show_pdf_page(sheet, template, 0)
    p.show_pdf_page(sheet, art, 0)
    resources = int(proof.xref_get_key(p.xref, 'Resources')[1].split()[0])
    proof.xref_set_key(resources, 'ExtGState/Proof', '<< /ca 0.48 /CA 0.48 >>')
    stream = p.get_contents()[-1]
    proof.update_stream(stream, b'q /Proof gs\n'+proof.xref_stream(stream)+b'\nQ')
    p.insert_textbox((0, 116, sheet.width, 160), 'POSITION PROOF ONLY    /    DO NOT PRINT',
                     fontname='hebo', fontsize=20, color=INK, align=1)
    proof.set_metadata({'title': title+' | Proof only'})
    proof.save(OUT/'printvie-90-proof.pdf', garbage=4, deflate=True, no_new_id=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, required=True)
    build(parser.parse_args().input)
