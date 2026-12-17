"""Build the optional single-sided US Letter insert. Run python3 packaging/test-pair.py.

Use packaging/requirements.txt. The official deck and print book are untouched.
"""
from io import BytesIO
from pathlib import Path

import fitz
from PIL import Image
from fontTools.ttLib import TTFont as Font
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
PRINT = ROOT / 'design/lineup'
OUT = PRINT / 'test-pair.pdf'
INK, TEAL, RED = '#081C34', '#13596A', '#AB3528'
ICE, CYAN, WHITE, RULE = '#DAF6F5', '#71E3E8', '#FFFFFF', '#A2B7BD'
PAIRS = [(171, 'Costco', 'Hiker'), (441, 'Contractor', 'Skipper')]
CARD_Y = 342


def font(name, path):
    source = Font(ROOT / f'fonts/samples/{path}.woff2')
    source.flavor = None
    buf = BytesIO()
    source.save(buf)
    buf.seek(0)
    pdfmetrics.registerFont(TTFont(name, buf))


def label(x, y, text, size, family='Title', color=INK, width=None, center=False):
    extent = pdfmetrics.stringWidth(text, family, size)
    if width and extent > width:
        raise ValueError(f'{text} needs {extent:.1f} points, only {width} available')
    page.setFillColor(HexColor(color))
    page.setFont(family, size)
    (page.drawCentredString if center else page.drawString)(x, y, text)


def fill(x, y, w, h, color):
    page.setFillColor(HexColor(color))
    page.rect(x, y, w, h, fill=1, stroke=0)


def line(x, y, dx, dy=0, color=RULE, weight=.65):
    page.setLineWidth(weight)
    page.setStrokeColor(HexColor(color))
    page.line(x, y, x+dx, y+dy)


def insert(cx, old, new):
    fill(cx-115, 609, 230, 27, ICE)
    label(cx, 618, f'{new} replaces 1 {old}', 11, color=TEAL, width=219, center=True)
    page.drawImage(str(PRINT/'faces'/f'{new} Des.png'), cx-90, CARD_Y, 180, 252, mask='auto')
    for side in (-1, 1):
        for end in (-1, 1):
            x, y = cx+side*90, CARD_Y+126+end*126
            line(x+side*3, y, side*7, color=INK, weight=.45)
            line(x, y+end*3, 0, end*7, color=INK, weight=.45)


def instructions():
    fill(36, 695, 540, 61, INK)
    label(51, 736, 'Des of All Trades', 11, color=CYAN)
    label(51, 708, 'Two-card swap', 24, color=WHITE)
    label(466, 731, 'Optional playtest', 12, color=CYAN, width=186, center=True)
    label(466, 712, 'Separate from the official 72', 11, 'Strong', WHITE, 186, True)
    for i, (title, text) in enumerate([
        ('Game 1', 'Play the official 72-card deck. Keep the same players for both games.'),
        ('Game 2', 'Slide Hiker over Costco and Skipper over Contractor in their sleeves. Shuffle.'),
    ]):
        y = 672 - i*21
        label(42, y, title, 11, color=TEAL)
        label(112, y, text, 11, 'Body', width=459)
    for pair in PAIRS:
        insert(*pair)
    label(306, 314, 'Print one side at 100%. Cut at the marks. Each insert is 2½ × 3½ inches.',
          10.5, 'Strong', TEAL, 527, True)
    label(306, 297, 'Keep 72 cards and the same rules. Remove both inserts after the test.',
          10.5, 'Body', INK, 527, True)


def notes():
    line(36, 281, 540, color=INK, weight=1.5)
    label(41, 257, 'Table notes', 17)
    label(210, 258, 'Players', 10.5, 'Strong', TEAL)
    line(257, 256, 40)
    label(330, 258, 'Game 1 min', 10.5, 'Strong', TEAL)
    line(397, 256, 32)
    label(467, 258, 'Game 2 min', 10.5, 'Strong', TEAL)
    line(534, 256, 37)
    fill(36, 217, 540, 25, ICE)
    label(45, 225, 'Choose one per row', 10, color=TEAL)
    choices = [(361, 'Official'), (447, 'Swap'), (533, 'Tie')]
    for x, choice in choices:
        label(x, 225, choice, 10, color=TEAL, center=True)
    questions = ['Which game was easier to start?',
                 'Which made it more fun to face rivals?',
                 'Which would you play again?']
    for i, text in enumerate(questions):
        y = 196-29*i
        label(45, y, text, 11, 'Strong', width=270)
        line(36, y-8, 540)
        page.setLineWidth(.9)
        page.setStrokeColor(HexColor(TEAL))
        for x, _ in choices:
            page.rect(x-5.5, y-2, 11, 11)
    label(43, 108, 'What stood out?', 11.5, color=RED)
    label(190, 108, 'Jot down a favourite play or a moment that felt unfair.', 10.5, 'Body', width=380)
    for y in (79, 52):
        line(41, y, 530)


def verify():
    with fitz.open(OUT) as doc:
        if len(doc) != 1 or doc[0].rect != fitz.Rect(0, 0, 612, 792):
            raise ValueError('Expected one US Letter page')
        page = doc[0]
        images = sorted(page.get_images(full=True), key=lambda item: page.get_image_bbox(item).x0)
        for image, (cx, _, name) in zip(images, PAIRS, strict=True):
            box, transform = page.get_image_bbox(image, transform=True)
            if tuple(transform) != (180, 0, 0, 252, cx-90, 792-CARD_Y-252):
                raise ValueError(f'{name} placement {box}')
            rgb, alpha = (fitz.Pixmap(doc, ref) for ref in image[:2])
            with Image.open(PRINT/'faces'/f'{name} Des.png') as source:
                if (source.size != (750, 1050) or rgb.samples != source.convert('RGB').tobytes()
                        or alpha.samples != source.getchannel('A').tobytes()):
                    raise ValueError(f'{name} differs from the release PNG')
            print(f'{name} Des matches source at 300 ppi, 2.5 × 3.5 inches')


if __name__ == '__main__':
    font('Title', 'title/bungee')
    font('Body', 'body/bitter')
    font('Strong', 'body/bitter-bold')
    page = Canvas(str(OUT), pagesize=(612, 792), invariant=True)
    page.setTitle('Des of All Trades | Optional two-card swap')
    page.setAuthor('Des of All Trades')
    instructions()
    notes()
    page.save()
    verify()
