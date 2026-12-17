// node simulations/roles.mjs [games per size] [sizes] [seed offset] [json]
// Example: node simulations/roles.mjs 1200 2,4,6 8442000
import assert from 'node:assert/strict'
import {create,play,bot,score} from '../lineup.mjs?v=24'
import {cards,localScore,baseId,stackSize,around,vertical,doubles,plus} from '../lineup-cards.mjs?v=24'

const games=Number(process.argv[2]||1200),sizes=(process.argv[3]||'2,4,6').split(',').map(Number)
const offset=Number(process.argv[4]||8442000)
assert(Number.isSafeInteger(games)&&games>0&&sizes.every(n=>Number.isInteger(n)&&n>=2&&n<=6))
const ratio=(a,b)=>b?(a/b).toFixed(2):'–'
const pct=(a,b)=>b?(100*a/b).toFixed(1)+'%':'–'

function simulate(n){
 const roles=cards.map(({id,name,stars,count})=>({id,name:name.split(' ')[0],stars,count,
  offered:0,picked:0,plays:0,closing:0,final:0,wins:0,slots:0,points:0,active:0,extra:0,
  attempts:0,blocks:0,landed:0,lost:0,stolen:0,recovered:0,given:0,dealt:0,startWins:0}))
 const plays={draw:0,recover:0,remix:0,remixGain:0,costco:0,extra:0,defenses:0,blocked:0,
  guesses:0,correct:0,backfires:0,stacked:0}
 const start=offset+n*100000
 for(let k=0;k<games;k++){
  let seed=Math.imul(0x9e3779b1,k+start)>>>0
  const g=create(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),k%n,n)
  const hands=g.hands.map(h=>h.slice()),it=play(g)
  let current
  for(let step=it.next();!step.done;){
   const q=step.value,{i,type,c}=q
   const {rows,trash,round,turn,first,rand,log,closing}=g
   const idx=bot({rows,trash,round,turn,first,rand,log,closing,hands:g.seats.map(j=>i===j?g.hands[j]:null)},q,'balanced')
   const o=q.options[idx]
   assert(o)
   if(type==='play'&&!closing){
    if(!q.extra){
     for(const id of new Set(g.hands[i]))roles[id].offered++
     if(!o.pass)roles[o.id].picked++
    }else if(!o.pass)plays.extra++
   }
   if(type==='place'){
    current=c
    if(closing)roles[c].closing++
    else roles[c].plays++
   }
   if(type==='remix'&&!o.pass){plays.remix++;plays.remixGain+=score(o.row)-score(rows[i])}
   if(type==='recover'){plays.recover++;roles[o.id].recovered++}
   if(type==='rival'||(type==='target'&&c!==8))roles[c].attempts++
   if(type==='block'){
    plays.defenses++
    if(o.block==='place'){roles[c].blocks++;plays.blocked++}
   }
   if(type==='inspect'){roles[c].landed++;roles[o.id].stolen++}
   const previous=log.length
   step=it.next(idx)
   for(let l=0;l<log.length-previous;l++){
    const e=log[l]
    if(e.audit){
     const {guess,actual}=e.audit
     plays.guesses+=guess.length
     plays.correct+=guess.filter((x,j)=>x===actual[j]).length
    }
    if(e.msg.startsWith('drew ')&&e.i===turn){
     if(current===0)plays.draw+=e.delta
     if(current===2)plays.costco+=e.delta
    }
    if(current===9&&e.delta>0&&e.card){roles[9].landed++;roles[e.card.id].stolen++}
    if(e.target!=null&&e.slot!=null){
     const removed=baseId(e.removed??e.card.id)
     roles[removed].lost++
     if(current===8&&e.i!==turn)plays.backfires++
     else roles[current].landed++
     if(e.gift!=null)roles[e.gift].given++
     if(current===8||current===12)roles[removed].stolen++
    }
   }
  }
  for(const [i,row] of g.rows.entries()){
   const credit=g.winners.includes(i)?1/g.winners.length:0
   for(const id of hands[i]){roles[id].dealt++;roles[id].startWins+=credit}
   for(const id of new Set(row.map(baseId))){roles[id].final++;roles[id].wins+=credit}
   for(const [s,id] of row.entries()){
    const r=roles[baseId(id)]
    r.slots++;r.points+=localScore(row,s)
    if(stackSize(id)>1)plays.stacked++
    // Count each doubled point once, sharing credit between overlapping boosters.
    let value=0
    for(const j of around(row,s)){
     if(!doubles(id,row[j],vertical(row,s,j)))continue
     const boosters=around(row,j).filter(t=>doubles(row[t],row[j],vertical(row,j,t)))
     value+=localScore(row,j)/2/boosters.length
    }
    if(value||plus(row,s)>0)r.active++
    r.extra+=value
   }
  }
 }
 assert.equal(roles.reduce((a,r)=>a+r.slots,0),6*n*games)
 assert.equal(plays.blocked,roles.reduce((a,r)=>a+r.blocks,0))
 return {games,n,start,roles,plays}
}

