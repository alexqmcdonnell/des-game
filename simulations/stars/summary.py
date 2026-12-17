import json
from pathlib import Path
rows=[json.loads(l) for p in ['baseline','A','B','C','D','E','F'] for l in Path(p+'.jsonl').read_text().splitlines()]
print('# Multiplier candidates\n\nBalanced bots, 576 matched deals per player count and variant. Tied winners split one win. The baseline uses revision 3905eb5. A lowers Captain to 1. B also lowers Jockey to 0. C adds Chef 2 to B. D uses A and caps Jockey’s bonus at two. E changes only Jockey to 0. F uses E with Chef 2. Each policy sees the revised printed values and uses them during search. Printed changes also affect Hiker eligibility.\n')
def table(headers):
 print('| '+' | '.join(headers)+' |')
 print('|'+' --- |'*len(headers))
def out(r,vs):
 print('|',r['n'],'|',r['plan'],'|',' | '.join('–' if x is None else f'{x:.2f}' for x in vs),'|')
table(['Seats','Plan','Avg stars','Winning stars','Ties %','Turn count','Opening RMS','Opening range','Boost % of stars','Leaders changed, all doubles off %','Leaders changed, only Jockey doubles off %','Jockey double stars % of total','Jockey doubled %','Team with doubled Jockey win %'])
for r in sorted(rows,key=lambda r:r['n']):
 out(r,[r[x] for x in ['team','winner','ties','turns','rms','spread','boostPct','boostChanged','jBoostChanged','jBoostPct']]+[r['roles'][6]['boostedPct'],r['comboWin']])
print('\nOpening RMS is the unweighted root mean square deviation of eight starter role win rates from equal odds, in percentage points. Range is the highest minus the lowest. Disabling doubles holds the final positions fixed, including any final swaps. Changed leaders includes ties.\n')
for key,heading in [('startPct','Win percentage when dealt in the initial three cards'),('endPct','Win percentage when present on the final team'),('avgScore','Average stars credited to a final spot, including boosts received')]:
 print('##',heading+'\n')
 ids=[0,2,5,4,6,13,14,15] if key=='startPct' else list(range(16))
 table(['Seats','Plan']+[rows[0]['roles'][i]['role'] for i in ids])
 for r in sorted(rows,key=lambda r:r['n']):
  out(r,[r['roles'][i][key] for i in ids])
 print()
print('Final presence is selective. Opening shares are more informative about luck of the deal. Differences of a few percentage points can be sampling noise. A new bot policy could change results.\n\nRun from simulations/stars. Generate both two-seat samples below before running summary.py.\n\n```sh\nfor p in baseline A B C D E F; do node test.mjs "$p" 576 > "$p.jsonl"; done\npython3 summary.py > summary.md\n```')
print('\n## Two-seat check\n\nThe same initial 576 deals plus 2,880 more per variant. Opening win shares in percent.\n')
duos=[json.loads(Path(p+'-duo.jsonl').read_text()) for p in ['baseline','F']]
ids=[0,2,5,4,6,13,14,15]
table(['Seats','Plan']+[rows[0]['roles'][i]['role'] for i in ids]+['Opening range','Doubled Jockey team win %','Jockey double stars % of total'])
for r in duos:
 out(r,[r['roles'][i]['startPct'] for i in ids]+[r['spread'],r['comboWin'],r['jBoostPct']])
print('\nRun these before generating the complete summary.\n\n```sh\nfor p in baseline F; do node test.mjs "$p" 3456 2 > "$p-duo.jsonl"; done\n```')
