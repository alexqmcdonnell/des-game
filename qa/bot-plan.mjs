import assert from 'node:assert/strict'
import * as M from '../lineup.mjs'
import {botView} from '../checkpoint.mjs'

const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const styles=['rush','engine','attack','balanced']
const center=k=>k%3===1
const empty=(row,k)=>row.slice(k<3?0:3,k<3?3:6).every(id=>id==null)
const totals=()=>({games:0,players:0,score:0,win:0,rounds:0,eng:0,middle:0,empty:0,emptyMiddle:0,open:0,openMiddle:0,kept:0,scored:0})
const results=[totals(),totals()]
for(let seed=0;seed<Number(process.argv[2]||100);seed++){
 let deal
 for(const rules of [51,52]){
  const t=results[rules-51],n=seed%5+2,g=M.create(rng(seed*7919+8),seed%n,n,undefined,rules)
  const cards=JSON.stringify([g.hands,g.deck])
  if(deal)assert.equal(cards,deal)
  deal=cards
  const it=M.play(g),score=M.scoringFor(rules).score
  let steps=0
  for(let q=it.next().value;q;q=it.next(q.choice).value){
   assert(++steps<900 && q.options.length,seed+' '+q.type)
   const view=botView(g,q.i)
   assert(!('deck' in view)&&view.hands.every((h,i)=>i===q.i||h===null))
   const idx=M.bot(view,q,styles[(seed+q.i)%4],3),o=q.options[idx]
   assert(o,seed+' '+q.type)
   q.choice=idx
   for(const team of g.rows)assert(team.filter(id=>id===14).length<=1)
   if(q.type==='finalSwap'){
    assert(!q.options.some(o=>o.id===20))
    assert.equal(score(o.row),Math.max(...q.options.map(o=>score(o.row))))
   }
   if(q.type==='place'){
    const row=g.rows[q.i]
    if(o.id===20)assert(o.slot<3&&row[o.slot+3]==null)
    if(o.id===21){
     t.eng++;t.middle+=+center(o.slot)
     if(empty(row,o.slot)){t.empty++;t.emptyMiddle+=+center(o.slot)}
     if(q.options.some(x=>center(x.slot)&&empty(row,x.slot))){
      t.open++;t.openMiddle+=+center(o.slot)
      if(rules===52&&!center(o.slot)&&t.open-t.openMiddle<4)
       console.error('Off center with a free row',seed,row,g.hands[q.i],o.slot)
     }
    }
   }
  }
  assert(g.winners.length&&g.rows.every(r=>!r.includes(null)))
  t.games++;t.players+=n;t.rounds+=g.round
  t.win+=Math.max(...g.rows.map(score))
  for(const row of g.rows){
   t.score+=score(row)
   row.forEach((id,k)=>{
    if(id!==21)return
    t.kept++
    if(center(k)&&M.getCard(row[k-1]).stars===1&&M.getCard(row[k+1]).stars===3)t.scored++
   })
  }
 }
 if(seed%100===99)console.log(JSON.stringify(results))
}
console.log(results)
