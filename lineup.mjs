import {cards,score,bonuses,links,seats,names,slots,rounds,edges,linked} from './lineup-cards.mjs?v=13'
import {bot,speech} from './lineup-ai.mjs?v=13'
export {cards,score,bonuses,links,seats,names,slots,rounds,edges,linked,bot,speech}

export const meta={
 title:'Des Dream Team',inspiration:'Family card game',
 goal:'Most stars wins when all teams fill up or round 9 ends.',
 rules:[
 'Use five copies of each Des. Make three starter piles. Crew has Doctor, Defender and Home Inspector. Nightlife has Dinner and Disney. Sports has Pickleball and Jockey. Shuffle each pile and deal everyone one from each. Shuffle all remaining cards together for the shared deck.',
 'Play clockwise once per round. Choose a random starting seat each round after the first. At the end of each round, check whether all four teams are full. If so, or at the end of round 9, the most stars wins. Tied leaders share the win.',
 'Play one Des in any of your six slots. Discard the previous occupant, if any, then use the new Des’s power. Keep your remaining cards and draw back to three. Everyone uses the same deck and discard pile. Shuffle the discard if the deck runs out.',
 'Count printed stars on your team. Add 2 for every side shared by DIFFERENT Deses with the same suit. Count once per side. No diagonals. Dinner between two Bartenders makes two links worth 4 bonus stars. Two Bartenders together make none.',
 'Check each Des’s position bonus whenever a team changes. Beside means sharing any edge, including above and below. Doctor, Jockey and Costco double their own printed stars when their condition is met. Every other Des adds 2 stars once if his condition is met. Never multiply links or other bonuses.',
 'Ref discards one Des from a rival team. Curling steals one into your hand. With no targets, the attacker still joins your team. To cancel either attack, discard one Defender from hand or team, even the target itself. Draw a replacement only for a Defender spent from hand.',
 'DJ may swap any two of your slots, even moving into an empty slot. Moving a Des never repeats an immediate power. Bartender trades one random card from your hand with a random card from a chosen rival’s hand. This trade cannot be blocked.',
 'Costco draws two cards. Keep one and discard the other. Dinner takes the latest discard, including a Des he just replaced. If the pile is empty, draw normally.'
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
 const deck=shuffle(cards.flatMap(c=>Array(5).fill(c.id)),rand)
 const starters=[[0,5,7],[9,3],[8,6]]
 const hands=seats.map(()=>starters.map(ids=>deck.splice(deck.findIndex(id=>ids.includes(id)),1)[0]))
 // Choosing the first eligible cards biases what remains near the top.
 shuffle(deck,rand)
 return {rand,first,deck,hands,trash:[],tray:[],
  rows:seats.map(()=>Array(6).fill(null)),log:[],winners:[],round:1,turn:first,played:null}
}
function draw(g){
 if(!g.deck.length)g.deck.push(...shuffle(g.trash.splice(0),g.rand))
 return g.deck.pop()
}
const sign=x=>(x>0?'+':'')+x+' ★'
const card=id=>cards[id]??null
const name=id=>cards[id].name
const owner=i=>i===0?'your':names[i]+'’s'
const place=(row,k,c)=>row.map((x,s)=>s===k?c:x)
function swap(row,a,b){
 const result=row.slice()
 result[a]=row[b];result[b]=row[a]
 return result
}
export function view(g,me){
 return {round:g.round,played:card(g.played),
  players:seats.map(i=>{
   const row=g.rows[i],n=links(row),extra=bonuses(row),points=extra.reduce((a,b)=>a+b,0)
   return {score:score(row)+' ★',detail:n+(n===1?' link':' links')+(points?' · +'+points+' position ★':''),
    cards:[],slots:row.map(card),bonuses:extra,links:n}
  }),hand:g.hands[me].map(card),center:g.trash.slice(-3).reverse().map(card),
  caption:'Latest discards',status:g.deck.length+' in deck · '+g.trash.length+' discarded',
  note:'Link different Deses of the same suit side by side or vertically for +2 ★.'}
}
export function* play(g){
 const {rows,hands,trash,tray}=g
 function log(i,msg,id){g.log.unshift({i,msg,card:cards[id]})}
 function* ask(i,type,title,hint,options,extra={}){
  const idx=yield {i,type,title,hint,options,...extra}
  return options[idx]
 }
 function* raid(i,c){
  const steal=c===10,verb=steal?'Steal':'Remove'
  const targets=[]
  for(const j of seats)if(j!==i)rows[j].forEach((id,slot)=>{
   if(id==null)return
   targets.push({id,slot,target:j,card:cards[id],label:slots[slot]+' · '+name(id),
    desc:sign(score(place(rows[j],slot,null))-score(rows[j]))+' for '+names[j]})
  })
  if(!targets.length){log(i,'had no rival Des to target.');return}
  const {target:j,slot,id}=yield* ask(i,'target',verb+' a rival Des',steal?'Take the target into your hand.':'Send the target to the discard pile.',targets,{c})
  log(i,'targeted '+owner(j)+' '+name(id)+' at '+slots[slot]+'.')
  const options=[]
  if(hands[j].includes(5))options.push({block:'hand',label:'Block from hand',desc:'Discard Defender and draw a replacement.'})
  rows[j].forEach((x,k)=>{
   if(x===5)options.push({block:'board',slot:k,label:'Block with '+slots[k],desc:sign(score(place(rows[j],k,null))-score(rows[j]))+' for your team'})
  })
  if(options.length){
   options.push({block:'pass',label:'Let it through',desc:'Lose '+name(id)+' at '+slots[slot]+'.'})
   const defense=yield* ask(j,'block','Defend '+slots[slot]+'?',names[i]+' wants to '+verb.toLowerCase()+' '+name(id)+'.',options,{c,j,slot})
   if(defense.block!=='pass'){
    if(defense.block==='hand'){hands[j].splice(hands[j].indexOf(5),1);hands[j].push(draw(g))}
    else rows[j][defense.slot]=null
    trash.push(5)
    log(j,'discarded Defender from '+(defense.block==='hand'?'hand':slots[defense.slot])+' to block '+name(c)+'.',5)
    return
   }
   log(j,'let the attack through.')
  }
  rows[j][slot]=null
  if(steal)hands[i].push(id)
  else trash.push(id)
  log(i,(steal?'stole ':'removed ')+name(id)+' from '+owner(j)+' '+slots[slot]+'.',id)
 }
 game:for(let r=1,lead=g.first;r<=rounds;r++)for(let t=0;t<4;t++){
  if(r>1&&t===0)lead=Math.floor(g.rand()*4)
  const i=(lead+t)%4
  g.turn=i;g.round=r
  const h=hands[i],row=rows[i]
  if(h.length){
   let c,hand,chosen
   // The preview can be cancelled with index -1. The hand remains intact until placement.
   do{
    g.played=null
    ;({id:c,hand}=yield* ask(i,'play','Play one Des','Different Deses of the same suit earn +2 ★ per shared edge.',
     h.map((id,hand)=>({hand,id,card:cards[id],label:'Place '+name(id),desc:cards[id].text+' · '+cards[id].condition}))))
    g.played=c
    chosen=yield* ask(i,'place','Place '+name(c),'Discard anyone you replace. Totals include bonuses.',
     row.map((x,slot)=>{
      const after=place(row,slot,c)
      return {id:c,slot,label:slots[slot]+' · '+sign(score(after)-score(row)),
       desc:(x==null?'Empty':'Replace '+name(x))+' · '+score(after)+' ★ total'}
     }),{c})
   }while(!chosen)
   const {slot}=chosen
   const old=row[slot],before=score(row)
   if(old!=null)trash.push(old)
   h.splice(hand,1);row[slot]=c;g.played=null
   log(i,'played '+name(c)+' at '+slots[slot]+(old!=null?', replacing '+name(old):'')+' ('+sign(score(row)-before)+').',c)
   if(c===2){
    tray.push(draw(g),draw(g))
    const choice=yield* ask(i,'keep','Buy in Bulk','Keep one card. The other goes to the discard pile.',
     tray.map((id,k)=>({id,k,label:'Keep '+name(id),card:cards[id],desc:cards[id].text+' · '+cards[id].condition})),{c})
    h.push(tray.splice(choice.k,1)[0])
    const discarded=tray.pop()
    trash.push(discarded)
    log(i,'kept one card and discarded '+name(discarded)+'.',discarded)
   }
   if(c===9&&trash.length){
    const recovered=trash.pop()
    h.push(recovered)
    log(i,'recovered '+name(recovered)+' from the discard pile.',recovered)
   }
   if(c===11){
    const options=seats.filter(j=>j!==i).map(target=>({target,label:names[target],desc:'Exchange one random card each.'}))
    const {target:j}=yield* ask(i,'give','Happy Hour','Pick a rival for a random trade. Defender cannot block it.',options,{c})
    const a=Math.floor(g.rand()*h.length),b=Math.floor(g.rand()*hands[j].length)
    ;[h[a],hands[j][b]]=[hands[j][b],h[a]]
    log(i,'traded a random hand card with '+(j===0?'you':names[j])+'.')
   }
   if(c===4||c===10)yield* raid(i,c)
   if(c===1){
    const options=[{pass:true,label:'Keep positions'}]
    for(let a=0;a<6;a++)for(let b=a+1;b<6;b++)if(row[a]!==row[b]){
     const after=swap(row,a,b)
     options.push({a,b,label:slots[a]+' ↔ '+slots[b],desc:sign(score(after)-score(row))})
    }
    const {a,b,pass}=yield* ask(i,'swap','Remix','Choose two slots or keep your lineup. Position bonuses update.',options,{c})
    if(pass)log(i,'kept the lineup.')
    else{
     const after=swap(row,a,b)
     log(i,'swapped '+slots[a]+' and '+slots[b]+' ('+sign(score(after)-score(row))+').')
     rows[i]=after
    }
   }
  }
  while(h.length<3)h.push(draw(g))
  if(t===3&&rows.every(team=>!team.includes(null)))break game
 }
 const scores=rows.map(score)
 g.winners=seats.filter(i=>scores[i]===Math.max(...scores))
}
