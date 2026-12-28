import {chefStack,swapped,moved,buffet,diningFull,consumed,DINER,SPENT_DINER,recoverySlots,attackableTeam,disturbed,YOGA,STILL,stillId,variants,SANTA,LAWN,LAWN_CAP,PEACE_ROUNDS,lawnId,growth,scoringFor,gain,echoes,cards,getCard,baseId,stackSize,pancakeId,unwrap,places,pile,score,localScore,bonuses,seats,names,slots,edges,neighbors,isProtected,blockSpots,doubles,builds,doubled,plus,tally,layout,clone,positions,legalSpots,put,around,vertical} from './lineup-cards.mjs?v=111'
import {bot} from './lineup-ai.mjs?v=112'
export {buffet,diningFull,consumed,DINER,attackableTeam,disturbed,YOGA,STILL,stillId,variants,SANTA,LAWN,LAWN_CAP,PEACE_ROUNDS,lawnId,growth,scoringFor,gain,echoes,cards,getCard,baseId,stackSize,pancakeId,unwrap,places,pile,score,localScore,bonuses,seats,names,slots,edges,neighbors,isProtected,blockSpots,doubles,builds,doubled,plus,tally,layout,clone,positions,legalSpots,put,around,vertical,bot}

export const RULES=28
// Only an uncommitted second choice can be undone. Earlier saves pick
// the outgoing hand card before choosing a rival teammate.
export function canCancel(q){
 return q.type==='place'||(q.targetFirst?q.type==='tradeOut':q.type==='target'&&!!q.trade)
}

