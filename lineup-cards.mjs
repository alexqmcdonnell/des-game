// Shared by the physical card reference, interface, bot evaluator and simulator.
export const seats=[0,1,2,3], names=['You','Ruby','Miles','Vera','Nina','Felix']
export const slots=['A1','A2','A3','B1','B2','B3']
export const edges=[[0,1],[1,2],[3,4],[4,5],[0,3],[1,4],[2,5]]
export const neighbors=slots.map((_,s)=>edges.flatMap(([a,b])=>s===a?[b]:s===b?[a]:[]))
const colors=['#ad1633','#7822a9','#9b3921','#3d51af','#282b34','#006b62','#aa4700','#61447c','#507100','#731836','#0c5486','#b12b71','#08703f','#864016','#00717f','#465f27','#a3122a','#6b2fb3','#2f7d6b','#3f7f1a']
// Copies per role, in role order: 90 cards. Rules 21 moves slot 47 from Dining to Skipper.
const copies=[3,4,4,3,4,7,5,6,6,4,6,4,2,7,4,4,4,5,4,4]
const data=[
 ['Doctor',1,'Resuscitate','Add any card from the Discard pile to your hand or team.'],
 ['DJ',2,'Remix',"Rearrange your team however you wish. Then Attack: Swap 1 card from a rival team with 1 from your hand."],
 ['Costco',1,'Buy in Bulk','Draw 2 cards.'],
 ['Disney',2,'FastPass','Play another Des, then draw 1 card.'],
 ['Ref',1,'Official Ruling','Double ★ for adjacent Pickle, Skipper, and Jockey. (Apply multiplication last.)'],
 ['Security',0,'Fort Knox','When you get attacked, you may play this card into any empty space to block. Adjacent teammates become protected from attacks.'],
 ['Jockey',1,'Inside Rail','+2★ in the left column.'],
 ['Contractor',1,'Home Inspection','Attack: See a rival’s full hand. Take any 1 card.'],
 ['Pickle',3,'Rally','Attack: Challenge a rival to rock paper scissors. Winner takes 1 card from loser’s team and adds to their hand.'],
 ['Dining',2,'Gluten-Free Menu','Eat cards from two adjacent slots. +1★ per card. (Place eaten cards under Dining Des. Can’t eat if team is full. Loses meal if moved.)'],
 ['Skipper',2,'Takeout','Attack: Discard 1 Des from a rival’s team.'],
 ['Bartender',2,'On the House','Attack: Discard 1 rival card. Replace it with a card from your hand.'],
 ['Investor',1,'Due Diligence','Special Attack: Guess each rival’s hand size. For each correct guess, take 1 card from their team into your hand. (Cannot be blocked by Security)'],
 ['Chef',2,'Pancake Stack','Stack Chefs in this slot for +2★ each. Stacking doesn’t count as a move.'],
 ['Captain',2,'All Aboard','Double ★ for the card directly above or below. (Apply multiplication last.)'],
 ['Hiker',1,'Summit','+2★ per adjacent card with 0★ or 1★.'],
 // Expansion roles. See ART-BIBLE.md for the approved portraits.
 ['Santa',2,'Christmas Spirit','A player of your choice gives you any card from their hand.'],
 ['Concert',2,'Deja Vu','+2★ for each teammate directly to the left or right with 2★ on the card.'],
 ['Yoga',1,'Hold the Pose','+3★ if you keep your team unchanged during Final Optimization.'],
 ['Lawn Care',1,'Weekly Mowing','Once per turn, you may place one card from your hand under this card. +1★ for each, up to +4★. (discard stack if this card moves)']
]
export const LAWN_CAP=4
export const SANTA=16,CONCERT=17,YOGA=18,LAWN=19,STILL=3
// Rule variants kept for the simulations. The defaults are the chosen rules.
export const variants={yoga:'still',lawnStep:2,lawnMax:4,lawnWilt:true,santa:'giver'}
// Attack timing and Security eligibility are independent of printed copy.
// A stack is one teammate. Accept both engine IDs (including Doctor, 0)
// and the public card objects shown in the picker.
export function attackableTeam(row,rules){
 return !(rules>=9)||row.filter(c=>c!=null).length>=2
}
// A full team can replace a teammate with Doctor's recovery in new games.
export function recoverySlots(row,rules){
 const open=row.flatMap((id,s)=>id==null?[s]:[])
 return rules>=10&&!open.length?row.map((_,s)=>s):open
}
const swordPowers=new Set([1,7,8,10,11])
const specialPowers=new Set([12])
export const PEACE_ROUNDS=2
export const cards=data.map(([name,stars,power,condition],id)=>({
 id,art:id>=13?id+2:id,name:name+' Des',stars,power,badge:'★'+stars,color:colors[id],
 timing:id===5?'guard':[4,6,13,14,15,17,18,19].includes(id)?'score':'play',
 text:power,condition,attack:swordPowers.has(id)||specialPowers.has(id),blockable:swordPowers.has(id),count:copies[id]
}))
// Use alphabetical order for browsing only. Deck and move indices are stable.
export const byCardName=(a,b)=>a.name.localeCompare(b.name,'en')
// Board-only ids follow the roles: piles of two to eight Chefs, so a DJ
// rearrangement or an attack always moves the whole pile, then Lawn Care
// with tucked cards. Keep Yoga at 31 for old saves and replays.
const pancake=13,MAX_STACK=8
// A stack occupies one teammate slot. Keep its size separate from the role.
export const chefStack=n=>'Chef (stack of '+n+')'
export function pancakeId(n){
 if(!Number.isInteger(n)||n<1||n>MAX_STACK)throw new RangeError('Invalid Pancake stack size')
 return n===1?pancake:cards.length+n-2
}
const stacks=Array.from({length:MAX_STACK-1},(_,k)=>({
 ...cards[pancake],id:pancakeId(k+2),height:k+2,count:0
}))
cards[pancake].height=1
const lawnOffset=cards.length+MAX_STACK-2
export const stillId=lawnOffset+5
const still={...cards[YOGA],id:stillId,still:true,count:0}
export function lawnId(growth){
 if(!Number.isSafeInteger(growth)||growth<0)throw new RangeError('Invalid Lawn Care growth')
 const id=lawnOffset+growth
 return growth===0?LAWN:id>=stillId?id+1:id
}
// Materialize each stack size only when reached. Nothing else gets a
// board-only id above Yoga, so uncapped saved games stay reversible.
const lawns=new Map()
// Negative board IDs keep meals separate from uncapped Lawn Care growth.
// -1 is reserved for empty spots in the bot's arrangement cache.
export const DINER=9,SPENT_DINER=-2
// Rule 13 had an uncapped meal worth 2 stars per card and no base stars.
const allAdjacent={...cards[DINER],stars:0,badge:'★0',condition:'Eat all adjacent cards. Tuck them under for +2★ each.'}
// Rule 12 saves remember whether a Diner has used his optional meal.
const buffetCard={...allAdjacent,name:'Diner Des',timing:'score',power:'Buffet',text:'Buffet',
 condition:'Once per game, this card can consume all adjacent cards. Place consumed cards underneath. +2★ for every card consumed.'}
