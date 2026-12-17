// node simulations/disney-plays.mjs [games per size] [comma-separated sizes]
// Match the mixed-style seed and seat rotation in interaction.mjs.
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
const {create,play,bot,cards,score,stackSize}=await snapshot('v26')

const N=Number(process.argv[2]||1152)
assert(Number.isSafeInteger(N)&&N>0)
const styles=['balanced','rush','attack','engine']
function assign(n,k){
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
const disney=3
function simulate(n){
 const out={n,N,turns:0,regular:0,dealt:0,seen:0,available:0,playedSeats:0,seenGames:0,playedGames:0,
  played:0,closing:0,bonusDisney:0,offered:0,accepted:0,skipped:0,empty:0,replaced:0,stacked:0,added:0,
  fullByDisney:0,fullByExtra:0,fullAtEnd:0,gameEnds:0,gameEndsAfterExtra:0,bonusWins:0,
  attackPlays:0,attempts:0,hits:0,hitPlays:0,blocks:0,reversals:0,boost:0,retained:0,
  handsWon:0,playedWon:0,firstLap:0}
 const stages=['1–2','3–5','6+'].map(rounds=>({rounds,available:0,played:0,offered:0,accepted:0,full:0,ends:0}))
 const follow=cards.map(c=>({name:c.name.split(' ')[0],uses:0,offered:0,filled:0,finished:0,attempts:0,hits:0,blocks:0}))
 const histogram={}
 for(let k=0;k<N;k++){
  let seed=Math.imul(0x9e3779b1,6242000+n*100000+k)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=create(rand,k%n,n),policy=assign(n,k),it=play(g)
  const dealt=g.hands.map(h=>h.includes(disney)),seen=new Set(),played=new Set()
  let pending=null,uses=0,last=null
  function finish(end){
   if(!pending)return
   const {i,stage,wasFull,extra,before,hit}=pending
   const full=!g.rows[i].includes(null)
   if(!wasFull&&full){out.fullAtEnd++;stage.full++}
   if(hit)out.hitPlays++
   if(end){
    out.gameEnds++
    stage.ends++
    last=i
    if(extra){out.gameEndsAfterExtra++;extra.finished++}
   }
   if(extra)out.boost+=score(g.rows[i])-before
   pending=null
  }
  for(let step=it.next();!step.done;){
   const q=step.value,{i,type,c}=q
   const {rows,log,trash,round,first,closing}=g
   const j=bot({rand,rows,log,trash,round,first,turn:g.turn,closing,hands:g.hands.map((h,p)=>p===i?h:null)},q,policy[i])
   const o=q.options[j]
   assert(o)
   const stage=stages[round<=2?0:round<=5?1:2]
   const row=rows[i],gaps=row.filter(x=>x==null).length
   if(type==='finalSwap')finish(true)
   if(type==='play'&&!q.extra){
    finish(false)
    out.turns++
    if(!closing){
     out.regular++
     if(g.hands[i].includes(disney)){
      seen.add(i);out.available++;stage.available++
     }
    }
   }
   if(type==='place'&&c===disney){
    if(q.extra)out.bonusDisney++
    else if(closing)out.closing++
    else{
     assert(!pending)
     played.add(i);uses++;out.played++;stage.played++
     if(round===1)out.firstLap++
     if(gaps===1)out.fullByDisney++
     if(g.hands[i].length===1)out.empty++
     pending={stage,i,wasFull:gaps===0}
    }
   }
   if(type==='play'&&q.extra){
    assert.equal(pending.i,i)
    stage.offered++;out.offered++
    for(const id of new Set(g.hands[i]))follow[id].offered++
    if(o.pass)out.skipped++
   }
   if(type==='place'&&q.extra){
    const extra=pending.extra=follow[c]
    pending.before=score(row)
    stage.accepted++;out.accepted++;extra.uses++
    if(c>=7&&c<=12)out.attackPlays++
    if(row[o.slot]==null){
     out.added++
     if(gaps===1){out.fullByExtra++;extra.filled++}
    }else if(c===13&&stackSize(row[o.slot]))out.stacked++
    else out.replaced++
   }
   if(pending?.extra&&(type==='rival'||(type==='target'&&c!==8))){
    out.attempts++;pending.extra.attempts++
   }
   const start=log.length
   step=it.next(j)
   if(pending?.extra){
    const {i:actor,extra}=pending
    for(const e of log.slice(0,log.length-start)){
     if(e.blocked!=null){out.blocks++;extra.blocks++}
     // Only Contractor/Dinner can yield a rival hand loss without a board event.
     const board=e.target!=null&&e.slot!=null
     const hand=(extra===follow[7]||extra===follow[9])&&e.i!==actor&&e.delta===-1&&e.blocked==null
     if(board&&e.i!==actor)out.reversals++
     else if(board||hand){out.hits++;extra.hits++;pending.hit=true}
    }
   }
  }
  assert(!pending)
  histogram[uses]=(histogram[uses]??0)+1
  out.seen+=seen.size;out.playedSeats+=played.size
  if(seen.size)out.seenGames++
  if(played.size)out.playedGames++
  for(const i of g.seats){
   const win=g.winners.includes(i)?1/g.winners.length:0
   if(dealt[i]){out.dealt++;out.handsWon+=win}
   if(played.has(i))out.playedWon+=win
   if(g.rows[i].includes(disney))out.retained++
   if(i===last)out.bonusWins+=win
  }
 }
 assert.equal(out.played,out.offered+out.empty)
 assert.equal(out.offered,out.accepted+out.skipped)
 assert.equal(out.accepted,out.replaced+out.added+out.stacked)
 assert.equal(follow.reduce((sum,x)=>sum+x.uses,0),out.accepted)
 assert(out.playedSeats<=out.seen&&out.hitPlays<=out.attackPlays)
 console.log(JSON.stringify({...out,stages,follow,histogram}))
}
for(const n of (process.argv[3]||'2,4,6').split(',').map(Number)){
 assert(Number.isInteger(n)&&n>=2&&n<=6)
 simulate(n)
}
