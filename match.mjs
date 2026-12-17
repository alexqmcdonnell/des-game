// Two piles. Pressure sticks to the pile that started the rally.
const seats=[0,1,2,3], names=['Host','Ruby','Miles','Vera'], sides=['Left','Right']
const suits=[
  ['Red','#b02735',['Dinner',9],['Costco',2],['Bartender',11]],
  ['Blue','#1750a1',['Jockey',6],['Pickleball',8],['Curling',10]],
  ['Green','#00665b',['Doctor',0],['Home Inspector',7],['Ref',4]],
  ['Purple','#712b8f',['Spreadsheet',12],['Disney',3],['DJ',1]]
]
const powers=['Cool down. End any rally.','Serve. Start a draw-2 rally or raise it by 1.','Reverse. Flip direction and pass any rally back at +1.']
const wild={art:5,name:'Defender Des',text:'Match any card. Stop the rally. The next card here can be anything.',badge:'★',suit:'Wild',color:'#21314b'}
const guide=suits.flatMap(([suit,color,...roles])=>roles.map(([role,art],i)=>({
  art,name:role+' Des',suit,color,badge:String(i+1),text:powers[i]
}))).concat(wild)
const deck=()=>guide.flatMap(c=>Array(c===wild?4:5).fill(c))
const name=j=>names[j]
const next=(i,d)=>(i+4+d)%4
const dir=d=>d===1?'clockwise':'counterclockwise'
const matches=(c,top)=>c===wild||top===wild||c.suit===top.suit||c.badge===top.badge
const tag=c=>c===wild?'Wild':c.suit+' '+c.badge
function shuffle(g,a){
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(g.rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]
  }
  return a
}
function record(g,i,msg,card){
  g.log.unshift({i,msg,card})
}
function deal(g){
  g.deck=shuffle(g,deck())
  g.trash=[]
  g.dir=1
  g.pressure=0
  g.hot=-1
  g.turn=(g.first+g.handNo-1)%4
  g.hands=seats.map(()=>g.deck.splice(0,3))
  g.piles=[g.deck.pop(),g.deck.pop()]
  g.last=seats.map(()=>[])
  g.t=0
}
export function create(rand=Math.random,first=0){
  const g={rand,first,wins:[0,0,0,0],handNo:1,winners:[],log:[]}
  deal(g)
  return g
}
function draw(g,n){
  const h=g.hands[g.turn],start=h.length
  for(let k=0;k<n;k++){
    if(!g.deck.length)g.deck=shuffle(g,g.trash.splice(0))
    if(!g.deck.length)break
    h.push(g.deck.pop())
  }
  return h.length-start
}
function effect(g,c){
  const direction=c.badge==='3'?-g.dir:g.dir
  const pressure=c===wild||c.badge==='1'?0:g.pressure?Math.min(4,g.pressure+1):c.badge==='2'?2:0
  return {direction,pressure,to:next(g.turn,direction)}
}
function describe(g,c){
  if(g.hands[g.turn].length===1)return g.wins[g.turn]?'Win the match!':'Win this hand!'
  const {pressure,to}=effect(g,c)
  return [c.badge==='3'?'Reverse.':'',pressure?'Rally +'+pressure+' to '+name(to)+'.':g.pressure?'End the rally.':c===wild?'Leave this pile wild.':'Safe play.'].filter(Boolean).join(' ')
}
function moves(g){
  const h=g.hands[g.turn],o=[]
  for(const [hand,card] of h.entries()){
    for(const lane of [0,1]){
      if(g.pressure&&lane!==g.hot||!matches(card,g.piles[lane]))continue
      o.push({label:tag(card)+' · '+sides[lane],card,hand,lane,desc:describe(g,card)})
    }
  }
  if(!o.length)o.push({label:'Draw '+(g.pressure||1),desc:'No match. Draw and pass.'})
  return o
}
export function* play(g){
  while(true){
    const i=g.turn,options=moves(g),h=g.hands[i]
    const title=g.pressure?sides[g.hot]+' rally · +'+g.pressure:'Play on either pile'
    const hint=options[0].card?(g.pressure?'Match the hot pile. A 1 or Defender stops the rally. A 3 sends it back.':'Match color or number. A 2 starts a rally. A 3 reverses play.'):'No match this turn. Draw and pass.'
    const k=yield {i,title,hint,options}
    const {card:c,hand,lane}=options[k]
    g.t++
    if(c){
      const {direction,pressure}=effect(g,c)
      const result=describe(g,c)
      h.splice(hand,1)
      g.trash.push(g.piles[lane])
      g.piles[lane]=c
      g.last[i]=[c]
      record(g,i,'played '+c.name+' on '+sides[lane]+'.'+(h.length?' '+result:'')+(h.length===1?' One left!':''),c)
      g.dir=direction
      g.pressure=pressure
      g.hot=pressure?lane:-1
    }else{
      const n=draw(g,g.pressure||1)
      record(g,i,'drew '+n+(g.pressure?' to end the rally.':' and passed.'))
      g.pressure=0;g.hot=-1
    }
    if(!h.length){
      g.wins[i]++
      record(g,i,'went out and won hand '+g.handNo+'!',c)
      if(g.wins[i]===2){g.winners=[i];return}
      g.previous=i
      g.handNo++
      deal(g)
    }else g.turn=next(i,g.dir)
  }
}
export const meta={
  title:'Des Double Trouble',inspiration:'UNO',goal:'Empty your hand twice to win.',
  rules:[
    'Each player starts with exactly three cards. Play one matching color or number on either pile. If stuck, draw one and pass. The two opening cards have no effect.',
    'A 2 starts a draw-2 rally. Only that pile is playable until the rally ends. A matching 2 or 3 raises the draw by one, up to four. A 3 also reverses direction, even outside a rally.',
    'A matching 1 ends a rally. Defender is wild and ends a rally. The next play on a wild pile may be any card. If stuck in a rally, draw the penalty and pass. Both piles reopen.',
    'Going out immediately wins the hand, even during a rally. First to win two hands wins the game. Start the next hand clockwise from the previous starter with a fresh deck.',
    'Physical deck: five of each colored Des plus four Defenders. Reshuffle covered cards when necessary. Keep both top cards visible. Each team panel shows that player’s last public play.'
  ],guide
}
export function view(g,me){
  const hot=g.winners.length?'Match over':g.pressure?sides[g.hot]+' only · draw '+g.pressure+' if stuck':'Either pile is open'
  const previous=g.previous!=null&&!g.t?name(g.previous)+' won the last hand. ':''
  return {
    round:g.handNo,status:'Hand '+g.handNo+' · '+dir(g.dir)+' · '+g.deck.length+' left',
    players:seats.map(i=>({score:g.wins[i]+'/2',detail:g.hands[i].length+' in hand',cards:g.last[i]})),
    hand:g.hands[me].slice(),center:g.piles.slice(),caption:hot,
    note:previous+'Left: '+tag(g.piles[0])+' · Right: '+tag(g.piles[1])+' · '+dir(g.dir)
  }
}
// Estimate opponents' chance of a miss from the remaining unseen cards.
// Their hand sizes are public. Only the active hand's faces enter the model.
function unseen(g,i){
  const n=guide.map(c=>c===wild?4:5)
  for(const c of [...g.hands[i],...g.piles,...g.trash])n[guide.indexOf(c)]--
  return n
}
function miss(n,size,covers){
  let pool=0,fail=0
  for(let k=0;k<n.length;k++){
    pool+=n[k]
    if(!covers(guide[k]))fail+=n[k]
  }
  let p=1
  for(let k=0;k<size;k++)p*=Math.max(0,fail-k)/Math.max(1,pool-k)
  return p
}
function evaluate(g,q,a,n){
  const {card:c,lane,hand}=a
  const {to,pressure}=effect(g,c)
  const own=g.hands[q.i].filter((_,k)=>k!==hand)
  const other=g.piles[1-lane],size=g.hands[to].length
  const missNext=miss(n,size,x=>matches(x,c)||(!pressure&&matches(x,other)))
  const danger=(g.wins[to]+1)*(size===1?22:size===2?3:1)
  // Prioritize blocking a near winner, then keep exits open for our last card.
  const safety=missNext*(pressure||1)*3-(1-missNext)*danger
  const paths=own.reduce((sum,x)=>sum+(x===wild?3:matches(x,c)&&matches(x,other)?2:matches(x,c)||matches(x,other)?1:0),0)
  const bounce=pressure&&c.badge==='3'&&!own.some(x=>matches(x,c))
  const style=[1,1.6,.7,1.25][q.i]
  return safety+style*paths+(pressure?1:0)-(bounce?1:0)
}
export function bot(g,q){
  if(q.options.length===1)return 0
  const n=unseen(g,q.i)
  let high=-Infinity,pick=0
  q.options.forEach((a,k)=>{
    const score=evaluate(g,q,a,n)+g.rand()*.001
    if(score>high){high=score;pick=k}
  })
  return pick
}

