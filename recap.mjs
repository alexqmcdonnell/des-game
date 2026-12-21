import {chefStack} from './lineup-cards.mjs?v=107'
// Build a short recap from the same public entries used by History.
// The only private information here is the local player's own last draw.
// Never inspect a rival's cards, unplayed options, score or Defender pass.
export function recap(entries,who,getCard,drawn){
 const name=c=>c?.height>1?chefStack(c.height):c?.name?.replace(/ Des$/,'')
 const rows=[]
 let power=null
 for(const e of [...entries].reverse()){
  const actor=who(e.i)
  const say=(text,priority=0)=>rows.push({text,priority})
  if(e.count===1&&e.placed!=null){
   power=e.placed
   if(e.i) say(actor+(e.old!=null?' replaced '+name(getCard(e.old))+' with ':e.card.height>1?' stacked ':' played ')+name(getCard(e.placed))+'.')
  }else if(e.target!=null&&e.slot!=null){
   const mine=e.target===0
   const owner=mine?'your':who(e.target)+'’s'
   const item=name(e.removed!=null?getCard(e.removed):e.card)
   const from=owner+' '+item
   const priority=mine?5:e.i?1:2
   if(e.trade)say(actor+' swapped '+name(getCard(e.gift))+' for '+from+'.',priority)
   else if(e.gift!=null)say(actor+' replaced '+from+' with '+name(getCard(e.gift))+'.',priority)
   else if(e.delta>0)say(actor+' took '+from+(power===12?' with Due Diligence':' in a Rally')+'.',priority)
   else say(actor+' sent '+from+' to discard.',priority)
  }else if(e.blocked!=null){
   say(actor+' blocked '+name(getCard(e.blocked))+'.',e.i?1:3)
  }else if(e.recovered||e.msg.startsWith('recovered ')){
   say(actor+' recovered '+name(e.card)+(e.recovered?' onto the team.':' into hand.'),1)
  }else if(e.msg.startsWith('asked for ')&&e.card){
   const mine=/from you\b/i.test(e.msg)
   say(actor+' took '+name(e.card)+(mine?' from your hand.':' with Diner.'),mine?4:1)
  }else if(e.msg.startsWith('inspected ')){
   const mine=e.msg.startsWith('inspected your ')
   say(actor+' took a card '+(mine?'from your hand.':'with Contractor.'),mine?4:1)
  }else if(e.swap)say(actor+' swapped two teammates.')
  else if(e.final&&e.stacked)say(actor+' added a Chef to the stack.')
  else if(e.final)say(actor+' replaced '+name(getCard(e.old))+' with '+name(e.card)+'.')
  else if(e.msg.startsWith('passed ')||e.msg==='kept the team in place.')say(actor+' passed.')
  else if(e.msg.startsWith('rearranged '))say(actor+' rearranged the team.')
 }
 if(!rows.length)return null
 // A recent direct hit leads, even if somebody drew, passed or played later.
 const headline=rows.reduce((a,b)=>a.priority>b.priority?a:b)
 const draw=drawn?'You drew '+[drawn].flat().map(name).join(' and ')+'.':''
 return {headline:headline.text,draw,rows}
}
