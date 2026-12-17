import {cards,score,localScore,bonuses,seats,names,slots,edges,neighbors,blockSpots,doubles,builds,doubled,plus,tally,layout,clone,positions,legalSpots,put,around,vertical} from './lineup-cards.mjs?v=19'
import {bot,speech} from './lineup-ai.mjs?v=19'
export {cards,score,localScore,bonuses,seats,names,slots,edges,neighbors,blockSpots,doubles,builds,doubled,plus,tally,layout,clone,positions,legalSpots,put,around,vertical,bot,speech}

export const meta={
 title:'Des Dream Team',inspiration:'Family card game',
 goal:'When every team has six, the highest score wins.',
 rules:[
 'Use the 80-card deck with six copies each of DJ, Ref, Bartender and Hiker, four each of Costco and Pancake, three copies of Spreadsheet and five of each remaining Des. Make three starter piles. The first has Costco, Defender and Doctor. The second has Ref, Jockey and Pancake. The third has Cruise and Hiker. Shuffle each pile and deal everyone one from each. Shuffle all remaining cards together for the shared deck.',
 'Choose a starting player and take turns clockwise. If your hand is empty, draw one. Play one Des, resolve his power, then draw one card. Keep all extras.',
 'Your team has two rows of three. Fill an empty spot whenever you can, even on an extra play. With six Deses, replace a teammate or pass. To replace, discard the outgoing Des first. To pass, keep your team, draw one and end your turn. Bartender can replace a rival teammate even if that team has empty spots.',
 'A play power fires once when you play a Des from your hand onto your own team, including a FastPass play. Moving or receiving a Des never fires his play power. After the last effect, block and end draw, check the teams. If all four are full, the game ends immediately. Highest score wins. Tied leaders share the win.',
 'Score each Des separately, in any order. Always read printed stars, never a teammate’s total. Ref’s Official Ruling doubles adjacent Jockey, Pickleball and Curling. Cruise doubles the teammate directly above or below. Apply one double at most, even with several doublers.',
 'Start with printed stars and add every matching neighbor bonus. Adjacent means sharing an edge. Diagonals never count. Jockey gets 1 star per neighbor. Pancake gets 2 per neighbor with 0 or 1 printed star. Hiker gets 2 per neighbor with 3 printed stars. These bonuses stack. Double this subtotal last if Ref or Cruise applies. Recount when the team changes.',
 'Doctor takes any discard, or draws one if there are none. Costco draws three extra cards. Disney lets you play one more Des immediately, including his power. An extra Disney cannot grant another play. When you play DJ, start a 30-second timer. Swap any two spots as often as you like, including empty spots. Keep your layout when time runs out or finish early.',
 'Home Inspector privately sees one rival’s hand and takes a card. Dinner asks one rival for a specific Des by name. They give you one copy if they have it. Spreadsheet guesses each rival’s hand size, then reveals all three counts. Get all three right to steal any one rival teammate into your hand.',
 'Curling discards a rival teammate. Bartender replaces a rival teammate with a card from your hand. Discard the displaced Des. Gifts score normally but never activate a play power. A gifted Disney grants no extra play. Pickleball challenges a rival to Rock, Paper, Scissors. Ties replay. The first to two wins chooses one Des from the loser’s team to steal into hand.',
 'To block Curling, Bartender, Rally or Audit, play a Defender from hand into an empty spot sharing an edge with the target. If none is adjacent, you can only block with a full team. In that case discard an adjacent teammate and put Defender there. Never replace the target. Defender stays for 0 printed stars. You get no draw or extra play. Defenders already on a team cannot block. Blocked gifts stay in hand. Hand effects cannot be blocked. If a power has no legal target, skip it.',
 'If the deck runs out, finish that turn and draw as many as you can. Then go clockwise filling empty spots. Skip full teams. Scoring still applies, but skip play powers and end draws. Only if a player needs a card to play, draw one, shuffling the discards into a new deck if needed. If both piles are empty, take a random card from the largest hand.'
 ],guide:cards
}
function shuffle(a,rand){
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export function create(rand=Math.random,first=0){
 const deck=shuffle(cards.flatMap(c=>Array(c.count).fill(c.id)),rand)
 const starters=[[2,5,0],[4,6,13],[14,15]]
 const hands=seats.map(()=>starters.map(ids=>deck.splice(deck.findIndex(id=>ids.includes(id)),1)[0]))
 shuffle(deck,rand)
 return {rand,first,deck,hands,trash:[],tray:[],
  rows:seats.map(()=>Object.assign(Array(6).fill(null),{spots:[0,1,2,100,101,102]})),log:[],winners:[],round:1,turn:first,played:null,closing:false}
}
const sign=x=>(x>0?'+':'')+x+' ★'
const card=id=>cards[id]??null
const name=id=>cards[id].name
const owner=i=>i===0?'your':names[i]+'’s'
const whom=i=>i===0?'you':names[i]
function direction(row,from,to){
 const points=layout(row)
 return ({'-1':'left',1:'right','-100':'above',100:'below'})[points[to]-points[from]]
}
const choice=id=>({id,card:card(id),label:name(id),desc:cards[id].condition})
const total=(g,i)=>score(g.rows[i])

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
export function view(g,me){
 return {round:g.round,closing:g.closing,played:card(g.played),
  players:seats.map(i=>{
   const row=g.rows[i],extra=bonuses(row),points=extra.reduce((a,b)=>a+b,0)
   return {score:total(g,i)+' ★',detail:points?'+'+points+' position':'',
    cards:[],slots:Object.assign(row.map(card),{spots:layout(row)}),bonuses:extra}
  }),hand:g.hands[me].map(card),center:g.trash.slice(-3).reverse().map(card),
  caption:'Latest discards',status:g.deck.length+' in deck · '+g.trash.length+' discarded',
  note:'Neighbors share an edge. Count printed stars and position bonuses.'}
}
export function* play(g){
 const {rows,hands,trash,deck}=g
 function log(i,msg,id,delta=0,extra={}){
  g.log.unshift({i,msg,card:cards[id],delta,...(delta>0&&id!=null?{obtained:id}:{}),...extra})
 }
 function draw(i,count){
  let n=0
  while(n<count){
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
 function* raid(i,c,rival){
  const steal=c===8||c===12,replace=c===11,verb=steal?'Steal':replace?'Replace':'Remove'
  const targets=[]
  for(const j of seats)if(j!==i&&(rival==null||j===rival))rows[j].forEach((id,slot)=>{
   if(id!=null)targets.push({id,slot,target:j,card:cards[id],label:name(id),desc:names[j]})
  })
  if(!targets.length){log(i,'had no rival Des to target.');return}
  let gift,hand
  if(replace){
   if(!hands[i].length){log(i,'had no card left to give.');return}
   const pick=yield* ask(i,'gift','On the House','Choose a card for a rival’s team. The gift only scores.',
    hands[i].map((id,hand)=>({...choice(id),hand,label:'Give '+name(id)})),{c})
   gift=pick.id;hand=pick.hand
  }
  const hint=steal?'Take the target into your hand for a later play.':replace?'Replace the target with '+name(gift)+'. No play power fires.':'Send the target to the discard pile.'
  const {target:j,slot,id}=yield* ask(i,'target',verb+' a rival Des',hint,targets,{c,gift})
  log(i,'targeted '+owner(j)+' '+name(id)+(replace?' with '+name(gift):'')+'.')
  const available=hands[j].includes(5)?blockSpots(rows[j],slot):[]
  const options=available.map(k=>{
   const old=rows[j][k]
   return {block:'place',slot:k,label:'Block · '+direction(rows[j],slot,k),
    desc:old==null?'Play Defender':'Replace '+name(old)+' with Defender'}
  })
  if(options.length){
   options.push({block:'pass',label:'Let it through',desc:replace?'Replace '+name(id)+' with '+name(gift)+'. No play power fires.':steal?name(id)+' goes to '+owner(i)+' hand.':'Discard '+name(id)+'.'})
   const defense=yield* ask(j,'block','Defend '+name(id)+'?',names[i]+' wants to '+verb.toLowerCase()+' '+name(id)+(replace?' with '+name(gift):'')+'.',options,{c,j,slot,attacker:i,gift})
   if(defense.block==='place'){
    const k=defense.slot,old=rows[j][k]
    hands[j].splice(hands[j].indexOf(5),1)
    if(old!=null)trash.push(old)
    rows[j][k]=5
    log(j,'blocked '+name(c)+' by playing Defender beside '+name(id)+(old==null?'':', replacing '+name(old))+'.',
     5,-1,{blocked:c,slot:k,old,targetSlot:slot})
    return
   }
   log(j,'let the attack through.')
  }
  rows[j][slot]=gift??null
  if(steal)hands[i].push(id)
  else trash.push(id)
  if(replace){
   hands[i].splice(hand,1)
   log(i,'replaced '+owner(j)+' '+name(id)+' with '+name(gift)+'. '+name(id)+' is discarded. The gift only scores.',gift,-1,{gift,removed:id,target:j,slot,hand})
  }else{
   const destination=steal?' into '+owner(i)+' hand.':' to the discard pile.'
   log(i,(steal?'stole ':'removed ')+name(id)+' from '+owner(j)+' team'+destination,id,steal?1:0,{target:j,slot})
  }
 }
 function* rally(i,j){
  const options=['Rock','Paper','Scissors'].map(label=>({label,throw:label}))
  const wins=[0,0]
  while(Math.max(...wins)<2){
   const throws=[]
   for(const actor of [i,j]){
    const opponent=actor===i?j:i,record=actor===i?wins.slice():wins.slice().reverse()
    const o=yield* ask(actor,'rps','Rally · '+record.join('–'),'Against '+names[opponent]+'. First to two wins.',options,{j:opponent,c:8,wins:record})
    throws.push(options.indexOf(o))
   }
   const [a,b]=throws
   const victor=a===b?null:(a-b+3)%3===1?0:1
   if(victor!=null)wins[victor]++
   log(i,'threw '+options[a].label+' against '+owner(j)+' '+options[b].label+'. '+(victor==null?'Tie.':names[[i,j][victor]]+' won the point.')+' '+wins.join('–')+'.')
  }
  const winner=wins[0]===2?i:j
  log(winner,'won the Rally.')
  yield* raid(winner,8,winner===i?j:i)
 }
 function* handPower(i,c){
  const options=seats.filter(j=>j!==i&&(c!==7||hands[j].length)).map(target=>({target,label:names[target]}))
  if(!options.length){log(i,'found no cards to inspect.');return}
  const {target:j}=yield* ask(i,'rival',cards[c].power,c===7?'Choose a hand to inspect.':c===8?'Challenge a rival to a Rally.':'Ask a rival for a Des by name.',options,{c})
  if(c===8){yield* rally(i,j);return}
  if(c===7){
   const {k}=yield* ask(i,'inspect',owner(j)+' hand','Take one card into your hand.',hands[j].map((id,k)=>({...choice(id),k})),{c,j})
   hands[i].push(hands[j].splice(k,1)[0])
   log(j,'lost a hand card to Inspection.',undefined,-1)
   log(i,'inspected '+owner(j)+' hand and took a card into '+owner(i)+' hand.',undefined,1)
   return
  }
  const {id}=yield* ask(i,'request','Gluten-free Menu','Which Des should '+names[j]+' give you?',cards.map(x=>choice(x.id)),{c,j})
  const k=hands[j].indexOf(id)
  if(k<0){log(i,'asked '+whom(j)+' for '+name(id)+' but came up empty.');return}
  hands[i].push(hands[j].splice(k,1)[0])
  log(j,'gave up one hand card.',undefined,-1)
  log(i,'asked for '+name(id)+' and took it from '+whom(j)+' into '+owner(i)+' hand.',id,1)
 }
 function* audit(i){
  const rivals=seats.filter(j=>j!==i),guess=[]
  const maximum=g.handLimit??cards.reduce((n,c)=>n+c.count,0)
  const options=Array.from({length:maximum+1},(_,n)=>({n,label:String(n)}))
  for(const target of rivals){
   const {n}=yield* ask(i,'guess','Audit · '+names[target],'How many cards are in '+owner(target)+' hand?',options,{c:12,target})
   guess.push(n)
  }
  const actual=rivals.map(j=>hands[j].length)
  const hit=actual.every((size,k)=>size===guess[k])
  const report=rivals.map((j,k)=>names[j]+' '+guess[k]+' vs '+actual[k]).join(', ')
  log(i,(hit?'guessed all three hand sizes correctly.':'missed the Audit.')+' Guesses vs actuals — '+report+'.',undefined,0,{audit:{rivals,guess,actual}})
  if(hit)yield* raid(i,12)
 }
 function* playOne(i,extra=false){
  const h=hands[i]
  if(!h.length)return
  const row=rows[i],options=h.map((id,hand)=>({...choice(id),hand,label:'Place '+name(id)}))
  const canPass=!extra&&!g.closing&&!row.includes(null)
  if(extra)options.push({pass:true,label:'Skip extra play'})
  if(canPass)options.push({pass:true,label:'Pass'})
  let c,hand,chosen
  // A -1 response cancels the preview without changing the hand.
  do{
   g.played=null
   const title=g.closing?'Fill one empty spot':extra?'FastPass · Extra play':canPass?'Team full':'Play one Des'
   const prompt=g.closing?'Only scoring applies. Skip play powers and the end draw.':extra?'Use one more power or skip this play.':canPass?'Replace a teammate or pass. Draw 1 either way.':'Choose a Des, then where to play him.'
   const pick=yield* ask(i,'play',title,prompt,options,{extra})
   if(pick.pass){log(i,extra?'skipped the extra play.':'passed and kept the team intact.');return}
   c=pick.id;hand=pick.hand;g.played=c
   const hint=row.every(id=>id==null)?'Choose any of the six spots.':
    row.includes(null)?'Choose an empty spot.':'Your team is full. Choose a teammate to replace.'
   chosen=yield* ask(i,'place','Place '+name(c),hint,
    legalSpots(row).map(({slot,point})=>({
     id:c,slot,point,label:row[slot]==null?'Place '+name(c):'Replace '+name(row[slot])
    })),{c,extra,hand})
  }while(!chosen)
  const {slot,point}=chosen
  const old=row[slot],before=score(row)
  if(old!=null)trash.push(old)
  h.splice(hand,1)
  const placed=rows[i]=put(row,slot,c,point)
  g.played=null
  log(i,'played '+name(c)+(old!=null?', replacing '+name(old):'')+' ('+sign(score(placed)-before)+').',c,-1,{old,slot,hand})
  if(!g.closing)yield* resolve(i,c,extra)
 }
 function* resolve(i,c,extra=false){
  if(c===0){
   if(!trash.length)draw(i,1)
   else{
    const pool=[...new Set(trash.slice().reverse())]
    const {id}=yield* ask(i,'recover','Resuscitate','Take one discard into hand.',pool.map(choice),{c})
    hands[i].push(trash.splice(trash.lastIndexOf(id),1)[0])
    log(i,'recovered '+name(id)+' into '+owner(i)+' hand.',id,1)
   }
  }
  if(c===1){
   const placed=rows[i]
   const remix=yield* ask(i,'remix','Remix','Swap any two spots. After 30 seconds, keep your current layout.',arrangements(placed),{c})
   rows[i]=clone(remix.row)
   log(i,remix.pass?'kept the lineup.':'rearranged the team ('+sign(score(rows[i])-score(placed))+').')
  }
  if(c===2)draw(i,3)
  if(c===7||c===8||c===9)yield* handPower(i,c)
  if(c===10||c===11)yield* raid(i,c)
  if(c===12)yield* audit(i)
  if(c===3&&!extra)yield* playOne(i,true)
 }
 // Finish the active turn when the draw pile runs out. Each subsequent
 // play fills one spot and cannot remove any.
 for(let turn=0;;turn++){
  const i=(g.first+turn)%seats.length
  if(g.closing){
   if(!rows[i].includes(null))continue
   if(!hands[i].length&&!deck.length)deck.push(...shuffle(trash.splice(0),g.rand))
   if(!hands[i].length&&!deck.length){
    // With both piles empty, at most 23 of 80 cards are on the table.
    const donor=seats.reduce((a,b)=>hands[b].length>hands[a].length?b:a)
    const k=Math.floor(g.rand()*hands[donor].length)
    hands[i].push(hands[donor].splice(k,1)[0])
    log(donor,'gave up a random card from the largest hand.',undefined,-1)
    log(i,'received a card to fill an empty spot.',undefined,1)
   }
  }
  g.turn=i
  g.round=1+Math.floor(turn/seats.length)
  if(!hands[i].length)draw(i,1)
  yield* playOne(i)
  if(!g.closing)draw(i,1)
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
  if(!g.closing&&!deck.length){
   g.closing=true
   log(i,'finished the last regular turn. Fill empty spots clockwise using scoring only.')
  }
 }
 const scores=seats.map(i=>total(g,i))
 g.winners=seats.filter(i=>scores[i]===Math.max(...scores))
}
