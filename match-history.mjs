import {score} from './lineup-cards.mjs?v=55'

// Public, completed turns only. Reactions and FastPass stay with the turn
// that triggered them. Checkpoint replay rebuilds the same history in memory.
export function historyRecorder(){
 const frames=[]
 let start=0
 // A turn starts at its first prompt: Lawn Care upkeep, else the play.
 function step(g,owner,round,wasFinal,next,cancel,answered){
  if(next?.type==='play'&&next.i===owner&&(next.mowed||answered==='mow'))return
  if(cancel||next&&!(next.type==='play'&&!next.extra||next.type==='mow'||next.type==='finalSwap'))return
  const events=g.log.slice(0,g.log.length-start).reverse().flatMap(e=>{
   if(e.quote||e.msg==='let the attack through.')return []
   // Whitelist the visible outcome. Never store option indices, hidden
   // hand contents, private passes, throw choices or in-progress guesses.
   if(e.count===1||e.blocked!=null||e.target!=null||e.recovered||e.swap||e.final||
      e.mowed!=null||/^(passed |kept the team|inspected |asked for |recovered |rearranged |won the Rally|skipped the mowing)/.test(e.msg))
    return [{i:e.i,msg:e.msg.replace(/ [(][+−-]?\d+ ★[)]\.$/,'.')}]
   return []
  })
  frames.push({owner,round,final:wasFinal,events,rows:g.rows.map(row=>row.slice())})
  start=g.log.length
 }
 return {frames,step}
}

export function analyze(frames){
 if(!frames.length)return null
 const empty=frames[0].rows.map(()=>Array(6).fill(null))
 const moves=frames.map((f,k)=>{
  const old=frames[k-1]?.rows||empty
  const from=old.map(score),to=f.rows.map(score)
  const delta=to.map((v,i)=>v-from[i])
  const alone=a=>a.filter(v=>v===Math.max(...a)).length===1?a.indexOf(Math.max(...a)):null
  const prev=alone(from),next=alone(to)
  return {...f,k,from,to,delta,old,prev,next,changed:prev!=null&&next!=null&&prev!==next}
 })
 // Judge the net score of
 // the entire turn. Negative voluntary replacements alone are not hits.
 let hit=null,best=null
 for(const m of moves){
  m.delta.forEach((d,i)=>{
   if(i===0&&d>0&&(!best||d>best.d))best={k:m.k,i,d}
   if(i!==m.owner&&d<0&&(!hit||d<hit.d))hit={k:m.k,i,d}
  })
 }
 const finale=moves.findIndex(m=>m.final)
 const changes=moves.slice(0,finale<0?moves.length:finale).filter(m=>m.changed)
 return {moves,hit,best,finale,changes}
}
