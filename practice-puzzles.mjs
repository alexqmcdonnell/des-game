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

// Use the finale's breakdown so the names, bonus sources and totals match the replay.
function scoringLine({id,slot,add,base,points,sources,boosters},row,compact=false){
 const who=name(id),total=points+'★'
 const names=indices=>new Intl.ListFormat('en').format(indices.map(k=>name(row[k])))
 const helpers=names(boosters)
 if(boosters.length>1)return helpers+' each double '+who+' to '+total+'.'
 if(helpers){
  if(id===21&&add)return 'Captain doubles Engineer’s 1–2–3 combo to '+total+'.'
  if(sources.length&&!compact)return who+' scores '+total+' beside '+names(sources)+' with Captain’s double.'
  const subject=!add?who:id===stillId?'Yoga’s held pose':id===6?'left-column Jockey':
   id===20?'top-right Parking':
   who+'’s '+(base+add)+'★'+(baseId(id)===13?' stack':'')
  return helpers+' doubles '+subject+' to '+total+'.'
 }
 if(id===stillId)return 'Holding the pose gives Yoga '+total+'.'
 if(id===21&&add)return compact?'The 1–2–3 row gives Engineer '+total+'.':
  name(row[slot-1])+' and '+name(row[slot+1])+' complete Engineer’s 1–2–3 for '+total+'.'
 if(id===20&&add)return 'Parking scores '+total+' in the top right.'
 if(id===6&&add)return 'Jockey scores '+total+' in the left column.'
 if(sources.length)return who+' scores '+total+(id===17&&sources.length===2?' between ':' beside ')+names(sources)+'.'
 if(baseId(id)===13&&add)return 'Chef’s stack is worth '+total+'.'
 if(baseId(id)===19&&add)return 'Mowing brings Lawn Care to '+total+'.'
 return who+' scores '+total+'.'
}

function explainBest(row,move,moves){
 const before=countSteps(row.map(getCard),RULES)
 const team=countSteps(move.row.map(getCard),RULES).map(step=>{
  const id=move.row[step.slot]
  const old=before[row.findIndex(c=>baseId(c)===baseId(id))]
  return {...step,id,gain:step.points-(old??before[step.slot]).points}
 })
 // On a tie, feature the scorer the move helped most. A winning move can
 // also preserve a big scorer while improving a different slot.
 const top=team.sort((a,b)=>b.points-a.points||b.gain-a.gain)[0]
 if(top.gain>0)return scoringLine(top,move.row)
 const gain=team.filter(s=>s.gain>0).sort((a,b)=>b.gain-a.gain)[0]
 if(!gain){
  const next=Math.max(...moves.filter(m=>!m.pass).map(m=>score(m.row)))
  return scoringLine(top,move.row)+' Keeping wins by '+(score(move.row)-next)+'★.'
 }
 const lead=name(top.id)+(top.gain===0?' keeps ':' still scores ')+top.points+'★. '
 if(move.slot===gain.slot&&!gain.add&&!gain.double)
  return lead+name(gain.id)+' beats '+name(row[gain.slot])+' by '+gain.gain+'★.'
 return lead+scoringLine(gain,move.row,true)
}

export function checkPractice({row,hand,moves},chosen){
 const actual=score(chosen.row)
 const result=reviewFinal({row,hand,actual},RULES)
 const move=result.perfect?chosen:result.move
 return {...result,move,reason:explainBest(row,move,moves)}
}
