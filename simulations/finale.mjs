// node simulations/finale.mjs [games per table size] [comma-separated sizes]
// Each game supplies identical teams and hands to both finale rules.
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
const {create,play,bot,cards,score,tally,baseId,unwrap}=await snapshot('v27')

const N=Number(process.argv[2]||1152)
assert(Number.isSafeInteger(N)&&N>0)
const styles=['balanced','rush','attack','engine']
function assign(n,k){
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
const winners=rows=>{
 const points=rows.map(score),max=Math.max(...points)
 return points.flatMap((p,i)=>p===max?[i]:[])
}
const same=(a,b)=>a.length===b.length&&a.every((i,k)=>i===b[k])
const bucket=()=>({seats:0,hand:0,replaces:0,gain:0,oldWins:0,newWins:0})
function run(n){
 const outcomes={changed:0,disjoint:0,soloFlip:0,swapChange:0,newChange:0,
  tiesOld:0,tiesNew:0,withReplace:0,passesOld:0,passesNew:0,turns:0,possible:0,even:0}
 const totals=['before','v26','v27'].map(name=>({name,score:0,boost:0,active:0,activeWins:0,
  multiplier:0,multiplierWins:0,both:0,bothWins:0}))
 const extra={byStyle:Object.fromEntries(styles.map(s=>[s,bucket()])),
  byHand:{},special:{},bySeat:Array.from({length:n},bucket),byGain:{},
  incoming:cards.map(()=>0),outgoing:cards.map(()=>0)}
 for(let k=0;k<N;k++){
  let seed=Math.imul(0x9e3779b1,6242000+n*100000+k)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=create(rand,k%n,n),policy=assign(n,k),it=play(g)
  const initial=g.hands.map(h=>h.slice()),used=g.seats.map(()=>new Set())
  const boards=[[],[],[]],sizes=[],replaced=[]
  for(let st=it.next();!st.done;){
   const q=st.value,{i,type,options}=q
   const {rows,log,trash,round,first,turn,closing}=g
   const idx=bot({rand,rows,log,trash,round,first,turn,closing,hands:g.hands.map((h,p)=>p===i?h:null)},q,policy[i])
   assert(options[idx])
   if(type==='play'&&!q.extra)outcomes.turns++
   if(type==='place'&&!closing)used[i].add(q.c)
   if(type!=='finalSwap'){st=it.next(idx);continue}
   const hand=g.hands[i].slice(),row=g.rows[i].slice()
   assert.equal(boards[0][i],undefined)
   assert(options[0].pass)
   assert.equal(options.length,16+6*hand.length)
   const values=options.map(o=>score(o.row))
   const baseline=Math.max(...values.slice(0,16))
   const best=values.indexOf(baseline)
   assert.equal(idx,values.indexOf(Math.max(...values)))
   const replacement=idx>=16,pick=options[idx]
   sizes[i]=hand.length
   replaced[i]=replacement
   boards[0][i]=row
   boards[1][i]=options[best].row.slice()
   boards[2][i]=pick.row.slice()
   if(!best)outcomes.passesOld++
   if(!idx)outcomes.passesNew++
   if(hand.length){
    outcomes.possible++
    if(Math.max(...values.slice(16))===baseline)outcomes.even++
   }
   const oldTrash=trash.length
   if(replacement){
    assert(values[idx]>baseline)
    assert.equal(hand[pick.hand],pick.id)
    assert.equal(row[pick.slot],pick.old)
    assert.deepEqual(row.with(pick.slot,pick.id),pick.row.slice())
    extra.incoming[pick.id]++
    extra.outgoing[baseId(pick.old)]++
    hand.splice(pick.hand,1)
   }
   st=it.next(idx)
   assert(st.done||st.value.type==='finalSwap')
   assert.deepEqual(g.hands[i],hand)
   assert.deepEqual(g.rows[i].slice(),boards[2][i])
   assert.deepEqual(trash.slice(oldTrash),replacement?unwrap(pick.old):[])
  }
  const [before,old,now]=boards.map(winners)
  assert.deepEqual(g.winners,now)
  if(replaced.some(Boolean))outcomes.withReplace++
  if(!same(before,old))outcomes.swapChange++
  if(!same(before,now))outcomes.newChange++
  if(!same(old,now))outcomes.changed++
  if(old.every(i=>!now.includes(i)))outcomes.disjoint++
  if(old.length===1&&now.length===1&&old[0]!==now[0])outcomes.soloFlip++
  if(old.length>1)outcomes.tiesOld++
  if(now.length>1)outcomes.tiesNew++
  for(const i of g.seats){
   const gain=score(boards[2][i])-score(boards[1][i])
   assert.equal(gain>0,replaced[i])
   const record=a=>{
    a.seats++
    a.hand+=sizes[i]
    a.replaces+=Number(replaced[i])
    a.gain+=gain
    if(old.includes(i))a.oldWins+=1/old.length
    if(now.includes(i))a.newWins+=1/now.length
   }
   record(extra.byStyle[policy[i]])
   record(extra.bySeat[(i+n-g.first)%n])
   record(extra.byHand[Math.min(sizes[i],5)]??=bucket())
   record(extra.byGain[gain]??=bucket())
   for(const c of [2,3]){
    const name=cards[c].name.split(' ')[0]
    record(extra.special[name+' dealt '+initial[i].includes(c)]??=bucket())
    record(extra.special[name+' played '+used[i].has(c)]??=bucket())
   }
   for(const [stage,leaders] of [before,old,now].entries()){
    const r=boards[stage][i],t=totals[stage],boost=tally(r).boost
    t.score+=score(r);t.boost+=boost
    for(const [key,yes] of [['active',boost>0],['multiplier',r.includes(4)||r.includes(14)],['both',r.includes(4)&&r.includes(14)]]){
     if(!yes)continue
     t[key]++
     if(leaders.includes(i))t[key+'Wins']+=1/leaders.length
    }
   }
  }
 }
 console.log(JSON.stringify({N,n,...outcomes,totals,...extra}))
}
for(const n of (process.argv[3]||'2,4,6').split(',').map(Number))run(n)
