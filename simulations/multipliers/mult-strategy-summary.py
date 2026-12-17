# python3 mult-strategy-summary.py [prefix=mult-strategy] [max paired observations per cell]
import json,statistics,sys,math
prefix=sys.argv[1] if len(sys.argv)>1 else 'mult-strategy'
limit=int(sys.argv[2]) if len(sys.argv)>2 else 1000000
for n in (2,4,6):
 records=[json.loads(s)['results'] for s in open(f'{prefix}-{n}.jsonl') if s.endswith('\n')][:limit]
 records=records[:len(records)//(n*n)*(n*n)]
 if len(records)<2:continue
 print(f'{n} players • {len(records)} matched sets ({4*len(records)} games)')
 for j,text in enumerate(['normal','Ref','Captain','both']):
  m=lambda field:statistics.mean(r[j][field] for r in records)
  delta=[100*(r[j]['win']-r[0]['win']) for r in records]
  d=statistics.mean(delta);half=1.96*statistics.stdev(delta)/math.sqrt(len(records))
  print(f'{text:8} share {100*m("win"):5.2f}%  Δ {d:+5.2f} pp [95% CI {d-half:+5.2f} to {d+half:+5.2f}]   changed {100*statistics.mean(r[j]["changed"]>0 for r in records):4.1f}%   stars {m("stars"):5.2f}  boost {m("boost"):4.2f}  Ref {m("ref"):4.2f} Cap {m("captain"):4.2f}')
