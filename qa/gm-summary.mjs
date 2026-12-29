// Pass JSONL output files from gm-balance.mjs. Compare the same deals only.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const sum=xs=>xs.reduce((a,b)=>a+b,0)
const mean=xs=>sum(xs)/xs.length
const pct=xs=>xs.length?(100*mean(xs)).toFixed(1)+'%':'—'
let deals
const summaries=process.argv.slice(2).map(path=>{
 const games=readFileSync(path,'utf8').trim().split('\n').map(x=>JSON.parse(x))
 const variant=games[0].variant
 assert(games.every((x,k)=>x.variant===variant&&x.seed===k))
 const keys=games.map(x=>[x.seed,x.n,x.initial!=null])
 deals??=keys
 assert.deepEqual(keys,deals)
 const single=games.filter(g=>g.win!=null)
 const dealt=games.filter(g=>g.initial!=null)
 const searches=games.flatMap(g=>g.plays.map(([seat,seen,pick,win,kept])=>({seat,seen,pick,win,kept,n:g.n})))
 return {
  variant,games:games.length,
  avg:(sum(games.map(g=>g.avg*g.n))/sum(games.map(g=>g.n))).toFixed(2),
  winner:mean(games.map(g=>g.max)).toFixed(2),
  rounds:mean(games.map(g=>g.round)).toFixed(2),
  changed:pct(games.map(g=>g.change)),
  single:single.length,holderWin:pct(single.map(g=>g.win)),equalShare:pct(single.map(g=>1/g.n)),
  center:pct(single.map(g=>g.center)),dealt:dealt.length,dealWin:pct(dealt.map(g=>g.initial)),
  searches:searches.length,retained:pct(searches.map(p=>p.kept)),captain:pct(searches.map(p=>+(p.pick===14))),
  response:pct(searches.map(p=>+(p.seen>0))),allRivals:pct(searches.map(p=>+(p.seen===p.n-1))),
  finalHand:sum(games.map(g=>g.dead)),entered:sum(games.map(g=>g.foCount))
 }
})
console.table(summaries)
