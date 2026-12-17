// Audit only the public evidence a Dinner bot actually used at request time.
// Hidden hands are consulted by the observer AFTER the choice is locked in.
import {create,play,bot} from './lineup.mjs?v=22'
import assert from 'node:assert/strict'

const games=Number(process.argv[2]||1200)
const sizes=(process.argv[3]||'2,4,6').split(',').map(Number)
function source(log,seat,id){
 for(const e of log){
  if(e.i!==seat)continue
  if(e.delta<0)break
  if(e.obtained==null)continue
  assert.equal(e.obtained,id)
  if(e.msg.startsWith('asked for '))return 'Dinner'
  if(e.msg.startsWith('recovered '))return 'Doctor'
  if(e.msg.startsWith('stole '))return 'Rally or Audit'
  throw Error(e.msg)
 }
 return 'no tracked card'
}
for(const n of sizes){
 const results={}
 let offers=0,plays=0,requests=0,any=0
 for(let k=0;k<games;k++){
  let seed=Math.imul(k+370029,0x9e3779b1)>>>0
  const g=create(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),k%n,n)
  const it=play(g)
  let pending=null,used=false
  for(let s=it.next();!s.done;){
   const q=s.value
   const idx=bot({...g,deck:undefined,hands:g.hands.map((h,i)=>i===q.i?h:null)},q)
   const o=q.options[idx]
   if(q.type==='play'&&g.hands[q.i].includes(9)){
    offers++
    if(o.id===9){plays++;used=true}
   }
   if(q.type==='request'){
    requests++
    const key=source(g.log,q.j,o.id)
    const record=results[key]??={asked:0,matched:0,blocked:0,stolen:0}
    record.asked++
    const hit=g.hands[q.j].includes(o.id)
    if(hit)record.matched++
    else assert.equal(key,'no tracked card')
    pending={record,hit}
   }
   const blocked=q.type==='block'&&q.c===9&&o.block==='place'
   s=it.next(idx)
   if(pending&&(s.done||s.value.type!=='block'||s.value.c!==9)){
    if(blocked)pending.record.blocked++
    else if(pending.hit)pending.record.stolen++
    pending=null
   }
  }
  if(used)any++
 }
 console.log({n,games,offers,plays,any,requests,results})
}
