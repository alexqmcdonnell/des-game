import {cards,baseId,pancakeId,lawnId,LAWN_CAP,finalMoves,getCard,reviewFinal,RULES,score,stillId,YOGA} from './lineup.mjs'
import {countSteps} from './score-count.mjs'

const deck=cards.flatMap(c=>Array(c.count).fill(c.id))
const SECURITY=5
const allowedInHand=id=>id!==YOGA&&id!==SECURITY
const pick=(items,random)=>items[Math.floor(random()*items.length)]
const name=id=>getCard(id).name.replace(/ Des$/,'')
const kind=m=>m.pass?'keep':m.a!=null?'swap':'replace'

// A saved puzzle contains card IDs only. Always rebuild moves with the game engine.
const teamIds=new Set([...cards.map(c=>c.id),pancakeId(2),pancakeId(3),pancakeId(4),
 ...Array.from({length:LAWN_CAP},(_,i)=>lawnId(i+1))])
export function restorePuzzle({row,hand}){
 if(!Array.isArray(row)||row.length!==6||!row.every(id=>teamIds.has(id))||
    !Array.isArray(hand)||hand.length!==3||!hand.every(id=>Number.isInteger(id)&&cards[id]?.id===id&&allowedInHand(id)))return
 const ids=[...row.map(baseId),...hand]
 if(new Set(ids).size!==9)return
 const moves=finalMoves(row,hand,RULES)
 const scores=moves.map(m=>score(m.row))
 const best=Math.max(...scores)
 if(scores.indexOf(best)!==scores.lastIndexOf(best))return
 return {row,hand,moves,best,winner:moves[scores.indexOf(best)]}
}
export function recordMove({streak,best},perfect){
 const next=perfect?streak+1:0
 return {streak:next,best:Math.max(best,next)}
}

// Deal without replacement. Favor puzzles that turn on a real interaction,
// varying the challenge while requiring exactly one highest-scoring move.
export function dealPractice(random=Math.random){
 const goal=pick(['swap','swap','swap','swap','replace','replace','replace','replace','replace','keep'],random)
 let fallback
 for(let attempt=0;attempt<80;attempt++){
  const pile=deck.slice(),row=[],hand=[]
  while(row.length<6||hand.length<3){
   const [id]=pile.splice(Math.floor(random()*pile.length),1)
   const group=row.length<6?row:hand
   if(group.includes(id)||row.includes(id)||(group===hand&&!allowedInHand(id)))continue
   group.push(id)
  }
  if(goal==='keep'&&!row.includes(YOGA)&&random()<.65)continue
  // Unique faces leave six spare Chefs and plenty of unused cards for mowing.
  const chef=row.indexOf(13),lawn=row.indexOf(19)
  if(chef>=0&&random()<.65)row[chef]=pancakeId(pick([2,2,3,4],random))
  if(lawn>=0&&random()<.75)row[lawn]=lawnId(1+Math.floor(random()*LAWN_CAP))
  const puzzle=restorePuzzle({row,hand})
  if(!puzzle||puzzle.best<15)continue
  fallback=puzzle
  if(kind(puzzle.winner)===goal&&
     (goal==='keep'||puzzle.best>=score(puzzle.moves[0].row)+3))return puzzle
 }
 // Even a degenerate random source must terminate.
 if(fallback)return fallback
 const row=[14,8,3,5,21,4],hand=[15,17,6]
 return restorePuzzle({row,hand})
}

export function describeMove(move,row){
 if(move.pass)return 'Keep your team'
 if(move.a!=null)return 'Swap '+name(row[move.a])+' and '+name(row[move.b])
 return 'Replace '+name(row[move.slot])+' with '+name(move.id)
}

export function checkPractice({row,hand},chosen,random=Math.random){
 const actual=score(chosen.row)
 const result=reviewFinal({row,hand,actual},RULES)
 const move=result.perfect?chosen:result.move
 const before=countSteps(row.map(getCard),RULES)
 const after=countSteps(move.row.map(getCard),RULES)
 const notes=[]
 function add(weight,...lines){notes.push({weight,line:pick(lines,random)})}
 for(const s of after){
  const id=move.row[s.slot],who=name(id)
  const old=before[row.findIndex(c=>baseId(c)===baseId(id))]
  const gain=s.points-(old?.points??s.base)
  if(gain<=0)continue
  const total=s.points+'★'
  const helpers=s.boosters.map(k=>name(move.row[k])).join(' and ')
  if(id===stillId)add(gain+5,'Keeping the team earns Yoga 3★ extra.','Yoga gets +3★ when nobody moves.')
  if(s.boosters.length>1)add(gain+3,helpers+' double '+who+' to '+total+'.')
  else if(helpers)add(gain+1,helpers+' doubles '+who+' to '+total+'.',who+' scores '+total+' with '+helpers+'.')
  if(s.add>(old?.add??0)){
   if(id===21)add(gain+2,'Engineer earns +4★ for 1★ → 2★ → 3★.','That 1★ → 2★ → 3★ row gives Engineer +4★.')
   if(id===20)add(gain+1,'Parking earns +3★ at top right.','Top right gives Parking +3★.')
   if(id===6)add(gain+1,'The left column gives Jockey +2★.')
   if(id===15)add(gain+1,'Hiker gets +'+s.add+'★ beside 0★ or 1★ cards.')
   if(id===17)add(gain+1,'Concert gets +'+s.add+'★ from 2★ cards on its sides.')
  }
 }
 if(move.pass&&!row.includes(YOGA))add(1,'Keeping these six scores highest.')
 if(move.hand!=null){
  const out=row[move.slot],delta=getCard(move.id).stars-getCard(out).stars
  if(delta>0)add(delta,name(move.id)+' has '+delta+'★ more than '+name(out)+'.')
 }
 notes.sort((a,b)=>b.weight-a.weight)
 const reason=notes[0]?.line??(move.pass?'Your team is already at its highest score.':'This change adds '+(result.best-score(row))+'★ to the team.')
 return {...result,move,reason}
}
