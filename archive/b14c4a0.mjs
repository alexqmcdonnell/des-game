// Shared by the physical card reference, interface, bot evaluator and simulator.
export const seats=[0,1,2,3], names=['You','Ruby','Miles','Vera'], rounds=9
export const slots=['A1','A2','A3','B1','B2','B3']
export const edges=[[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]]
export const neighbors=slots.map((_,s)=>edges.flatMap(([a,b])=>s===a?[b]:s===b?[a]:[]))
const colors=['#226b74','#663c9e','#196551','#4256aa','#1e394e','#1d5791','#ad491e','#2d6877','#6639a1','#97441d','#a12c38','#852866','#226b53','#9d4c23','#0c7281','#447035','#454064']
const data=[
 ['Doctor',1,'Resuscitate','Take any discard. If none, draw one.'],
 ['DJ',1,'Remix','Rearrange your whole team.'],
 ['Costco',0,'Buy in Bulk','Draw three extra cards.'],
 ['Disney',1,'FastPass','Play another Des. Two plays max.'],
 ['Ref',0,'Double Points','Double adjacent Jockey, Pickleball and Curling.'],
 ['Defender',2,'Not Today','Discard from hand or beside target to block.'],
 ['Jockey',3,'Photo Finish','+1 per adjacent teammate.'],
 ['Home Inspector',1,'Inspection','See a rival’s hand. Take one card.'],
 ['Pickleball',3,'Rally','Rock, paper, scissors. Win twice to steal a Des.'],
 ['Dinner',2,'Gluten-free Menu','Name a Des. A rival must give you one if able.'],
 ['Curling',2,'Takeout','Discard one rival teammate.'],
 ['Bartender',1,'On the House','Replace a rival Des with one from your hand.'],
 ['Spreadsheet',0,'Audit','Guess each rival’s hand size. +2 per hit.'],
 ['Pancake',1,'Breakfast Stack','+2 per adjacent Des worth 0 or 1.'],
 ['Cruise',2,'All Aboard','Double the Des above or below.'],
 ['Hiker',2,'Summit','+2 per adjacent 3-star Des.'],
 ['Pirate',0,'Plunder','Steal one rival teammate into your hand.']
]
export const cards=data.map(([name,stars,power,condition],id)=>({
 id,art:id>=13?id+2:id,name:name+' Des',stars,power,badge:'★'+stars,color:colors[id],
 text:power,condition,count:5
}))
export const protectors=(row,s)=>neighbors[s].filter(k=>row[k]===5)
export function doubles(a,b,vertical){
 return (a===4&&(b===6||b===8||b===10))||(a===14&&vertical&&b!=null)
}
export function builds(a,b){
 return b!=null&&(a===6||(a===13&&cards[b].stars<2)||(a===15&&cards[b].stars>2))
}
export function doubled(row,s){
 return neighbors[s].some(k=>doubles(row[k],row[s],Math.abs(k-s)===3))
}
export function plus(row,s){
 return neighbors[s].reduce((n,k)=>n+(builds(row[s],row[k])?(row[s]===6?1:2):0),0)
}
export function tally(row){
 const base=row.reduce((n,id)=>n+(cards[id]?.stars||0),0)
 const boost=row.reduce((n,id,s)=>n+(id!=null&&doubled(row,s)?cards[id].stars:0),0)
 const addition=row.reduce((n,id,s)=>n+plus(row,s),0)
 return {base,boost,addition}
}
// Pairwise, directed. A flat bonus accrues to the source, a multiplier to the
// receiver. Only printed stars can be doubled, even between two Cruises.
function extra(row,s){
 const id=row[s]
 if(id==null)return 0
 let n=0,boost=false
 for(const k of neighbors[s]){
  const other=row[k]
  if(other==null)continue
  if(builds(id,other))n+=id===6?1:2
  if(doubles(other,id,Math.abs(k-s)===3))boost=true
 }
 return n+(boost?cards[id].stars:0)
}
export const bonuses=row=>row.map((_,s)=>extra(row,s))
export function score(row){
 let n=0
 for(let s=0;s<6;s++)if(row[s]!=null)n+=cards[row[s]].stars+extra(row,s)
 return n
}
