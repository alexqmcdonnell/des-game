// Search every legal landing spot. Positions are A1, A2, A3 / B1, B2, B3.
import {cards,score as points,bonuses,protectors,neighbors,doubles,doubled,plus,seats,names,rounds} from './lineup-cards.mjs?v=14'
const slots=[0,1,2,3,4,5]
const key=s=>'AB'[Math.floor(s/3)]+(s%3+1)
function put(row,s,id){
 const next=row.slice()
 next[s]=id
 return next
}
function loss(row,s){return score(row)-score(put(row,s,null))}
function gain(row,s,id){return score(put(row,s,id))-score(row)}
function maxIndex(options,rate,rand){
 let best=-Infinity,index=0
 options.forEach((o,k)=>{
  const value=rate(o)+rand()*.025
  if(value>best){best=value;index=k}
 })
 return index
}
// A fixed-size cache saves rescoring the same six slots through different
// placement and swap sequences. A collision only evicts an older entry.
const empty=cards.length,radix=empty+1
const keys=new Uint32Array(8192),values=new Uint8Array(8192)
function score(row){
 let code=1
 for(let i=0;i<6;i++)code=code*radix+(row[i]??empty)
 const index=(Math.imul(code,2654435761)>>>19)
 if(keys[index]===code)return values[index]
 keys[index]=code
 return values[index]=points(row)
}
// DJ can rearrange all six slots. Equivalent sets of cards have the same
// attainable score, so solve each multiset once and reuse its optimum.
const remixes=new Map()
function remixScore(row){
 const sorted=row.map(id=>id??empty).sort((a,b)=>a-b)
 const code=sorted.reduce((n,id)=>radix*n+id,0)
 if(remixes.has(code))return remixes.get(code)
 const order=Array(6)
 let best=0
 function search(s,used){
  if(s===6){best=Math.max(best,score(order));return}
  let last=-1
  for(let k=0;k<6;k++){
   if((used&(1<<k))||sorted[k]===last)continue
   last=sorted[k];order[s]=last===empty?null:last
   search(s+1,used|(1<<k))
  }
 }
 search(0,0)
 remixes.set(code,best)
 return best
}
// Evaluate another placement using only cards already seen by this player.
function nextGain(row,hand){
 const base=score(row)
 let best=0
 for(const id of hand)for(const s of slots)best=Math.max(best,score(put(row,s,id))-base)
 return best
}
// Recall only a short window of public table events for an Audit. If a
// previous reveal is outside that window, assume three cards at its start.
// This misses old steals and extra draws without looking up the true count.
const recall={rush:6,attack:9,balanced:12,engine:18}
function estimate(g,j,limit=g.log.length){
 let delta=0
 for(let index=0;index<Math.min(limit,g.log.length);index++){
  const e=g.log[index]
  const k=e.audit?.rivals.indexOf(j)??-1
  if(k>=0)return Math.max(0,e.audit.actual[k]+delta)
  if(e.i===j)delta+=e.delta??0
 }
 return Math.max(0,3+delta)
}
function knownCard(g,j){
 for(const e of g.log){
  if(e.i!==j)continue
  if(e.delta<0)break
  if(e.obtained!=null)return e.obtained
 }
}
function power(id){
 if([3,6,12].includes(id))return 4
 if([5,10,13,15,16].includes(id))return 2
 return 0
}
const raid=id=>id===10||id===11||id===16
const steals=id=>id===8||id===16
export function bot(g,q,style='balanced'){
 const {i,options}=q
 if(options.length<2)return 0
 // A fresh independent uniform draw, even if our opponent already chose.
 if(q.type==='rps'||style==='random')return Math.floor(g.rand()*options.length)
 const r=g.rows[i],hand=g.hands[i],remaining=rounds-g.round
 const rivals=seats.filter(j=>j!==i)
 const total=j=>score(g.rows[j])+g.audit[j]
 const lead=Math.max(...rivals.map(total))
 const close=rivals.every(j=>!g.rows[j].includes(null))
 const pressure=style==='attack'?1.25:style==='rush'?.35:.74
 const ahead=remaining?(style==='engine'?.64:style==='rush'?0:.43):0
 const pick=rate=>maxIndex(options,rate,g.rand)
 if(q.type==='guess'){
  const n=estimate(g,q.target,recall[style]??recall.balanced)
  return Math.max(0,options.findIndex(o=>o.n===n))
 }
 function want(id){
  return nextGain(r,[id])+power(id)+(id===5&&!hand.includes(5)?3:0)
 }
 function threat(j,s,gift){
  const victim=g.rows[j]
  const cost=score(victim)-score(put(victim,s,gift??null))
  const protection=protectors(victim,s).map(k=>loss(victim,k))
  const lossEstimate=Math.min(cost,...protection)
  const steal=steals(q.c)&&remaining?want(victim[s])*.3:0
  return lossEstimate+steal-Math.min(10,lead-total(j))*(remaining?.42:1)
 }
 if(q.type==='target')return pick(o=>threat(o.target,o.slot,q.gift))
 if(q.type==='block'){
  const damage=score(r)-score(put(r,q.slot,q.gift??null))
  const risk=steals(q.c)&&remaining?1:0
  return pick(o=>o.block==='pass'?-damage-risk+.06:o.block==='hand'?0:-loss(r,o.slot)-.1)
 }
 if(q.type==='rival')return pick(o=>{
  const j=o.target
  if(q.c===8){
   const prizes=g.rows[j].flatMap((id,s)=>id==null?[]:[threat(j,s)])
   return prizes.length?Math.max(...prizes):-100
  }
  const known=knownCard(g,j)
  return estimate(g,j)+total(j)*.15+(known!=null?want(known):0)
 })
 if(q.type==='inspect'||q.type==='recover')return pick(o=>want(o.id))
 if(q.type==='request'){
  const known=knownCard(g,q.j)
  return pick(o=>o.id===known?100:want(o.id)-2*hand.filter(id=>id===o.id).length)
 }
 if(q.type==='gift'){
  return pick(o=>{
   let hit=-Infinity
   for(const j of rivals)for(const s of slots)if(g.rows[j][s]!=null)
    hit=Math.max(hit,threat(j,s,o.id))
   return hit-.3*want(o.id)
  })
 }
 if(q.type==='remix')return pick(o=>score(o.row)+(o.pass?.05:0))
 const attacks=raid(q.c)||options.some(o=>raid(o.id))
 const exposed=attacks?Math.max(0,...rivals.flatMap(j=>slots.filter(s=>g.rows[j][s]!=null).map(s=>threat(j,s)))):0
 function place(id,s){
  const row=put(r,s,id)
  const rest=hand.slice()
  rest.splice(rest.indexOf(id),1)
  let val=score(row)
  if(id===1)val+=(remixScore(row)-val)*.98
  if(id===3&&!q.extra&&rest.length){
   // The bonus play can't chain another Disney.
   val+=Math.max(0,...rest.map(x=>nextGain(row,[x])+(x===12?6:0)))
  }else if(ahead)val+=ahead*nextGain(row,rest)
  if(close&&!raid(id)&&!row.includes(null)){
   val=score(row)+(id===1?remixScore(row)-score(row):0)
   if(val+g.audit[i]>lead)val+=3
  }
  if(id===12)val+=6
  if(id===5&&!rest.includes(5))val-=1.2
  if(raid(id)&&g.round>1&&(id!==11||rest.length))
   val+=pressure*(exposed-(id===11?2:0))*(remaining?.55:.88)
  if(remaining&&[0,2,7].includes(id))val+=.85
  if(id===16&&remaining&&exposed>0)val+=1.3
  return val
 }
 if(q.type==='place')return pick(o=>place(o.id??q.c,o.slot))
 if(q.type==='play'){
  const ratings=new Map()
  return pick(o=>{
   if(o.pass)return score(r)+.05
   if(!ratings.has(o.id))ratings.set(o.id,Math.max(...slots.map(s=>place(o.id,s))))
   return ratings.get(o.id)
  })
 }
 return 0
}
const role=id=>cards[id].name.replace(/ Des$/,'')
function position(row,s){
 const id=row[s],extra=plus(row,s)
 if(extra){
  const n=id===6?extra:extra/2
  return role(id)+' gets +'+extra+' from '+n+(n===1?' neighbor.':' neighbors.')
 }
 const recipient=neighbors[s].find(k=>row[k]!=null&&cards[row[k]].stars&&doubles(id,row[k],Math.abs(k-s)===3))
 if(recipient!==undefined)return role(row[recipient])+' gets double stars at '+key(recipient)+'.'
 if(cards[id].stars&&doubled(row,s))return role(id)+' gets double stars here.'
 if(id===5&&neighbors[s].some(k=>row[k]!=null))return 'Defender guards adjacent spots.'
 return ''
}
export function speech(g,q,index){
 const o=q.options[index],r=g.rows[q.i],id=o.id??q.c
 if(q.type==='rps')return 'I’m locking in my throw. First to two!'
 if(q.type==='guess')return 'I’m counting the plays and draws I remember.'
 if(q.type==='play'){
  if(o.pass)return 'I’ll keep this setup and pass.'
  return [
   'I want a second chance at a discard.',
   'I’ll try rearranging all six spots.',
   'I want three more options in hand.',
   q.extra?'Disney still adds a star.':'I want two plays this turn.',
   'Ref can double Jockey, Pickleball and Curling.',
   'I want cover for nearby teammates.',
   'I’ll surround Jockey to earn extra stars.',
   'I want to see what a rival is saving.',
   'I’m going for a steal in the Rally.',
   'I’ll ask for a missing teammate.',
   'I want to break a rival’s best setup.',
   'I’ll try to replace a rival’s high scorer.',
   'I can earn up to six permanent stars.',
   'Pancake scores next to zeroes and ones.',
   'I want Cruise above or below a big scorer.',
   'I want 3-star neighbors around Hiker.',
   'I’ll steal a teammate for a future play.'
  ][id]
 }
 if(q.type==='place'){
  const s=o.slot,after=put(r,s,id),earned=gain(r,s,id)
  if(earned>0)return key(s)+' adds '+earned+(earned===1?' star.':' stars.')+' '+position(after,s)
  return 'I’ll use '+key(s)+' for '+role(id)+'’s power.'
 }
 if(q.type==='block'){
  if(o.block==='pass')return 'I’ll keep Defender and let that through.'
  if(o.block==='hand')return 'I’ll block from hand to keep my lineup.'
  return 'I’ll spend Defender to protect '+key(q.slot)+'.'
 }
 if(q.type==='remix'){
  const delta=score(o.row)-score(r)
  if(o.pass)return 'I’ll keep my team’s '+score(r)+' stars in place.'
  return 'Remix rearranges my neighbors for '+delta+' more stars.'
 }
 if(q.type==='target'){
  const victim=g.rows[o.target],after=put(victim,o.slot,q.gift??null)
  const cost=score(victim)-score(after)
  const spot=(o.target?names[o.target]+'’s':'your')+' '+key(o.slot)
  const before=bonuses(victim),now=bonuses(after)
  const broken=before.findIndex((n,s)=>s!==o.slot&&n>now[s])
  if(q.c===16)return 'I want '+role(id)+' from '+spot+' in my hand.'
  if(broken!==-1)return 'Hitting '+spot+' cuts '+role(victim[broken])+'’s bonus.'
  return cost>0?'I can take '+cost+' stars off '+spot+'.':'I’ll try to change '+spot+'.'
 }
 if(q.type==='rival'){
  const who=o.target?names[o.target]:'you'
  if(q.c===8)return 'I’ll challenge '+who+' for a chance to steal.'
  return 'I’ll see what '+who+(o.target?' has':' have')+' in hand.'
 }
 if(q.type==='request')return 'I want '+role(id)+' for my next move.'
 if(q.type==='inspect')return 'I’ll take the best fit for my lineup.'
 if(q.type==='recover')return 'I’ll recover '+role(id)+' for later.'
 if(q.type==='gift')return 'I’ll trade away a card I can spare.'
 return 'I’ll look for a stronger lineup.'
}
