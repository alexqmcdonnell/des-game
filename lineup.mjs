import {cards,score,bonuses,links,seats,names,slots,rounds,edges,linked} from './lineup-cards.mjs?v=12'
import {bot,speech} from './lineup-ai.mjs?v=12'
export {cards,score,bonuses,links,seats,names,slots,rounds,edges,linked,bot,speech}

export const meta={
 title:'Des Dream Team',inspiration:'Deck building',
 goal:'Most stars after 10 rounds wins. Build links and position bonuses.',
 rules:[
 'Each player shuffles the same nine starting cards and draws three. Play clockwise once per round. Choose a new random starting seat each round after the first. After round 10, the most stars wins. Tied leaders share the win.',
 'Gain $3. Play one Des in any of your six slots. Send the previous occupant, if any, to your personal discard. Resolve any immediate power. From round 3, you may then swap two of your slots, including an empty one. DJ allows this even in rounds 1 and 2. DJ pays $1 per link after the choice, even if you skip the swap. One swap maximum per turn. Moving a Des never repeats his immediate power.',
 'Count printed stars on your team. Add 2 for every side shared by DIFFERENT Deses with the same suit. Count once per side. No diagonals. Dinner between two Bartenders makes two links worth 4 bonus stars. Two Bartenders together make none.',
 'Position powers update whenever the team changes. Doctor needs different suits to his left and right. Disney needs a corner with two neighbors whose names differ from each other. Jockey needs a row of three different names. Home Inspector needs a different suit above or below. Pickleball needs any Sports Des above or below, even a second Pickleball. Each active power adds 2 stars.',
 'Ref sends one rival Des to its owner’s discard. Curling steals one into your discard instead. With no targets the Des still joins your team. To cancel an attack, discard one Defender from hand or team, even the target itself. Draw a replacement only for a Defender spent from hand.',
 'Buy up to one Des for its listed price or save your money. Bought Deses go to your personal discard. Discard the rest of your hand and draw three. Whenever your deck runs out, shuffle your discard into it. Draw as many as possible if short. An empty hand skips placement.',
 'Your lineup stays between turns. After your final play there is no purchase or redraw. You keep your remaining hand for defense. Money is worth no stars.'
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
 const deck=seats.map(()=>shuffle([2,5,6,9,11,4,2,5,11],rand))
 const supply=shuffle(cards.flatMap(c=>Array(4).fill(c.id)),rand)
 return {rand,first,deck,supply,market:supply.splice(0,5),hands:deck.map(d=>d.splice(0,3)),
  trash:seats.map(()=>[]),rows:seats.map(()=>Array(6).fill(null)),cash:[0,0,0,0],
  log:[],winners:[],round:1,turn:first,played:null}
}
function draw(g,i,n){
 while(n-->0){
  if(!g.deck[i].length)g.deck[i].push(...shuffle(g.trash[i].splice(0),g.rand))
  if(!g.deck[i].length)break
  g.hands[i].push(g.deck[i].pop())
 }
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
   return {score:score(row)+' ★',detail:'$'+g.cash[i]+' · '+n+(n===1?' link':' links')+(points?' · +'+points+' position ★':''),
    cards:[],slots:row.map(card),bonuses:extra,cash:g.cash[i],links:n}
  }),hand:g.hands[me].map(card),center:g.market.map(card),
  caption:'Recruit market',status:'$'+g.cash[me]+' available · '+g.deck[me].length+' in deck · '+g.trash[me].length+' discarded',
  note:'Link different Deses of the same suit side by side or vertically for +2 ★.'}
}
export function* play(g){
 const {rows,hands,trash,cash,market}=g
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
  const {target:j,slot,id}=yield* ask(i,'target',verb+' a rival Des',steal?'Take the target into your discard.':'Send the target to its owner’s discard.',targets,{c})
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
    if(defense.block==='hand'){hands[j].splice(hands[j].indexOf(5),1);draw(g,j,1)}
    else rows[j][defense.slot]=null
    trash[j].push(5)
    log(j,'discarded Defender from '+(defense.block==='hand'?'hand':slots[defense.slot])+' to block '+name(c)+'.',5)
    return
   }
   log(j,'let the attack through.')
  }
  rows[j][slot]=null
  trash[steal?i:j].push(id)
  log(i,(steal?'stole ':'removed ')+name(id)+' from '+owner(j)+' '+slots[slot]+'.',id)
 }
 for(let r=1,lead=g.first;r<=rounds;r++)for(let t=0;t<4;t++){
  if(r>1&&t===0)lead=Math.floor(g.rand()*4)
  const i=(lead+t)%4
  g.turn=i;g.round=r
  cash[i]+=3
  const h=hands[i],row=rows[i]
  if(h.length){
   let c,hand,chosen
   // The preview can be cancelled with index -1. No hand or cash changes until placement.
   do{
    g.played=null
    ;({id:c,hand}=yield* ask(i,'play','Play one Des','Different Deses of the same suit earn +2 ★ per shared edge.',
     h.map((id,hand)=>({hand,id,card:cards[id],label:'Place '+name(id),desc:cards[id].text}))))
    g.played=c
    chosen=yield* ask(i,'place','Place '+name(c),'Replacing a Des sends him to your discard. Totals include bonuses.',
     row.map((x,slot)=>{
      const after=place(row,slot,c)
      return {id:c,slot,label:slots[slot]+' · '+sign(score(after)-score(row)),
       desc:(x==null?'Empty':'Replace '+name(x))+' · '+score(after)+' ★ total'}
     }),{c})
   }while(!chosen)
   const {slot}=chosen
   const old=row[slot],before=score(row)
   if(old!=null)trash[i].push(old)
   h.splice(hand,1);row[slot]=c;g.played=null
   log(i,'played '+name(c)+' at '+slots[slot]+(old!=null?', replacing '+name(old):'')+' ('+sign(score(row)-before)+').',c)
   const income=c===2?2:c===9?1:c===12?links(row):0
   if(income){cash[i]+=income;log(i,'earned $'+income+' from '+cards[c].power+'.')}
   if(c===4||c===10)yield* raid(i,c)
   if(c===1||r>=3){
    const options=[{pass:true,label:'Keep positions'}]
    for(let a=0;a<6;a++)for(let b=a+1;b<6;b++)if(row[a]!==row[b]){
     const after=swap(row,a,b)
     options.push({a,b,label:slots[a]+' ↔ '+slots[b],desc:sign(score(after)-score(row))})
    }
    const title=c===1?'Remix':'Free swap'
    const hint=c===1?'Swap two slots or keep them. Then gain $1 per link.':'Choose two slots or keep your lineup. Position bonuses update.'
    const {a,b,pass}=yield* ask(i,'swap',title,hint,options,{c})
    if(pass)log(i,'kept the lineup.')
    else{
     const after=swap(row,a,b)
     log(i,'swapped '+slots[a]+' and '+slots[b]+' ('+sign(score(after)-score(row))+').')
     rows[i]=after
    }
    if(c===1){
     const earnings=links(rows[i])
     cash[i]+=earnings
     log(i,'earned $'+earnings+' from Remix.')
    }
   }
  }else log(i,'had no cards to play.')
  if(r===rounds)continue
  const shop=market.flatMap((id,k)=>cash[i]>=cards[id].price?[{id,market:k,label:'$'+cards[id].price+' · '+name(id),card:cards[id],desc:cards[id].suit+' · '+cards[id].stars+' ★'}]:[])
  shop.push({pass:true,label:'Save $'+cash[i]})
  const pick=yield* ask(i,'buy','Recruit one · $'+cash[i],'Buys enter your discard. Shuffle them in when your deck runs out.',shop)
  if(pick.pass)log(i,'saved $'+cash[i]+'.')
  else{
   const {id,market:k}=pick
   cash[i]-=cards[id].price
   trash[i].push(id);market[k]=g.supply.pop()
   log(i,'bought '+name(id)+' for $'+cards[id].price+' for a future draw.',id)
  }
  trash[i].push(...h.splice(0))
  draw(g,i,3)
 }
 const scores=rows.map(score)
 g.winners=seats.filter(i=>scores[i]===Math.max(...scores))
}
