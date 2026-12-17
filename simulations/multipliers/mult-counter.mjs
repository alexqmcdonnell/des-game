// Usage (Node 22+) from simulations/multipliers: node mult-counter.mjs 1152 >mult-counter.json
// Frozen post-swap boards. No changes in card stars, choices, or strategy in rescoring.
// Each role's marginal is its extra points with the other role still active.
// Per-copy fair shares split each boost equally among all sources covering the target.
// Single-copy marginal counts only unshared boosts. Whiff = no positive target.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {create,play,bot,score,neighbors,vertical,doubles,getCard,plus} from '../../lineup.mjs'
const git=(...args)=>execFileSync('git',['-C','../..',...args],{encoding:'utf8'}).trim()
assert(!git('status','--porcelain','--','lineup.mjs','lineup-cards.mjs','lineup-ai.mjs'))
const commit=git('rev-parse','HEAD')
const games=Number(process.argv[2]||1152),rootSeed=1449701
assert(Number.isInteger(games)&&games>0)
const round=x=>+x.toFixed(3),pct=(a,b)=>round(100*a/b),sum=a=>a.reduce((x,y)=>x+y,0)
const roles=['Ref','Captain'],role=id=>id===4?'Ref':id===14?'Captain':null
function trial(n){
 const outcomes=Object.fromEntries([...roles,'both'].map(r=>[r,{changed:0,noSharedWinners:0,soleToDifferentSole:0,tiedAfter:0,starsRemoved:0}]))
 const counts=Object.fromEntries(roles.map(r=>[r,{copies:0,whiffs:0,noEligible:0,noUnique:0,overlap:0,raw:0,unique:0,shared:0}]))
 let ties=0,boosted=0,cross=0,multi=0,redundantStars=0,total=0
 for(let k=0;k<games;k++){
  let seed=Math.imul(0x9e3779b1,k+rootSeed)>>>0
  const g=create(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),k%n,n)
  const it=play(g)
  let swaps=0
  for(let s=it.next();!s.done;){
   const q=s.value
   if(q.type==='finalSwap')swaps++
   const j=bot({...g,deck:undefined,hands:g.hands.map((h,i)=>i===q.i?h:null)},q,'balanced')
   assert(q.options[j])
   s=it.next(j)
  }
  assert.equal(swaps,n)
  const scores=g.rows.map(row=>{
   const base=row.map((id,s)=>getCard(id).stars+plus(row,s))
   const sources=row.map((id,s)=>neighbors[s].filter(t=>doubles(row[t],id,vertical(row,s,t))))
   const full=score(row)
   total+=full
   const losses={Ref:0,Captain:0,both:0}
   for(const [s,src] of sources.entries()){
    if(!src.length||!base[s])continue
    boosted++
    const set=new Set(src.map(t=>role(row[t])))
    assert(!set.has(null))
    if(src.length>1)multi++
    if(set.size>1){cross++;redundantStars+=base[s]}
    else losses[[...set][0]]+=base[s]
    losses.both+=base[s]
   }
   assert.equal(sum(base)+losses.both,full)
   for(let t=0;t<6;t++){
    const c=counts[role(row[t])]
    if(!c)continue
    c.copies++
    const targets=base.map((_,j)=>j).filter(j=>sources[j].includes(t))
    const hits=targets.filter(j=>base[j]>0)
    if(!targets.length)c.noEligible++
    if(!hits.length)c.whiffs++
    if(!hits.some(j=>sources[j].length===1))c.noUnique++
    if(hits.some(j=>sources[j].length>1))c.overlap++
    for(const j of hits){
     c.raw+=base[j];c.shared+=base[j]/sources[j].length
     if(sources[j].length===1)c.unique+=base[j]
    }
   }
   return {full,losses}
  })
  const winners=xs=>g.seats.filter(i=>xs[i]===Math.max(...xs))
  const before=winners(scores.map(s=>s.full))
  assert.deepEqual(before,g.winners)
  if(before.length>1)ties++
  for(const [role,o] of Object.entries(outcomes)){
   const after=winners(scores.map(s=>s.full-s.losses[role]))
   o.starsRemoved+=sum(scores.map(s=>s.losses[role]))
   if(String(before)!==String(after))o.changed++
   if(!after.some(i=>before.includes(i))){
    o.noSharedWinners++
    if(before.length===1&&after.length===1)o.soleToDifferentSole++
   }
   if(after.length>1)o.tiedAfter++
  }
 }
 assert.equal(outcomes.both.starsRemoved,outcomes.Ref.starsRemoved+outcomes.Captain.starsRemoved+redundantStars)
 assert(Math.abs(counts.Ref.shared+counts.Captain.shared-outcomes.both.starsRemoved)<1e-6)
 for(const o of Object.values(outcomes))for(const k of ['changed','noSharedWinners','soleToDifferentSole','tiedAfter'])o[k+'Pct']=pct(o[k],games)
 for(const [r,c] of Object.entries(counts)){
  for(const k of ['whiffs','noEligible','noUnique','overlap'])c[k+'Pct']=pct(c[k],c.copies)
  for(const k of ['raw','unique','shared'])c[k+'PerCopy']=round(c[k]/c.copies)
  c.shared=round(c.shared)
  c.roleMarginalPerCopy=round(outcomes[r].starsRemoved/c.copies)
 }
 return {n,games,ties,total,boosted,multi,cross,crossPct:pct(cross,boosted),redundantStars,boostPct:pct(outcomes.both.starsRemoved,total),outcomes,counts}
}
const results=[2,4,6].map(trial)
console.log(JSON.stringify({commit,rootSeed,results},null,2))
