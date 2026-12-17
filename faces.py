"""Build the 300 dpi poker cards and matching US Letter cut sheets.
From this directory run python3 faces.py (Pillow, ReportLab and Node.js).
"""
from pathlib import Path
import json, subprocess, math
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor

INK='#10132a'
PAPER='#fff6e2'
GOLD='#ffda3b'
Path('faces').mkdir(exist_ok=True)

def lettering(d, x, y, text, size, color=PAPER, width=636, font='Bangers', stroke=0):
    while True:
        f = ImageFont.truetype(font+'.ttf', size)
        if f.getlength(text) <= width:
            break
        size -= 1
    box = f.getbbox(text)
    d.text((round(x-(box[2]+box[0])/2),round(y-(box[3]+box[1])/2)),text,font=f,fill=color,stroke_width=stroke,stroke_fill=INK)

def rules(d, text):
    for size in range(58,28,-1):
        f = ImageFont.truetype('barlow.ttf',size)
        lines=['']
        for word in text.split():
            line=(lines[-1]+' '+word).strip()
            if f.getlength(line)>640:
                lines.append(word)
            else:
                lines[-1]=line
        if len(lines)*size*1.06<=247:
            break
    # Keep short numbers and final words attached to a meaningful phrase.
    if len(lines)>1:
        for target in range(620,280,-10):
            trial=['']
            for word in text.split():
                line=(trial[-1]+' '+word).strip()
                if f.getlength(line)>target:
                    trial.append(word)
                else:
                    trial[-1]=line
            if len(trial)>len(lines):
                break
            lines=trial
    for j,line in enumerate(lines):
        lettering(d,375,884+(j-(len(lines)-1)/2)*size*1.07,line,size,INK,650,'barlow')

