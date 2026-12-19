"""Print on US Letter at 100%, duplex on the long edge. Run python3 packaging/family-guide.py.
Dependencies: pip install reportlab pillow fonttools brotli pymupdf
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
pdf.setTitle('Des of All Trades | Instruction booklet')
pdf.setAuthor('Des of All Trades')
ink,blue,red,ice,white,cyan = '#081C34','#13596A','#AB3528','#DAF6F5','#FFFFFF','#71E3E8'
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

def block(*paras,top=192,bottom=12,sz=10.2,inset=10.5):
    while sz>=8:
        style=ParagraphStyle('p',fontName='Body',fontSize=sz,textColor=HexColor(ink),leading=sz*1.26)
        lines=[Paragraph(t,style) for t in paras]
        heights=[p.wrap(w-2*inset,300)[1] for p in lines]
        if sum(heights)+(len(lines)-1)*5<=top-bottom:break
        sz-=.1
    assert sz>=8,paras
    print(paras[0][:22],round(sz,1))
    gap=min(8,(top-bottom-sum(heights))/max(1,len(lines)-1))
    for p,b in zip(lines,heights):
        top-=b
        p.drawOn(pdf,inset,top)
        top-=gap

panel(0)
# Keep the title on Headliner's dark lower margin, below the turntable.
photo('packaging/posters/headliner.webp',0,0,w,h,1)
# Match the visible edges, compensating for Bungee's side bearings.
for text,x,y,size,width,color in [('DES',86.5,29,33,96,white),('OF ALL TRADES',87,18,11,92,cyan)]:
    pdf.saveState()
    pdf.translate(x,y)
    pdf.scale(width/fm.stringWidth(text,'Title',size),1)
    label(0,0,text,size,color)
    pdf.restoreState()
label(87,7,'INSTRUCTION BOOKLET  /  2–6 PLAYERS',8.1,white,'Strong')

def arrow(x,y,d=1):
    pdf.setLineWidth(1.5)
    pdf.setStrokeColor(HexColor(red))
    pdf.line(x-4*d,y,x+4*d,y)
    for off in (-3,3):
        pdf.line(x+4*d,y,x+d,y+off)

def card(x,y,art=None):
    if art is None:
        pdf.drawImage(str(root/'design/backs/lattice.png'),x-7,y-10,14,20,mask='auto')
    else:
        photo(f'dream/{art}.webp',x-7,y-10,14,20)

def steps(titles,y=172):
    for i,title in enumerate(titles):
        x=34+53*i
        box(x-23,y-24,46,42,ice)
        label(x,y-19,title,8,blue,limit=43)

panel(1,'Setup')
block('<b>Highest score wins.</b> Build a team of six Deses in two rows of three.',bottom=156)
steps(['Shuffle 90','Deal 3','Fill 6'],136)
for k in range(3):
    card(32+2*k,137+2*k)
    card(78+k*9,139-(k-1)**2*3)
for col in range(3):
    for row in range(2):
        box(126+10*col,128+12*row,8,10,blue)
block('<b>Deal 3 each.</b> Hide hands and counts. Pick a starter. Play clockwise. Draw face down and discard face up.',top=106,bottom=70)
box(10,9,154,56,ice)
block('<b>Rounds 1–2.</b> Play any card. Skip Attacks and Special Attacks until round 3. DJ can still rearrange.',top=60,bottom=14,inset=15)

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
      '<b>Lawn Care.</b> Once per turn, you may tuck 1 hand card face down for +1 star. If he moves, discard all tucked cards.',
      '<b>Play 1 Des.</b> Fill a gap or stack a Chef. Full? Replace or pass. Only Security cards? You may pass.',
      '<b>Use his power.</b> Only from hand to team. DJ’s swap and Disney’s extra play are optional.',top=142)

panel(3,'Key rules',red)
sword(12,179,15)
label(33,182,'Attack',11,ink,'Title',125,False)
label(131,183,'Round 3+',8.5,red,'Strong',60)
block('Play <b>Security</b> anytime, or hold him until attacked and play him in any gap to block. He guards adjacent cards except other Security cards.',
      '<b>Rally.</b> Block before the first throw. First to two wins. Replay ties.',
      '<b>Due Diligence.</b> Investor’s Special Attack ignores Security. Guess all counts first.',
      '<b>Doctor.</b> Take a discard into hand or a gap. No play power.',
      '<b>Chef.</b> Add one per turn. Stacks move together.',top=168,bottom=10)

panel(4,'Final Optimization')
block('<b>Deck empty?</b> Shuffle discards once. Still empty at turn end? Fill gaps in turn with any Des. Draw only if out of cards. Scoring powers only.',
      '<b>All teams full at turn end?</b> Go clockwise once, next player first.',top=194,bottom=112)
steps(['Swap 2','Replace 1','Keep'],90)
card(22,93,6)
card(46,93,8)
arrow(34,97)
arrow(34,89,-1)
card(75,93)
arrow(87,93)
card(99,93,8)
for col in range(3):
    for row in range(2):
        box(126+10*col,82+12*row,8,10,blue)
block('Swap two teammates, replace one from hand, stack a Chef or keep your team.',
      'No draws or play powers. Stacking a Chef counts as your play.',top=60,bottom=9)

panel(5,'Scoring')
block('Score each spot. <b>Add bonuses first, then double at most once.</b> Adjacent cards share an edge.',bottom=149)
# A single local example. The labelled centre spot is the one being scored.
for k in range(6):
    x,y=11+23*(k%3),113-28*(k//3)
    box(x,y,21,26,ice)
    if k in (0,1,2,4):
        if k!=1: box(x,y,21,26,blue)
        photo(f'dream/{[4,6,3,0,2,0][k]}.webp',x+1,y+1,19,24)
        if k==1:
            pdf.setStrokeColor(HexColor(red));pdf.setLineWidth(1.8);pdf.rect(x,y,21,26,fill=0,stroke=1)
for k,word in enumerate(['Jockey gets','3 stars for his','3 adjacent cards.','Ref doubles it.']):
    label(84,132-k*12,word,9.3,ink,'Strong',82,False)
box(10,53,154,22,ink)
label(87,60,'3 × 2 = 6 stars',11,white)
block('<b>Highest total wins.</b> Tied leaders play Rally, first to two wins.',top=43,bottom=8,sz=10.1)
pdf.restoreState()
pdf.setLineWidth(.4)
pdf.setStrokeColor(HexColor('#8094A6'))
pdf.rect(45,156,522,480,stroke=1,fill=0)
pdf.setDash(2,3)
for i in [1,2]:
    pdf.line(45+i*w,156,45+i*w,636)
pdf.line(45,396,567,396)
label(306,138,'Print both sides at actual size. Flip on the long edge. Trim the outside edge.',9,blue,'Strong',520)
label(306,125,'Fold the bottom row behind the top. Fold from the right, keeping the cover in front.',9,blue,'Body',520)
pdf.showPage()
# The six panels on the reverse are the six slots from an actual game.
# Everything stays clear of both folds. The sheet reads upright when turned
# like a book on the long edge. No rules need to be memorized from this side.
from json import loads
import subprocess
data=loads(subprocess.check_output(['node','--input-type=module','-e',"""
  import {cards,localScore} from './lineup-cards.mjs'
  const row=[10,4,8,2,15,7]
  console.log(JSON.stringify(row.map((id,i)=>({...cards[id],total:localScore(row,i)}))))
