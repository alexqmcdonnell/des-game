import * as M from '../lineup.mjs'
import {botView} from '../checkpoint.mjs'
import assert from 'node:assert/strict'
function rng(x){return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)}
const repeats=row=>row.indexOf(14)!==row.lastIndexOf(14)
for(let seed=0;seed<Number(process.argv[2]||1000);seed++){
 let start
 for(const rules of [48,49]){
  const n=seed%5+2,r=rng(seed*941+319),g=M.create(rng(seed*7919+8),seed%n,n,undefined,rules),it=M.play(g)
  const deal=JSON.stringify([g.hands,g.deck])
  if(start)assert.equal(deal,start)
  start=deal
  const styles=g.seats.map(()=>['rush','engine','attack','balanced','balanced'][Math.floor(r()*5)])
  let steps=0,ever=false
  for(let q=it.next().value;q;q=it.next(q.choice).value){
   assert(++steps<900 && q.options.length,seed+' '+q.type)
   ever ||= g.rows.some(repeats)
   const best=M.bot({...botView(g,q.i),rand:r},q,styles[q.i])
   q.choice=['place','play','finalSwap'].includes(q.type)&&r()<.065?Math.floor(r()*q.options.length):best
   assert(q.options[q.choice],seed+' '+q.type)
  }
  const scores=g.rows.map(M.scoringFor(rules).score),end=g.rows.some(repeats)
  ever ||= end
  if(rules===49)assert(!ever)
  assert(g.winners.length)
  console.log(JSON.stringify({seed,rules,n,score:scores.reduce((a,b)=>a+b)/n,win:Math.max(...scores),round:g.round,ever,end}))
 }
}
