"""Build a two-sided US Letter summary alongside the interactive report."""
import json
from pathlib import Path
from PIL import Image
from runpy import run_path

from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen.canvas import Canvas

root = Path(__file__).resolve().parents[1]
font = run_path(str(root / 'packaging/test-pair.py'))['font']
font('Title','title/bungee')
font('Body','body/bitter')
font('Strong','body/bitter-bold')
ink,teal,red,muted='#081C34','#105B68','#A03723','#40556A'
cyan,cream,ice,white='#71E3E8','#FFBC99','#E3F4F6','#FFFFFF'
url='https://alexqmcdonnell.github.io/des-game/report.html?ui=32'
doc=Canvas(str(root/'design/lineup/playtest-report.pdf'),pagesize=(612,792),invariant=True)
doc.setTitle('Des of All Trades | Family playtest report')
doc.setAuthor('Des of All Trades')

def data(path):
    return [json.loads(line) for line in (root/'simulations'/path).read_text().splitlines()]

games=data('swings.jsonl')
stand=data('standings/results.jsonl')
counts=data('count-confirmation/balanced.jsonl')
assert [x['n'] for x in games]==[2,4,6] and all(x['N']==24000 for x in games)
assert [x['n'] for x in stand]==[2,4,6] and all(x['N']==48000 for x in stand)
assert len(counts)==12
def label(x,y,s,size=11,face='Body',color=ink,align='left',room=540):
    s=str(s)
    w=stringWidth(s,face,size)
    if w>room+.1: raise ValueError((s,w,room))
    doc.setFillColor(HexColor(color))
    doc.setFont(face,size)
    {'left':doc.drawString,'right':doc.drawRightString,'center':doc.drawCentredString}[align](x,792-y,s)

def rect(x,y,w,h,color):
    doc.setFillColor(HexColor(color))
    doc.rect(x,792-y-h,w,h,fill=1,stroke=0)
def paragraph(x,y,s,w,lines=3,size=11,leading=15,color=ink):
    text=''
    for word in s.split()+[None]:
        candidate=(text+' '+word).strip() if word else ''
        if word is None or stringWidth(candidate,'Body',size)>w:
            label(x,y,text,size,color=color,room=w)
            lines-=1
            assert lines>=0,s
            y+=leading
            text=word
        else: text=candidate

def page(number,title,question):
    rect(36,34,540,74,ink)
    label(50,55,'Des of All Trades',11,'Title',cyan)
    label(561,55,'Family playtest   /   '+str(number)+' of 2',10,'Title',white,'right')
    label(50,89,title,22,'Title',white,room=509)
    paragraph(36,132,question,540,2,12,16)
    rect(36,728,540,1,teal)
    label(36,749,'Family edition   /   v32',9.5,'Title',teal)
    label(576,749,'alexqmcdonnell.github.io/des-game/report.html',10,'Strong',teal,'right')
    doc.linkURL(url,(264,35,576,59),relative=0)

def row(y,title,vs,highlight=False):
    if highlight:rect(36,y-16,540,23,ice)
    label(45,y,title,10.8,'Strong' if highlight else 'Body',ink,room=296)
    for i,v in enumerate(vs):
        label(411+i*77,y,v,11,'Strong',teal if highlight else ink,'right',66)

def titleRow(y,text):
    rect(36,y-16,540,23,ink)
    label(45,y,text,10,'Title',cyan)
    for i,n in enumerate([2,4,6]):
        label(411+i*77,y,str(n)+' seats',9,'Title',white,'right')

def series(key,den=None,fmt='.1%'):
    return [format(d['m'].get(key,0)/(d['m'][den] if den else d['N']),fmt) for d in games]

page(1,'How safe is the lead?',
     'Start with four players. More than half the turns involved a rival. In five games out of six, someone knocked the leader out of first after round four.')