"""],cwd=root))
assert [c['total'] for c in data]==[4,1,6,1,7,1], 'Update the scoring example after a scoring change.'
wash='#F5F6F3'
for i,c in enumerate(data):
    x=45+w*(i%3)
    y=396-h*(i//3)
    pdf.saveState()
    pdf.translate(x,y)
    box(0,0,w,h,wash if i%2==0 else '#FFFFFF')
    box(0,207,w,33,ink)
    top=['Top row','Score this team','4 + 1 + 6 = 11','Bottom row','','1 + 7 + 1 = 9'][i]
    if top: label(87,219,top,11,white if i%3!=1 else cyan,limit=148)
    # Portrait, its printed value, and a separate, explicit result.
    pdf.saveState()
    panel_clip=pdf.beginPath()
    panel_clip.roundRect(20,91,134,105,6)
    pdf.clipPath(panel_clip,stroke=0,fill=0)
    photo('dream/'+str(c['id'])+'.webp',20,91,134,105,[.32,.26,.48,.36,.22,.27][i])
    pdf.restoreState()
    label(87,75,c['name'],11.6,ink,limit=150)
    text=['Doubled by Ref','Boosts both sides','Doubled by Ref','1 printed star','Three 1-star adjacent cards','1 printed star'][i]
    label(87,59,text,9.7,blue,'Strong',154)
    formula=['2 × 2 = 4','1','3 × 2 = 6','1','1 + 2 + 2 + 2 = 7','1'][i]
    label(87,34,formula,16,ink,limit=149)
    pdf.restoreState()

# Edge labels show the bonuses shared across the folds.
# Hiker has three bonus edges. His adjacent cards receive no added stars.
def connection(xx,yy,word):
    pdf.setFillColor(HexColor(ink))
    pdf.setStrokeColor(HexColor(white))
    pdf.setLineWidth(1.7)
    pdf.circle(xx,yy,14,fill=1,stroke=1)
    label(xx,yy-3.5,word,10.6,cyan,'Strong',22)

for xx in (219,393):
    connection(xx,538,'×2')
    connection(xx,298,'+2')
connection(306,379.5,'+2')
# A continuous line along the bottom, with all type inside its own panel.
box(45,156,w*3,26,ink)
label(132,165,'11 from the top',10,white)
label(306,165,'9 from the bottom',10,white)
label(480,164,'Total    20 stars',12,cyan)
label(306,137,'Des of All Trades   /   Scoring example',9,ink,limit=505)
pdf.showPage()
pdf.save()

# Render both sides from the actual press file so the web viewer never drifts.
import fitz
with fitz.open(root/'design/lineup/family-guide.pdf') as source:
    for page,side in zip(source,('front','back'),strict=True):
        img=page.get_pixmap(clip=fitz.Rect(45,156,567,636),matrix=fitz.Matrix(3,3))
        img.save(str(root/f'design/lineup/guide-{side}.png'))
