"""Publish one front per Des in the same review order for the web and print."""
from pathlib import Path
from runpy import run_path
import json
import subprocess
from reportlab import rl_config
from reportlab.pdfgen.canvas import Canvas

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'design/lineup'
order = ['Ref','Pickle','DJ','Doctor','Skipper','Contractor','Diner','Bartender',
         'Chef','Costco','Disney','Defender','Jockey','Captain','Hiker','Spreadsheet','Santa','Concert','Yoga','Lawn Care']
roles = json.loads(subprocess.check_output(['node','--input-type=module','-e',
    "import {cards} from './lineup-cards.mjs';console.log(JSON.stringify(cards))"], cwd=ROOT))
by_name = {c['name'].removesuffix(' Des'):c for c in roles}
assert len(order) == len(by_name) == 20 and set(order) == set(by_name)
cards = [{k:by_name[name][k] for k in ('name','stars','power','condition')} for name in order]
data = json.dumps(cards,ensure_ascii=False).replace('<',r'\u003c')
template = (ROOT/'packaging/swipe-template.html').read_text()
(ROOT/'swipe.html').write_text(template.replace('/* CARD DATA */',data))

# The 90-card production deck keeps its own order and quantities.
printer = run_path(str(ROOT/'packaging/print-deck.py'))
faces = [card['name']+'.png' for card in cards]
pdf = OUT/'review-20.pdf'
rl_config.useA85 = False
c = Canvas(str(pdf),pagesize=printer['SIZE'],invariant=True,pageCompression=1,pdfVersion=(1,4))
c.setTitle('Des of All Trades | 20 card fronts')
c.setAuthor('Des of All Trades')
for card,filename in zip(cards,faces):
    c.bookmarkPage(filename)
    c.addOutlineEntry(card['name'],filename)
    c.drawImage(str(OUT/'faces'/filename),0,0,*printer['SIZE'],mask='auto')
    c.showPage()
c.save()
printer['verify'](pdf, OUT/'faces', faces)
print('Verified 20 unique fronts in review order at 300 ppi')
