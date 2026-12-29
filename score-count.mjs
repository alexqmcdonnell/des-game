import {slots as cells, around, scoringFor, CONCERT, doubles, vertical, growth, stillId, STILL} from './lineup-cards.mjs?v=55'

// Keep one step per board spot, including empty spots. A stack’s extra layers
// contribute to add, while sources identifies only neighboring cards.
export function countSteps(slots,rules){
 const {gain,plus,builds,echoes,getCard,rail,doubleCount,localScore}=scoringFor(rules)
 const row=cells.map((_,slot)=>slots[slot]?.id??null)
 return row.map((id,slot)=>{
  const base=getCard(id)?.stars??0
  const add=plus(row,slot)
  const near=around(row,slot).sort((a,b)=>a-b)
  const sources=near.filter(k=>builds(id,row[k],vertical(row,slot,k)))
  const boosters=near.filter(k=>doubles(row[k],id,vertical(row,slot,k)))
  const echo=echoes(row,slot)
  const gm=sources.filter(k=>row[k]===23).length*2
  const intrinsic=add-sources.reduce((sum,k)=>sum+gain(id,row[k],vertical(row,slot,k)),0)
  const own=id===20&&intrinsic?'+3 in the top right':id===(rules>=43?21:22)&&intrinsic?'+4 for 1★ → 2★ → 3★':rail(id,slot)?'+'+intrinsic+' in the left column':getCard(id)?.meal?'+'+intrinsic+' from '+getCard(id).power:growth(id)?'+'+growth(id)+' from mowing':id===stillId?'+'+STILL+' for holding the pose':''
  const count=doubleCount(boosters.length+Number(echo))
  return {slot,base,add,...(gm?{gm,intrinsic}:{}),double:count>0,sources,boosters,...(count>1?{count}:{}),...(echo?{echo}:{}),...(id===CONCERT&&add?{sideBonus:true}:{}),...(own?{own}:{}),points:localScore(row,slot)}
 })
}

// Keep the explanation alongside the scoring breakdown. In particular,
// Hiker checks printed values before any multipliers.
export function bonusReason(step){
 if(!step.add)return ''
 if(step.gm){
  const other=step.add-step.gm
  const parts=['+'+step.gm+' from Gamemaster']
  if(other)parts.push(step.own||('+'+other+' from '+(step.intrinsic?'the Pancake Stack':step.sideBonus?'2★ neighbors':'0–1★ neighbors')))
  return parts.join(' · ')
 }
 if(step.sideBonus)return '+2 per 2★ teammate directly left or right'
 const n=step.sources.length
 if(!n&&step.own)return step.own
 if(!n)return 'Stack of '+(1+step.add/2)
 const unit=step.add/n
 return '+'+unit+' per '+(unit===2?'0–1 star ':'')+'adjacent card'
}

export function doubleReason(step,slots){
 if(!step.double)return ''
 if(step.count>1)return step.boosters.map(k=>slots[k].name.replace(/ Des$/,'')).join(' × ')
 if(step.echo&&!step.boosters.length)return 'Deja Vu doubles it'
 if(step.boosters.length+(step.echo?1:0)>1)return 'Doubles only once'
 return slots[step.boosters[0]].name.replace(/ Des$/,'')+' doubles it'
}

// One canonical calculation for the count, manual inspection and the results.
export function scoreFormula({base,add,double,count=1,points}){
 const subtotal=add?base+' + '+add:String(base)
 if(!double&&!add)return points+' ★'
 const equation=double?(add?'('+subtotal+')':subtotal)+' × 2'.repeat(count):subtotal
 return equation+' = '+points+' ★'
}

// A card can help other scores without receiving any bonus of its own.
export function scoreReason(step,steps,slots){
 const card=slots[step.slot]
 const why=[bonusReason(step),doubleReason(step,slots)].filter(Boolean)
 if(!step.add&&card?.id===6&&step.base===1)why.unshift('Outside the left column')
 if(!step.add&&card?.id===15)why.unshift('No 0–1 star adjacent cards')
 if(card?.id===4||card?.id===14){
  const n=steps.filter(s=>s.boosters.includes(step.slot)).length
  if(n)why.push('Doubles '+n+' teammate'+(n===1?'':'s'))
  else if(card.id===4)why.push('No adjacent Jockey, Pickle or Skipper')
 }
 return why.join(' · ')||'Printed stars'
}

// Each checkpoint owns its running total. Seeking backward, switching teams
// and replaying never add points to a previous pass through the sequence.
export function countFrames(steps){
 const frames=[]
 let total=0
 const record=(phase,slot,ms)=>frames.push({phase,slot,ms,total})
 record('intro',-1,520)
 for(const {slot,add,double,points} of steps){
  record('base',slot,add||double?385:460)
  if(add)record('add',slot,900)
  if(double)record('double',slot,960)
  total+=points
  record('bank',slot,290)
 }
 record('total',-1,1150)
 return frames
}
