export const seats=[0,1,2,3], names=['You','Ruby','Miles','Vera'], rounds=10
export const slots=['A1','A2','A3','B1','B2','B3']
export const edges=[[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]]
const colors={Crew:'#145b9b',Nightlife:'#86278f',Sports:'#12704d'}
const data=[
 ['Doctor','Crew',3,5,'All-Star','Worth 3 stars. Link with other Crew for more.'],
 ['DJ','Nightlife',2,4,'Remix','Swap any two of your slots, including an empty one.'],
 ['Costco','Crew',1,2,'Buy in Bulk','Gain $2 to spend or save.'],
 ['Disney','Nightlife',3,5,'FastPass','Worth 3 stars. Link with other Nightlife Deses.'],
 ['Ref','Sports',1,3,'Red Card','Send one rival Des to its owner’s discard.'],
 ['Defender','Crew',1,2,'Not Today','Discard from hand or team to block one attack.'],
 ['Jockey','Sports',2,3,'Photo Finish','Worth 2 stars. Link with other Sports Deses.'],
 ['Home Inspector','Crew',2,3,'Inspection','Worth 2 stars. Link with other Crew for more.'],
 ['Pickleball','Sports',3,5,'Rally','Worth 3 stars. Link with other Sports Deses.'],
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
export const score=row=>row.reduce((n,id)=>n+(cards[id]?.stars||0),0)+2*links(row)