export const meta={
 title:'Des of All Trades',inspiration:'Family card game',
 goal:'Fill every team, then make one optional swap each. Highest score wins.',
 rules:[
 'For 2–6 players, use all 90 cards: seven each of Chef and Security, six each of Pickle, Contractor and Skipper, five each of Jockey and Concert, four each of DJ, Costco, Ref, Dining, Bartender, Captain, Hiker, Santa, Yoga and Lawn Care, three each of Doctor and Disney, and two Investors. Shuffle all 90 together. Deal one at a time clockwise, starting with the first player, until everyone has three. Leave the rest face down as the draw pile.',
 'Rounds 1 and 2 are for building. Any Des can be played, but neither Attacks nor Special Attacks trigger, even on extra plays. DJ can rearrange his team. Both start in round 3 against teams with at least two occupied spots.',
 'Take turns clockwise. At the start of each regular turn, draw 1 card, or 2 if your hand is empty. This applies even with a full team. Play one Des and resolve his power, or use a full-team option below. Once on your turn, before or after a play, you may tuck one card from your hand face down under Lawn Care. Each adds exactly 1★ regardless of printed stars. Each Lawn Care holds up to four cards. Tucked powers do nothing. Discard the tucked cards if Lawn Care changes spots or leaves the team. Keep all extras. There is no end draw.',
 'Your team has two rows of three. Fill an empty spot whenever you can, including on an extra play. With six Deses, you can optimize. Swap two positions instead of playing, replace a teammate from hand and use the new power, or pass. To replace, discard the outgoing Des first. To pass, keep your team and end your turn. Bartender can replace a rival teammate even if that team has empty spots.',
 'During a regular turn a play power fires once when you play a Des from your hand onto your own team, including a FastPass play. Moving or receiving a Des never fires his play power. After all powers and blocks resolve, check the teams. If all teams are full, move to Final Optimization.',
 'Starting with the next player clockwise, each player may swap two teammates, replace one teammate from hand or pass. Discard the teammate you replace, including any stack. No draws, stacking or play powers during Final Optimization. Scoring abilities still count. Then score every team. Highest score wins. Tied leaders play One last rally. Win two throws of Rock, Paper, Scissors to advance. Draws replay. With three or more leaders, play in turn order, sending each winner to the back of the line until one remains.',
 'Score each occupied spot separately, in any order. Always read printed stars, never a teammate’s total. Ref’s Official Ruling doubles adjacent Jockey, Pickle and Skipper. Captain doubles the teammate directly above or below. After adding bonuses, double the subtotal for every qualifying Ref and Captain.',
 'Start with printed stars and add every matching adjacent card bonus. Adjacent means sharing an edge. Diagonals never count. Jockey gets 2 extra stars in the left column. Hiker gets 2 per adjacent card with 0 or 1 printed star. A Chef stack counts as an adjacent card with 2 printed stars. These bonuses stack. Double this subtotal last if Ref or Captain applies. Recount when the team changes.',
 'Play one Chef to start a Pancake Stack worth 2 stars. On your regular turn, stack Chefs from your hand or team for free before or after your play. Move the whole stack onto another Chef, leaving its old spot empty. No stacking during Final Optimization. If your hand runs out, finish resolving powers and end your turn. Each extra Chef adds 2 stars. Captain doubles the whole stack. A stack fills one spot. A steal or knockout takes the whole stack. Separate the cards in hand or in the discard pile. Doctor recovers only one card.',
 'Doctor adds any discard to your hand or an empty spot on your team. If your team is full, you can replace a teammate instead. A recovered teammate joins without a play power or stacking. Skip recovery if the pile is empty. Costco draws two cards. Disney lets you play another Des, resolve his power, then draw one card. If Disney fills the last spot, play from hand to replace a teammate. You cannot swap positions with FastPass. If your hand is empty, still draw one. Choosing to skip an available extra play forfeits its draw. A second Disney can grant another extra play.',
 'A sword marks a blockable Attack. A lightning bolt marks a Special Attack, which Security cannot block. DJ rearranges his own team first, including empty spots. He can then swap one card from his hand with an unprotected rival teammate. The teammate goes into his hand, including every Chef in a stack. The card from hand takes that spot without activating its play power. Blocking stops only the swap.',
 'Contractor privately sees one rival’s hand and takes a card. If your team is full after placing Dining, skip the meal. Otherwise eat cards from two adjacent slots. Choose which two if there are three. If there is only one, eat that one. Place them under Dining for +1★ per card. A stack uses one pick and every Chef scores. Discard any cards under Dining or Lawn Care when either moves or leaves the team, including when eaten. Investor’s Special Attack is Due Diligence. Guess one rival’s hand size at a time. Reveal their count immediately. On a hit, take one Des from their team into your hand before guessing again. Skip teams with fewer than two teammates. Due Diligence can take protected teammates.',
 'Skipper discards a rival teammate. For Bartender, choose a rival teammate first, then choose his replacement from your hand. The rival may block after seeing the gift. If unblocked, discard the target and put the gift in his spot. Gifts score normally but never activate a play power. A gifted Disney grants no extra play. Pickle challenges a rival to Rock, Paper, Scissors. Ties replay. The first to two wins chooses one Des from the loser’s team to steal into hand.',
 'When threatened by a sword Attack, play Security from hand into any empty spot to block immediately, even far from the target. A full team cannot block. Block Contractor before inspection, Pickle before the Rally, Skipper after targeting, and DJ or Bartender once both cards are revealed. The attacker keeps their card if blocked. A Rally has no second block. Only a new Security from hand can block an Attack.',
 'Security stays for 0 stars and protects adjacent teammates against Attacks, including the Rally prize. Security cards themselves remain legal targets. Protection moves with Security and ends when he leaves. A gifted or recovered Security protects adjacent cards too. Play Security like any Des, or keep him in hand to block. If you hold only Security cards, you may pass instead. During scoring-only gap filling, any card may fill a spot. Skip a power with no legal target.',
 'Empty deck? Shuffle the discard pile into a new deck once. Do this when you need to draw, even mid-power, or at the end of a turn if anyone still has gaps. If the deck runs out again or there are no discards, finish the turn with any draws available. If the deck is still empty, go clockwise filling gaps. Skip full teams. Play just one card into an empty spot. Scoring still applies, but skip stacking, play powers and regular draws. Only if a player needs a card to play, draw one, shuffling the discards into a new deck if needed. If both piles are empty, take a random card from the largest hand.'
 ],guide:cards
}
function shuffle(a,rand){
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export function create(rand=Math.random,first=0,playerCount=4,copies,rules=RULES){
 if(!Number.isInteger(playerCount)||playerCount<2||playerCount>6)throw new RangeError('Choose 2 to 6 players.')
 if(!Number.isInteger(first)||first<0||first>=playerCount)throw new RangeError('Choose a first player at this table.')
 const seats=Array.from({length:playerCount},(_,i)=>i)
 const deck=shuffle(scoringFor(rules).cards.flatMap(c=>Array(copies?copies[c.id]:c.count).fill(c.id)),rand)
 const hands=seats.map(()=>[])
 for(let round=0;round<3;round++){
  for(const offset of seats)hands[(first+offset)%playerCount].push(deck.pop())
 }
 return {peaceful:true,rules,tucked:seats.map(()=>Array.from({length:6},()=>[])),rand,first,seats,deck,hands,trash:[],tray:[],
  rows:seats.map(()=>Object.assign(Array(6).fill(null),{spots:[0,1,2,100,101,102]})),log:[],winners:[],round:1,turn:first,played:null,closing:false}
}
const sign=x=>(x>0?'+':'')+x+' ★'
const name=id=>id==null?'an empty spot':stackSize(id)>1?chefStack(stackSize(id)):getCard(id).name+(growth(id)?' (+'+growth(id)+'★)':'')
const total=(g,i)=>scoringFor(g.rules).score(g.rows[i])

// Enumerate distinct arrangements once. The original layout is always first.
function arrangements(row){
 const options=[]
 function visit(prefix,left){
  if(!left.length){
   const result=Object.assign(prefix,{spots:layout(row).slice()})
   options.push({row:result,pass:options.length===0})
   return
  }
  left.forEach((id,k)=>{
   if(left.indexOf(id)!==k)return
   visit([...prefix,id],left.filter((_,i)=>i!==k))
  })
 }
 visit([],row)
 return options
}
// Keep the exact ordering of the played choices, including each duplicate
// hand index. Replays and existing online tables depend on this order.
function swapChoices(team,rules){
 const options=[]
 for(let a=0;a<team.length;a++)for(let b=a+1;b<team.length;b++){
  const row=swapped(team,a,b,rules)
  options.push({a,b,row,label:'Swap '+name(team[a])+' and '+name(team[b])})
 }
 return options
}

function finalChoices(team,held,rules){
 // Stillness: keeping the team unchanged lets every Yoga hold the pose.
 const kept=clone(team)
 if(variants.yoga==='still')kept.forEach((id,s)=>{if(id===YOGA)kept[s]=stillId})
 const options=[{pass:true,row:kept,label:'Keep my team'}]
 options.push(...swapChoices(team,rules))
 // Score only. No play power can reopen a gap after everyone has filled.
 // Older saves allowed one stack as the final move.
 const stackable=old=>baseId(old)===13&&stackSize(old)<cards[13].count
 held.forEach((id,hand)=>(id!==5||rules>=2)&&team.forEach((old,slot)=>{
  const row=clone(team)
  if(id===13&&rules>=2&&stackable(old)){
   if(rules>=26)return
   row[slot]=pile(team,slot,13)
   options.push({hand,id,slot,prior:old,stack:true,row,label:'Add Chef Des to the stack'})
   return
  }
  row[slot]=id
  options.push({hand,id,slot,old,row,label:'Replace '+name(old)+' with '+name(id)})
 }))
 return options
}

// Only the viewer's finished position is scored for coaching. Equal scores
// are perfect regardless of which move was played. For a missed opportunity
// prefer keeping, then a swap, then a hand card when scores are tied.
export function reviewFinal(position,rules=RULES){
 if(!position)return null
 const {row,hand,actual}=position
 const {score}=scoringFor(rules)
 const seen=new Set()
 let best=-Infinity,move
 for(const option of finalChoices(row,hand,rules)){
  const key=option.row.join(',')
  if(seen.has(key))continue
  seen.add(key)
  const points=score(option.row)
  if(points>best){best=points;move=option}
 }
 return {perfect:actual===best,actual,best,move}
}

export function view(g,me){
 const {getCard:card,bonuses}=scoringFor(g.rules)
 const position=g.finalPositions?.[me]
 return {
  ...(position?{finalPosition:{row:position.row.slice(),hand:position.hand.slice(),actual:position.actual}}:{}),
  peaceful:!!g.peaceful,rules:g.rules|0,round:g.round,turnNumber:g.turnNumber,closing:g.closing,played:card(g.played),
  players:g.seats.map(i=>{
   const row=g.rows[i],extra=bonuses(row),points=extra.reduce((a,b)=>a+b,0)
   return {score:total(g,i)+' ★',detail:points?'+'+points+' position':'',
    cards:[],slots:Object.assign(row.map(card),{spots:layout(row)}),bonuses:extra}
  }),hand:g.hands[me].map(card),center:g.trash.slice(-3).reverse().map(card),
  caption:'Latest discards',status:g.deck.length+' in deck · '+g.trash.length+' discarded',
  note:'Adjacent cards share an edge. Count printed stars and position bonuses.'}
}
// The browser can preview a placement using only its own cards. The
// server rebuilds this same prompt before validating the submitted choice.
export function placePrompt(row,c,closing,extra,hand,rules=RULES,stackOnly=false){
 const canStack=!closing&&c===13&&row.some(stackSize)
 const hint=stackOnly?'Choose a Chef to stack on.':rules>=26&&c===13&&!closing?
  (canStack?'Stack for free or play in another spot.':'You can stack more Chefs for free after playing.') :canStack?'Choose a spot or add one Chef to a stack.':c===13&&!closing?'Play one Chef. Add another on a later turn.':row.every(id=>id==null)?'Choose any of the six spots.':
  row.includes(null)?'Choose an empty spot.':'Your team is full. Choose a teammate to replace.'
 return {type:'place',i:0,closing,...(stackOnly?{stackOnly}:{}),title:'Place '+name(c),hint,options:
  places(row,c,closing,rules).filter(o=>!stackOnly||stackSize(row[o.slot])).map(({slot,point,spare})=>({
   id:c,slot,point,...(spare!=null?{spare}:{}),label:spare!=null?'Keep '+name(row[spare])+' at '+slots[spare]:row[slot]==null?'Place '+name(c):canStack&&stackSize(row[slot])?'Add one Chef':'Replace '+name(row[slot])
  })),c,extra,hand}
}
// Project before rotating seats. Keep both transfer events for hand counts,
// but only the two involved seats may see the card or its acquisition ID.
export function eventFor(e,seat){
 if(e.giftFrom==null||seat===e.i||seat===e.giftFrom)return e
 return {i:e.i,msg:'received a card as a Christmas gift.',delta:e.delta,offer:true}
}
export function* play(g,labels=names){
 const {cards,score,getCard:card}=scoringFor(g.rules)
 const choice=id=>({id,card:card(id),label:name(id),desc:card(id).condition})
 // A solo game speaks to seat zero. Shared games supply table-local labels
 // so every viewer can read events from their own seat without global state.
 const local=labels===names?0:null
 const owner=i=>i===local?'your':labels[i]+'’s'
 const whom=i=>i===local?'you':labels[i]
 const {rows,hands,trash,deck,seats}=g
 // Tucked cards are out of circulation until Lawn Care moves or Dining leaves the team.
 function release(i,slot){
  trash.push(...g.tucked[i][slot].splice(0))
 }
 function log(i,msg,id,delta=0,extra={}){
  g.log.unshift({i,msg,card:card(id)??undefined,delta,...(delta>0&&id!=null?{obtained:baseId(id)}:{}),...extra})
 }
 // Recycle once, only when the next card is needed or play must continue.
 function refill(){
  if(g.closing||deck.length||g.refilled||!trash.length)return
  g.refilled=trash.length
  deck.push(...shuffle(trash.splice(0),g.rand))
 }
 function draw(i,count){
  let n=0
  while(n<count){
   refill()
   if(!deck.length)break
   hands[i].push(deck.pop())
   n++
  }
  log(i,n?'drew '+n+' card'+(n===1?'':'s')+'.':'could not draw. The deck is empty.',undefined,n)
 }
 function* ask(i,type,title,hint,options,extra={}){
  const idx=yield {i,type,title,hint,options,closing:g.closing,...extra}
  return options[idx]
 }
 function* block(i,j,c,slot=null,{gift,verb,request}={}){
  if(!cards[c].blockable||!hands[j].includes(5))return false
  const id=rows[j][slot],goal=c===1?'swap '+name(gift)+' with your '+name(id):c===7?'inspect your hand and take a card':c===8?'challenge you to a Rally':c===9?'ask for '+name(request):verb.toLowerCase()+' your '+name(id)+(c===11?' with '+name(gift):'')
  const options=blockSpots(rows[j],slot).map(k=>({block:'place',slot:k,label:'Block here',desc:'Play Security'}))
  if(!options.length)return false
  const desc=c===1?'Swap '+name(id)+' for '+name(gift)+'. No play powers fire.':c===7?'Show your hand and give up one card.':c===8?'Play the Rally. Winner steals from the loser.':c===9?'Give '+name(request)+' if you have it. Otherwise choose another card to give.':c===11?'Replace '+name(id)+' with '+name(gift)+'. No play power fires.':'Discard '+name(id)+'.'
  options.push({block:'pass',label:'Let it through',desc})
  const defense=yield* ask(j,'block',c===8?'Block the Rally?':slot==null?'Protect your hand?':'Defend '+name(id)+'?',c===1?labels[i]+' attacks with Remix.':labels[i]+(i===local?' want to ':' wants to ')+goal+'.',options,{c,j,slot,attacker:i,gift,request,...(c===1?{trade:true}:{})})
  if(defense.block==='pass'){
   log(j,'let the attack through.')
   return false
  }
  const k=defense.slot
  hands[j].splice(hands[j].indexOf(5),1)
  rows[j][k]=5
  log(j,'blocked '+name(c)+' by playing Security.',5,-1,{blocked:c,attacker:i,slot:k,old:null,targetSlot:slot})
  return true
 }
 // Rally checks the challenged team when choosing a rival. Its prize
 // still belongs to the winner, even if the challenger has only Pickle.
 // Only rule 12 marked a Diner as spent for the rest of the game.
 // A new play from hand can now trigger Gluten-Free Menu again.
 const leaving=id=>g.rules===12&&(consumed(id)||id===SPENT_DINER)?[SPENT_DINER]:unwrap(id)
 const eligible=j=>attackableTeam(rows[j],g.rules)
 function rivalTargets(i,rival,c){
  const targets=[]
  for(const j of seats)if(j!==i&&(rival==null||j===rival)&&(c===8||eligible(j)))rows[j].forEach((id,slot)=>{
   if(id!=null&&(!cards[c].blockable||!isProtected(rows[j],slot)))targets.push({id,slot,target:j,card:card(id),label:name(id),desc:labels[j]})
  })
  return targets
 }
 function* trade(i){
  const targets=rivalTargets(i,null,1)
  if(!targets.length||!hands[i].length)return
  const options=hands[i].map((id,hand)=>({...choice(id),hand}))
  const skip={pass:true,label:'Skip attack'}
  // Both choices are private until the second is confirmed. Cancelling
  // returns here without replaying Remix or changing any hand or team.
  let out,pick
  if(g.rules>=7){
   targets.push(skip)
   do{
    pick=yield* ask(i,'target','Remix · Attack','Choose 1 card to take.',targets,{c:1,trade:true,targetFirst:true})
    if(pick.pass)return
    out=yield* ask(i,'tradeOut','Take '+name(pick.id),'Choose 1 card to give.',options,{c:1,targetFirst:true,target:pick.target,slot:pick.slot})
   }while(!out)
  }else{
   options.push(skip)
   do{
    out=yield* ask(i,'tradeOut','Remix · Attack','Choose 1 card to give.',options,{c:1})
    if(out.pass)return
    pick=yield* ask(i,'target','Give '+name(out.id),'Choose 1 card to take.',targets,{c:1,gift:out.id,hand:out.hand,trade:true})
   }while(!pick)
  }
  const {id:gift,hand}=out
  const {target:j,slot,id}=pick
  if(yield* block(i,j,1,slot,{gift}))return
  release(j,slot)
  const taken=leaving(id)
  hands[i].splice(hand,1,...taken)
  rows[j][slot]=gift
  log(i,'put '+name(gift)+' on '+owner(j)+' team and took '+name(id)+' into '+owner(i)+' hand.',undefined,taken.length-1,{trade:true,target:j,slot,hand,gift,removed:id,obtained:baseId(id)})
 }
 function* raid(i,c,rival){
  const steal=c===8||c===12,replace=c===11,verb=steal?'Steal':replace?'Replace':'Remove'
  const targets=rivalTargets(i,rival,c)
  if(!targets.length){log(i,'had no rival Des to target.');return}
  if(replace&&!hands[i].length){log(i,'had no card left to give.');return}
  const hint=steal?'Take the target into your hand for a later play.':replace?'Choose a rival Des to discard. Then select its replacement.':'Send the target to the discard pile.'
  const {target:j,slot,id}=yield* ask(i,'target',verb+' a rival Des',hint,targets,replace?{c}:{c,j:rival})
  let gift,hand
  if(replace){
   const pick=yield* ask(i,'gift','On the House','Choose a card from your hand to replace '+name(id)+' on '+owner(j)+' team.',
    hands[i].map((id,hand)=>({...choice(id),hand,label:'Give '+name(id)})),{c,j,slot})
   gift=pick.id;hand=pick.hand
  }
  log(i,'targeted '+owner(j)+' '+name(id)+(replace?' with '+name(gift):'')+'.')
  if(c!==8&&cards[c].blockable&&(yield* block(i,j,c,slot,{gift,verb})))return
  rows[j][slot]=gift??null
  release(j,slot)
  const removed=leaving(id)
  if(steal)hands[i].push(...removed)
  else trash.push(...removed)
  if(replace){
   hands[i].splice(hand,1)
   log(i,'replaced '+owner(j)+' '+name(id)+' with '+name(gift)+'. '+name(id)+' goes to discard.'+(gift===5?' Security now guards adjacent teammates.':''),gift,-1,{gift,removed:id,target:j,slot,hand})
  }else{
   const destination=steal?' into '+owner(i)+' hand.':' to the discard pile.'
   log(i,(steal?'stole ':'removed ')+name(id)+' from '+owner(j)+' team'+destination,id,steal?removed.length:0,{target:j,slot})
  }
 }
 function* rally(i,j){
  const options=['Rock','Paper','Scissors'].map(label=>({label,throw:label}))
  const wins=[0,0]
  while(Math.max(...wins)<2){
   const throws=[]
   for(const actor of [i,j]){
    const opponent=actor===i?j:i,record=actor===i?wins.slice():wins.slice().reverse()
    const o=yield* ask(actor,'rps','Rally · '+record.join('–'),'Win two throws to steal a Des from the other team.',options,{j:opponent,c:8,wins:record})
    throws.push(options.indexOf(o))
   }
   const [a,b]=throws
   const victor=a===b?null:(a-b+3)%3===1?0:1
   if(victor!=null)wins[victor]++
   log(i,'threw '+options[a].label+' against '+owner(j)+' '+options[b].label+'. '+(victor==null?'Tie.':labels[[i,j][victor]]+' won the point.')+' '+(j===local?wins.slice().reverse():wins).join('–')+'.',undefined,0,{point:{opponent:j,throws,wins:wins.slice()}})
  }
  const winner=wins[0]===2?i:j
  const at=(g.round-1)*seats.length+(g.turn-g.first+seats.length)%seats.length
  log(winner,'won the Rally.',undefined,0,{rally:{at,pair:[i,j]}})
  yield* raid(winner,8,winner===i?j:i)
 }
 function* handPower(i,c){
  const options=seats.filter(j=>j!==i&&eligible(j)&&(c===8||hands[j].length)).map(target=>({target,label:labels[target]}))
  if(!options.length){log(i,c===9?'found no rival with a card to give.':'found no cards to inspect.');return}
  const {target:j}=yield* ask(i,'rival',cards[c].power,c===7?'Choose a hand to inspect.':c===8?'Challenge a rival to a Rally.':'Choose a rival. Ask for a specific Des from their hand.',options,{c})
  if(c!==9&&(yield* block(i,j,c)))return
  if(c===8){yield* rally(i,j);return}
  if(c===7){
   const {k}=yield* ask(i,'inspect',owner(j)+' hand','Take one card into your hand.',hands[j].map((id,k)=>({...choice(id),k})),{c,j})
   hands[i].push(hands[j].splice(k,1)[0])
   log(j,'lost a hand card to Home Inspection.',undefined,-1)
   log(i,'inspected '+owner(j)+' hand and took a card into '+owner(i)+' hand.',undefined,1)
   return
  }
  const {id}=yield* ask(i,'request','Gluten-free Menu','Name the Des you want. If they don’t have it, they choose a card to give you.',cards.map(x=>choice(x.id)),{c,j})
  if(yield* block(i,j,c,null,{request:id}))return
  const k=hands[j].indexOf(id)
  if(k<0){
   const options=hands[j].map((id,hand)=>({...choice(id),hand,label:'Give '+name(id)}))
   const offer=yield* ask(j,'offer','Gluten-free Menu','No '+name(id)+' in hand. Choose one card to give instead.',options,{c,j:i,request:id})
   hands[i].push(hands[j].splice(offer.hand,1)[0])
   log(j,'gave a card to '+whom(i)+'.',undefined,-1,{offer:true,hand:offer.hand})
   log(i,'asked for '+name(id)+' and received '+name(offer.id)+' from '+whom(j)+'.',offer.id,1,{offer:true})
   return
  }
  hands[i].push(hands[j].splice(k,1)[0])
  log(j,'gave up one hand card.',undefined,-1)
  log(i,'asked for '+name(id)+' and took it from '+whom(j)+' into '+owner(i)+' hand.',id,1)
 }
 // Christmas Spirit: not an attack, so it can't be blocked and works from round 1.
 function* christmas(i){
  const options=seats.filter(j=>j!==i&&hands[j].length).map(target=>({target,label:labels[target]}))
  if(!options.length){log(i,'found no player with a card to give.');return}
  const {target:j}=yield* ask(i,'rival','Christmas Spirit','Choose a player. They pick a card from their hand to give you.',options,{c:SANTA})
  if(variants.santa==='blind'){
   const k=Math.floor(g.rand()*hands[j].length),id=hands[j][k]
   hands[i].push(hands[j].splice(k,1)[0])
   log(j,'gave a card to '+whom(i)+'.',undefined,-1)
   log(i,'drew a Christmas gift from '+owner(j)+' hand.',undefined,1)
   return
  }
  const gifts=hands[j].map((id,hand)=>({...choice(id),hand,label:'Give '+name(id)}))
  const offer=yield* ask(j,'offer','Christmas Spirit',labels[i]+(i===local?' get':' gets')+' a gift. Choose one card from your hand to give.',gifts,{c:SANTA,j:i})
  hands[i].push(hands[j].splice(offer.hand,1)[0])
  log(j,'gave a card to '+whom(i)+'.',undefined,-1,{offer:true,hand:offer.hand})
  log(i,'received '+name(offer.id)+' from '+whom(j)+' as a Christmas gift.',offer.id,1,{offer:true,giftFrom:j})
 }
 // These are optional actions on a normal play, never a separate prompt.
 function optionalActions(i){
  const options=mowing(i)
  // One directed choice per pair. A merge never splits a stack or spends a hand card.
  if(g.rules>=28&&!g.closing&&hands[i].length){
   const team=rows[i]
   team.forEach((src,mergeFrom)=>{
    if(!stackSize(src))return
    team.forEach((dst,mergeTo)=>{
     if(mergeFrom===mergeTo||!stackSize(dst))return
     const row=clone(team)
     row[mergeFrom]=null
     row[mergeTo]=pancakeId(stackSize(src)+stackSize(dst))
     options.push({mergeFrom,mergeTo,row,label:'Stack Chef '+slots[mergeFrom]+' onto '+slots[mergeTo]})
    })
   })
  }
  if(g.rules===12&&!g.closing)rows[i].forEach((id,s)=>{
   const option=buffet(rows[i],s,undefined,g.rules)
   if(option)options.push(option)
  })
  return options
 }
 function takeAction(i,pick){
  if(pick.mergeFrom!=null){
   const {row,mergeTo:slot}=pick
   rows[i]=row
   stacked=true
   log(i,'combined Chefs into a stack of '+stackSize(row[slot])+'.',undefined,0,{slot,placed:row[slot]})
   return
  }
  if(pick.mow!=null)return mow(i,pick)
  ate=true
  consume(i,pick)
 }
 function consume(i,{eat,food,meal,mealBonus,row}){
  const stack=g.tucked[i][eat]
  for(const s of food){
   const id=rows[i][s]
   if(growth(id)||g.rules>=14&&consumed(id))release(i,s)
   stack.push(...leaving(id),...g.tucked[i][s].splice(0))
  }
  rows[i]=row
  const menu=g.rules===12?' at the Buffet':''
  log(i,'consumed '+meal+' card'+(meal===1?'':'s')+menu+' (+'+mealBonus+'★).',undefined,0,{eat,meal,...(g.rules>=14?{food,mealBonus}:{})})
 }
 let ate=false,mowed=false,stacked=false
 function mowing(i){
  if(g.rules<4||g.closing||mowed)return []
  const row=rows[i],choices=[]
  row.forEach((id,mow)=>{
   // Rules 5–14 allowed unlimited tucks. Keep their original move indices.
   if(baseId(id)!==LAWN||((g.rules===4||g.rules>=15)&&growth(id)>=LAWN_CAP))return
   hands[i].forEach((id,reserve)=>choices.push({mow,reserve,id,label:name(id)}))
   if(g.rules>=6)return
   row.forEach((src,from)=>{
    if(src==null||from===mow)return
    const left=stackSize(src)>1?pancakeId(stackSize(src)-1):null
    const where=['top left','top middle','top right','bottom left','bottom middle','bottom right'][from]
    choices.push({mow,from,left,id:baseId(src),label:(left==null?name(src):'1 Chef')+' · '+where})
   })
  })
  return choices
 }
 function mow(i,{mow:slot,reserve,from,left,id}){
  mowed=true
  if(from==null)hands[i].splice(reserve,1)
  else{
   release(i,from)
   rows[i][from]=left
  }
  const count=g.tucked[i][slot].push(id)
  rows[i][slot]=lawnId(count)
  log(i,'tucked a card face down under Lawn Care ('+count+' tucked).',undefined,from==null?-1:0,{hand:reserve,mowed:slot,from})
 }
 // Replay deals started before the tuck rule with their original choices.
 function* legacyMow(i){
  const lawns=rows[i].flatMap((id,slot)=>baseId(id)===LAWN?[slot]:[])
  if(!lawns.length)return
  const growable=lawns.filter(s=>growth(rows[i][s])<variants.lawnMax)
  let mowed=false
  if(hands[i].length&&growable.length){
   const options=[]
   hands[i].forEach((id,hand)=>growable.forEach(slot=>options.push({...choice(id),hand,slot,label:'Discard '+name(id)+' to mow'})))
   options.push({pass:true,label:'Skip mowing'})
   const pick=yield* ask(i,'mow','Curb Appeal','Discard a card to grow Lawn Care +'+variants.lawnStep+'★, or skip and he wilts 1★.',options,{c:LAWN})
   if(!pick.pass){
    const {hand,slot,id}=pick
    hands[i].splice(hand,1)
    trash.push(id)
    rows[i][slot]=lawnId(Math.min(variants.lawnMax,growth(rows[i][slot])+variants.lawnStep))
    log(i,'discarded '+name(id)+' to mow. Lawn Care grows to +'+growth(rows[i][slot])+'★.',id,-1,{hand,mowed:slot})
    mowed=true
   }
  }
  if(mowed||!variants.lawnWilt||lawns.every(s=>!growth(rows[i][s])))return
  for(const s of lawns)if(growth(rows[i][s]))rows[i][s]=lawnId(growth(rows[i][s])-1)
  log(i,'skipped the mowing. Lawn Care wilts 1★.')
 }
 function* audit(i){
  // In a shared room count clockwise from the auditor's seat. Solo games
  // preserve their original option order for saved games and bot replays.
  const order=local===null?seats.slice(i+1).concat(seats.slice(0,i)):seats.filter(j=>j!==i)
  const rivals=order.filter(eligible)
  const guess=[]
  const maximum=g.handLimit??cards.reduce((n,c)=>n+c.count,0)
  const options=Array.from({length:maximum+1},(_,n)=>({n,label:String(n)}))
  for(const [index,target] of rivals.entries()){
   const {n}=yield* ask(i,'guess',cards[12].power+' · '+labels[target],'How many cards are in '+owner(target)+' hand?',options,{c:12,target,...(g.rules>=9?{guessNumber:index+1,guessCount:rivals.length}:{})})
   if(g.rules>=8)yield* resolveGuesses(i,[target],[n])
   else guess.push(n)
  }
  // Older saves record every guess before the first target choice.
  if(g.rules<8)yield* resolveGuesses(i,rivals,guess)
 }
 function* resolveGuesses(i,rivals,guess){
  const actual=rivals.map(j=>hands[j].length)
  const correct=rivals.filter((j,k)=>guess[k]===actual[k])
  const targets=correct.filter(j=>rows[j].some(id=>id!=null))
  const report=rivals.map((j,k)=>labels[j]+' '+guess[k]+' vs '+actual[k]).join(', ')
  log(i,'guessed '+correct.length+' of '+rivals.length+' hand sizes correctly. Guesses vs actuals — '+report+'.',undefined,0,{audit:{rivals,guess,actual},eligible:targets.length})
  for(const j of targets)yield* raid(i,12,j)
 }
 function swapTeammates(i,{a,b,row},optimize=false){
  const team=rows[i],t=g.tucked[i]
  for(const s of [a,b])if(moved(team[s],g.rules)!==team[s])release(i,s)
  ;[t[a],t[b]]=[t[b],t[a]]
  rows[i]=clone(row)
  log(i,'swapped '+name(team[a])+' and '+name(team[b])+'.',undefined,0,{swap:[a,b],...(optimize?{optimize:true}:{})})
 }
 function stackChef(i,hand,slot){
  const placed=pile(rows[i],slot,13)
  hands[i].splice(hand,1)
  rows[i][slot]=placed
  g.played=null
  stacked=true
  log(i,'played Chef Des (stack of '+stackSize(placed)+').',13,-1,{hand,slot,placed,count:1})
 }
 function* playOne(i,extra=false,skippedDraw=false){
  const h=hands[i]
  const optimize=g.rules>=22&&!extra&&!g.closing&&!rows[i].includes(null)
  if(!h.length&&(!optimize||g.rules>=26))return
  // Security plays like any Des. A hand of only Security cards may still pass
  // and keep them for blocking.
  const open=g.rules>=2
  const row=rows[i],options=h.flatMap((id,hand)=>id===5&&!g.closing&&!open?[]:[{...choice(id),hand,label:'Place '+name(id)}])
  const guardsOnly=!g.closing&&h.every(id=>id===5)
  const canPass=!extra&&!g.closing&&(guardsOnly||!row.includes(null))
  if(extra)options.push({pass:true,label:'Skip extra play'})
  if(canPass)options.push({pass:true,label:'Pass'})
  if(optimize)options.push(...swapChoices(row,g.rules))
  options.push(...optionalActions(i))
  let c,hand,chosen
  // A -1 response cancels the preview without changing the hand.
  do{
   g.played=null
   const title=optimize?'Optimize your team':g.closing?'Fill one empty spot':extra?'FastPass · Extra play':!row.includes(null)&&canPass?'Team full':guardsOnly?'Only Security cards':'Add a Des to your team'
   const prompt=optimize?'Swap two or play from hand.':g.closing?'Only scoring applies. Skip play powers and stacking.':
    extra?'Play a Des and use his power, then draw 1. Or skip both.':
    guardsOnly&&!open?'Security can only block an attack. Pass this turn.':
    guardsOnly&&row.includes(null)?'Play Security now, or pass and keep him to block an attack.':
    skippedDraw&&canPass?'You already had 2+ cards, so you skipped the draw. Replace a teammate or pass.':
    canPass?'You drew 1 card. Replace a teammate or pass.':''
   const pick=yield* ask(i,'play',title,prompt,options,{extra,skippedDraw,mowed,...(stacked?{stacked}:{}),...(optimize?{optimize}:{}),...(ate?{ate}:{})})
   if(pick.a!=null)return swapTeammates(i,pick,true)
   if(pick.mow!=null||pick.eat!=null||pick.mergeFrom!=null){
    takeAction(i,pick)
    return yield* playOne(i,extra,skippedDraw)
   }
   if(pick.pass){log(i,extra?'skipped the extra play.':'passed and kept the team intact.');return}
   c=pick.id;hand=pick.hand;g.played=c
   const cursor=placePrompt(row,c,g.closing,extra,hand,g.rules)
   const index=yield {...cursor,i}
   chosen=cursor.options[index]
  }while(!chosen)
  const {slot,point}=chosen
  const adding=c===13&&stackSize(row[slot])>0
  if(adding&&g.rules>=26){
   stackChef(i,hand,slot)
   return yield* playOne(i,extra,skippedDraw)
  }
  const old=adding?null:row[slot],before=score(row)
  const id=pile(row,slot,c)
  if(old!=null){release(i,slot);trash.push(...leaving(old))}
  h.splice(hand,1)
  const placed=rows[i]=put(row,slot,id,point)
  g.played=null
  const action=adding?'Chef Des (stack of '+stackSize(id)+')':name(c)
  // Resolve from this exact slot after replacement, before any FastPass
  // draw or end-of-turn check. Moving or recovering a card skips this path.
  const menu=c===DINER&&g.rules>=13&&!g.closing?buffet(placed,slot,chosen.spare,g.rules):null
  log(i,'played '+action+(old!=null?', replacing '+name(old):'')+' ('+sign(score(menu?.row??placed)-before)+').',c,-1,{old,slot,hand,count:1,placed:id})
  if(menu)consume(i,menu)
  else if(!g.closing)yield* resolve(i,c,old==null&&!placed.includes(null))
  if(extra)draw(i,1)
 }
 function* resolve(i,c,filledTeam){
  const opening=g.peaceful&&g.round<=PEACE_ROUNDS
  if(opening&&c!==1&&card(c).attack){log(i,'played '+name(c)+' for the stars only. No attack from this play.');return}
  if(c===0){
   if(!trash.length){log(i,'found the discard pile empty.');return}
   const pool=[...new Set(trash.slice().reverse())]
   const {id}=yield* ask(i,'recover','Resuscitate','Choose a discard for your hand or team.',pool.map(choice),{c})
   const destinations=[{id,hand:true,label:'Keep in hand'}]
   const row=rows[i]
   for(const slot of recoverySlots(row,g.rules)){
    destinations.push({id,slot,label:row[slot]==null?'Add to team':'Replace '+name(row[slot])})
   }
   const hint=destinations.length===1?'Team full. Keep this card in your hand.':
    row.includes(null)?'Choose an empty spot or keep in hand. No play power fires.':'Replace a teammate or keep in hand.'
   const {slot}=yield* ask(i,'recoverTo','Recover '+name(id),hint,destinations,{c,id})
   trash.splice(trash.lastIndexOf(id),1)
   if(slot==null){
    hands[i].push(id)
    log(i,'recovered '+name(id)+' into '+owner(i)+' hand.',id,1)
   }else{
    const old=row[slot]
    if(old!=null){release(i,slot);trash.push(...leaving(old))}
    row[slot]=id
    log(i,'recovered '+name(id)+' onto '+owner(i)+' team'+(old==null?'':', replacing '+name(old))+'. No play power fires.',id,0,{recovered:true,placed:id,slot,old})
   }
  }
  if(c===1){
   const placed=rows[i]
   const canTrade=!opening&&hands[i].length>0&&rivalTargets(i,null,1).length>0
   const remix=yield* ask(i,'remix','Rearrange your team','Move your teammates as often as you like.',arrangements(placed),{c,canTrade})
   if(g.rules>=14){
    placed.forEach((id,s)=>{if(id!==remix.row[s])release(i,s)})
    rows[i]=disturbed(remix.row,placed,g.rules)
   }else if(g.rules>=6){
    // Preserve meals through Remix in deals with the older Dining rules.
    const meals=new Map()
    placed.forEach((id,s)=>{
     if(consumed(id)&&id!==remix.row[s]){
      if(!meals.has(id))meals.set(id,[])
      meals.get(id).push(g.tucked[i][s])
      g.tucked[i][s]=[]
     }else if(id!==remix.row[s])release(i,s)
    })
    remix.row.forEach((id,s)=>{if(consumed(id)&&id!==placed[s])g.tucked[i][s]=meals.get(id).shift()})
    rows[i]=disturbed(remix.row,placed,g.rules)
   }else{
    // Identical stacks move in their original left-to-right order.
    const used=new Set()
    g.tucked[i]=remix.row.map(id=>{
     const slot=placed.findIndex((old,k)=>old===id&&!used.has(k))
     used.add(slot)
     return g.tucked[i][slot]
    })
    rows[i]=clone(remix.row)
   }
   log(i,remix.pass?'kept the team.':'rearranged the team ('+sign(score(rows[i])-score(placed))+').')
   if(!opening)yield* trade(i)
  }
  if(c===2)draw(i,2)
  if(c!==1&&card(c).attack&&!seats.some(j=>j!==i&&eligible(j)))return
  if(c===7||c===8||(c===DINER&&g.rules<12))yield* handPower(i,c)
  if(c===10||c===11)yield* raid(i,c)
  if(c===12)yield* audit(i)
  if(c===SANTA)yield* christmas(i)
  if(c===3){
   // Only saved rules 24 games used a swap instead of a hand play.
   if(g.rules===24&&filledTeam){
    // Still part of Disney's turn, even if this completes the last team.
    const options=[{pass:true,label:'Keep'},...swapChoices(rows[i],g.rules)]
    const pick=yield* ask(i,'play','FastPass','Swap two teammates or keep. Then draw 1.',options,{extra:true,optimize:true})
    if(!pick.pass)swapTeammates(i,pick,true)
    draw(i,1)
   }else if(g.rules>=19&&!hands[i].length)draw(i,1)
   else yield* playOne(i,true)
  }
 }
 // Finish the active turn when the draw pile runs out. Each subsequent
 // play fills one spot and cannot remove any.
 for(let turn=0;;turn++){
  const i=(g.first+turn)%seats.length
  if(g.closing){
   if(!rows[i].includes(null))continue
   if(!hands[i].length&&!deck.length)deck.push(...shuffle(trash.splice(0),g.rand))
   if(!hands[i].length&&!deck.length){
    // All remaining cards may now be tucked. Preserve those stacks and
    // finish with empty spots instead of drawing from an empty hand.
    const donor=seats.reduce((a,b)=>hands[b].length>hands[a].length?b:a)
    if(!hands[donor].length){
     log(i,'no cards remain to fill the gaps. Move to Final Optimization.')
     break
    }
    const k=Math.floor(g.rand()*hands[donor].length)
    hands[i].push(hands[donor].splice(k,1)[0])
    log(donor,'gave up a random card from the largest hand.',undefined,-1)
    log(i,'received a card to fill an empty spot.',undefined,1)
   }
  }
  g.turn=i
  g.turnNumber=(g.turnNumber??0)+1
  g.round=1+Math.floor(turn/seats.length)
  // Up through v21 a full team with two cards skipped the draw.
  let skippedDraw=false
  if(!hands[i].length||(!g.closing&&(g.rules>=22||rows[i].includes(null)||hands[i].length<2))){
   // Restore a choice after a depleted turn. Never refill mid-turn or during gap filling.
   const drawTwo=g.rules>=27&&!g.closing&&!hands[i].length
   draw(i,drawTwo?2:1)
  }else skippedDraw=!g.closing
  if(!g.closing&&g.rules<4)yield* legacyMow(i)
  ate=mowed=stacked=false
  yield* playOne(i,false,skippedDraw)
  while(true){
   const choices=optionalActions(i)
   if(g.rules>=26&&!g.closing&&rows[i].some(stackSize)){
    hands[i].forEach((id,hand)=>{
     if(id===13)choices.push({id,card:card(id),hand,label:'Stack Chef Des'})
    })
   }
   if(!choices.length)break
   const choice=yield* ask(i,'endTurn','Finish your turn','Use an available card action or end your turn.',[{pass:true,label:'End turn'},...choices])
   if(choice.pass)break
   if(choice.hand!=null){
    g.played=13
    const cursor=placePrompt(rows[i],13,false,false,choice.hand,g.rules,true)
    const pick=cursor.options[yield {...cursor,i}]
    g.played=null
    if(pick)stackChef(i,choice.hand,pick.slot)
    continue
   }
   takeAction(i,choice)
  }
  if(rows.every(team=>!team.includes(null)))break
  // The optional limit applies after every effect, including an off-turn Rally win.
  if(!g.closing&&g.handLimit===6)for(const offset of seats){
   const j=(i+offset)%seats.length,h=hands[j]
   while(h.length>g.handLimit){
    const n=h.length-g.handLimit
    const {id,hand}=yield* ask(j,'trim','Discard '+n+' card'+(n===1?'':'s'),
     'Choose a card to discard. Keep 6.',h.map((id,hand)=>({id,card:card(id),hand,label:name(id)})))
    h.splice(hand,1)
    trash.push(id)
    log(j,'discarded '+name(id)+'.',id,-1,{hand})
   }
  }
  refill()
  if(!g.closing&&!deck.length){
   g.closing=true
   log(i,'finished the last regular turn. Fill empty spots clockwise using scoring only.')
  }
 }
 // Everyone gets one final adjustment, including after deck exhaustion.
 const last=g.turn,positions=[]
 for(const offset of seats){
  const i=g.turn=(last+1+offset)%seats.length
  const team=rows[i],options=finalChoices(team,hands[i],g.rules)
  positions[i]={row:team.slice(),hand:hands[i].slice()}
  const pick=yield* ask(i,'finalSwap','Final Optimization',g.rules>=26?'Swap two teammates, replace one from hand or keep your team.':'Swap two teammates, replace one from hand, stack a Chef or keep your team.',options,{finalIndex:offset})
  if(pick.pass){
   const poses=pick.row.filter(id=>id===stillId).length
   rows[i]=clone(pick.row)
   log(i,'kept the team in place.'+(poses?' Yoga holds the pose.':''))
  }
  else if(pick.stack){
   const {prior,slot,hand,id}=pick
   hands[i].splice(hand,1)
   rows[i]=clone(pick.row)
   log(i,'played Chef Des (stack of '+stackSize(pick.row[slot])+'). Scoring only.',id,-1,{prior,slot,hand,placed:pick.row[slot],final:true,stacked:true})
  }
  else if(pick.hand!=null){
   const {old,slot,hand,id}=pick
   hands[i].splice(hand,1)
   release(i,slot)
   trash.push(...leaving(old))
   rows[i]=clone(pick.row)
   log(i,'replaced '+name(old)+' with '+name(id)+'. '+name(old)+' went to discard. Scoring only.',id,-1,{old,slot,hand,placed:id,final:true})
  }
  else swapTeammates(i,pick)
 }
 const scores=seats.map(i=>total(g,i))
 // Keep this private data out of logs and shared history. Replaying the
 // original decision stream reconstructs it without changing saved games.
 g.finalPositions=positions.map((position,i)=>({...position,actual:scores[i]}))
 g.winners=seats.filter(i=>scores[i]===Math.max(...scores))
}
