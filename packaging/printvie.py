"""PrintVie 72-card wrap. Run after export-cards.cjs, with ../Cards in place.
Transcribed against the vendor's 19 x 13 inch flattened sheet at 150 ppi.
Only the separate proof shows the cutting, scoring and bleed guides.
"""
from pathlib import Path
import argparse, io, math, fitz
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfgen.pathobject import PDFPathObject
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT.parent/'output/pdf'
CARDS=ROOT.parent/'Cards'
for label,file in [('Title','anton.ttf'),('Copy','BarlowCondensed-SemiBold.ttf'),('Bold','barlow.ttf')]:
    fm.registerFont(TTFont(label,str(ROOT/file)))
N='#071C32'; INK='#06152A'; M='#72E5D9'; R='#FF6757'; W='#FFF7DF'; B='#104A60'
def start():
    global c,buf
    buf=io.BytesIO()
    c=Canvas(buf,pagesize=(1368,936),pageCompression=1)
    c.translate(780*.48,936-436*.48)
    c.scale(.48,-.48)
    c.setLineJoin(1)
    c.setLineCap(1)
def finish():
    c.showPage()
    c.save()
    return fitz.open(stream=buf.getvalue(),filetype='pdf')
def fill(color):
    c.setFillColor(HexColor(color))
def pen(color,w):
    c.setStrokeColor(HexColor(color))
    c.setLineWidth(w)
def rect(x,y,w,h,color):
    fill(color);c.rect(x,y,w,h,fill=1,stroke=0)
def path(code):
    p=PDFPathObject()
    for step in code.split(';'):
        op,*args=step.strip().split()
        {'M':p.moveTo,'L':p.lineTo,'C':p.curveTo,'Z':p.close}[op](*map(float,args))
    return p
def star(x,y,r,col):
    p=PDFPathObject()
    for k in range(10):
        a=k*math.pi/5
        d=r*(.46 if k%2 else 1)
        (p.moveTo if k==0 else p.lineTo)(x+math.sin(a)*d,y-math.cos(a)*d)
    p.close();fill(col);c.drawPath(p,fill=1,stroke=0)
def line(x,y,x1,y1,color,w):
    pen(color,w);c.line(x,y,x1,y1)
def word(text,x,y,size,color=W,font='Title',outline=0,tracking=0,maxw=None):
    w=fm.stringWidth(text,font,size)+tracking*(len(text)-1)
    if maxw and w>maxw:
        raise ValueError((text,w,maxw))
    c.saveState();c.translate(x,y);c.scale(1,-1)
    c.setFont(font, size)
    fill(color)
    if outline:
        pen(INK,outline)
        c.drawCentredString(0,0,text,charSpace=tracking,mode=2)
    c.drawCentredString(0,0,text,charSpace=tracking)
    c.restoreState()
def image(file,x,y,w,h):
    c.saveState();c.translate(x,y+h);c.scale(1,-1)
    c.drawImage(str(file),0,0,width=w,height=h,mask='auto')
    c.restoreState()

# Coordinates are native template pixel centers relative to (780,436).
bleed=path('M 40 283; L 146 255; L 290 255; C 307 255 315 265 318 278; C 323 303 357 303 364 278; C 367 264 377 255 393 255; L 519 255; L 519 227; L 531 215; L 535 105; L 675 105; C 675 58 700 27 740 27; L 1028 27; C 1070 27 1093 58 1093 105; L 1233 105; L 1238 215; L 1250 227; L 1250 827; L 1243 827; L 1243 974; L 1079 974; L 1075 863; L 1063 852; L 1063 823; L 706 823; L 706 852; L 694 863; L 690 974; L 550 974; C 549 1019 527 1052 484 1052; L 196 1052; C 152 1052 132 1018 132 976; L 132 820; L 40 794; Z')
cut=path('M 58 297; L 147 273; L 290 273; C 296 273 299 275 300 282; C 310 326 372 326 381 282; C 382 275 385 273 392 273; L 537 273; L 537 235; L 549 223; L 553 123; L 681 123; L 682 273; L 693 270; L 694 94; C 694 65 714 45 742 45; L 1027 45; C 1053 45 1074 66 1074 94; L 1076 270; L 1087 273; L 1087 123; L 1216 123; L 1220 223; L 1232 235; L 1232 806; L 1226 807; L 1226 956; L 1096 956; L 1092 857; L 1080 845; L 1080 806; L 689 806; L 689 845; L 677 857; L 673 956; L 543 956; L 543 807; L 534 808; L 530 988; C 530 1013 511 1034 484 1034; L 197 1034; C 170 1034 151 1013 151 988; L 148 806; L 58 781; Z')
folds=[(147,273,147,806),(534,273,534,808),(691,270,691,806),(1078,270,1078,806),
       (537,273,682,273),(1087,273,1232,273),(694,270,1076,270),(694,115,1074,115),
       (148,808,534,808),(151,963,530,963),(543,806,689,806),(1080,806,1226,806),
       (691,341,1078,341)]