titleRow(183,'72,000 games   /   Balanced bots')
row(210,'Turns across the table',series('turns',fmt='.1f'))
row(233,'Turns targeting a rival',series('contact','turns'),True)
row(256,'Turns with a single hit worth 3 or more stars',series('threeTurns','turns'))
row(279,'Changes of sole leader per game',series('leadChanges',fmt='.2f'),True)
row(302,'Of those, from at least 3 stars behind',series('decisive',fmt='.2f'))
row(325,'Games where a late hit toppled the leader',series('dethroned'),True)
row(348,'Games where the finale displaced all leaders',series('newWinnerAfterFinal'))
row(371,'Games needing a reshuffle',series('reshuffled'),True)
paragraph(36,398,'A turn includes extra plays and reactions. Targeting includes blocked attacks. A change requires a different sole leader at turn end. A late hit can include Audit. The player in first must fall below first, even if a third player takes the lead.',540,3,10.2,14,muted)
label(36,459,'Seven stars down. Still in it?',17,'Title')
paragraph(36,481,'Across 144,000 further games, we followed players who trailed by seven or more stars at each checkpoint. Here’s their average share of a win. Tied winners split the credit.',540,2)
titleRow(530,'Win share when behind by 7+')
for i,(key,desc) in enumerate([('R4','After four rounds'),('R6','After six rounds'),('final','Just before the final swap')]):
    row(556+i*23,desc,[f"{d['counts'][key+'/back7']['rate']:.1f}%" for d in stand],i!=1)
paragraph(36,631,'At four seats, a player this far back after four rounds had about the same odds as anyone else. Before the final swap the gap was almost impossible to close. If you need a steal, give yourself another turn to play the prize.',540,3,11,15)
paragraph(36,694,'Only games that reached a checkpoint count. Earlier and later groups can differ. All tests used one shuffled 72-card deck and rotating starters. Computer opponents made the decisions. Family reactions still need a real table.',540,3,9.8,13,muted)
doc.showPage()

page(2,'How a zero won the game',
     'Ruby had 17 stars before the final swap. Miles finished on 21. Ruby replaced DJ with Jockey in the top middle. That one move earned six more stars.')
# The six printed illustrations in their final positions. All numbers under
# the portraits are scores from this layout, not base values.
for slot,(role,name,n) in enumerate([(14,'Captain',2),(6,'Jockey',6),(15,'Hiker',5),(11,'Bartender',4),(4,'Ref',1),(15,'Hiker',5)]):
    x=36+84*(slot%3)
    y=170+106*(slot//3)
    doc.saveState()
    clip=doc.beginPath()
    clip.rect(x,792-y-77,79,77)
    doc.clipPath(clip,stroke=0)
    # Embed each report thumbnail at 420 ppi. Preserve the master in the deck.
    with Image.open(root/f'dream/{role}.webp') as portrait:
        portrait.thumbnail((462,1000),Image.Resampling.LANCZOS)
        img=ImageReader(portrait.convert('RGB'))
    w,h=img.getSize()
    size=79*h/w
    doc.drawImage(img,x,792-y-size+(size-77)*.22,79,size)
    doc.restoreState()
    rect(x,y+77,79,21,teal if slot!=1 else ink)
    label(x+39.5,y+91,name+'  '+str(n),9,'Strong',cream if slot==1 else white,'center',75)

label(304,188,'Ruby 23    Miles 21',16,'Title',teal)
label(304,211,'Final scores shown on the left',10,'Strong',muted)
for i,(value,s) in enumerate([('−2','DJ leaves the team.'),('+6','Jockey earns three for adjacent cards. Ref doubles him.'),('+2','The Hiker on the right gains two for his new zero-star adjacent card.')]):
    y=245+45*i
    label(304,y,value,15,'Strong',red if i==0 else teal)
    paragraph(338,y,s,236,3,10.5,14)
label(304,370,'Try this move in the online report →',11,'Strong',teal)
doc.linkURL(url+'#final-puzzle',(300,415,576,438),relative=0)
rect(36,401,540,1,teal)
label(36,431,'What to take to the table',17,'Title')
def idea(y,s,copy):
    label(36,y,s,11,'Title',teal,room=158)
    paragraph(207,y,copy,368,4,10.8,14.3)

rate=stand[1]['counts']['double']['winnerShare']
idea(462,'One double',f'At four seats, {rate:.1f}% of wins went to teams that earned a double. Keep the limit of one per spot. Take Ref out of a crowded middle and you might break three doubles at once.')
idea(533,'Play the 72','Keep one Spreadsheet and four DJs. Rotate the first player. In the four-player study the opening seat won 23.8% of the time, compared with 26.2% for the last seat. Ties split the win.')
s,a=counts[4]['results'],counts[7]['results']
idea(603,'Try a rematch',f"Substitute Hiker for one Costco and Skipper for one Contractor. In four-player tests, sword attacks knocking the leader below first rose from {s['oustPct']:.1f} to {a['oustPct'][0]:.1f} per 100 late turns. The six-player refill rate rose from 17.5% to 18.4%.")
rect(36,677,540,36,ice)
label(47,699,'Ask the family',10,'Title',teal)
label(174,699,'Which play would you talk about on the drive home?',11,'Strong')
doc.showPage()
doc.save()
