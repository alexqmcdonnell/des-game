import {slots as cells, around, builds, doubles, getCard, plus, vertical} from './lineup-cards.mjs?v=26'

// Keep one step per board spot, including empty spots. A stack's extra layers
// contribute to add, while sources only identifies neighboring cards.
export function countSteps(slots){
 const row=cells.map((_,slot)=>slots[slot]?.id??null)
 return row.map((id,slot)=>{
  const base=getCard(id)?.stars??0
  const add=plus(row,slot)
  const near=around(row,slot).sort((a,b)=>a-b)
  const sources=near.filter(k=>builds(id,row[k]))
  const boosters=near.filter(k=>doubles(row[k],id,vertical(row,slot,k)))
  const double=boosters.length>0
  return {slot,base,add,double,sources,boosters,points:(base+add)*(double?2:1)}
 })
}
