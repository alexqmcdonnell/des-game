// Offline only. Keep the rules 49 deal and change entry and scoring in memory.
import * as current from '../lineup.mjs'
import {readFile} from 'node:fs/promises'
import {botView} from '../checkpoint.mjs'
import assert from 'node:assert/strict'
let source=await readFile(new URL('../expansion.mjs',import.meta.url),'utf8')
function edit(a,b){
 assert.equal(source.split(a).length,2,a)
 source=source.replace(a,b)
}
edit('["Parking", 1, "Perfect Spot", "+3★ in the top right corner."]','["Parking", 3, "Pull Through", "Play in the top row with an empty space below."]')
edit('m === 20 ? k === 2 ? 3 : 0 :','m === 20 ? 0 :')
edit('return rules < 49 || id !== 14','if(id===20)return slot>=0 && slot<3 && row[slot+3]==null; return rules < 49 || id !== 14')
edit('wt === 14 && e.rules >= 49','(wt === 14 || wt === 20) && e.rules >= 49')
edit('l[M].includes(14) && s[M].every(id => id === 14)','s[M].every(id => !jn(l[M],id,true,e.rules).length)')
source=source.replaceAll('id => id !== 14','id => jn(l[M],id,true,e.rules).length')
const trial=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
const blank=Array(6).fill(null)
assert.deepEqual(trial.places(blank,20).map(o=>o.slot),[0,1,2])
assert.deepEqual(trial.places([6,null,null,null,2,null],20).map(o=>o.slot),[2])
assert.equal(trial.places([6,null,4,8,2,6],20).length,0)
assert.equal(trial.localScore([6,21,20,null,null,null],1),6)
for(let i=0;i<6;i++)assert.equal(trial.localScore(blank.with(i,20),i),3)
function rng(x){return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)}
const copies=Number(process.argv[4]||1)
const counts=current.cards.map(c=>c.id===23?copies:c.count)
assert.equal(counts.reduce((a,b)=>a+b),99+copies)
for(let seed=Number(process.argv[2]);seed<Number(process.argv[3]);seed++){
 let start
 for(const M of [current,trial]){
  const n=seed%5+2,r=rng(seed*941+319),g=M.create(rng(seed*7919+8),seed%n,n,counts,49),it=M.play(g)
  const deal=JSON.stringify([g.hands,g.deck])
  if(start)assert.equal(deal,start)
  start=deal
  const styles=g.seats.map(()=>['rush','engine','attack','balanced','balanced'][Math.floor(r()*5)])
  const people=g.seats.map(i=>({opening:g.hands[i].includes(20),plays:[],first:null}))
  let gm=false,steps=0,turn=-1,held=0,blocked=0,forced=0
  for(let q=it.next().value;q;q=it.next(q.choice).value){
   assert(++steps<900 && q.options.length,seed+' '+q.type)
   gm ||= g.rows.some(row=>row.includes(23))
   const p=people[q.i],row=g.rows[q.i]
   if(q.type==='play'&&!q.extra&&turn!==g.turnNumber){
    turn=g.turnNumber
    if(g.hands[q.i].includes(20)){
     held++
     const legal=M.places(row,20).length
     if(!legal)blocked++
     p.first??={round:g.round,legal}
    }
   }
   const best=M.bot({...botView(g,q.i),rand:r},q,styles[q.i])
   q.choice=['place','play','finalSwap'].includes(q.type)&&r()<.065?Math.floor(r()*q.options.length):best
   const o=q.options[q.choice]
   assert(o,seed+' '+q.type)
   if(q.type==='place'&&o.id===20)p.plays.push([g.round,o.slot,q.options.length])
   if(q.type==='finalSwap'&&o.id===20){assert(M===current);forced++}
  }
  assert(g.winners.length && g.rows.every(row=>!row.includes(null)))
  const scores=g.rows.map(M.scoringFor(49).score)
  for(const [i,p] of people.entries()){
   p.score=scores[i]
   p.end=g.rows[i].includes(20)
   p.spare=g.hands[i].includes(20)
   p.win=g.winners.includes(i)/g.winners.length
   p.engineer=[0,3].some(j=>g.rows[i][j+1]===21&&g.rows[i][j+2]===20&&M.cards[g.rows[i][j]]?.stars===1)
   p.park=g.rows[i].indexOf(20)
  }
  console.log(JSON.stringify({seed,gm:gm||g.rows.some(row=>row.includes(23)),copies,trial:M===trial,win:Math.max(...scores),round:g.round,held,blocked,forced,people,passes:g.log.filter(o=>o.msg.includes('no legal play')).length}))
 }
}
