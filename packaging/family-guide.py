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
    pdf.translate(45+w*(i%3),516-h*(i//3))
    if title:
        box(10,202,24,24,accent)
        label(22,209,str(i),14,white)
        label(40,208,title,15,ink,limit=124,center=False)

def block(*paras,top=192,bottom=12,sz=9.8):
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
block('<b>Win with the most stars!</b> Build two rows of three Deses.',bottom=159)
steps(['Shuffle 72','Deal 3','Fill 6'],136)
for k in range(3):
    card(32+2*k,137+2*k)
for k in range(3):
    card(78+k*9,139-(k-1)**2*3)
for col in range(3):
    for row in range(2):
        box(126+10*col,128+12*row,8,10,blue)
block('Choose who starts. Shuffle all <b>72 cards</b>. Starting with that player, deal one at a time clockwise until everyone has <b>3 cards</b>.',
      'Keep hands and counts secret. Put the deck in the middle. Leave room for face-up discards.',top=104)

panel(2,'Main gameplay')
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
block('<b>Draw 1.</b> Skip only with a full team AND at least 2 cards in hand.',
      '<b>Play 1</b> face up in a gap. Full? Discard a teammate to replace him or pass. Only Defenders in hand? Pass.',
      '<b>Use his power.</b> No target? Skip it. Keep extra cards. No end draw.',
      '<b>All teams full?</b> Start the finale. Otherwise go clockwise.',top=142)

panel(3,'Power plays',red)
block('<b>Chef</b> can stack on a Chef, one per turn. Move stacks together. Split in hand or discard.',
      '<b>Doctor</b> takes a discard into hand or a gap. No stacking.',
      '<b>Disney</b> lets you play again, even another Disney. Draw 1 after each extra play.',
      '<b>Gifts, moves and rescues</b> never trigger play powers.',bottom=72)
box(7,9,160,57,ice)
block('<b>Deck empty?</b> Shuffle discards once for a draw or at turn end if gaps remain. Still empty? Finish the turn. Fill gaps clockwise with any card. No stacking or powers.',top=64,bottom=10,sz=8.6)

panel(4,'Defender',red)
sword(12,182,14)
label(32,185,'A sword marks an Attack.',10,ink,'Strong',132,False)
block('To block, play Defender from hand into an empty spot. Full team? No block. Save him for attacks.',top=178,bottom=136)
for k in range(6):
    x,y=12+16*(k%3),110-19*(k//3)
    box(x,y,14,17,blue if k in (0,2,4) else ice)
    if k in (0,2,4):polygon(x+7,y+8,[(0,6),(-5,4),(-4,-2),(0,-5),(4,-2),(5,4)],white)
photo('dream/5.webp',28,110,14,17)
for k,word in enumerate(['He shields cards','sharing an edge,','except other','Defenders.']):
    label(67,124-k*11.5,word,9,ink,'Strong',95,False)
block('<b>Spreadsheet</b> ignores both defenses. Guess all rival hand sizes before revealing counts together. For each hit, take any one of that rival’s teammates into hand.',top=79)

panel(5,'Attacks',red)
block('<b>DJ</b> rearranges your team. Then you may trade a hand card for a rival teammate. Put yours in his spot. Take his into hand. Only the trade can be blocked.',
      'Block <b>Pickle</b> before the first throw. Replay ties. Win twice to take a rival teammate into hand.',
      'Block <b>Dinner</b> after he names a Des and <b>Contractor</b> before showing your hand.',
      '<b>Skipper</b> names a target. <b>Bartender</b> names a target and shows the gift. Allow a block before moving cards.')

panel(6,'Finale')
block('<b>All teams full at turn end?</b> Start left of the last player. Go clockwise once. Each chooses one move.',bottom=151)
steps(['Swap 2','Replace 1','Keep'],130)
card(22,133,6)
card(46,133,8)
arrow(34,137)
arrow(34,129,-1)
card(75,133)
arrow(87,133)
card(99,133,8)
for col in range(3):
    for row in range(2):
        box(126+10*col,122+12*row,8,10,blue)
block('Swap teammates, replace one from hand (no Defender), or keep your team. Discard every card you replace. No draws, stacking or play powers.',top=101,bottom=47)
box(10,10,154,31,ink)
label(87,28,'Time to score!',11,white)
label(87,16,'Highest wins. Tied leaders share it.',8,cyan,'Strong',143)

panel(7,'Count stars')
box(10,168,154,25,ice)
label(87,177,'(Stars + bonus) × 1 or 2',10.5,blue,limit=149)
block('<b>Score each spot.</b> Start with printed stars. Ignore diagonals.',
      '<b>Add first.</b> Jockey gains 1 per neighbor. Hiker gains 2 per neighbor printed 0 or 1. Chef gains 2 per extra Chef in his stack.',
      '<b>Double last, just once.</b> Ref doubles adjacent Jockey, Skipper and Pickle. Captain doubles the Des directly above or below him.',
      '<b>Add all six scores.</b>',top=159)

panel(8,'Try this team')
for idx,(art,title,val) in enumerate([(4,'Ref','1'),(6,'Jockey','6'),(13,'2 Chefs','4'),(8,'Pickle','6'),(14,'Captain','2'),(15,'Hiker','1')]):
    x,y=13+50*(idx%3),141-58*(idx//3)
    photo(f'dream/{art}.webp',x,y+11,47,44)
    box(x,y,47,11,ink)
    label(x+23.5,y+2.8,title,7.6,white,'Strong')
    box(x+32,y+11,15,15,red)
    label(x+39.5,y+15,val,10,white)
block('Badges show final scores. Jockey has 3 neighbors. Ref and Captain both help, but he doubles once. <b>3 × 2 = 6</b>.',top=77,bottom=33,sz=9)
box(10,10,154,21,ink)
label(87,16.5,'11 + 9 = 20 stars',11,white)
pdf.restoreState()
pdf.setLineWidth(.4)
pdf.setStrokeColor(HexColor('#8094A6'))
pdf.rect(45,36,522,720,stroke=1,fill=0)
pdf.setDash(2,3)
for i in [1,2]:
    pdf.line(45+i*w,36,45+i*w,756)
    pdf.line(45,36+i*h,567,36+i*h)
label(306,22,'Trim the outside edge. Fold the bottom row behind the middle, then behind the top. Repeat from the right.',8,blue,'Strong',530)
pdf.showPage()
pdf.save()
