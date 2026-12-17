// Search every legal landing spot. Positions are A1, A2, A3 / B1, B2, B3.
import {cards,score as points,bonuses,links,seats,names,rounds} from './lineup-cards.mjs?v=12'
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
// A fixed-size cache saves rescoring the same six slots through different
// placement and swap sequences. A collision only evicts an older entry.
const keys=new Uint32Array(8192),values=new Uint8Array(8192)
function score(row){
 let code=1
 for(let i=0;i<6;i++)code=code*14+(row[i]??13)
 const index=(Math.imul(code,2654435761)>>>19)
 if(keys[index]===code)return values[index]
 keys[index]=code
 return values[index]=points(row)
}
function bestAfterSwap(row){
 let best=score(row)
 // Mutate only a fresh hypothetical copy, then restore before the next pair.
 for(let a=0;a<5;a++)for(let b=a+1;b<6;b++){
  const x=row[a],y=row[b]
  if(x===y)continue
  row[a]=y;row[b]=x
  best=Math.max(best,score(row))
  row[a]=x;row[b]=y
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
 if(id===12||id===1)return links(row)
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
 const layout=row=>score(row)+(ahead?Math.min(1.4,potential(row,uniqueBag)*ahead*.26):0)
 const arrangement=row=>layout(row)+(q.c===1&&remaining?links(row)*.15:0)
 if(q.type==='swap')return maxIndex(options,o=>o.pass?arrangement(r)+.04:arrangement(swap(r,o.a,o.b)),g.rand)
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
     +([0,3,6,7,8].includes(id)?.9:0)-copies*.55-card.price*.2-(card.price===available?.1:0)
  },g.rand)
 }
 const hasAttack=raids(q.c)||options.some(o=>raids(o.id))
 const exposed=hasAttack?Math.max(0,...rivals.flatMap(j=>slots.filter(s=>g.rows[j][s]!=null).map(s=>attack(j,s)))):0
 function place(id,s){
  const row=put(r,s,id)
  let val=layout(row)
  if(g.round>=3||id===1){
   // For equal outcomes prefer positions that already score before a swap.
   val+=(bestAfterSwap(row)-score(row))*.94
  }
  if(id===5&&remaining===0)val-=1.65
  if(raids(id))val+=pressure*exposed*(remaining===0?.81:.53)
  if(remaining>1)val+=bonus(id,row)*foresight*.22
  return val
 }
 if(q.type==='place')return maxIndex(options,o=>place(o.id??q.c,o.slot),g.rand)
 if(q.type==='play'){
  const ratings=new Map()
  return maxIndex(options,o=>{
   if(!ratings.has(o.id))ratings.set(o.id,Math.max(...slots.map(s=>place(o.id,s))))
   return ratings.get(o.id)
  },g.rand)
 }
 return 0
}
const role=id=>cards[id].name.replace(/ Des$/,'')
const positional={
 0:'between two different suits',
 3:'in a corner with two different neighbors',
 6:'in a row of three different Deses',
 7:'opposite a different suit',
 8:'opposite another Sports Des'
}
function explain(before,after,action){
 const delta=score(after)-score(before),old=bonuses(before),now=bonuses(after)
 // A swap can move an existing bonus. Count only a new bonus of that role.
 const newly=slots.find(s=>now[s]&&slots.filter(j=>after[j]===after[s]&&now[j]).length>
  slots.filter(j=>before[j]===after[s]&&old[j]).length)
 if(newly!==undefined){
  const id=after[newly]
  return action+' puts '+role(id)+' '+positional[id]+' for +'+now[newly]+'.'
 }
 const n=links(after)-links(before)
 if(n>0)return action+' adds '+n+(n===1?' link':' links')+' worth '+(2*n)+' stars.'
 if(delta>0)return action+' adds '+delta+(delta===1?' star.':' stars.')
 return ''
}
export function speech(g,q,index){
 const o=q.options[index],r=g.rows[q.i],id=o.id??q.c
 if(q.type==='play'){
  if(raids(id)&&seats.some(j=>j!==q.i&&g.rows[j].some(x=>x!=null)))return 'I’ll look for a spot that costs a rival several stars.'
  if(id===1)return g.round===rounds?'I’ll look for one last swap to score.':'I want to turn my links into recruiting cash.'
  if(id===5)return 'I’ll put a Defender on watch.'
  if((id===2||id===9)&&g.round<rounds)return 'I want $'+bonus(id,r)+' extra for a recruit.'
  if(id===12&&g.round<rounds)return 'I want to turn each link into a dollar.'
  if(positional[id])return 'I want '+role(id)+' '+positional[id]+'.'
  return slots.some(s=>linkCount(r,s,id))?'I can link '+role(id)+' to another '+suit(id)+' card.':'I’ll build around '+role(id)+'.'
 }
 if(q.type==='place'){
  const s=o.slot,after=put(r,s,id)
  return explain(r,after,key(s))||(raids(id)?'I’ll use '+key(s)+' for an attack.':'I’m reshaping my team at '+key(s)+'.')
 }
 if(q.type==='block'){
  if(o.block==='pass')return 'I’ll keep Defender and give up '+key(q.slot)+'.'
  if(o.block==='hand')return 'I’ll block from hand and keep my lineup.'
  if(o.slot===q.slot)return 'I’ll discard Defender to stop the steal.'
  return 'I’ll spend Defender to protect '+key(q.slot)+'.'
 }
 if(q.type==='swap'){
  const after=o.pass?r:swap(r,o.a,o.b)
  if(q.c===1&&links(after)&&g.round<rounds)return (o.pass?'Keeping my spots':'Swapping '+key(o.a)+' and '+key(o.b))+' earns $'+links(after)+' from DJ.'
  if(o.pass)return 'I’ll keep this layout for '+score(r)+' stars.'
  const action=key(o.a)+' ↔ '+key(o.b)
  return explain(r,after,action)||'I’ll swap '+key(o.a)+' and '+key(o.b)+' to set up another link.'
 }
 if(q.type==='target'){
  const victim=g.rows[o.target],cost=loss(victim,o.slot)
  const place=(o.target?names[o.target]+'’s':'your')+' '+key(o.slot)
  const count=linkCount(victim,o.slot,id)
  const after=put(victim,o.slot,null)
  const broken=bonuses(victim).findIndex((n,s)=>s!==o.slot&&n&&!bonuses(after)[s])
  if(broken!==-1)return 'Hitting '+place+' would break '+role(victim[broken])+'’s bonus at '+key(broken)+'.'
  return 'I’ll target '+place+' for '+cost+(cost===1?' star':' stars')+(count?', breaking '+count+(count===1?' link.':' links.'):'.')
 }
 if(o.pass)return g.deck[q.i].length>=(rounds-g.round)*3?'I won’t reach a new recruit before the finish.':'I’ll save my cash for a better fit.'
 if(raids(id))return 'I want another way to break a link.'
 if(id===5)return 'I want a Defender to protect my links.'
 if(r.some(x=>x!=null&&x!==id&&suit(x)===suit(id)))return role(id)+' can link with my '+suit(id)+' cards.'
 return 'I’ll add '+role(id)+' to my next shuffle.'
}
