import {cards,score,bonuses,seats,names,slots,rounds,edges,neighbors,protectors,doubles,builds,doubled,plus,tally,layout,clone,positions,put,around,vertical} from './lineup-cards.mjs?v=15'
import {bot,speech} from './lineup-ai.mjs?v=15'
export {cards,score,bonuses,seats,names,slots,rounds,edges,neighbors,protectors,doubles,builds,doubled,plus,tally,layout,clone,positions,put,around,vertical,bot,speech}

export const meta={
 title:'Des Dream Team',inspiration:'Family card game',
 goal:'Most stars wins when all teams fill up or round 9 ends.',
 rules:[
 'Use five copies of each Des. Make three starter piles. The first has Costco, Defender and Doctor. The second has Ref, Jockey and Pancake. The third has Cruise and Hiker. Shuffle each pile and deal everyone one from each. Shuffle all remaining cards together for the shared deck.',
 'Play clockwise once per round. Pick a random starting seat each round after the first. Finish the round even if everyone fills their team. If all teams are full at round end, or round 9 ends, the most stars wins. Tied leaders share the win.',
 'If your hand is empty at the start of your turn, draw one. Play one Des and use his power. Draw one at the end of your turn. Keep all extra cards. Shuffle the discard pile when the deck runs out.',
 'Build your team in two rows of three. Place a Des in any empty spot or replace a teammate. Discard the old teammate before using the new power. When a teammate leaves, keep the others in place.',
 'Count printed stars, position bonuses and permanent Audit points. Neighbors share an edge, never a diagonal. Position bonuses update as teams change. Ref doubles adjacent Jockey, Pickleball and Curling. Cruise doubles the neighbor directly above or below. Each boost doubles printed stars only, once per recipient.',
 'Jockey earns 1 star per occupied neighbor. Pancake earns 2 per neighbor with 0 or 1 printed star. Hiker earns 2 per neighbor with more printed stars than Hiker.',
 'Doctor takes any discard, or draws one if there are none. Costco draws three extra cards. Disney lets you play one more Des immediately, including his power. An extra Disney cannot grant another play. DJ lets you swap any two spots as often as you like, including empty spots. Moving a Des never repeats his immediate power.',
 'Home Inspector privately sees one rival’s hand and takes a card. Dinner asks one rival for a specific Des by name. They give you one copy if they have it. Spreadsheet guesses each rival’s hand size, then reveals all three counts. Each correct guess earns 2 permanent stars.',
 'Curling discards a rival teammate. Officer takes one Des from a rival team into your hand without a Rally. Bartender replaces a rival teammate with a card from your hand. Discard the displaced Des. The recipient uses the gift’s power immediately, including any choices or further gifts. A gifted Disney grants one optional play. Resolving a gift gives no start or end draw. Pickleball challenges a rival to Rock, Paper, Scissors. Ties replay. The first to two wins chooses one Des from the loser’s team to steal into hand.',
 'You can block Curling, Officer, Bartender or a Rally theft by discarding one Defender from hand or from your team next to the target. A Defender cannot protect himself. Blocked gifts stay in hand. Hand effects cannot be blocked. If a power has no legal target, skip it.'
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
 return {rand,first,deck,hands,trash:[],tray:[],audit:seats.map(()=>0),
  rows:seats.map(()=>Object.assign(Array(6).fill(null),{spots:[0,1,2,100,101,102]})),log:[],winners:[],round:1,turn:first,played:null}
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
const total=(g,i)=>score(g.rows[i])+g.audit[i]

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
 return {round:g.round,played:card(g.played),
  players:seats.map(i=>{
   const row=g.rows[i],extra=bonuses(row),points=extra.reduce((a,b)=>a+b,0)
   return {score:total(g,i)+' ★',detail:[points?'+'+points+' position':'',g.audit[i]?'+'+g.audit[i]+' Audit':''].filter(Boolean).join(' · '),
    cards:[],slots:Object.assign(row.map(card),{spots:layout(row)}),bonuses:extra,audit:g.audit[i]}
  }),hand:g.hands[me].map(card),center:g.trash.slice(-3).reverse().map(card),
  caption:'Latest discards',status:g.deck.length+' in deck · '+g.trash.length+' discarded',
  note:'Neighbors share an edge. Printed stars, position bonuses and audit points all count.'}
}
export function* play(g){
 const {rows,hands,trash,deck}=g
 function log(i,msg,id,delta=0,extra={}){
  g.log.unshift({i,msg,card:cards[id],delta,...(delta>0&&id!=null?{obtained:id}:{}),...extra})
 }
 function draw(i,count){
  let n=0
  while(n<count){
   if(!deck.length)deck.push(...shuffle(trash.splice(0),g.rand))
   if(!deck.length)break
   hands[i].push(deck.pop())
   n++
  }
  log(i,n?'drew '+n+' card'+(n===1?'':'s')+'.':'could not draw. The deck is empty.',undefined,n)
 }
 // Nested gifts temporarily transfer decisions, never the active turn.
 let giftOrigin
 function* ask(i,type,title,hint,options,extra={}){
  const idx=yield {i,type,title,hint,options,...extra,...(giftOrigin==null?{}:{giftOrigin})}
  return options[idx]
 }
 function* raid(i,c,rival){
  const steal=c===8||c===16,replace=c===11,verb=c===16?'Detain':steal?'Steal':replace?'Replace':'Remove'
  const targets=[]
  for(const j of seats)if(j!==i&&(rival==null||j===rival))rows[j].forEach((id,slot)=>{
   if(id!=null)targets.push({id,slot,target:j,card:cards[id],label:name(id)})
  })
  if(!targets.length){log(i,'had no rival Des to target.');return}
  let gift,hand
  if(replace){
   if(!hands[i].length){log(i,'had no card left to give.');return}
   const pick=yield* ask(i,'gift','On the House','Choose a card for a rival’s team. They use its power immediately.',
    hands[i].map((id,hand)=>({...choice(id),hand,label:'Give '+name(id)})),{c})
   gift=pick.id;hand=pick.hand
  }
  for(const o of targets){
   const row=rows[o.target]
   o.desc=sign(score(put(row,o.slot,gift??null))-score(row))+' for '+names[o.target]
  }
  const hint=steal?'Take the target into your hand for a later play.':replace?'Discard the target. The rival plays '+name(gift)+' there and uses his power now.':'Send the target to the discard pile.'
  const {target:j,slot,id}=yield* ask(i,'target',verb+' a rival Des',hint,targets,{c,gift})
  log(i,'targeted '+owner(j)+' '+name(id)+(replace?' with '+name(gift):'')+'.')
  const options=[]
  if(hands[j].includes(5))options.push({block:'hand',label:'Block from hand',desc:'Discard one Defender.'})
  for(const k of protectors(rows[j],slot)){
   const side=direction(rows[j],slot,k)
   options.push({block:'board',slot:k,label:'Discard Defender · '+side,desc:sign(score(put(rows[j],k,null))-score(rows[j]))+' for your team'})
  }
  if(options.length){
   options.push({block:'pass',label:'Let it through',desc:replace?'Discard '+name(id)+' and use '+name(gift)+' now.':steal?name(id)+' goes to '+owner(i)+' hand.':'Discard '+name(id)+'.'})
   const defense=yield* ask(j,'block','Defend '+name(id)+'?',names[i]+' wants to '+verb.toLowerCase()+' '+name(id)+(replace?' with '+name(gift):'')+'.',options,{c,j,slot,attacker:i,gift})
   if(defense.block!=='pass'){
    const fromHand=defense.block==='hand'
    if(fromHand)hands[j].splice(hands[j].indexOf(5),1)
    else rows[j][defense.slot]=null
    trash.push(5)
    log(j,'discarded Defender from '+(fromHand?'hand':'the team')+' to block '+name(c)+'.',5,fromHand?-1:0,{blocked:c})
    return
   }
   log(j,'let the attack through.')
  }
  rows[j][slot]=gift??null
  if(steal)hands[i].push(id)
  else trash.push(id)
  if(replace){
   hands[i].splice(hand,1)
   log(i,'replaced '+owner(j)+' '+name(id)+' with '+name(gift)+'. '+name(id)+' is discarded. '+names[j]+' '+(j===0?'use':'uses')+' '+cards[gift].power+' now.',gift,-1,{gift,removed:id,target:j})
   const previous=giftOrigin
   giftOrigin=j
   try{yield* resolve(j,gift)}finally{giftOrigin=previous}
  }else{
   const destination=steal?' into '+owner(i)+' hand.':' to the discard pile.'
   log(i,(c===16?'detained ':steal?'stole ':'removed ')+name(id)+' from '+owner(j)+' team'+destination,id,steal?1:0,{target:j})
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
  const options=Array.from({length:81},(_,n)=>({n,label:String(n)}))
  for(const target of rivals){
   const {n}=yield* ask(i,'guess','Audit · '+names[target],'How many cards are in '+owner(target)+' hand?',options,{c:12,target})
   guess.push(n)
  }
  const actual=rivals.map(j=>hands[j].length)
  const gain=2*actual.filter((size,k)=>size===guess[k]).length
  g.audit[i]+=gain
  const report=rivals.map((j,k)=>names[j]+' '+guess[k]+' vs '+actual[k]).join(', ')
  log(i,'audited hands for +'+gain+' ★. Guesses vs actuals — '+report+'.',undefined,0,{audit:{rivals,guess,actual}})
 }
 function* playOne(i,extra=false){
  const h=hands[i]
  if(!h.length)return
  const row=rows[i],options=h.map((id,hand)=>({...choice(id),hand,label:'Place '+name(id)}))
  if(extra)options.push({pass:true,label:'Skip extra play'})
  let c,hand,chosen
  // A -1 response cancels the preview without changing the hand.
  do{
   g.played=null
   const pick=yield* ask(i,'play',extra?'FastPass · Extra play':'Play one Des',extra?'Use one more power or skip this play.':'Choose a Des, then where to play him.',options,{extra})
   if(pick.pass){log(i,'skipped the extra play.');return}
   c=pick.id;hand=pick.hand;g.played=c
   const current=score(row)
   const hint=row.every(id=>id==null)?'Choose any of the six spots.':
    row.includes(null)?'Choose any empty spot or replace a teammate.':'Your team is full. Choose a teammate to replace.'
   chosen=yield* ask(i,'place','Place '+name(c),hint,
    positions(row).map(({slot,point})=>{
     const after=score(put(row,slot,c,point))
     const action=row[slot]==null?'Place '+name(c):'Replace '+name(row[slot])
     return {id:c,slot,point,label:action+' · '+sign(after-current),
      desc:(after+g.audit[i])+' ★ total'}
    }),{c,extra})
  }while(!chosen)
  const {slot,point}=chosen
  const old=row[slot],before=score(row)
  if(old!=null)trash.push(old)
  h.splice(hand,1)
  const placed=rows[i]=put(row,slot,c,point)
  g.played=null
  log(i,'played '+name(c)+(old!=null?', replacing '+name(old):'')+' ('+sign(score(placed)-before)+').',c,-1,{old,slot})
  yield* resolve(i,c,extra)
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
   const remix=yield* ask(i,'remix','Remix','Swap any two spots, including empty ones. Repeat as needed, then confirm.',arrangements(placed),{c})
   rows[i]=clone(remix.row)
   log(i,remix.pass?'kept the lineup.':'rearranged the team ('+sign(score(rows[i])-score(placed))+').')
  }
  if(c===2)draw(i,3)
  if(c===7||c===8||c===9)yield* handPower(i,c)
  if(c===10||c===11||c===16)yield* raid(i,c)
  if(c===12)yield* audit(i)
  if(c===3&&!extra)yield* playOne(i,true)
 }
 game:for(let r=1,lead=g.first;r<=rounds;r++)for(let t=0;t<4;t++){
  if(r>1&&t===0)lead=Math.floor(g.rand()*4)
  const i=(lead+t)%4
  g.turn=i;g.round=r
  if(!hands[i].length)draw(i,1)
  yield* playOne(i)
  draw(i,1)
  if(t===3&&rows.every(team=>!team.includes(null)))break game
 }
 const scores=seats.map(i=>total(g,i))
 g.winners=seats.filter(i=>scores[i]===Math.max(...scores))
}
