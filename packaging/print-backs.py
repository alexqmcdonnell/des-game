"""Print proofs of all three backs, in review-page order, at 300 dpi."""
from pathlib import Path
import runpy
from reportlab.pdfgen.canvas import Canvas

helpers = runpy.run_path(str(Path(__file__).with_name('print-deck.py')))
root = helpers['ROOT'] / 'design'
size = helpers['SIZE']
pdf = Canvas(str(root/'lineup'/'backs.pdf'), pagesize=size, invariant=True)
pdf.setTitle('Des of All Trades | Caps, Roles, Lattice')
pdf.setAuthor('Des of All Trades')
for style in ('caps','roles','lattice'):
    png = root/'backs'/f'{style}.png'
    helpers['letter_backs'](png.with_name(style+'-letter.pdf'), png)
    pdf.drawImage(str(png),0,0,*size,mask='auto')
    pdf.showPage()
pdf.save()
