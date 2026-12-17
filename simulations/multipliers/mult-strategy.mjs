// node mult-strategy.mjs <N> [matched sets=2304] [gaps|always]
// stdout JSON lines per deal. 1 all-balanced game and 3 intervention games.
// Rotate trial player and starter independently over a complete N*N block,
// replaying the same seat, deal and seed in each trial. A trial player first
// consults the unchanged policy on *every* prompt (including ordinary play).
// Override only the choice of which Des to play when a priority is available,
// preferring the balanced policy's own choice among the priority IDs.
// If neither is selected and both are available, rerank only those two with
// the same balanced bot. Keep random draws for a restricted reranking local.
// Placement, defense, attacks, final swap etc. are always balanced bot moves.
import {create,play,bot,score,tally} from '../../lineup.mjs'
const [n,count,mode]=[+process.argv[2],+(process.argv[3]||2304),process.argv[4]||'gaps']
const trials=[[],[4],[14],[4,14]]
function game(k,priority){
 const focus=k%n,first=Math.floor(k/n)%n
 let seed=Math.imul(0x9e3779b1,k+307615+n*12000)>>>0
 const g=create(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),first,n)
 let changed=0,playedRef=0,playedCaptain=0,opportunities=0
 const iter=play(g)
 for(let step=iter.next();!step.done;){
  const q=step.value
  let choice=bot(g,q)
  if(q.i===focus&&q.type==='play'){
   if(priority.length&&(mode==='always'||g.rows[focus].includes(null))){
    const options=q.options.filter(o=>priority.includes(o.id))
    if(options.length){
     opportunities++
     if(!options.includes(q.options[choice])){
      const saved=seed
      choice=q.options.indexOf(options[bot(g,{...q,options})])
      seed=saved
      changed++
     }
    }
   }
   const picked=q.options[choice].id
   playedRef+=+(picked===4);playedCaptain+=+(picked===14)
  }
  step=iter.next(choice)
 }
 const row=g.rows[focus]
 return {win:g.winners.includes(focus)?1/g.winners.length:0,changed,opportunities,playedRef,playedCaptain,
  ref:row.filter(id=>id===4).length,captain:row.filter(id=>id===14).length,
  stars:score(row),boost:tally(row).boost}
}
for(let k=0;k<count;k++)console.log(JSON.stringify({k,n,focus:k%n,first:Math.floor(k/n)%n,results:trials.map(p=>game(k,p))}))