def burst(colors):
    img=Image.new('RGB',(702,536),colors[0])
    d=ImageDraw.Draw(img)
    def point(angle,dist):
        return (351+dist*math.cos(angle),268+dist*math.sin(angle))
    for j in range(24):
        a=math.pi*2*j/24
        d.polygon([(351,268),point(a,580),point(a+.13,580)],fill=colors[1])
    for y in range(6,540,16):
        for x in range(5+y%32//2,703,16):
            r=math.hypot(x-351,y-268)/93
            d.ellipse((x-r,y-r,x+r,y+r),fill=colors[0])
    return img

def food(pizza):
    img=burst(('#d03b25','#ff7640') if pizza else ('#117d7b','#35b486'))
    d=ImageDraw.Draw(img)
    def poly(coords,fill,weight=9):
        d.polygon(coords,fill)
        d.line(coords+[coords[0]],fill=INK,width=weight,joint='curve')
    def dot(x,y,r,fill,border=0):
        d.ellipse((x-r,y-r,x+r,y+r),fill,INK,width=border)
    d.ellipse((90,307,614,499),fill=INK)
    d.ellipse((82,280,606,477),fill=PAPER,outline=INK,width=9)
    d.ellipse((112,303,576,450),fill='#cbebf4',outline=INK,width=4)
    if pizza:
        # Cheese, crust, pepperoni and fresh basil.
        poly([(140,339),(528,104),(549,328),(174,401)],'#e58623')
        poly([(115,351),(485,75),(570,296),(438,321),(432,389),(417,402),(404,387),(397,326),(316,337),(308,372),(292,379),(278,367),(277,345)],'#ffda42')
        for width,color in [(80,INK),(63,'#e17822'),(40,'#ffaf38')]:
            d.line([(474,79),(518,119),(558,194),(571,245),(570,295)],color,width,joint='curve')
        for x,y in [(271,292),(375,216),(475,265),(453,148)]:
            dot(x,y,38,'#d9262b',6)
            dot(x-12,y-10,8,'#ff9474')
            dot(x+14,y+13,5,'#fa7554')
        for x,y in [(351,306),(493,197),(279,219)]:
            poly([(x-16,y-5),(x-27,y-27),(x-3,y-23),(x+12,y-5),(x+16,y+14)],'#41b44a',4)
        for x,y in [(523,124),(559,203),(571,268),(320,261),(414,287)]:
            dot(x,y,7,'#b7451a')
    else:
        # Carrot cake layers, cream cheese icing and a marzipan carrot.
        poly([(151,186),(546,164),(546,365),(151,410)],'#c85d20')
        for y in (220,304):
            poly([(154,y),(545,y-34),(545,y+7),(154,y+45)],'#ffb54c',4)
            for x in range(174,534,40):
                dot(x,y+19-(x-154)//11,5,'#9e3b1f')
        poly([(151,272),(545,238),(545,267),(151,307)],PAPER,6)
        poly([(150,185),(546,148),(546,198),(502,202),(498,226),(483,235),(468,223),(465,204),(260,220),(249,242),(234,244),(221,224),(150,231)],PAPER)
        poly([(151,185),(464,77),(514,93),(545,148)],'#ffeed2')
        poly([(282,145),(409,87),(442,97),(450,123),(428,145)],'#ff7922',6)
        for x,y in [(455,52),(500,75),(502,112)]:
            poly([(435,108),(x-14,y-9),(x+8,y-5),(x+8,y+11)],'#47af57',5)
        for x in (353,385,418):
            d.line([(x,144),(x-7,129)],'#a94211',5)
    for x,y,r in [(114,128,37),(614,99,24),(65,173,18),(632,301,28)]:
        d.polygon([(x,y-r),(x+7,y-7),(x+r,y),(x+7,y+7),(x,y+r),(x-7,y+7),(x-r,y),(x-7,y-7)],fill=PAPER)
    return img

def trick(name,i):
    colors=[('#643194','#ae47dc'),('#155acf','#239ddd'),('#dc263f','#fc7646'),('#bd2367','#eb5290'),('#215668','#15858b')]
    img=burst(colors[i-15])
    d=ImageDraw.Draw(img)
    words=name.split()
    for k,w in enumerate(words):
        y=260+(k-(len(words)-1)/2)*160
        lettering(d,350,y+12,w,186,INK,616,stroke=14)
        lettering(d,350,y,w,186,PAPER if not k else GOLD,616,stroke=8)
    return img

def render(card):
    i=card['id']
    value=card['value']
    name=card['name']
    color=['#5a237e','#006b60','#1758a1','#ae2733','#803b14'][value or 0]
    face=Image.new('RGB',(750,1050),PAPER)
    d=ImageDraw.Draw(face)
    d.rectangle((11,11,738,1038),fill=INK)
    d.rectangle((24,24,725,1025),fill=PAPER)
    d.rectangle((24,24,725,130),fill=color)
    lettering(d,375,77,name if i<15 else 'Trick',93)
    if i<13:
        src={3:'fast',12:'sheet'}.get(i)
        if src and Path('artwork/'+src+'.png').exists():
            img=Image.open('artwork/'+src+'.png')
            w,h=img.size
            height=min(h,round(w*536/702))
            art=img.crop((0,0,w,height)).resize((702,536),Image.Resampling.LANCZOS)
        elif i<12:
            art=Image.open('cards/'+str(i)+'.png').crop((24,123,726,659))
        else:
            art=burst(('#14347b','#147ab5'))
            lettering(ImageDraw.Draw(art),350,270,name,150)
    elif i in (13,14):
        art=food(i==13)
    else:
        art=trick(name,i)
    if i < 15: art.save(f"faces/art{i}.webp",quality=92)
    face.paste(art,(24,131))
    if i<13 or value:
        w=146 if i==4 else 205
        x=726-w if i==3 else 24
        d.rectangle((x,131,x+w,287),fill=INK)
        d.rectangle((x+10,141,x+w-10,277),fill=GOLD)
        lettering(d,x+w/2,210,str(value),148,INK,w-31)
    d.rectangle((24,667,725,751),fill=INK)
    lettering(d,375,708,card['power'],71,GOLD)
    rules(d,card['text'])
    face.save(f'faces/{i}.png',dpi=(300,300))
    face.resize((500,700),Image.Resampling.LANCZOS).save(f'faces/{i}.webp',quality=93)

def print_deck(cards):
    c=Canvas('design/sevens/current.pdf',pagesize=(612,792))
    c.setTitle('Des Sevens • Print at actual size on US Letter')
    n=0
    for card in cards:
        for _ in range(card['count']):
            x=36+n%3*180
            y=522-n%9//3*252
            c.drawImage(f"faces/{card['id']}.png",x,y,180,252)
            c.setStrokeColor(HexColor('#888888'))
            c.setLineWidth(.35)
            c.rect(x,y,180,252,stroke=1,fill=0)
            n+=1
            if n%9==0:
                c.showPage()
    c.save()
    print(f'Printed {n} cards across {math.ceil(n/9)} sheets')

if __name__=='__main__':
    cards=json.loads(subprocess.check_output(['node','--input-type=module','-e',
        "import {cards} from './roles.mjs'; console.log(JSON.stringify(cards))"]))
    for card in cards:
        render(card)
    print_deck(cards)
