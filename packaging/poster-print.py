"""Print all 11 ensemble poster editions on PrintVie's 72-card die.

Run python3 packaging/poster-print.py [edition ...] to print all or a subset,
or pass --directory for the folder containing {edition}-{front,back}.png and
--cards for the folder containing the individual card faces from export-cards.cjs.
Each edition produces a clean vendor wrap, a separate guide proof, a single
poker-size reverse and a box proof preview. Original PNGs remain untouched.
"""
import argparse
from io import BytesIO
from fontTools.ttLib import TTFont as SourceFont
from reportlab.pdfbase.ttfonts import TTFont
import sys
from pathlib import Path

import fitz
from PIL import Image
from reportlab.pdfgen.canvas import Canvas

sys.dont_write_bytecode = True
import printvie as die

BASE = die.ROOT.parent / 'output'

# Unpack the exact same WOFF2 files as the card faces for vector PDF type.
for label, file in [('Bungee','title/bungee'), ('Bitter','body/bitter'), ('BitterBold','body/bitter-bold')]:
    source = SourceFont(die.ROOT/'fonts/samples'/(file+'.woff2'))
    source.flavor = None
    stream = BytesIO()
    source.save(stream)
    stream.seek(0)
    die.fm.registerFont(TTFont(label, stream))


def fit(text, font, width, size):
    return min(size, (width-.5)/die.fm.stringWidth(text, font, 1))

# Ink, title, accent, paper, equal-weight sample cards, and rear jacket text.
EDITIONS = {
    'premiere': (
        '#06152c', '#71edff', '#ff4145', '#fff6de',
        (3, 12, 11, 7),
        ('Des is a man of many talents.',
         'But what is the most optimal combination of his skills?',
         'DJ, diagnose, and defend your way to Des domination.',
         'Minutes to learn, a lifetime to optimize.')),
    'heist': (
        '#111928', '#fff1cf', '#f23927', '#fff1cf',
        ('Contractor', 'Defender', 'Bartender'),
        ('PLAN YOUR HEIST', 'Peek at a rival’s hand, take a card', 'or block an attack with Defender.')),
    'sunset': (
        '#023c45', '#fff2d4', '#ff7739', '#fff2d4',
        ('Captain', 'DJ', 'Hiker'),
        ('ALL ABOARD', 'Let DJ rearrange your team. Put', 'Hiker below Captain for double stars.')),
    'orbit': (
        '#201039', '#8cfcff', '#c78dff', '#f8f4ff',
        ('Captain', 'DJ', 'Jockey'),
        ('AIM FOR THE STARS', 'Let DJ move Jockey next to more', 'teammates to boost his score.')),
    'expedition': (
        '#043b32', '#71efbf', '#ffcb54', '#fff2cd',
        ('Hiker', 'Chef', 'Captain'),
        ('REACH THE SUMMIT', 'Place Hiker next to Chef for a', 'bonus. Stack more Chefs to score.')),
    'rush': (
        '#081830', '#fffbde', '#ff8825', '#fff7df',
        ('Jockey', 'Ref', 'Skipper'),
        ('RACE TO THE FINISH', 'Put Ref between Jockey and', 'Skipper to double both scores.')),
    'smash': (
        '#072671', '#72daff', '#daff28', '#f4fbff',
        ('Ref', 'Pickle', 'Defender'),
        ('WIN THE RALLY', 'Win at rock, paper, scissors to', 'steal a Des from a rival’s team.')),
    'encore': (
        '#141147', '#64caff', '#ff66b7', '#fff6ed',
        ('DJ', 'Doctor', 'Disney'),
        ('ONE MORE SHOW', 'Use Disney for an extra play.', 'Bring in DJ to remix your team.')),
    'impact': (
        '#091f57', '#75ceff', '#ff5346', '#fff7e9',
        ('Skipper', 'Defender', 'Bartender'),
        ('MAKE YOUR MOVE', 'Knock a rival Des out with Skipper', 'or trade one out with Bartender.')),
    'midnight': (
        '#061632', '#fff5cf', '#edba54', '#ffffeb',
        ('Contractor', 'Dinner', 'Defender'),
        ('AFTER DARK', 'Inspect a rival’s hand or play', 'Dinner to ask for a Des by name.')),
    'breakfast': (
        '#701722', '#fff1cc', '#ffbd43', '#fff9e9',
        ('Chef', 'Captain', 'Hiker'),
        ('STACK THEM HIGH', 'Pile Chefs in one spot. Each extra', 'Chef adds two stars to the stack.')),
}


