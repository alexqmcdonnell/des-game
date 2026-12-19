import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {scoringFor,neighbors} from '../lineup-cards.mjs'
const {localScore,score}=scoringFor(15)
const sets=process.argv.slice(2).map(f=>readFileSync(f,'utf8').trim().split('\n'))
assert.equal(sets.length,4)
const nGames=sets[1].length
assert(nGames>0&&nGames%5===0&&sets[0].length>=nGames&&sets.slice(2).every(x=>x.length===nGames))
const sum=a=>a.reduce((s,x)=>s+x,0)
const pct=(x,n)=>100*x/n
const groups=Object.fromEntries(['all',2,3,4,5,6].map(n=>[n,sets.map(()=>({
 games:0,seats:0,dealt:0,w:0,expected:0,delta:[],teams:0,winning:0,stars:0,slots:0,columns:[0,0,0],doubled:0,byHiker:0,finish:0,turns:0
}))]))
for(let k=0;k<nGames;k++){
 const games=sets.map(set=>JSON.parse(set[k])),base=games[0]
 assert.equal(base.k,Math.floor(k/5))
 assert.equal(base.n,2+k%5)
 for(const [j,g] of games.entries()){
  const {rows,wins,opening,n}=g
  assert.deepEqual([n,g.k,g.first,opening],[base.n,base.k,base.first,base.opening])
  const scores=g.scores??rows.map(score),best=Math.max(...scores)
  assert.deepEqual(wins,scores.map(x=>x===best?1/scores.filter(y=>y===best).length:0))
  for(const group of [groups.all,groups[n]]){
   const r=group[j]
   r.games++
   r.seats+=n
   r.finish+=best
   r.turns+=g.turns
   let diff=0,count=0
   for(const [i,row] of rows.entries()){
    if(opening[i].includes(6)){
     r.dealt++;r.w+=wins[i];r.expected+=1/n;diff+=wins[i]-base.wins[i];count++
    }
    if(!row.includes(6))continue
    r.teams++
    r.winning+=wins[i]
    for(const [s,id] of row.entries())if(id===6){
     const points=g.slots?.[i][s]??localScore(row,s)
     const d=neighbors[s].some(t=>row[t]===4||Math.abs(t-s)===3&&row[t]===14)
     if(j)assert.equal(points,[[0],[3,2,1],[3,1,1],[4,1,1]][j][s%3]*(d?2:1))
     r.slots++;r.stars+=points;r.columns[s%3]++;r.doubled+=+d
     r.byHiker+=Number(neighbors[s].some(t=>row[t]===15))
    }
   }
   r.delta.push([diff,count])
  }
 }
}
for(const group of Object.values(groups))for(const [i,r] of group.entries()){
 const diff=(r.w-group[0].w)/r.dealt
 const ci=196*Math.sqrt(sum(r.delta.map(([x,n])=>(x-n*diff)**2)))/r.dealt
 Object.assign(r,{diff:100*diff,ci,lift:pct(r.w-r.expected,r.dealt),win:pct(r.w,r.dealt),fair:pct(r.expected,r.dealt),
  winning:pct(r.winning,r.games),winWith:pct(r.winning,r.teams),stars:r.stars/r.slots,
  columns:r.columns.map(x=>pct(x,r.slots)),doubled:pct(r.doubled,r.slots),byHiker:pct(r.byHiker,r.slots),
  finish:r.finish/r.games,turns:r.turns/r.games})
 delete r.delta
}
console.log('export default '+JSON.stringify(groups,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v))
