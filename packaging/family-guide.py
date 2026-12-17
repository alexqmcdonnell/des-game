"""Print on US Letter at 100%. Run python3 packaging/family-guide.py.
Dependencies: pip install reportlab pillow fonttools brotli
"""
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageOps
from fontTools.ttLib import TTFont as Font
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle

root = Path(__file__).resolve().parents[1]
for name, src in [('Title','title/bungee'), ('Body','body/bitter'), ('Strong','body/bitter-bold')]:
    f = Font(root / f'fonts/samples/{src}.woff2')
    f.flavor = None
    buf = BytesIO()
    f.save(buf)
    fm.registerFont(TTFont(name, BytesIO(buf.getvalue())))
fm.registerFontFamily('Body', normal='Body',bold='Strong')
pdf = Canvas(str(root/'design/lineup/family-guide.pdf'), pagesize=(612,792), invariant=True)
pdf.setTitle('Des of All Trades | Family guide')
pdf.setAuthor('Des of All Trades')
ink,blue,red,ice,white,cyan = '#091E3F','#095B83','#CA303A','#E6F5FC','#FFFFFF','#76E8FC'
w,h=174,240
def box(x,y,a,b,color):
    pdf.setFillColor(HexColor(color))
    pdf.rect(x,y,a,b,stroke=0,fill=1)

def label(x,y,txt,size,color=ink,font='Title',limit=170,center=True):
    pdf.setFillColor(HexColor(color))
    size=min(size,size*limit/fm.stringWidth(txt,font,size))
    pdf.setFont(font,size)
    (pdf.drawCentredString if center else pdf.drawString)(x,y,txt)

def polygon(x,y,points,color):
    p=pdf.beginPath()
    for i,(a,b) in enumerate(points):
        (p.lineTo if i else p.moveTo)(x+a,y+b)
    p.close()
    pdf.setFillColor(HexColor(color))
    pdf.drawPath(p,fill=1,stroke=0)

def sword(x,y,size):
    # Same blade, guard and handle paths as attackSword in dream-face.mjs.
    pdf.saveState()
    peach = '#FFBC99'
    box(x-2,y-2,size+4,size+4,'#102139')
    pdf.translate(x,y+size)
    pdf.scale(size/24,-size/24)
    polygon(0,0,[(22.6,1.4),(21.3,8),(11,17.1),(7,13),(16,2.7)],peach)
    pdf.setStrokeColor(HexColor(peach))
    pdf.setLineCap(1)
    pdf.setLineWidth(2.6)
    pdf.lines([(5,11.7,12.3,19),(8,16,3,21),(1.7,19.8,4.2,22.3)])
    pdf.restoreState()

def photo(src,x,y,width,height,focus=0):
    pic=Image.open(root/src).convert('RGB')
    pic=ImageOps.fit(pic,(int(width*5),int(height*5)),centering=(.5,focus))
    buf=BytesIO()
    pic.save(buf,'JPEG',quality=94)
    pdf.drawImage(ImageReader(buf),x,y,width,height)