def emblem(edition, x, y, r):
    """Shared vector badge across spines, lids and dust flaps."""
    ink, title, accent, paper, *_ = EDITIONS[edition]
    c = die.c
    c.saveState()
    c.translate(x, y)
    c.scale(r/30, r/30)
    if edition not in ('heist', 'sunset'):
        die.star(0, 0, 31, title)
        die.star(0, 0, 21, ink)
        die.star(0, 0, 15, accent)
    elif edition == 'heist':
        die.pen(accent, 4)
        c.circle(0, 0, 26)
        for j in range(12):
            die.line(0, -25, 0, -18 if j % 3 == 0 else -21, paper, 2)
            c.rotate(30)
        die.fill(title)
        c.circle(0, -4, 7.5, fill=1, stroke=0)
        c.drawPath(die.path('M -2 -2; L 2 -2; L 6 12; L -6 12; Z'), fill=1, stroke=0)
    else:
        die.fill(accent)
        c.circle(0, 0, 26, fill=1, stroke=0)
        for j in range(4):
            die.line(-26, 1+7*j, 26, 1+7*j, ink, 2+j)
        die.line(-29, 1, 29, 1, paper, 2.5)
    c.restoreState()


def marquee(edition, x, y, rotation, width):
    """The top and bottom caps read across. The two spines read in opposition."""
    ink, title, accent, *_ = EDITIONS[edition]
    c = die.c
    c.saveState()
    c.translate(x, y)
    c.rotate(rotation)
    half = width/2
    for k in (-1, 1):
        h = 54*k
        if edition not in ('heist', 'sunset'):
            die.rect(-half, h-7, width, 14, title)
            for i in range(int(half//11)):
                die.rect((i-(int(half//11)-1)/2)*22-6, h-4, 12, 8, ink)
        elif edition == 'heist':
            die.line(-half, h, half, h, accent, 4)
            for n in range(5):
                x0 = k*(half-12-n*15)
                die.line(x0-5, h-8, x0+5, h+8, accent, 5)
        else:
            for i, (color, weight) in enumerate(((title, 2), (accent, 4), (accent, 7))):
                die.line(-half, h+k*(i-1)*8, half, h+k*(i-1)*8, color, weight)
        emblem(edition, k*(half-20), 0, 19)
    # Measure both runs together so the wordmark stays optically centred.
    size = fit('DES OF ALL TRADES', 'Bungee', width-96, 44)
    left, right = [die.fm.stringWidth(s, 'Bungee', size) for s in ('DES OF', 'ALL TRADES')]
    gap = die.fm.stringWidth(' ', 'Bungee', size)
    die.word('DES OF', -(right+gap)/2, size*.36, size, EDITIONS[edition][3], 'Bungee')
    die.word('ALL TRADES', (left+gap)/2, size*.36, size, title, 'Bungee')
    c.restoreState()


# The six leads are already on the cover. The two spines and the rear
# reveal the other ten illustrations through clipped comic panels.
# Face centres and frame widths are expressed on a 240 × 336 art grid.
PORTRAITS = {
    2: (52, 85, 284), 3: (162, 104, 231), 5: (74, 117, 222),
    7: (162, 121, 204), 8: (78, 100, 380), 9: (156, 116, 195),
    11: (144, 105, 216), 12: (139, 126, 184), 14: (90, 120, 196),
    15: (120, 113, 218),
}


def portrait(role, corners, cx, cy):
    x, y, w = PORTRAITS[role]
    c = die.c
    c.saveState()
    panel = c.beginPath()
    panel.moveTo(*corners[0])
    for point in corners[1:]:
        panel.lineTo(*point)
    panel.close()
    c.clipPath(panel, stroke=0)
    die.image(die.ROOT / 'artwork/tall' / f'{role}.png',
              cx-x*w/240, cy-y*w/240, w, w*1.4)
    c.restoreState()


def premiere_spine(left, right, roles, facing):
    ink, title, _, paper, *_ = EDITIONS['premiere']
    c = die.c
    a, b = (left, right-48) if facing == 90 else (left+48, right)
    cx = (a+b)/2
    for k, role in enumerate(roles):
        y = 273+k*178
        top, bottom = (0 if k==0 else 12), (0 if k==2 else 12)
        portrait(role, [(a,y+top), (b,y-top), (b,y+178-bottom), (a,y+178+bottom)],
                 cx, y+84)
    for y in (451,629):
        die.line(a+1, y+12, b-1, y-12, ink, 6)
    c.saveState()
    c.translate(right-24 if facing==90 else left+24, 540)
    c.rotate(facing)
    size = fit('DES OF ALL TRADES', 'Bungee', 472, 40)
    die.word('DES OF ALL TRADES', 0, size*.36, size, paper, 'Bungee', maxw=473)
    c.restoreState()


def premiere_panels():
    # No ornament on hidden flaps. Keep the title legible from either end.
    _, title, _, paper, *_ = EDITIONS['premiere']
    for x,y in ((884.5,193),(340.5,885)):
        die.word('DES OF', x, y-10, 43, paper, 'Bungee', maxw=328)
        die.word('ALL TRADES', x, y+36, 45, title, 'Bungee', maxw=328)
    premiere_spine(534, 691, (14,9,15), 90)
    premiere_spine(1078, 1232, (5,2,8), -90)


def rear(edition, cards):
    _, title, accent, paper, roles, copy = EDITIONS[edition]
    c = die.c
    c.saveState()
    c.translate(340.5, 0)
    if edition == 'premiere':
        lead, question, pitch, tagline = copy
        die.word(lead, 0, 350, fit(lead, 'BitterBold', 339, 25), title, 'BitterBold', maxw=340)
        # Keep the question and both halves of the closing pitch together.
        def pair(sentence, split, y, font='Bitter', color=paper, size=21):
            pivot = sentence.index(split)
            lines = (sentence[:pivot].rstrip(), sentence[pivot:])
            for j, text in enumerate(lines):
                die.word(text, 0, y+29*j, size, color, font, maxw=341)
        pair(question, 'combination', 379)
    else:
        heading, line1, line2 = copy
        die.word(heading, 0, 389, fit(heading, 'Bungee', 337, 36), title, 'Bungee', maxw=338)
        die.line(-162, 410, 162, 410, accent, 3)
        for i, role in enumerate(roles):
            x = (i-1)*115
            die.fill(title)
            c.roundRect(x-55, 431, 110, 152, 7, stroke=0, fill=1)
            die.image(cards / (role+' Des.png'), x-53, 433, 106, 148.4)
    if edition == 'premiere':
        for i, role in enumerate(roles):
            x = -193.5+i*96.75
            a, b = (0 if i==0 else 10), (0 if i==3 else 10)
            portrait(role, [(x+a,428), (x+96.75+b,428),
                            (x+96.75-b,580), (x-a,580)], x+48.375, 500)
        for i in range(1,4):
            x = -193.5+i*96.75
            die.line(x+10, 428, x-10, 580, EDITIONS[edition][0], 5)
        pair(pitch, 'your way', 622)
        pair(tagline, 'a lifetime', 693, 'BitterBold', title, 24)
    else:
        lines = ('Build two rows of three Deses.', line1, line2)
        body_size = min(fit(line, 'Bitter', 345, 21) for line in lines)
        for j, line in enumerate(lines):
            die.word(line, 0, 622+28*j, body_size, paper, 'Bitter', maxw=346)
        goal = 'HIGHEST SCORE WINS'
        die.word(goal, 0, 725, fit(goal, 'Bungee', 334, 30), title, 'Bungee', maxw=335)
    die.line(-161, 744, 161, 744, accent, 3)
    die.word('2–6 players', -85, 778, 21, paper, 'BitterBold', maxw=150)
    if edition == 'premiere':
        die.line(0, 761, 0, 780, paper, 1)
    else:
        emblem(edition, 0, 771, 11)
    die.word('72 cards', 85, 778, 21, paper, 'BitterBold', maxw=150)
    c.restoreState()


def wrap(edition, front, cards):
    die.start()
    c = die.c
    ink, title, accent, *_ = EDITIONS[edition]
    die.fill(ink)
    die.pen(ink, 4)
    c.drawPath(die.bleed, stroke=1, fill=1)
    c.clipPath(die.bleed, stroke=0)
    if edition == 'premiere':
        premiere_panels()
    else:
        for x, y in ((613, 200), (1156, 200), (613, 882), (1156, 882)):
            emblem(edition, x, y, 39)
        for x, y in ((884, 80), (340, 993)):
            for j in range(-2, 3):
                die.star(x+36*j, y, 12 if j==0 else 6, accent if j==0 else title)
        marquee(edition, 884.5, 193, 0, 344)
        marquee(edition, 340.5, 885, 0, 344)
        marquee(edition, 612.5, 539, 90, 480)
        marquee(edition, 1155, 539, -90, 480)
    rear(edition, cards)
    # Crop to the true fold lines, leaving the source file unmodified.
    with Image.open(front) as png:
        scale = max(387/png.width, 536/png.height)
        width, height = png.width*scale, png.height*scale
    c.saveState()
    clip = c.beginPath()
    clip.rect(691, 270, 387, 536)
    c.clipPath(clip, stroke=0)
    die.image(front, 884.5-width/2, 538-height/2, width, height)
    c.restoreState()
    return die.finish()


def build(edition, directory, cards):
    front = directory / f'{edition}-front.png'
    back = directory / f'{edition}-back.png'
    for file in (front, back):
        with Image.open(file) as png:
            if png.format != 'PNG' or abs(png.width/png.height-5/7) > .002:
                raise ValueError(f'{file} must be a 5:7 PNG')
            print(file.name, png.size)
    title = f'Des of All Trades | {edition.title()}'
    reverse = directory / f'{edition}-Back.pdf'
    c = Canvas(str(reverse), pagesize=(180, 252), pageCompression=1, invariant=True)
    c.setTitle(title+' | Card back')
    c.drawImage(str(back), 0, 0, 180, 252, mask='auto')
    c.showPage()
    c.save()
    with fitz.open(reverse) as doc:
        assert len(doc) == 1 and doc[0].rect == fitz.Rect(0, 0, 180, 252)
        embedded, = doc[0].get_image_info(xrefs=True)
        assert embedded['bbox'] == (0, 0, 180, 252)
        with Image.open(back) as png:
            assert (embedded['width'], embedded['height']) == png.size
            assert fitz.Pixmap(doc, embedded['xref']).samples == png.convert('RGB').tobytes()
    with wrap(edition, front, cards) as art, die.proof('Bungee', 'BitterBold', 'Bitter') as guide:
        if edition == 'premiere':
            # Preserve the full cover and vector lettering. Only the small
            # portrait windows need downsampling from the full-height masters.
            art.rewrite_images(dpi_threshold=500, dpi_target=450, quality=96)
        for proof in (False, True):
            name = edition+'-PrintVie'+('-Proof' if proof else '')+'.pdf'
            with fitz.open() as doc:
                page = doc.new_page(width=1368, height=936)
                page.show_pdf_page(page.rect, art, 0, oc=doc.add_ocg('addYourDesign'))
                if proof:
                    page.show_pdf_page(page.rect, guide, 0, oc=doc.add_ocg('hiddenLayerWhenFinished'))
                doc.set_metadata({'title':title+(' | Position proof only' if proof else ' | PrintVie 72')})
                doc.save(directory/name, garbage=4, deflate=True)
            with fitz.open(directory/name) as doc:
                assert len(doc) == 1 and doc[0].rect == fitz.Rect(0, 0, 1368, 936)
                assert len(doc.get_ocgs()) == (2 if proof else 1)
                assert ('POSITION PROOF' in doc[0].get_text()) == proof
                assert len(doc[0].get_image_info()) == (11 if edition == 'premiere' else 4)
                if edition == 'premiere' and not proof:
                    description = ' '.join(EDITIONS[edition][-1])
                    assert description in ' '.join(doc[0].get_text().split())
                    for label, x0, x1 in [('rear',147,534), ('left',534,691), ('right',1078,1232)]:
                        clip = fitz.Rect(374.4+.48*x0, 209.28+.48*273,
                                         374.4+.48*x1, 209.28+.48*806)
                        doc[0].get_pixmap(matrix=fitz.Matrix(4,4), clip=clip).save(
                            directory / f'premiere-{label}.png')
                if proof:
                    preview = doc[0].get_pixmap(matrix=fitz.Matrix(1.5,1.5),clip=fitz.Rect(365,140,995,811))
                    preview.save(directory / f'{edition}-preview.png')
    print('Verified', edition, 'artwork, proof and poker back')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--directory', type=Path, default=BASE/'posters')
    parser.add_argument('--cards', type=Path, help='Folder of current PNG faces (defaults to Cards under --directory)')
    parser.add_argument('editions', nargs='*', help=', '.join(EDITIONS))
    args = parser.parse_args()
    for edition in args.editions or EDITIONS:
        if edition not in EDITIONS:
            parser.error('Unknown edition '+edition)
        build(edition, args.directory, args.cards or args.directory/'Cards')
