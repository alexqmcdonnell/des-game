import json,statistics,math,sys
from pathlib import Path
for n in 2,4,6:
 data=[json.loads(line)['data'] for line in Path(f'{n}.jsonl').open() if line.endswith('\n')]
 size=min(len(data),int(sys.argv[1]) if len(sys.argv)>1 else 1152)
 data=data[:size//(n*n)*(n*n)]
 if not data:continue
 print(n,len(data),'matched sets')
 for j,title in enumerate(['standard','extra','star']):
  a=[z[j][0] for z in data];b=[z[j][1] for z in data]
  def avg(rows,name):return statistics.mean(x[name] for x in rows)
  def share(num,den):return round(100*sum(x[num] for x in a)/sum(x[den] for x in a),2)
  def diff(x,y):
   d=[100*(k['focusWin']-l['focusWin']) for k,l in zip(x,y)]
   return str(round(statistics.mean(d),2))+'±'+str(round(1.96*statistics.stdev(d)/math.sqrt(len(d)),2))
  print(title,'turns/action/closing',*[round(avg(a,k),2) for k in ['turns','actions','close']], 'use/game',round(avg(a,'used'),2),'use% if offered, 1st%, 2nd%',share('played','seen'),share('firsts','used'),share('seconds','used'))
  print('   win% offer/use/final, final slots/game',*[share(k+'Wins',k) for k in ['seen','played','held']],round(avg(a,'held'),2))
  print('   focal win% natural/forced, paired pp from natural, from forced normal',round(100*avg(a,'focusWin'),2),round(100*avg(b,'focusWin'),2),diff(b,a),diff(b,[z[0][1] for z in data]), 'take immediate/ever%',round(100*avg(b,'firstPlayed'),1),round(100*avg(b,'focusUse'),1),'miss',sum(x['missed'] for x in b))
