// Offline statistics count one Investor play per table, even though the
// game now publishes a separate result for each rival. Feed in time order.
export function collectGuesses(players){
 let group=[]
 return event=>{
  if(!event.audit)return
  group.push(event)
  if(group.length<players-1)return
  const report={
   rivals:group.flatMap(e=>e.audit.rivals),
   guess:group.flatMap(e=>e.audit.guess),
   actual:group.flatMap(e=>e.audit.actual),
   eligible:group.reduce((n,e)=>n+e.eligible,0)
  }
  group=[]
  return report
 }
}
