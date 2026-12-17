import {slots as cells, around, builds, doubles, getCard, plus, vertical} from './lineup-cards.mjs?v=30.2'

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

// Keep the explanation alongside the scoring breakdown. In particular,
// Hiker checks printed values and multiple eligible doubles never stack.
export function bonusReason(step){
 if(!step.add)return ''
 const n=step.sources.length
 if(!n)return (step.add/2)+' extra Chef'+(step.add===2?'':'s')
 const unit=step.add/n
 return '+'+unit+' per '+(unit===2?'0–1 star ':'')+'neighbor'
}

export function doubleReason(step,slots){
 if(!step.double)return ''
 if(step.boosters.length>1)return 'Doubles only once'
 return slots[step.boosters[0]].name.replace(/ Des$/,'')+' doubles it'
}