function report({games,n,start,roles,plays:p}){
 console.log('\n## '+n+' seats · '+games+' games · '+n*games+' teams · seed offset '+start+'\n')
 console.log('|Role|Copies|Printed|Picks/offers|Pick %|Plays|Final teams|Present|Win|Dealt win|Local|Boost given|Scoring active|Removed|Stolen|Recovered|Gifted|')
 console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
 for(const r of roles){
  const cols=[r.name,r.count,r.stars,r.picked+'/'+r.offered,pct(r.picked,r.offered),r.plays,r.final,pct(r.final,games*n),
   pct(r.wins,r.final),pct(r.startWins,r.dealt),ratio(r.points,r.slots),[4,14].includes(r.id)?ratio(r.extra,r.slots):'–',
   [4,6,13,14,15].includes(r.id)?pct(r.active,r.slots):'–',r.lost,r.stolen,r.recovered,r.given]
  console.log('|'+cols.join('|')+'|')
 }
 console.log('\n|Attacker|Plays|Attempts|Blocked|Landed|Landed per play|')
 console.log('|---|---:|---:|---:|---:|---:|')
 for(const r of roles.filter(r=>r.id>=7&&r.id<=12)){
  console.log('|'+[r.name,r.plays,r.attempts,r.blocks,r.landed,ratio(r.landed,r.plays)].join('|')+'|')
 }
 console.log()
 console.log('- Doctor recovered '+p.recover+' discards and drew '+p.draw+' fallback cards. Costco drew '+p.costco+' extra cards.')
 console.log('- DJ rearranged '+p.remix+' times for '+ratio(p.remixGain,roles[1].plays)+' immediate points per DJ play. Disney gave '+p.extra+' extra plays.')
 console.log('- Defender blocked '+p.blocked+' of '+p.defenses+' offers ('+pct(p.blocked,p.defenses)+'). Pickle lost a teammate to the rival '+p.backfires+' times.')
 console.log('- Spreadsheet guessed '+p.correct+' of '+p.guesses+' counts correctly ('+pct(p.correct,p.guesses)+'). '+p.stacked+' final Chef spots held multiple Chefs.')
}
const json=process.argv[5]==='json'
if(!json)console.log(`# Role diagnostics

Balanced bots play clockwise, alternating the starting seat, with unlimited hands. Every bot sees its own hand and public information. Winners split credit equally. Final boards include the final swap. Run \`node simulations/roles.mjs ${games} ${sizes.join(',')} ${offset}\` on the matching build.

- Picks count regular turn choices with that role in hand, once per decision even with duplicates. Plays include extra plays and exclude reactions and scoring-only closing plays.
- Final presence counts teams once per role. Win is the split-tie win rate conditional on final presence. Dealt win uses the three-card deal before the first draw. Final presence reflects tactical selection and survival, so these rates cannot isolate causal effects.
- Local is mean final points per occupied spot of that role, including bonuses. Boost given credits added points to multipliers, splitting overlaps equally. These points already appear in recipients’ local scores. Scoring active counts spots earning a positive intrinsic bonus or granting a positive multiplier.
- Removed counts rival team cards discarded, replaced or stolen. Stolen includes hand thefts. Recovered counts Doctor selections and gifted counts delivered Bartender replacements. Stacks count as one target.
- Attempts count selected rivals or occupied Audit targets. Landed counts actual successful transfers or removals by the attacker. Pickle losses appear separately. A successful Spreadsheet play can hit several rivals.`)
for(const n of sizes){
 const data=simulate(n)
 if(json)console.log(JSON.stringify(data))
 else report(data)
}
