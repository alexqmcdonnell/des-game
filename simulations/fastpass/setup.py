from pathlib import Path
for mode in ['normal','extra','star']:
 p=Path(mode); p.mkdir(exist_ok=True)
 for name in ('lineup.mjs','lineup-ai.mjs','lineup-cards.mjs'):
  f=Path(__file__).resolve().parents[2]/name
  s=f.read_text()
  if f.name=='lineup.mjs':
   s=s.replace('  if(!g.closing||!hands[i].length)draw(i,1)',"""  if(g.force===i&&g.round===1){
   const all=deck.flatMap((card,s)=>card===3?[s]:[]),l=deck.length-1
   const k=deck[l]===3?l:all[Math.floor(g.pick*all.length)]??-1
   if(k<0)g.missed=true
   else [deck[k],deck[l]]=[deck[l],deck[k]]
  }
  if(!g.closing||!hands[i].length)draw(i,1)""")
   if mode=='extra':
    s=s.replace('function* playOne(i,extra=false)','function* playOne(i,extra=false,skipChef=false)').replace("  const canPass=!extra","  if(skipChef)for(let k=options.length-1;k>=0;k--)if(options[k].id===13)options.splice(k,1)\n  const canPass=!extra")
    s=s.replace('  if(!g.closing)yield* resolve(i,c,extra)','  if(!g.closing)yield* resolve(i,c,extra)\n  return c')
    s=s.replace("  if(c===3&&!extra)yield* playOne(i,true)","""  if(c===3&&!extra){
   const first=yield* playOne(i,1)
   if(first!=null)yield* playOne(i,2,first===13)
  }""")
  if mode=='star' and f.name=='lineup-cards.mjs':s=s.replace("['Disney',1,", "['Disney',2,")
  (p/name).write_text(s)
