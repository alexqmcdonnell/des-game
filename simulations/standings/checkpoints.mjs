// Estimate a player's prospects at the moment they are behind. Use one
// independent deal per row of observations and split ties equally.
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {botView} from '../../checkpoint.mjs'
import {create,play,bot,score,localScore,doubled,unwrap} from '../../lineup.mjs'
const N=Number(process.argv[2]||48000)
assert(Number.isSafeInteger(N)&&N>0&&N%12===0)
const stream='family-checkpoints-v32'
function random(n,k){
 let state=createHash('sha256').update(stream+'/'+n+'/'+k).digest().readUInt32LE()
 return ()=>{
  let z=state=(state+0x6d2b79f5)>>>0
  z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61)
  return ((z^(z>>>14))>>>0)/4294967296
 }
}
function band(s,tie){
 if(!s)return tie?'joint':'ahead'
 return s<=3?'back1':s<=6?'back4':'back7'
}
for(const n of [2,4,6]){
 const counts={},samples={}
 function add(key,x,y){
  const m=counts[key]??={players:0,wins:0,sqX:0,sqY:0,xy:0}
  m.players+=x;m.wins+=y;m.sqX+=x*x;m.sqY+=y*y;m.xy+=x*y
 }
 for(let k=0;k<N;k++){
  const g=create(random(n,k),k%n,n),it=play(g)
  const snap={}
  for(let st=it.next();!st.done;){
   const q=st.value
   if(q.type==='play'&&!q.extra&&q.i===g.first&&[3,5,7].includes(g.round)){
    snap['R'+(g.round-1)]=g.rows.map(score)
   }
   if(q.type==='finalSwap'&&!snap.final)snap.final=g.rows.map(score)
   st=it.next(bot(botView(g,q.i),q))
  }
  const y=g.seats.map(i=>g.winners.includes(i)?1/g.winners.length:0)
  assert(snap.final&&g.winners.length)
  const bySeat={}
  function mark(name,i){(bySeat[name]??=new Set()).add(i)}
  for(const [stage,scores] of Object.entries(snap)){
   samples[stage]=(samples[stage]||0)+1
   const first=Math.max(...scores),tie=scores.filter(a=>a===first).length>1
   for(const i of g.seats)mark(stage+'/'+band(first-scores[i],tie),i)
  }
  for(const i of g.seats){
   const r=g.rows[i],d=r.some((id,s)=>doubled(r,s)&&localScore(r,s)>0)
   mark('seat/'+((i-g.first+n)%n+1),i)
   mark(d?'double':'noDouble',i)
   if(!r.includes(6)&&!r.includes(15))mark('neither',i)
   if(r.some(id=>unwrap(id).length>=2))mark('stack',i)
   for(const [id,key] of [[6,'Jockey'],[15,'Hiker'],[8,'Pickle']]){
    if(r.includes(id))mark(key,i)
    if(r.some((v,s)=>v===id&&doubled(r,s)&&localScore(r,s)>0))mark('doubled'+key,i)
   }
  }
  for(const [name,set] of Object.entries(bySeat))add(name,set.size,[...set].reduce((a,i)=>a+y[i],0))
  if((k+1)%3000===0)console.error(new Date().toISOString(),n,k+1)
 }
 for(const [stage,games] of Object.entries(samples)){
  const labels=Object.entries(counts).filter(([k])=>k.startsWith(stage+'/')).map(([,v])=>v)
  assert(labels.reduce((s,m)=>s+m.players,0)===games*n)
  assert(Math.abs(labels.reduce((s,m)=>s+m.wins,0)-games)<1e-5)
 }
 for(const m of Object.values(counts)){
  const p=m.wins/m.players
  m.rate=100*p
  // Ratio estimate with game-level clusters. Missing categories in one
  // game contribute zero to both counts and the residual sum of squares.
  m.ci95=196*Math.sqrt(Math.max(0,m.sqY-2*p*m.xy+p*p*m.sqX)*N/(N-1))/m.players
  m.winnerShare=100*m.wins/N
 }
 console.log(JSON.stringify({n,N,stream,samples,counts}))
}