def panel(i,title='',accent=blue):
    if i: pdf.restoreState()
    pdf.saveState()
    pdf.translate(45+w*(i%3),396-h*(i//3))
    if title:
        box(10,202,24,24,accent)
        label(22,209,str(i),14,white)
        label(40,208,title,15,ink,limit=124,center=False)

def block(*paras,top=192,bottom=12,sz=10.2):
    while sz>=8:
        style=ParagraphStyle('p',fontName='Body',fontSize=sz,textColor=HexColor(ink),leading=sz*1.26)
        lines=[Paragraph(t,style) for t in paras]
        heights=[p.wrap(w-21,300)[1] for p in lines]
        if sum(heights)+(len(lines)-1)*5<=top-bottom:break
        sz-=.1
    assert sz>=8,paras
    print(paras[0][:22],round(sz,1))
    gap=min(8,(top-bottom-sum(heights))/max(1,len(lines)-1))
    for p,b in zip(lines,heights):
        top-=b
        p.drawOn(pdf,10.5,top)
        top-=gap

panel(0)
box(0,0,w,h,ink)
photo('packaging/posters/premiere.webp',0,51,w,189,0)
box(20,43,134,24,ink)
label(87,48,'Des of',23,white)
label(87,25,'All Trades',24,cyan,limit=154)
label(87,9,'FAMILY GUIDE    /    2–6 PLAYERS',8.1,white,'Strong')

def arrow(x,y,d=1):
    pdf.setLineWidth(1.5)
    pdf.setStrokeColor(HexColor(red))
    pdf.line(x-4*d,y,x+4*d,y)
    for off in (-3,3):
        pdf.line(x+4*d,y,x+d,y+off)

def card(x,y,art=None):
    if art is None:
        box(x-7,y-10,14,20,ink)
        box(x-6,y-9,12,18,cyan)
        box(x-5,y-8,10,16,ink)
        for offset in (-3,0,3):
            polygon(x,y+offset,[(-3,-2),(3,0),(3,2),(-3,0)],cyan)
    else:
        photo(f'dream/{art}.webp',x-7,y-10,14,20)

def steps(titles,y=172):
    for i,title in enumerate(titles):
        x=34+53*i
        box(x-23,y-24,46,42,ice)
        label(x,y-19,title,8,blue,limit=43)

panel(1,'Setup')
block('<b>Highest score wins.</b> Build a team of six Deses in two rows of three.',bottom=156)
steps(['Shuffle 72','Deal 3','Fill 6'],136)
for k in range(3):
    card(32+2*k,137+2*k)
    card(78+k*9,139-(k-1)**2*3)
for col in range(3):
    for row in range(2):
        box(126+10*col,128+12*row,8,10,blue)
block('Deal <b>3 each</b>. Hide your hand and its size. Pick a starter and go clockwise.',
      'Deck face down. Discards face up.',
      '<b>Deck empty?</b> Shuffle discards once. Empty again? Fill gaps in turn with any card, even Defender. Skip powers.',top=104,bottom=9)

panel(2,'On your turn')
steps(['Draw','Play','Power'])
card(23,175)
arrow(35,175)
card(47,175,6)
for col in range(3):
    for row in range(2):
        box(72+11*col,163+13*row,9,11,blue)
photo('dream/6.webp',83,176,9,11)
polygon(140,175,[(0,11),(8,11),(2,2),(9,2),(-5,-12),(-1,-2),(-8,-2)],red)
for x in (61,114): arrow(x,168)
block('<b>Draw 1.</b> Skip if your team is full and you hold 2+ cards.',
      '<b>Play 1 Des.</b> Fill a gap or stack a Chef. Team full? You can also replace a Des or pass. Discard anyone replaced.',
      '<b>Use his power</b> if you can. DJ’s trade and Disney’s extra play are optional.',top=142)

panel(3,'Key rules',red)
sword(12,179,15)
label(33,182,'Attacks',13,ink,'Title',125,False)
block('Pause for <b>Defender.</b> Play him into a gap to block. He guards neighbours, except other Defenders. Only Defenders in hand? Pass on your turn.',
      '<b>Rally.</b> First to win two throws. Replay ties.',
      '<b>Play powers</b> only trigger from your hand to your team. Moving a card never triggers one.',
      '<b>Stacks</b> grow by one per turn and move together.',top=168,bottom=12)

panel(4,'Finale')
block('When a turn ends with <b>all teams full</b>, go clockwise once, starting with the next player.',bottom=149)
steps(['Swap 2','Replace 1','Keep'],128)
card(22,131,6)
card(46,131,8)
arrow(34,135)
arrow(34,127,-1)
card(75,131)
arrow(87,131)
card(99,131,8)
for col in range(3):
    for row in range(2):
        box(126+10*col,120+12*row,8,10,blue)
block('<b>Choose one.</b> Swap two teammates, replace one from hand, or leave your team as it is.',
      'No draws, stacking or play powers. Defender stays in hand.',top=96,bottom=12)

panel(5,'Scoring')
block('Score each spot. <b>Add bonuses first, then double at most once.</b> Neighbours share an edge.',bottom=149)
# A single local example. The labelled centre spot is the one being scored.
for k in range(6):
    x,y=11+23*(k%3),113-28*(k//3)
    box(x,y,21,26,ice)
    if k in (0,1,2,4):
        if k!=1: box(x,y,21,26,blue)
        photo(f'dream/{[4,6,3,0,2,0][k]}.webp',x+1,y+1,19,24)
        if k==1:
            pdf.setStrokeColor(HexColor(red));pdf.setLineWidth(1.8);pdf.rect(x,y,21,26,fill=0,stroke=1)
for k,word in enumerate(['Jockey gets','3 stars for his','3 neighbours.','Ref doubles it.']):
    label(84,132-k*12,word,9.3,ink,'Strong',82,False)
box(10,53,154,22,ink)
label(87,60,'3 × 2 = 6 stars',11,white)
block('<b>Add all six scores.</b> Highest total wins. Tied leaders share the win.',top=43,bottom=8,sz=10.1)
pdf.restoreState()
pdf.setLineWidth(.4)
pdf.setStrokeColor(HexColor('#8094A6'))
pdf.rect(45,156,522,480,stroke=1,fill=0)
pdf.setDash(2,3)
for i in [1,2]:
    pdf.line(45+i*w,156,45+i*w,636)
pdf.line(45,396,567,396)
label(306,139,'Trim the outside edge. Fold the bottom row behind the top. Fold from the right, keeping the cover in front.',8,blue,'Strong',530)
pdf.showPage()
pdf.save()
