export const seats=[0,1,2,3], names=['You','Ruby','Miles','Vera'], rounds=10
export const slots=['A1','A2','A3','B1','B2','B3']
export const edges=[[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]]
const colors={Crew:'#145b9b',Nightlife:'#86278f',Sports:'#12704d'}
const data=[
 ['Doctor','Crew',3,5,'Second Opinion','+2 ★ between two different suits in a row.'],
 ['DJ','Nightlife',2,4,'Remix','Swap once, even early. Then gain $1 per link.'],
 ['Costco','Crew',1,2,'Buy in Bulk','Gain $2 to spend or save.'],
 ['Disney','Nightlife',3,5,'FastPass','+2 ★ in a corner if your two neighbors have different names.'],
 ['Ref','Sports',1,3,'Red Card','Send one rival Des to its owner’s discard.'],
 ['Defender','Crew',1,2,'Not Today','Discard from hand or team to block one attack.'],
 ['Jockey','Sports',2,3,'Photo Finish','+2 ★ in a row of three different names.'],
 ['Home Inspector','Crew',2,3,'Inspection','+2 ★ above or below a different suit.'],
 ['Pickleball','Sports',3,5,'Rally','+2 ★ above or below any Sports Des.'],
 ['Dinner','Nightlife',1,2,'Gluten-free Menu','Gain $1 to spend or save.'],
 ['Curling','Sports',2,5,'Takeout','Steal one rival Des into your discard.'],
 ['Bartender','Nightlife',2,3,'Happy Hour','Worth 2 stars. Link with other Nightlife Deses.'],
 ['Spreadsheet','Crew',2,4,'Forecast','Gain $1 for every linked pair on your team.']
]
export const cards=data.map(([name,suit,stars,price,power,effect],id)=>({
 id,art:id,name:name+' Des',suit,stars,price,power,badge:'★'+stars,color:colors[suit],
 text:power+' • '+effect
}))
export const linked=(a,b)=>a!=null&&b!=null&&a!==b&&cards[a].suit===cards[b].suit
export const links=row=>edges.filter(([a,b])=>linked(row[a],row[b])).length
// Bonuses are live. A move can turn a neighbor’s power on or off.
function bonus(row,s){
 const id=row[s],opposite=row[(s+3)%6],column=s%3
 if(id===0&&column===1){
  const a=row[s-1],b=row[s+1]
  if(a!=null&&b!=null&&cards[a].suit!==cards[b].suit)return 2
 }
 if(id===3&&column!==1){
  const side=row[s-column+1]
  if(side!=null&&opposite!=null&&side!==opposite)return 2
 }
 if(id===6){
  const a=row[s-column+(column+1)%3],b=row[s-column+(column+2)%3]
  if(a!=null&&b!=null&&a!==id&&b!==id&&a!==b)return 2
 }
 if(id===7&&opposite!=null&&cards[opposite].suit!==cards[id].suit)return 2
 if(id===8&&cards[opposite]?.suit==='Sports')return 2
 return 0
}
export const bonuses=row=>row.map((id,s)=>bonus(row,s))
export const score=row=>row.reduce((n,id,s)=>n+(cards[id]?.stars||0)+bonus(row,s),0)+2*links(row)
