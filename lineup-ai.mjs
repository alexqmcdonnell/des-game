// Search every legal landing spot. Positions are A1, A2, A3 / B1, B2, B3.
import {cards,score as points,bonuses,links,seats,names,rounds} from './lineup-cards.mjs?v=13'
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
// Evaluate another placement using only cards already seen by this player.
function nextGain(row,hand){
 const base=score(row)
 let best=0
 for(const id of hand)for(const s of slots)best=Math.max(best,score(put(row,s,id))-base)
 return best
}
const raids=id=>id===4||id===10
export function bot(g,q,style='balanced'){
 const {i,options}=q
 if(options.length<2)return 0
 if(style==='random')return Math.floor(g.rand()*options.length)
 const r=g.rows[i],remaining=rounds-g.round,hand=g.hands[i]
 const rivals=seats.filter(j=>j!==i),lead=Math.max(...rivals.map(j=>score(g.rows[j])))
 // A full table can end this round. When leading, prefer filling the
 // final gap over a setup that needs another turn.
 const close=rivals.every(j=>!g.rows[j].includes(null))
 const pressure=style==='attack'?1.25:style==='rush'?.35:.54
 const foresight=style==='engine'?1.5:style==='rush'?0:1
 function attack(j,s){
  const row=g.rows[j],cost=loss(row,s)
  const gap=lead-score(row)
  const steal=q.c===10&&remaining?nextGain(r,[row[s]])*.35:0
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
 const ahead=remaining?foresight*.42:0
 if(q.type==='give')return maxIndex(options,o=>score(g.rows[o.target]),g.rand)
 if(q.type==='keep'){
  return maxIndex(options,({id})=>{
   const defense=id===5&&!hand.includes(5)?2.4:0
   return nextGain(r,[id])+defense+(raids(id)?pressure*3:0)+(id===1?1:0)
  },g.rand)
 }
 if(q.type==='swap'){
  const layout=row=>score(row)+ahead*nextGain(row,hand)
  return maxIndex(options,o=>o.pass?layout(r)+.04:layout(swap(r,o.a,o.b)),g.rand)
 }
 const hasAttack=raids(q.c)||options.some(o=>raids(o.id))
 const exposed=hasAttack?Math.max(0,...rivals.flatMap(j=>slots.filter(s=>g.rows[j][s]!=null).map(s=>attack(j,s)))):0
 function place(id,s){
  const row=put(r,s,id)
  const rest=hand.slice()
  rest.splice(rest.indexOf(id),1)
  // Dinner can retrieve the very card this placement replaces.
  if(id===9){
   const take=r[s]??g.trash.at(-1)
   if(take!=null)rest.push(take)
  }
  let val=score(row)
  if(ahead)val+=ahead*nextGain(row,rest)*(id===11?.7:1)
  if(id===1){
   // For equal outcomes prefer positions that already score before a swap.
   val+=(bestAfterSwap(row)-score(row))*.94
  }
  if(close&&!raids(id)&&!row.includes(null)){
   val=score(row)+(id===1?bestAfterSwap(row)-score(row):0)
   if(val>lead)val+=4
  }
  if(id===5&&!rest.includes(5))val-=remaining?.9:1.65
  if(raids(id))val+=pressure*exposed*(remaining===0?.81:.53)
  if(remaining&&id===2)val+=.6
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
 1:'beside two linked partners',
 2:'opposite a Crew card',
 4:'in a corner',
 5:'beside a different suit',
 9:'next to Bartender',
 10:'next to a Sports card',
 11:'between two teammates',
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
  if(cards[id].multiplier)return action+' doubles '+role(id)+' to '+(cards[id].stars*2)+' stars '+positional[id]+'.'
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
  if(id===1)return 'I’ll try a DJ swap to improve my lineup.'
  if(id===5)return 'I’ll put a Defender on watch.'
  if(id===2)return 'At Costco I get two cards to choose from.'
  if(id===9)return 'I’ll see what I can recover from the discards.'
  if(id===11)return 'I’ll mix up a rival’s hand.'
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
 if(q.type==='give')return 'I’ll shake up '+(o.target?names[o.target]+'’s':'your')+' hand.'
 if(q.type==='keep')return 'I’ll keep the better fit for my team.'
 return 'I’ll look for a stronger lineup.'
}
