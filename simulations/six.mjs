// Compare pacing rules at six seats without ending early. Node 24.
// Run node simulations/six.mjs 350. Experiments live only in memory.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {botView} from '../checkpoint.mjs'
const read=name=>readFileSync(new URL('../'+name+'.mjs',import.meta.url),'utf8')
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
async function engine(peace){
 const catalogue=uri(read('lineup-cards').replace('PEACE_ROUNDS=2','PEACE_ROUNDS='+peace))
 const link=name=>read(name).replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+catalogue+"'")
 const ai=uri(link('lineup-ai'))
 const source=link('lineup').replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+ai+"'")
 const turn='  yield* playOne(i,false,skippedDraw)'
 assert.equal(source.split(turn).length,2)
 const patched=source.replace(turn,`  const bonus=!g.closing&&g.bonus(i)
${turn}
  if(bonus){
   draw(i,1)
   yield* playOne(i,false,false)
  }
  if(!g.closing)g.track()`)
 const M=await import(uri(patched))
 assert.equal(M.RULES,19)
 assert.equal(M.PEACE_ROUNDS,peace)
 return M
}
const normal=await engine(2),delay=await engine(3)
const N=Number(process.argv[2]||350)
assert(Number.isInteger(N)&&N>1)
const policies=['balanced','rush','engine','attack']
const methods=['live','opening','catchup','delay','starter']
const groups=Object.fromEntries(methods.map(m=>[m,[]]))
function rng(seed){
 return ()=>{
  seed=(seed+0x6d2b79f5)>>>0
  let x=Math.imul(seed^(seed>>>15),seed|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
 }
}
// Simultaneous, scoring-only placement. Everyone evaluates just their own
// original three cards and empty board. More open edges break score ties.
// A separate tie-break stream keeps the ordinary draw and bot streams intact.
function starters(g,seed){
 const tie=rng(seed^0x5f17d1)
 for(const i of g.seats){
  const hand=g.hands[i]
  assert.equal(hand.length,3)
  let best=-Infinity,which,where
  for(const [k,id] of hand.entries())for(let s=0;s<6;s++){
   const row=normal.put(g.rows[i],s,id)
   const rating=10*normal.score(row)+normal.neighbors[s].length+tie()
   if(rating>best){best=rating;which=k;where=s}
  }
  g.rows[i][where]=hand.splice(which,1)[0]
 }
}
function simulate(k,mode){
 const M=mode==='delay'?delay:normal
 const seed=Math.imul(k+1,0x95d741eb)^Math.imul(6,0x4a39b70d)
 const rand=rng(seed),g=M.create(rand,Math.floor(rand()*6),6)
 g.rules=16 // Reproduce the published sample with the original deal version.
 const off=Math.floor(rand()*4),styles=g.seats.map(i=>policies[(i+off)%4])
 const rolls=rng(seed^0x384932)
 if(mode==='starter')starters(g,seed)
 const playedFull=new Set()
 let first=[],when=0,regular=0,extra=0,startingScores=null,allFull=false
 g.bonus=i=>{
  regular++
  const gaps=g.rows[i].filter(x=>x===null).length
  if(!gaps)playedFull.add(i)
  const qualifies=mode==='opening'&&g.round===1||
   mode==='catchup'&&gaps>=2&&g.rows.some(row=>!row.includes(null))
  if(qualifies)extra++
  return qualifies
 }
 g.track=()=>{
  const full=g.seats.filter(i=>!g.rows[i].includes(null))
  if(!first.length&&full.length){
   first=full
   when=g.turnNumber
  }
 }
 const stream=M.play(g,M.names.slice())
 for(let step=stream.next();!step.done;){
  const q=step.value
  if(!startingScores&&q.type==='finalSwap'){
   startingScores=g.rows.map(M.score)
   allFull=g.rows.every(r=>!r.includes(null))
  }
  const v=botView(g,q.i)
  v.rand=rolls
  step=stream.next(M.bot(v,q,styles[q.i],2))
 }
 const scores=g.rows.map(M.score),sorted=scores.slice().sort((a,b)=>b-a)
 const wins=g.seats.map(i=>g.winners.includes(i)?1/g.winners.length:0)
 const rush=g.seats.filter(i=>styles[i]==='rush')
 assert(startingScores)
 return {turns:g.turnNumber,round:g.round,regular,extra,fullPlayers:playedFull.size,fourPlus:+(playedFull.size>=4),
  allFull:+allFull,when,first,
  rush:sum(rush.map(i=>wins[i])),rushSeats:rush.length,firstWins:sum(first.map(i=>wins[i])),
  leadWin:sum(wins.map((w,i)=>startingScores[i]===Math.max(...startingScores)?w:0)),
  seatWin:wins[g.first],ties:+(g.winners.length>1),close:+(sorted[0]-sorted[1]<=2),
  winner:sorted[0],margin:sorted[0]-sorted[1],score:sum(scores)/6,fo:(sum(scores)-sum(startingScores))/6,wins}
}
const sum=a=>a.reduce((s,v)=>s+v,0)
const avg=a=>sum(a)/a.length
const p95=a=>[...a].sort((a,b)=>a-b)[Math.ceil(a.length*.95)-1]
function stats(mode){
 const a=groups[mode],total=f=>sum(a.map(f)),mean=k=>avg(a.map(r=>r[k]))
 const delays=a.map((r,i)=>r.turns-groups.live[i].turns)
 const delta=avg(delays)
 const firstN=total(r=>r.first.length)
 return {games:a.length,turns:mean('turns'),p95Turns:p95(a.map(r=>r.turns)),round:mean('round'),p95Round:p95(a.map(r=>r.round)),
  regular:mean('regular'),extra:mean('extra'),fullPlayers:mean('fullPlayers'),fourPlus:100*mean('fourPlus'),
  allFull:100*mean('allFull'),firstTurn:mean('when'),firstSeats:firstN,
  rushWin:100*total(r=>r.rush)/total(r=>r.rushSeats),rushSeats:total(r=>r.rushSeats),
  firstWin:100*total(r=>r.firstWins)/firstN,firstSeatWin:100*mean('seatWin'),
  comeback:100*(1-mean('leadWin')),tie:100*mean('ties'),close:100*mean('close'),
  score:mean('score'),winScore:mean('winner'),margin:mean('margin'),foGain:mean('fo'),
  sameWinner:100*total((r,i)=>+r.wins.some((v,s)=>v&&groups.live[i].wins[s]))/a.length,
  delta,ci:1.96*Math.sqrt(sum(delays.map(x=>(x-delta)**2))/(a.length*(a.length-1)))}
}
for(let k=0;k<N;k++){
 for(const mode of methods)groups[mode].push(simulate(k,mode))
 if((k+1)%100===0)console.error(k+1,Date.now(),methods.map(m=>[m,stats(m).turns,stats(m).fullPlayers,stats(m).fourPlus]))
}
console.log(JSON.stringify(Object.fromEntries(methods.map(m=>[m,stats(m)])),(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v,2))