export function speech(g,q,index){
  const {card:c,hand,lane}=q.options[index]
  const h=g.hands[q.i]
  if(!c)return g.pressure?'No match. I’ll draw '+g.pressure+' and end the rally.':'Neither pile works. I have to draw.'
  if(h.length===1)return g.wins[q.i]?'Last card. That’s the match!':'I’m going out to take this hand!'
  const {to,pressure}=effect(g,c)
  const other=g.piles[1-lane],ahead=next(q.i,g.dir)
  if(c===wild)return g.pressure?'Defender saves me from drawing '+g.pressure+'.':'I’ll leave this pile wild to keep my options open.'
  if(c.badge==='3'){
    if(g.hands[ahead].length===1)return 'I’ll reverse before '+name(ahead)+' can go out.'
    if(pressure)return 'Reverse! Sending +'+pressure+' back to '+name(to)+'.'
    return 'I’ll switch direction so '+name(to)+' plays next.'
  }
  if(pressure){
    if(g.hands[to].length===1)return name(to)+' has one left. I’ll force a match on '+sides[lane].toLowerCase()+'.'
    if(g.pressure)return 'I’ll pass the draw risk to '+name(to)+' at +'+pressure+'.'
    return 'I’ll close the '+sides[1-lane].toLowerCase()+' pile and put '+name(to)+' under pressure.'
  }
  if(g.pressure)return 'I’ll end the rally and reopen both piles.'
  if(h.some((x,k)=>k!==hand&&matches(x,other)))return 'I’ll leave the '+sides[1-lane].toLowerCase()+' pile open for my next turn.'
  return h.length===2?'One left. I need a match next turn.':'I’ll change the '+sides[lane].toLowerCase()+' pile to '+tag(c)+'.'
}
