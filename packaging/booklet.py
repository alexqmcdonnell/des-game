"""Publish the frozen MPC Z-fold as a duplex sheet and a reading PDF."""
from pathlib import Path
import fitz

root = Path(__file__).resolve().parents[1]
dest = root / 'design/lineup'
masters = root / 'print/mpc-v21'
scale = 72 / 600
bleed = 72
panel = 1500
height = 2100
sides = [fitz.Pixmap(masters / f'Booklet-{side}.png') for side in ('Front','Back')]
assert all((p.width,p.height)==(3*panel+2*bleed,height+2*bleed) for p in sides)

def save(doc, name, title):
    doc.set_metadata({'title':'Des of All Trades | '+title})
    doc.save(dest / name, garbage=4, deflate=True)

# Landscape short-edge duplex. Keep full bleed and marks outside the cut.
with fitz.open() as doc:
    for side in sides:
        page = doc.new_page(width=792, height=612)
        x, y = (page.rect.width-540)/2, (page.rect.height-252)/2
        b = bleed*scale
        page.insert_image(fitz.Rect(x-b,y-b,x+540+b,y+252+b), pixmap=side)
        for v, sign in [(y,-1),(y+252,1)]:
            for u, direction in [(x,-1),(x+540,1)]:
                page.draw_line((u+direction*11,v),(u+direction*24,v),width=.45)
                page.draw_line((u,v+sign*11),(u,v+sign*24),width=.45)
            for u in [x+180,x+360]:
                page.draw_line((u,v+sign*11),(u,v+sign*24),width=.5,dashes='[2 2] 0')
    save(doc,'booklet-letter.pdf','Z-fold on US Letter')

# One face per page, without printer marks or bleed.
with fitz.open() as doc:
    for side, col in [(0,2),(1,0),(1,1),(1,2),(0,0),(0,1)]:
        x = bleed+col*panel
        rect = fitz.IRect(x,bleed,x+panel,bleed+height)
        tile = fitz.Pixmap(fitz.csRGB,rect,False)
        tile.copy(sides[side],rect)
        page = doc.new_page(width=180,height=252)
        page.insert_image(page.rect,pixmap=tile)
    save(doc,'instruction-booklet.pdf','How to play')
    doc[0].get_pixmap(matrix=fitz.Matrix(3,3)).save(dest/'booklet-cover.png')
