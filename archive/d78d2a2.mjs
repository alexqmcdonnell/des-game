export const seats=[0,1,2,3], names=['You','Ruby','Miles','Vera'], rounds=9
export const slots=['A1','A2','A3','B1','B2','B3']
export const edges=[[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]]
const colors={Crew:'#145b9b',Nightlife:'#86278f',Sports:'#12704d'}
const data=[
 ['Doctor','Crew',3,'Second Opinion','between different suits in a row.'],
 ['DJ','Nightlife',2,'Remix','with 2 or more links to DJ.','You may swap two of your slots.'],
 ['Costco','Crew',1,'Buy in Bulk','above or below a Crew Des.','Draw two. Keep one and discard one.'],
 ['Disney','Nightlife',3,'FastPass','in a corner with two differently named neighbors.'],
 ['Ref','Sports',1,'Red Card','in a corner.','Discard one rival teammate.'],
 ['Defender','Crew',1,'Not Today','beside a different suit.','Discard from hand or team to block one attack.'],
 ['Jockey','Sports',2,'Photo Finish','in a row of three different names.'],
 ['Home Inspector','Crew',2,'Inspection','above or below a different suit.'],
 ['Pickleball','Sports',3,'Rally','above or below a Sports Des.'],
 ['Dinner','Nightlife',1,'Gluten-free Menu','beside Bartender.','Take the top discard.'],
 ['Curling','Sports',2,'Takeout','beside a Sports Des.','Take a rival teammate into your hand.'],
 ['Bartender','Nightlife',2,'Happy Hour','with teammates on both left and right.','Trade random hand cards with a rival.']
]
export const cards=data.map(([name,suit,stars,power,when,effect],id)=>{
 const multiplier=[0,2,6].includes(id)
 return {id,art:id,name:name+' Des',suit,stars,power,badge:'★'+stars,color:colors[suit],
  multiplier,condition:(multiplier?'×2 ★ ':'+2 ★ ')+when,
  text:effect?power+' • '+effect:power}
})
export const linked=(a,b)=>a!=null&&b!=null&&a!==b&&cards[a].suit===cards[b].suit
export const links=row=>edges.filter(([a,b])=>linked(row[a],row[b])).length
// Bonuses are live. A move can turn a neighbor’s power on or off.
const neighbors=slots.map((_,s)=>edges.flatMap(([a,b])=>s===a?[b]:s===b?[a]:[]))
function bonus(row,s){
 const id=row[s],opposite=row[(s+3)%6],column=s%3
 if(id==null)return 0
 const near=neighbors[s]
 if(id===1&&near.filter(k=>linked(id,row[k])).length>=2)return 2
 if(id===2&&cards[opposite]?.suit==='Crew')return cards[id].stars
 if(id===4&&column!==1)return 2
 if(id===5&&near.some(k=>row[k]!=null&&cards[row[k]].suit!==cards[id].suit))return 2
 if(id===9&&near.some(k=>row[k]===11))return 2
 if(id===10&&near.some(k=>cards[row[k]]?.suit==='Sports'))return 2
 if(id===11&&column===1&&row[s-1]!=null&&row[s+1]!=null)return 2
 if(id===0&&column===1){
  const a=row[s-1],b=row[s+1]
  if(a!=null&&b!=null&&cards[a].suit!==cards[b].suit)return cards[id].stars
 }
 if(id===3&&column!==1){
  const side=row[s-column+1]
  if(side!=null&&opposite!=null&&side!==opposite)return 2
 }
 if(id===6){
  const a=row[s-column+(column+1)%3],b=row[s-column+(column+2)%3]
  if(a!=null&&b!=null&&a!==id&&b!==id&&a!==b)return cards[id].stars
 }
 if(id===7&&opposite!=null&&cards[opposite].suit!==cards[id].suit)return 2
 if(id===8&&cards[opposite]?.suit==='Sports')return 2
 return 0
}
export const bonuses=row=>row.map((id,s)=>bonus(row,s))
export const score=row=>row.reduce((n,id,s)=>n+(cards[id]?.stars||0)+bonus(row,s),0)+2*links(row)
