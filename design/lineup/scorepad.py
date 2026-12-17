"""Print one US Letter sheet per game at 100%. Run with ReportLab, fontTools and Brotli."""
from pathlib import Path
import reportlab
from io import BytesIO
from fontTools.ttLib import TTFont as SourceFont
from math import pi, sin, cos
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.pagesizes import letter

root = Path(__file__).resolve().parents[2]
# Embed the same display and heading fonts used on the cards.
for font,file in [('Bungee','title/bungee'),('Bitter','body/bitter-bold')]:
    source=SourceFont(root/'fonts/samples'/(file+'.woff2'))
    source.flavor=None
    stream=BytesIO()
    source.save(stream)
    stream.seek(0)
    pdfmetrics.registerFont(TTFont(font,stream))
for font, file in [('Bold','barlow'),('Clear','atkinsonhyperlegible')]:
    pdfmetrics.registerFont(TTFont(font,str(root/(file+'.ttf'))))
pdfmetrics.registerFont(TTFont('Body',str(Path(reportlab.__file__).parent/'fonts'/'Vera.ttf')))
page = Canvas(str(Path(__file__).with_suffix('.pdf')),pagesize=letter, pageCompression=1)
page.setTitle('Des of All Trades · Family scorepad')
page.setAuthor('Des of All Trades')
H = letter[1]
ink, teal, mint, fog, muted, line = '#081C34','#13596A','#DAF6F5','#F7F6EF','#455568','#9CAEC5'

def text(x,y,s,size=11,font='Body',color=ink,center=False):
    if font=='Body':
        size*=.94
    assert x + pdfmetrics.stringWidth(s,font,size)*(.5 if center else 1) < 585, s
    page.setFillColor(HexColor(color))
    page.setFont(font,size)
    (page.drawCentredString if center else page.drawString)(x,H-y,s)

def box(x,y,w,h,fill):
    page.setFillColor(HexColor(fill))
    page.rect(x,H-y-h,w,h,stroke=0,fill=1)

def rule(x,y,x2,y2,color=line,weight=.7):
    page.setStrokeColor(HexColor(color))
    page.setLineWidth(weight)
    page.line(x,H-y,x2,H-y2)

def star(x,y,r,color):
    p=page.beginPath()
    for k in range(10):
        a=k*pi/5
        d=r if k%2==0 else .48*r
        (p.lineTo if k else p.moveTo)(x+sin(a)*d,H-y+cos(a)*d)
    p.close()
    page.setFillColor(HexColor(color))
    page.drawPath(p,fill=1,stroke=0)

# Use the role motif for decoration. Reserve stars for scoring.
page.setStrokeColor(HexColor(teal))
page.setLineWidth(2)
page.roundRect(32,H-56,16,12,3,fill=0)
page.roundRect(52,H-56,16,12,3,fill=0)
rule(48,49,52,49,teal,2)
rule(35,41,65,41,teal,2)
rule(42,37,58,37,teal,2)
text(79,59,'Des of All Trades',24,'Bungee')
text(344,58,'SCOREPAD',17,'Bold',teal)
text(455,55,'DATE',10,'Bold',muted)
rule(484,57,578,57)
text(34,88,'Score your six spots in any order.',15,'Clear',teal)
text(292,87,'Write each score in its matching box. Empty = 0.',11)
box(34,100,544,32,mint)
text(306,121,'Spot score = (printed stars + neighbour or stack bonus) × (1 or 2)',14,'Bold',ink,True)
text(34,150,'Add the two rows. Highest score wins. For five or six players, print a second sheet.',11)

# Players copy the layout in front of them. No counters or marks on the cards.
for i in range(4):
    x=34+139*i
    text(x,176,'NAME',10,'Bold',muted)
    rule(x+29,178,x+127,178)
    for r in range(3):
        rule(x,188+r*42,x+127,188+r*42,muted if r!=1 else line)
    for col in range(4):
        edge=x+col*127/3
        rule(edge,188,edge,272,muted if col in (0,3) else line)
    for top,label in [(303,'Top row'),(336,'Bottom row')]:
        text(x,top,label,11,'Clear')
        rule(x+67,top+2,x+127,top+2)
    box(x,359,127,36,mint)
    text(x+7,382,'TOTAL',12,'Bungee',teal)
    rule(x+56,385,x+119,385,teal)

text(34,429,'Who scores extra?',17,'Bitter')
text(213,428,'Neighbours share an edge. Diagonals never count.',11)
rule(34,440,578,440)
text(34,462,'ADD THIS SPOT’S BONUS',14,'Bold',teal)
text(316,462,'THEN CHECK FOR A DOUBLE',14,'Bold',teal)
rule(302,451,302,540)
for i,(name,tip) in enumerate([('Jockey','+1 per neighbour.'),('Chef','+2 per extra card in this stack.'),('Hiker','+2 per 0- or 1-star neighbour.')]):
    text(34,480+i*16,name,12,'Bold')
    text(91,480+i*16,tip,11)
text(34,534,'Each stack is one neighbour with 2 printed stars.',11,'Clear',teal)
text(316,480,'Ref',12,'Bold')
text(361,480,'Doubles each adjacent Jockey,',11)
text(361,494,'Pickle or Skipper.',11)
text(316,511,'Captain',12,'Bold')
text(361,511,'Doubles the Des above or below.',11)
text(316,534,'Double the whole spot score at most once.',11,'Clear',teal)
rule(34,552,578,552,ink,1.3)

text(34,582,'Ref’s Official Ruling',17,'Bitter')
text(236,581,'Ref and Captain both boost Jockey. Double him once.',11)
def tile(x,y,name,base,total):
    box(x,y,82,24,ink)
    text(x+5,y+15.5,name,10.25,'Bold','#FFFFFF')
    text(x+65,y+16,str(base),11,'Clear','#FFFFFF',True)
    star(x+75,y+12,4.8,'#FFFFFF')
    box(x,y+24,82,40,mint if total!=base else fog)
    text(x+41,y+53,str(total),25,'Bold',teal if total!=base else ink,True)

for i,card in enumerate([('Ref',1,1),('Jockey',0,6),('2 Chefs',2,4),('Pickle',3,6),('Captain',2,2),('Hiker',1,1)]):
    tile(34+i%3*86,599+i//3*68,*card)
text(161,748,'White = printed stars. Large number = score.',10.5,'Body',muted,True)
text(308,610,'Jockey',12,'Bold',teal)
text(366,610,'(0 + 3 neighbours) × 2 = 6',11)
text(308,629,'Hiker',12,'Bold',teal)
text(366,629,'1 + 0 qualifying neighbours = 1',11)
text(308,648,'Chef',12,'Bold',teal)
text(366,648,'2 + 2 for the extra Chef = 4',11)
rule(308,661,578,661)
text(308,680,'Top row',12,'Bold')
text(388,680,'1 + 6 + 4 = 11',11)
text(308,699,'Bottom row',12,'Bold')
text(388,699,'6 + 2 + 1 = 9',11)
box(308,711,270,36,mint)
star(327,729,10,teal)
text(350,735,'11 + 9 = 20 stars',17,'Bitter',teal)
page.save()
