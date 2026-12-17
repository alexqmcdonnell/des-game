// Shared by the physical card reference, interface, bot evaluator and simulator.
export const seats=[0,1,2,3], names=['You','Ruby','Miles','Vera']
export const slots=['A1','A2','A3','B1','B2','B3']
export const edges=[[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]]
export const neighbors=slots.map((_,s)=>edges.flatMap(([a,b])=>s===a?[b]:s===b?[a]:[]))
const colors=['#ad1633','#7822a9','#9b3921','#3d51af','#282b34','#006b62','#aa4700','#61447c','#507100','#731836','#0c5486','#b12b71','#08703f','#864016','#00717f','#465f27']
const copies=[4,5,4,4,5,5,5,4,5,4,4,5,3,5,5,5]
const data=[
 ['Doctor',1,'Resuscitate','Take a discard into hand. If none, draw 1.'],
 ['DJ',2,'Remix','You have 30 seconds to rearrange your team.'],
 ['Costco',1,'Buy in Bulk','Draw 3 extra cards.'],
 ['Disney',1,'FastPass','Play one more Des. No extra FastPass.'],
 ['Ref',1,'Official Ruling','Double adjacent Pickleball, Curling, and Jockeys. Apply multiplication last.'],
 ['Defender',0,'Not Today','Play beside the target to block once. Stay there.'],
 ['Jockey',1,'Photo Finish','+1 per adjacent teammate.'],
 ['Home Inspector',1,'Inspection','See a rival’s hand. Take 1 card.'],
 ['Pickleball',3,'Rally','Rock, paper, scissors. Win twice to steal.'],
 ['Dinner',3,'Gluten-free Menu','Ask a rival for a Des. Take 1 if they have it.'],
 ['Curling',2,'Takeout','Discard 1 rival teammate.'],
 ['Bartender',2,'On the House','Replace a rival Des with a gift. No play power.'],
 ['Spreadsheet',1,'Audit','Guess all 3 hand sizes right. Steal 1 rival Des into hand.'],
 ['Pancake',1,'Breakfast Stack','+2 per neighbor with 0 or 1 printed star.'],
 ['Cruise',2,'All Aboard','Double the Des directly above or below.'],
 ['Hiker',2,'Summit','+2 per adjacent 3-star Des.']
]
export const cards=data.map(([name,stars,power,condition],id)=>({
 id,art:id>=13?id+2:id,name:name+' Des',stars,power,badge:'★'+stars,color:colors[id],
 timing:id===5?'guard':[4,6,13,14,15].includes(id)?'score':'play',
 text:power,condition,count:copies[id]
}))
// Fixed three-column, two-row mat. Coordinates are internal only.
const rectangle=[0,1,2,100,101,102]
export const layout=()=>rectangle
export const clone=row=>Object.assign(row.slice(),{spots:rectangle})
export function put(row,slot,id){
 const next=clone(row)
 next[slot]=id
 return next
}
const cells=rectangle.map((point,slot)=>({slot,point}))
export const positions=()=>cells
export const legalSpots=row=>row.includes(null)?cells.filter(c=>row[c.slot]==null):cells
export const around=(row,s)=>neighbors[s].filter(k=>row[k]!=null)
export const vertical=(row,s,t)=>Math.abs(s-t)===3
export const blockSpots=(row,s)=>row[s]==null?[]:neighbors[s].filter(k=>row[k]==null||!row.includes(null))
export function doubles(a,b,vertical){
 return (a===4&&(b===6||b===8||b===10))||(a===14&&vertical&&b!=null)
}
export function builds(a,b){
 return b!=null&&(a===6||(a===13&&cards[b].stars<2)||(a===15&&cards[b].stars>2))
}
export function doubled(row,s){
 return around(row,s).some(k=>doubles(row[k],row[s],vertical(row,s,k)))
}
export function plus(row,s){
 return around(row,s).reduce((n,k)=>n+(builds(row[s],row[k])?(row[s]===6?1:2):0),0)
}
export function tally(row){
 const base=row.reduce((n,id)=>n+(cards[id]?.stars||0),0)
 const boost=row.reduce((n,id,s)=>n+(id!=null&&doubled(row,s)?cards[id].stars+plus(row,s):0),0)
 const addition=row.reduce((n,id,s)=>n+plus(row,s),0)
 return {base,boost,addition}
}
// Pairwise, directed. A flat bonus accrues to the source, a multiplier to the
// receiver. Double the local subtotal once. Never read another card’s total.
export function localScore(row,s){
 const id=row[s]
 if(id==null)return 0
 let n=0,boost=false
 for(const k of neighbors[s]){
  const other=row[k]
  if(other==null)continue
  if(builds(id,other))n+=id===6?1:2
  if(doubles(other,id,vertical(row,s,k)))boost=true
 }
 return (cards[id].stars+n)*(boost?2:1)
}
export const bonuses=row=>row.map((id,s)=>id==null?0:localScore(row,s)-cards[id].stars)
export function score(row){
 let n=0
 for(let s=0;s<6;s++)n+=localScore(row,s)
 return n
}
