// Deck-size and composition pass for the 20-role expansion.
// node simulations/expansion/run.mjs [games per size]
// Balanced bots, rotating first player, seeded stream per game.
import {botView} from '../../checkpoint.mjs'
import {bot,create,play,score,localScore,baseId,cards,variants} from '../../lineup.mjs'
const N=Number(process.argv[2]||600)
const roles=cards.map(c=>c.name.replace(/ Des$/,''))
const decks={
 'classic 72 (16 roles)':[3,4,3,5,4,7,5,5,6,4,5,4,1,8,4,4,0,0,0,0],
 'A 72':[3,3,3,4,4,6,4,4,5,3,4,3,1,6,3,3,3,4,3,3],
 'B 84':[3,4,3,4,4,7,5,5,5,4,4,4,1,7,4,4,3,4,3,3],
 'C 90':[3,4,3,5,4,7,5,5,6,4,5,4,1,8,4,4,4,4,5,5],
 'D 90 contact':[3,4,3,4,4,7,5,6,6,5,5,4,2,7,4,4,4,4,4,4],
 'E 90':[3,4,3,4,4,7,5,6,6,5,5,4,2,7,4,4,4,5,4,4],
}
function rng(seed){return ()=>{let z=seed=seed+0x6d2b79f5>>>0;z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61);return((z^z>>>14)>>>0)/4294967296}}
const leaders=s=>s.flatMap((v,j)=>v===Math.max(...s)?[j]:[])
function run(copies,n,yoga,lawn=[2,4,true],santa='giver'){
 variants.yoga=yoga;variants.santa=santa;[variants.lawnStep,variants.lawnMax,variants.lawnWilt]=lawn
 const m={games:0,turns:0,contact:0,late:0,finale:0,closing:0,refill:0,margin:0,seatWins:Array(n).fill(0),roleStars:Array(20).fill(0),roleCopies:Array(20).fill(0),roleWin:Array(20).fill(0),roleAny:Array(20).fill(0)}
 for(let k=0;k<N;k++){
  const salt=copies.reduce((a,b)=>Math.imul(a,31)+b>>>0,7),first=k%n,g=create(rng((Math.imul(k+1,2654435761)^Math.imul(n,40503)^salt)>>>0),first,n,copies)
  g.peaceful=true;g.rules=2
  const it=play(g),snaps=[]
  let turn=null,beforeFinal=null
  for(let st=it.next();!st.done;){
   const q=st.value,pick=bot(botView(g,q.i),q),o=q.options[pick]
   if(q.type==='play'&&!q.extra){
    if(turn)m.contact+=turn.contact
    turn={contact:0};m.turns++;snaps.push(g.rows.map(score))
   }
   if(q.type==='finalSwap'&&!beforeFinal)beforeFinal=g.rows.map(score)
   if(turn&&(q.type==='rival'||q.type==='tradeOut'&&!o.pass||q.type==='target'&&!o.pass||q.type==='offer'))turn.contact=1
   st=it.next(pick)
  }
  if(turn)m.contact+=turn.contact
  m.games++
  const final=g.rows.map(score),win=g.winners
  const lap=snaps[Math.max(0,snaps.length-n)]
  if(!leaders(lap).some(j=>win.includes(j)))m.late++
  if(beforeFinal&&!leaders(beforeFinal).some(j=>win.includes(j)))m.finale++
  if(g.closing)m.closing++
  if(g.refilled)m.refill++
  const sorted=final.slice().sort((a,b)=>b-a);m.margin+=sorted[0]-sorted[1]
  for(const j of win)m.seatWins[(j-first+n)%n]+=1/win.length
  g.rows.forEach((row,j)=>{
   const seen=new Set()
   row.forEach((id,s)=>{if(id==null)return;const b=baseId(id);m.roleStars[b]+=localScore(row,s);m.roleCopies[b]+=Math.max(1,b===13?1:1);seen.add(b)})
   for(const b of seen){m.roleAny[b]++;if(win.includes(j))m.roleWin[b]+=1/win.length}
  })
 }
 return m
}
const pct=(a,b)=>(100*a/b).toFixed(1)
const out=[]
const configs=process.argv[3]?Object.entries(decks).filter(([k])=>k.startsWith(process.argv[3])):Object.entries(decks)
for(const [name,copies] of configs){
 const total=copies.reduce((a,b)=>a+b,0)
 for(const [yoga,lawn,santa] of name.startsWith('E')?[['still',[2,4,true],'giver'],['still',[2,4,true],'blind']]:name.startsWith('classic')?[['still']]:[['still'],['support']]){
  const rows=[]
  for(const n of [2,4,6]){
   const m=run(copies,n,yoga,lawn,santa)
   const shares=m.seatWins.map(w=>w/m.games)
   rows.push({n,turns:(m.turns/m.games).toFixed(1),contact:pct(m.contact,m.turns),late:pct(m.late,m.games),finale:pct(m.finale,m.games),closing:pct(m.closing,m.games),margin:(m.margin/m.games).toFixed(2),seatSpread:(100*(Math.max(...shares)-Math.min(...shares))).toFixed(1),
    roles:roles.map((r,b)=>m.roleCopies[b]?{r,avg:+(m.roleStars[b]/m.roleCopies[b]).toFixed(2),lift:+((m.roleWin[b]/m.roleAny[b])/(1/n)).toFixed(2)}:null).filter(Boolean)})
  }
  out.push({name,total,yoga,lawn,rows})
  console.log(name,'('+total+')','yoga='+yoga,'lawn='+(lawn??[2,4,true]),'santa='+(santa??'giver'),'games',N)
  for(const r of rows)console.log('  '+r.n+'p turns',r.turns,'contact%',r.contact,'late-swing%',r.late,'finale-swing%',r.finale,'closing%',r.closing,'margin',r.margin,'seat-spread',r.seatSpread)
 }
}
import {writeFileSync} from 'node:fs'
writeFileSync(new URL('./results.json',import.meta.url),JSON.stringify(out,null,1))
