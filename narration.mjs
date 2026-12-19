import {getCard} from './lineup-cards.mjs?v=83'

// Numbers are viewer-relative seats. Keep names out of the prose so a
// player named “Chef” can never be mistaken for a card or another seat.
function role(id){
 const card=getCard(id)
 return card?.height>1?card.height+' Chefs':card?.name.replace(/ Des$/,'')
}
const owned=(seat,what)=>[seat,(seat?'’s ':' ')+what]

function call(e,previous,brief){
 const {i,msg='',target,attacker,point,audit}=e
 if(e.blocked!=null&&attacker!=null)return [i,' blocked ',...owned(attacker,'attack!')]
 if(e.trade&&brief)return [i,' swapped with ',target]
 if(e.trade)return [i,' swapped '+role(e.gift)+' for ',...owned(target,role(e.removed))]
 if(audit){
  // Current games resolve each hand immediately. Older games can report a whole table.
  if(audit.rivals.length===1){
   const result=audit.guess[0]===audit.actual[0]?'right!':'wrong'
   return brief?[i,' guessed '+result]:[i,' got ',...owned(audit.rivals[0],'hand size '+result)]
  }
  const hits=audit.guess.filter((n,k)=>n===audit.actual[k]).length
  return [i,' got '+hits+'/'+audit.rivals.length+(brief?' guesses right':' right with Due Diligence')]
 }
 if(e.rally)return [i,' won the Rally!']
 if(point){
  const [a,b]=point.throws
  const score=point.wins.join('–')
  if(a===b)return ['Tied throw · '+score]
  const first=(a-b+3)%3===1
  return [first?i:point.opponent,' won a point · '+(first?score:point.wins.slice().reverse().join('–'))]
 }
 if(e.swap)return [i,' swapped two teammates']
 if(e.count===1||e.final){
  if(getCard(e.placed)?.height>1)return [i,' stacked '+role(e.placed)]
  const next=role(e.placed??e.card?.id)
  if(e.old!=null)return [i,brief?' put in '+next:' replaced '+role(e.old)+' with '+next]
  return [i,' played '+next]
 }
 if(target!=null&&e.slot!=null){
  if(e.gift!=null)return [i,' replaced ',...owned(target,role(e.removed)+(brief?'':' with '+role(e.gift)))]
  return [i,e.delta>0?' stole ':brief?' removed ':' knocked out ',...owned(target,role(e.card.id))]
 }
 if(e.eat!=null){
  const bonus=e.mealBonus??2*e.meal
  if(bonus<e.meal)return [i,' ate '+bonus+(bonus===1?' teammate':' teammates')+' (+'+bonus+'★)']
  return [i,' consumed '+e.meal+(e.meal===1?' card':' cards')+' (+'+bonus+'★)']
 }
 if(msg.startsWith('tucked '))return [i,' grew Lawn Care by 1★']
 if(msg.startsWith('passed '))return [i,' passed']
 if(msg.startsWith('rearranged '))return [i,' remixed the team']
 if(msg.startsWith('kept the team in place'))return [i,msg.includes('Yoga')?' held the Yoga pose':' kept the team']
 if(msg.startsWith('recovered '))return [i,' recovered '+role(e.card.id)]
 if(msg.startsWith('discarded '))return [i,' discarded '+role(e.card.id)]
 // Hand transfers come in pairs. An inspection or a blind gift never
 // identifies the card, even to a viewer who knows its position.
 if(previous?.delta===-1){
  if(msg.startsWith('inspected '))return [i,' took a card from ',previous.i]
  if(msg.startsWith('asked for '))return [i,' got '+role(e.card.id)+' from ',previous.i]
  if(/^(received |drew a Christmas)/.test(msg))return [previous.i,' gave '+(role(e.card?.id)||'a card')+' to ',i]
 }
}

// Only narrate completed public actions. Walk past draws, targeting,
// bot dialogue, and bookkeeping without copying arbitrary log text.
export function lastPlay(log,brief=false){
 for(const [k,e] of log.entries()){
  if(e.quote)continue
  const line=call(e,log[k+1],brief)
  if(line)return line
 }
 return []
}
