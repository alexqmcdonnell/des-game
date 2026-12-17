// Search every legal landing spot. Positions are A1, A2, A3 / B1, B2, B3.
import {cards,score,links,seats,names,rounds} from './lineup-cards.mjs'
const slots=[0,1,2,3,4,5]
const adjacent=[[1,3],[0,2,4],[1,5],[0,4],[1,3,5],[2,4]]
const suit=id=>cards[id].suit
const key=s=>'AB'[Math.floor(s/3)]+(s%3+1)
function put(row,s,id){
 const next=row.slice()
 next[s]=id
 return next
}
function loss(row,s){return score(row)-score(put(row,s,null))}
function gain(row,s,id){return score(put(row,s,id))-score(row)}
function linkCount(row,s,id){
 return adjacent[s].filter(n=>row[n]!=null&&row[n]!==id&&suit(id)===suit(row[n])).length
}
function maxIndex(options,rate,rand){
 let best=-Infinity,index=0
 options.forEach((o,k)=>{
  const value=rate(o)+rand()*.025
  if(value>best){best=value;index=k}
 })
 return index
}
function swap(row,a,b){
 const copy=row.slice()
 ;[copy[a],copy[b]]=[copy[b],copy[a]]
 return copy
}
function djGain(row){
 const before=score(row)
 let best=0
 for(let a=0;a<5;a++)for(let b=a+1;b<6;b++){
  if(row[a]!==row[b])best=Math.max(best,score(swap(row,a,b))-before)
 }
 return best
}
// Estimate the value of reserving free neighbors for likely partners.
function potential(row,bag){
 let total=0
 for(const s of slots){
  if(row[s]!=null)continue
  let possible=0
  for(const id of bag){
   let n=0
   for(const index of adjacent[s]){
    const other=row[index]
    if(other!=null&&other!==id&&suit(other)===suit(id))n++
   }
   if(n>possible)possible=n
  }
  total+=possible+.09*adjacent[s].filter(x=>row[x]!=null).length
 }
 return total
}
function bonus(id,row){
 if(id===12)return links(row)
 return id===2?2:id===9?1:0
}
const raids=id=>id===4||id===10
export function bot(g,q,style='balanced'){
 const {i,options}=q
 if(options.length<2)return 0
 if(style==='random')return Math.floor(g.rand()*options.length)
 const r=g.rows[i],remaining=rounds-g.round,bag=[...g.deck[i],...g.trash[i],...g.hands[i]]
 const rivals=seats.filter(j=>j!==i),lead=Math.max(...rivals.map(j=>score(g.rows[j])))
 const pressure=style==='attack'?1.25:style==='rush'?.35:.54
 const foresight=style==='engine'?1.5:style==='rush'?0:1
 function attack(j,s){
  const row=g.rows[j],cost=loss(row,s)
  const gap=lead-score(row)
  const steal=q.c===10&&remaining>=2?cards[row[s]].stars*.3:0
  // A live Defender can absorb the loss. Consider how many points it costs.
  const defended=slots.filter(k=>row[k]===5).map(k=>loss(row,k))
  const lossEstimate=Math.min(cost,...defended)
  return lossEstimate+steal-Math.min(9,gap)*(remaining===0?1:.34)
 }
 if(q.type==='target')return maxIndex(options,o=>attack(o.target,o.slot),g.rand)
 if(q.type==='block'){
  const danger=loss(r,q.slot)+(q.c===10?.6:0)
  return maxIndex(options,o=>o.block==='pass'?-danger:o.block==='hand'?0:-loss(r,o.slot)-.1,g.rand)
 }
 const ahead=Math.min(1,remaining/3)*foresight
 const uniqueBag=new Set(bag)
 const layout=row=>score(row)+(ahead?potential(row,uniqueBag)*ahead*.39:0)
 if(q.type==='swap')return maxIndex(options,o=>o.pass?layout(r)+.04:layout(swap(r,o.a,o.b)),g.rand)
 if(q.type==='buy'){
  const canDraw=g.deck[i].length<remaining*3
  const available=g.cash[i]
  return maxIndex(options,({pass,id})=>{
   if(pass)return canDraw?3.4:100
   const card=cards[id]
   const synergy=Math.max(...slots.map(s=>gain(r,s,id)))
   const optionsInDeck=new Set(bag.filter(x=>x!==id&&suit(x)===suit(id))).size
   const attackValue=raids(id)?pressure*(id===10?2.6:2):0
   const defend=id===5?2.8:0
   const copies=bag.filter(x=>x===id).length
   const income=remaining>2?bonus(id,r)*.35:0
   return synergy*.75+card.stars*.6+foresight*(optionsInDeck*.48+income)+attackValue+defend
     +(id===1?2.2:0)-copies*.55-card.price*.2-(card.price===available?.1:0)
  },g.rand)
 }
 const hasAttack=raids(q.c)||options.some(o=>raids(o.id))
 const exposed=hasAttack?Math.max(0,...rivals.flatMap(j=>slots.filter(s=>g.rows[j][s]!=null).map(s=>attack(j,s)))):0
 function place(id,s){
  const row=put(r,s,id)
  let val=layout(row)
  if(id===1)val+=djGain(row)
  if(id===5&&remaining===0)val-=1.65
  if(raids(id))val+=pressure*exposed*(remaining===0?.81:.53)
  if(remaining>1)val+=bonus(id,row)*foresight*.22
  return val
 }
 if(q.type==='place')return maxIndex(options,o=>place(o.id??q.c,o.slot),g.rand)
 if(q.type==='play')return maxIndex(options,o=>Math.max(...slots.map(s=>place(o.id,s))),g.rand)
 return 0
}
export function speech(g,q,index){
 const o=q.options[index],r=g.rows[q.i],id=o.id??q.c
 if(q.type==='play'){
  if(raids(id))return 'I want to break up a rival’s scoring line.'
  if(id===1)return 'I’ll look for a stronger arrangement.'
  if(id===5)return 'I’ll put a Defender on watch.'
  if(id===12||id===2||id===9)return g.round<rounds?'I want extra cash for a recruit.':'I’m playing for final stars.'
  return slots.some(s=>linkCount(r,s,id))?'I can score a matching link.':'I’m building up my star total.'
 }
 if(q.type==='place'){
  const s=o.slot,n=linkCount(r,s,id),delta=gain(r,s,id)
  if(n&&delta>0)return key(s)+' gives me '+n+(n===1?' link.':' links.')
  if(delta>0)return key(s)+' raises my score by '+delta+'.'
  if(raids(id))return 'I’ll give up this spot to disrupt a rival.'
  return 'I’m reshaping my team at '+key(s)+'.'
 }
 if(q.type==='block'){
  if(o.block==='pass')return 'I’d rather save my defense.'
  return o.block==='hand'?'I’ll block from hand and keep my lineup.':'I’ll spend a live Defender to protect that spot.'
 }
 if(q.type==='swap'){
  if(o.pass)return 'My lineup is stronger as it is.'
  const d=score(swap(r,o.a,o.b))-score(r)
  return d>0?'That swap gains me '+d+' stars.':'I’ll free a spot for another link.'
 }
 if(q.type==='target')return 'I’ll try to knock '+loss(g.rows[o.target],o.slot)+' stars off '+(o.target?names[o.target]+'’s':'your')+' team.'
 if(o.pass)return g.round===rounds?'No more draws. I’ll pass.':'I’ll save my cash for a later round.'
 if(raids(id))return 'I want another way to break a link.'
 if(id===5)return 'I’ll add some insurance to my deck.'
 if(r.some(x=>x!=null&&x!==id&&suit(x)===suit(id)))return 'That recruit can link with my team.'
 return 'I’ll add '+cards[id].name+' for future draws.'
}
