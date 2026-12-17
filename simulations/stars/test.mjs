// node test.mjs <baseline|A|B|C|D|E|F> [games per size]
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
const [plan='baseline',nGames='576']=process.argv.slice(2),games=Number(nGames)
const revision='3905eb522458011cbe53d58c44bb30d2faa59e0f'
const patch={baseline:{},A:{Captain:1},B:{Captain:1,Jockey:0},C:{Captain:1,Jockey:0,Chef:2},D:{Captain:1},E:{Jockey:0},F:{Jockey:0,Chef:2}}[plan]
assert(patch)
const dir=mkdtempSync(join(tmpdir(),'des-stars-'))
for(const file of ['lineup.mjs','lineup-ai.mjs','lineup-cards.mjs']){
 let s=execFileSync('git',['-C',fileURLToPath(new URL('../../',import.meta.url)),'show',revision+':'+file],{encoding:'utf8'})
 if(file==='lineup-cards.mjs'){
  for(const [k,v] of Object.entries(patch))s=s.replace(new RegExp("\\['"+k+"',\\d,"),"['"+k+"',"+v+",")
  if(plan==='D')s=s.replace('return around(row,s).reduce','if(row[s]===6)return Math.min(2,around(row,s).length)\n return around(row,s).reduce').replace('return (getCard(id).stars+n)','if(id===6)n=Math.min(n,2)\n return (getCard(id).stars+n)')
 }
 writeFileSync(join(dir,file),s)
}
const {cards,getCard,score,localScore,doubled,baseId,plus,create,play,bot}=await import(pathToFileURL(join(dir,'lineup.mjs')))
for(const [k,v]of Object.entries(patch))assert.equal(cards.find(c=>c.name===k+' Des').stars,v)
const round=x=>+x.toFixed(3),pct=(a,b)=>b?round(100*a/b):null
for(const n of (process.argv[4]||'2,4,6').split(',').map(Number)){
 const roles=cards.map(c=>({id:c.id,role:c.name.split(' ')[0],stars:c.stars,start:0,startWin:0,end:0,endWin:0,points:0,slots:0,boost:0,boosts:0}))
 let team=0,winning=0,ties=0,totalBoost=0,changed=0,flip=0,jChanged=0,jFlip=0,turns=0,combos=0,comboWins=0
 for(let k=0;k<games;k++){
  let seed=Math.imul(0x9e3779b1,k+1449701)>>>0
  const g=create(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),k%n,n)
  const start=g.hands.map(h=>[...h]),it=play(g)
  for(let s=it.next();!s.done;){
   const q=s.value
   if(q.type==='play'&&!q.extra)turns++
   const j=bot({...g,deck:undefined,hands:g.hands.map((h,i)=>q.i===i?h:null)},q,'balanced')
   assert(q.options[j])
   s=it.next(j)
  }
  const full=g.rows.map(score),noBoost=[...full],noJockey=[...full]
  const winners=s=>g.seats.filter(i=>s[i]===Math.max(...s))
  assert.deepEqual(winners(full),g.winners)
  ties+=Number(g.winners.length>1)
  winning+=Math.max(...full)
  for(const i of g.seats){
   const row=g.rows[i],share=g.winners.includes(i)?1/g.winners.length:0
   team+=full[i]
   for(const id of start[i]){roles[id].start++;roles[id].startWin+=share}
   for(const id of new Set(row.map(baseId))){roles[id].end++;roles[id].endWin+=share}
   let combo=false
   for(let j=0;j<6;j++){
    const id=baseId(row[j]),r=roles[id],v=localScore(row,j),b=doubled(row,j)?v/2:0
    assert.equal(v-b,getCard(row[j]).stars+plus(row,j))
    r.points+=v;r.slots++;r.boost+=b;r.boosts+=Number(b>0)
    totalBoost+=b;noBoost[i]-=b
    if(id===6&&b){noJockey[i]-=b;combo=true}
   }
   if(combo){combos++;comboWins+=share}
  }
  const different=s=>Number(String(winners(s))!==String(g.winners))
  const lost=s=>Number(!winners(s).some(i=>g.winners.includes(i)))
  changed+=different(noBoost);flip+=lost(noBoost);jChanged+=different(noJockey);jFlip+=lost(noJockey)
 }
 for(const r of roles)Object.assign(r,{startPct:pct(r.startWin,r.start),endPct:pct(r.endWin,r.end),avgScore:round(r.points/r.slots),boostedPct:pct(r.boosts,r.slots)})
 const xs=roles.filter(r=>r.start).map(r=>r.startPct)
 console.log(JSON.stringify({plan,revision,games,n,team:round(team/(n*games)),winner:round(winning/games),turns:round(turns/games),ties:pct(ties,games),boostPct:pct(totalBoost,team),boostChanged:pct(changed,games),boostLost:pct(flip,games),jBoostPct:pct(roles[6].boost,team),jBoostChanged:pct(jChanged,games),jBoostLost:pct(jFlip,games),combos,comboWin:pct(comboWins,combos),spread:round(Math.max(...xs)-Math.min(...xs)),rms:round(Math.sqrt(xs.reduce((a,x)=>a+(x-100/n)**2,0)/xs.length)),roles}))
}
