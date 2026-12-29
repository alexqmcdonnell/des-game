import * as M from '../expansion.mjs'
import {botView} from '../checkpoint.mjs'
function rng(x){return ()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)}
const noFinal=process.argv.includes('--no-final-entry')
for(const rules of noFinal?[46]:[45,46]){
const {score,getCard,localScore}=M.scoringFor(rules)
for(let seed=0;seed<Number(process.argv[2]||1000);seed++){
 const n=seed%5+2, r=rng(seed*941+319), g=M.create(rng(seed*7919+8),seed%n,n,undefined,rules),it=M.play(g)
 const leaders=()=>{let s=g.rows.map(score);return s.flatMap((v,i)=>v===Math.max(...s)?[i]:[])}
 const styles=g.seats.map(()=>['rush','engine','attack','balanced','balanced'][Math.floor(r()*5)])
 let q=it.next().value,turn=0,prev,fo,steps=0,opp=new Set(),att=0
 while(q){
 if(++steps>900)throw Error('loop '+seed)
 if(q.type==='finalSwap')fo??=leaders()
 else if(g.turnNumber!==turn){turn=g.turnNumber;prev=leaders()}
 const prompt=noFinal&&q.type==='finalSwap'?{...q,options:q.options.filter(o=>o.id!==23)}:q
 const idx0=M.bot({...botView(g,q.i),rand:r},prompt,styles[q.i])
 if(['rival','target','guess','disrupt'].includes(q.type)&&!q.options[idx0].pass){
  if(q.type!=='target'||![8,12,22].includes(q.c)){
   if(q.c!==16&&q.type!=='guess')att++
   opp.add(turn)
  }
 }
 const ii=idx0
 const pick=['place','play','finalSwap'].includes(q.type)&&r()<.065?Math.floor(r()*prompt.options.length):ii
 const idx=q.options.indexOf(prompt.options[pick])

 q=it.next(idx).value
 }
 const scores=g.rows.map(score),won=Math.max(...scores)
 const finalGM=g.log.filter(x=>x.final&&x.placed===23).length,draws=g.log.filter(x=>x.revealed).map(x=>x.card.id)
 const gm=g.rows.flatMap((row,j)=>row.includes(23)?[{j,score:scores[j],copies:row.filter(c=>c===23).length,center:row[1]===23||row[4]===23,win:+g.winners.includes(j)/g.winners.length,bonus:scores[j]-M.scoringFor(45).score(row),eng:row.some((c,k)=>c===21&&localScore(row,k)>=6)}]:[])
 const meals=g.log.filter(x=>x.meal),blocked=g.log.filter(x=>x.blocked!=null).length
 const a={noFinal,finalGM,draws,gm,seed,n,rules,sum:scores.reduce((a,b)=>a+b),won,round:g.round,turn,opp:opp.size,att,blocked,last:+!prev.some(i=>fo.includes(i)),fo:+!fo.some(i=>g.winners.includes(i)),refill:+!!g.refilled,meals:meals.map(x=>x.mealBonus),riff:g.log.filter(x=>x.riff).map(x=>x.riff),cards:[]}
 for(const [j,row] of g.rows.entries())row.forEach((id,k)=>{if([9,21,22].includes(M.baseId(id)))a.cards.push([M.baseId(id),localScore(row,k),+g.winners.includes(j),getCard(id).mealBonus||0])})
 console.log(JSON.stringify(a))
}
}