const spent={...buffetCard,id:SPENT_DINER,count:0,spent:true,condition:'This Diner has already used Buffet.'}
export const consumed=id=>Number.isSafeInteger(id)&&id<SPENT_DINER?SPENT_DINER-id:0
const diners=new Map()
export function getCard(id){
 if(id===SPENT_DINER)return spent
 if(consumed(id)){
  if(!diners.has(id))diners.set(id,{...cards[DINER],id,meal:consumed(id),mealBonus:consumed(id),count:0})
  return diners.get(id)
 }
 if(id===stillId)return still
 if(id<=lawnOffset||!Number.isSafeInteger(id))return cards[id]??stacks[id-cards.length]??null
 if(!lawns.has(id))lawns.set(id,{...cards[LAWN],id,growth:id-lawnOffset-(id>stillId?1:0),count:0})
 return lawns.get(id)
}
export const stackSize=id=>getCard(id)?.height??0
export const growth=id=>getCard(id)?.growth??0
export const baseId=id=>id===SPENT_DINER||consumed(id)?DINER:stackSize(id)?pancake:growth(id)?LAWN:id===stillId?YOGA:id
// A Chef stack moves as one teammate on the board. Hands and discard hold individual cards.
export const unwrap=id=>id==null?[]:stackSize(id)?Array(stackSize(id)).fill(pancake):[baseId(id)]
// A play from hand adds one layer. Team merges move whole stacks. Gifts replace normally.
export function pile(row,slot,id){
 return id===pancake?pancakeId(stackSize(row[slot])+1):id
}
// Fixed three-column, two-row mat. Coordinates are internal only.
const rectangle=[0,1,2,100,101,102]
export const layout=()=>rectangle
export const clone=row=>Object.assign(row.slice(),{spots:rectangle})
export function moved(id,rules=14){
 if(rules>=14&&consumed(id))return DINER
 return rules>=6&&growth(id)?LAWN:id
}
// An explicit swap moves both cards, even with equal growth.
export function swapped(team,a,b,rules){
 const row=clone(team)
 row[a]=moved(team[b],rules)
 row[b]=moved(team[a],rules)
 return row
}
// Remix commits a layout, not a series of taps. Equal stacks that can
// stay in their original spots keep their own face-down cards.
export function disturbed(row,original,rules=14){
 const next=clone(row)
 row.forEach((id,s)=>{if(original[s]!==id)next[s]=moved(id,rules)})
 return next
}
export function put(row,slot,id){
 const next=clone(row)
 next[slot]=id
 return next
}
const cells=rectangle.map((point,slot)=>({slot,point}))
export const positions=()=>cells
export const legalSpots=row=>row.includes(null)?cells.filter(c=>row[c.slot]==null):cells
// Test occupancy after placement. A Chef stack occupies exactly one slot.
export const diningFull=(row,slot,rules=18)=>rules>=18&&!row.some((id,s)=>s!==slot&&id==null)
export function places(row,id,closing=false,rules=18){
 // One accepted index commits both the position and the chosen pair.
 if(!closing&&id===DINER&&rules>=14)return legalSpots(row).flatMap(cell=>{
  if(diningFull(row,cell.slot,rules))return cell
  const adjacent=around(row,cell.slot)
  return adjacent.length===3?adjacent.map(spare=>({...cell,spare})):cell
 })
 if(closing||id!==pancake)return legalSpots(row)
 const full=!row.includes(null)
 return cells.filter(({slot})=>row[slot]==null||stackSize(row[slot])||full)
}
export const around=(row,s)=>neighbors[s].filter(k=>row[k]!=null)
// A Chef stack fills one spot but contributes each physical card. A moved
// Dining or Lawn Care sheds its tucks before the host card goes underneath.
export function buffet(row,eat,spare,rules=18){
 if(row[eat]!==DINER||diningFull(row,eat,rules))return null
 const adjacent=around(row,eat)
 const food=rules>=14&&adjacent.length===3?adjacent.filter(s=>s!==(spare??adjacent[2])):adjacent
 if(rules>=14&&food.length>2)throw new RangeError('Choose a neighbor to keep')
 if(!food.length)return null
 const meal=food.reduce((n,s)=>n+(stackSize(row[s])||1)+(rules<14?consumed(row[s]):0),0)
 const discarded=food.reduce((n,s)=>n+growth(row[s])+(rules>=14?consumed(row[s]):0),0)
 const next=put(row,eat,SPENT_DINER-meal)
 for(const s of food)next[s]=null
 const mealBonus=rules>=14?meal:2*meal
 return {eat,food,meal,mealBonus,discarded,row:next,label:'Eat '+meal+' for +'+mealBonus+'★'}
}
// A Security can always be targeted. Two Security cards cannot shield each other.
export const isProtected=(row,s)=>row[s]!=null&&row[s]!==5&&neighbors[s].some(k=>row[k]===5)
export const vertical=(row,s,t)=>Math.abs(s-t)===3
export const blockSpots=(row,s)=>s!=null&&row[s]==null?[]:cells.filter(c=>row[c.slot]==null).map(c=>c.slot)
export function doubles(a,b,vertical){
 return (a===4&&(b===6||b===8||b===10))||(a===14&&vertical&&b!=null)
}
// A saved match must keep its original card text, legal tiebreakers and
// scores. Bind the rules once, without changing other games on this worker.
function makeScoring(rules){
 const legacy=rules<11
 const deck=rules<21?cards.slice():cards
 if(rules>=14&&rules<18)deck[DINER]={...cards[DINER],condition:'Eat two adjacent cards. Place them under this card. +1★ per card. A stack counts as one pick. (discard stack if this card moves)'}
 if(rules<16)deck[6]={...cards[6],stars:0,badge:'★0',power:'Photo Finish',text:'Photo Finish',condition:'+1★ per adjacent card.'}
 if(rules===14)deck[LAWN]={...cards[LAWN],condition:'Once per turn, you may place one card from your hand under this card. +1★ for each. (discard stack if this card moves)'}
 if(rules<14)deck[LAWN]={...cards[LAWN],condition:'Once per turn, you may place 1 card from your hand under this card. +1★ for each card. (cards are discarded if Lawn Care moves)'}
 if(rules===13)deck[DINER]=allAdjacent
 if(rules===12)deck[DINER]=buffetCard
 if(legacy)deck[CONCERT]={...cards[CONCERT],condition:'Double ★ if you have another Concert on your team'}
 if(rules<12)deck[DINER]={...cards[DINER],name:'Diner Des',stars:3,badge:'★3',attack:true,blockable:true,timing:'play',
  power:'Gluten-free Menu',text:'Gluten-free Menu',condition:'Attack: Ask a specific rival for a specific Des. If it’s in their hand, you take it. If not, they choose a card to give you.'}
 // Apply historical counts after restoring earlier versions of each role.
 if(rules<21){
  deck[9]={...deck[9],count:5}
  deck[10]={...deck[10],count:5}
 }
 if(rules<20){
  deck[2]={...deck[2],count:3}
  deck[3]={...deck[3],count:4}
 }
 const savedStacks=new Map()
 const card=rules<21?id=>{
  if(deck[id])return deck[id]
  if(id==null)return null
  if(!savedStacks.has(id)){
   const original=getCard(id)
   const old=consumed(id)?{...deck[DINER],id,meal:consumed(id),mealBonus:(rules<14?2:1)*consumed(id),count:0}:
    growth(id)?{...original,condition:deck[LAWN].condition}:original
   savedStacks.set(id,old)
  }
  return savedStacks.get(id)
 }:getCard
 const echoes=(row,s)=>legacy&&row[s]===CONCERT&&row.filter(id=>id===CONCERT).length>1
 // The same edge determines both the score and its on-screen pointer.
 function gain(a,b,isVertical){
  if(a==null||b==null)return 0
  const side=!legacy&&a===CONCERT&&!isVertical&&card(b).stars===2
  return (rules<16&&a===6?1:0)+(a===15&&card(b).stars<2?2:0)+(side?2:0)+(variants.yoga==='support'&&baseId(b)===YOGA?1:0)
 }
 function builds(a,b,isVertical){return gain(a,b,isVertical)>0}
 const doubleCount=n=>rules>=23?n:Math.min(n,1)
 function doubled(row,s){
  return echoes(row,s)||around(row,s).some(k=>doubles(row[k],row[s],vertical(row,s,k)))
 }
 // The inside rail runs down the two left spots. No teammate required.
 const rail=(id,s)=>rules>=16&&id===6&&s%3===0?2:0
 const ownBonus=(id,s)=>id===6?rail(id,s):consumed(id)?card(id).mealBonus:stackSize(id)>1?2*(stackSize(id)-1):id===stillId?STILL:growth(id)
 function plus(row,s){
  return around(row,s).reduce((n,k)=>n+gain(row[s],row[k],vertical(row,s,k)),ownBonus(row[s],s))
 }
 function tally(row){
  const base=row.reduce((n,id)=>n+(card(id)?.stars||0),0)
  const addition=row.reduce((n,id,s)=>n+plus(row,s),0)
  return {base,boost:score(row)-base-addition,addition}
 }
 // Pairwise, directed. A flat bonus accrues to the source, a multiplier to the
 // receiver. Each qualifying edge doubles the running subtotal. Never read another card’s total.
 function localScore(row,s){
  const id=row[s]
  if(id==null)return 0
  let n=ownBonus(id,s),boost=echoes(row,s)?1:0
  for(const k of neighbors[s]){
   const other=row[k]
   if(other==null)continue
   n+=gain(id,other,vertical(row,s,k))
   if(doubles(other,id,vertical(row,s,k)))boost++
  }
  return (card(id).stars+n)*(1<<doubleCount(boost))
 }
 const bonuses=row=>row.map((id,s)=>id==null?0:localScore(row,s)-card(id).stars)
 function score(row){
  let n=0
  for(let s=0;s<6;s++)n+=localScore(row,s)
  return n
 }
 return {cards:deck,getCard:card,doubleCount,rail,gain,builds,echoes,doubled,plus,tally,localScore,bonuses,score}
}
const current=makeScoring(23),single=makeScoring(22),bulkDeck=makeScoring(20),previousDeck=makeScoring(19),beforeFull=makeScoring(17),photoFinish=makeScoring(15),uncappedLawn=makeScoring(14),unlimited=makeScoring(13),optional=makeScoring(12),concert=makeScoring(11),original=makeScoring(10)
export const scoringFor=rules=>rules<11?original:rules<12?concert:rules===12?optional:rules===13?unlimited:rules===14?uncappedLawn:rules===15?photoFinish:rules<18?beforeFull:rules<20?previousDeck:rules===20?bulkDeck:rules<23?single:current
export const {gain,builds,echoes,doubled,plus,tally,localScore,bonuses,score}=current