def artwork(cards):
    start()
    # Fill the entire glue panel and extend slightly past the red perimeter.
    fill(N);pen(N,4);c.drawPath(bleed,stroke=1,fill=1)
    c.clipPath(bleed,stroke=0)
    # Four dust flaps, kept clear of type. Starburst motif on exposed tabs.
    for x,y in [(613,200),(1156,200),(613,882),(1156,882)]:
        star(x,y,38,B);star(x,y,22,M)
    for x,y in [(884,80),(340,993)]:
        for j in range(-2,3):star(x+j*33,y,12 if j==0 else 7,R if j==0 else M)
    for x,y in [(884,193),(340,885)]:
        line(x-161,y-54,x+161,y-54,M,3);line(x-161,y+54,x+161,y+54,M,3)
        word('DES OF',x-99,y+19,44,W)
        word('ALL TRADES',x+60,y+19,44,R,maxw=220)
    # Text faces opposite directions on the two spines, following the guide.
    for x,rot in [(612.5,90),(1155,-90)]:
        c.saveState();c.translate(x,539);c.rotate(rot)
        for dy in [-53,53]:
            line(-234,dy,234,dy,M,3)
            line(-183,dy*.86,183,dy*.86,B,2)
        word('DES OF',-113,22,50,W)
        word('ALL TRADES',68,22,50,R,maxw=250)
        for side in [-1,1]: star(side*208,0,20,M)
        c.restoreState()
    # Back panel. Keep the area around the thumb notch clear.
    c.saveState();c.translate(340.5,0)
    word('SIX SPOTS.',0,384,49,M,tracking=.4)
    word('MAKE THEM COUNT.',0,435,44,W,maxw=346)
    for x in [-129,129]:star(x,363,13,R)
    for label,angle in [('Chef',-13),('Ref',13),('Defender',0)]:
        c.saveState();c.translate(0,725);c.rotate(angle*1.85)
        w=108
        fill(INK);c.roundRect(-w/2-3,-275,w+6,w*1.4+6,8,stroke=0,fill=1)
        image(cards/(label+' Des.png'),-w/2,-272,w,w*1.4)
        c.restoreState()
    word('Build two rows of three Deses.',0,670,24,W,'Copy',maxw=348)
    word('Double a teammate’s stars, steal',0,699,24,W,'Copy',maxw=348)
    word('a rival’s best card or block a raid.',0,728,24,W,'Copy',maxw=348)
    line(-153,746,153,746,B,3)
    word('HIGHEST SCORE WINS',0,783,28,M,'Title',tracking=1.25)
    c.restoreState()
    # Front illustration, with independent vector lettering.
    rect(691,270,387,536,N)
    image(ROOT/'artwork/tall/cover.png',691,270,387,541.8)
    rect(687,755,395,61,N)
    line(692,755,1077,755,M,4)
    word('2–6 PLAYERS',797,789,24,W,'Bold',tracking=1.1,maxw=154)
    star(884,782,11,R)
    word('72 CARDS',966,789,25,W,'Bold',tracking=1.2)
    for x in [792,977]: star(x,313,19,INK);star(x,313,13,W)
    for s,y,sz,col in [('DES OF',330,47,W),('ALL TRADES',390,46,R)]:
        word(s,887,y+4,sz,INK,outline=10,tracking=.9)
        word(s,884,y,sz,col,outline=9,tracking=.9,maxw=330)
    return finish()

def proof(display='Title', bold='Bold', body='Copy'):
    start()
    c.setDash()
    for shape,col in [(bleed,'#f12e54'),(cut,'#F69A12')]:
        pen(col,2.6);c.drawPath(shape,fill=0,stroke=1)
    c.setDash(7,5)
    for a,b,d,e in folds:line(a,b,d,e,'#00A9E0',2.2)
    c.setDash()
    word('DES OF ALL TRADES     /     72 CARDS     /     PRINTVIE',645,-95,28,N,bold,tracking=1)
    word('POSITION PROOF ONLY',645,-35,38,N,display)
    for x,col,lab in [(321,'#F12E54','BLEED'),(620,'#F69A12','CUT'),(923,'#00A9E0','FOLD')]:
        line(x-103,1125,x-51,1125,col,6)
        word(lab,x+30,1135,27,N,bold,tracking=1)
    word('Do not print this proof. Use the artwork PDF at actual size.',645,1201,27,N,body)
    return finish()

def export(cards=CARDS, output=OUT):
    output.mkdir(exist_ok=True,parents=True)
    art=artwork(cards)
    guides=proof()
    for show,suffix in [(False,''),(True,'-Proof')]:
        doc=fitz.open()
        page=doc.new_page(width=1368,height=936)
        layer=doc.add_ocg('addYourDesign',on=1)
        page.show_pdf_page(page.rect,art,0,oc=layer)
        if show:
            layer=doc.add_ocg('hiddenLayerWhenFinished',on=1)
            page.show_pdf_page(page.rect,guides,0,oc=layer)
        title='Des of All Trades | PrintVie 72'+(' | Proof only' if show else '')
        doc.set_metadata({'title':title,'subject':'19 x 13 inch sheet, unscaled 26.5 mm tuck template'})
        doc.save(output/('Des-Dream-Team-PrintVie'+suffix+'.pdf'),garbage=4,deflate=True)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cards', type=Path, default=CARDS)
    parser.add_argument('--output', type=Path, default=OUT, help='Directory for artwork and proof')
    args=parser.parse_args()
    export(args.cards, args.output)
