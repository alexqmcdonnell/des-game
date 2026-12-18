// Only leaders enter. In a multi-way tie, play in first-player order,
// returning each match winner to the back of the queue.
export function startTie(winners,order){
 if(winners.length<2)return null
 return {queue:order.filter(i=>winners.includes(i)),wins:[0,0],picks:[null,null],point:0,last:null}
}

export function throwTie(tie,seat,pick){
 if(!tie||tie.queue.length<2||!Number.isInteger(pick)||pick<0||pick>2)return false
 const side=tie.queue.slice(0,2).indexOf(seat)
 if(side<0||tie.picks[side]!=null)return false
 tie.picks[side]=pick
 const [a,b]=tie.picks
 if(a==null||b==null)return true
 const winner=a===b?null:(a+2)%3===b?0:1
 if(winner!=null)tie.wins[winner]++
 tie.last={pair:tie.queue.slice(0,2),throws:tie.picks,wins:tie.wins.slice(),winner}
 tie.point++
 tie.picks=[null,null]
 if(tie.wins.includes(2)){
  const pair=tie.queue.splice(0,2)
  tie.queue.push(pair[winner])
  tie.wins=[0,0]
 }
 return true
}

// Expose only completed throws, never an opponent's pending choice.
export function tieView(tie,me,n){
 const seat=i=>(i-me+n)%n
 const {queue,wins,picks,point,last}=tie
 return {pair:queue.slice(0,2).map(seat),remaining:queue.length,wins:wins.slice(),point,
  locked:picks.map(p=>p!=null),champion:queue.length===1?seat(queue[0]):null,
  last:last&&{pair:last.pair.map(seat),wins:last.wins,throws:last.throws,winner:last.winner}}
}
