// The next card is at the end of the array. All cards except inspected previews
// are revealed publicly when drawn. A stolen card is kept private.
const CRASH=14, GUARD=5, GOAL=8, seats=[0,1,2,3]
const colors={Danger:'#a31524',Defense:'#165887',Attack:'#742684',Stunt:'#205b42'}
const cards={}
const deck=[]
function add(id,count,name,suit,badge,text){
 cards[id]={art:id,name,suit,badge,text,color:colors[suit]}
 deck.push(...Array(count).fill(id))
}
add(14,15,'Cake Crash','Danger','−3','Lose this turn’s applause and 3 points. Only forced draws can be defended.')
add(5,8,'Defender Des','Defense','★','Forced draw crash? Discard me, bank your pot and put the cake back on top.')
add(0,4,'Doctor Des','Defense','+','Take a Defender from the discard pile if available.')
add(3,4,'Disney Des','Defense','1','Skip the draw. Bank 1 point and end your turn.')
add(4,5,'Ref Des','Attack','−1','A rival loses 1 point before you draw.')
add(8,5,'Pickleball Des','Attack','!','Steal a random card from a rival before drawing.')
add(1,5,'DJ Des','Stunt','↻','Shuffle the deck before drawing. Great against a known cake.')
add(7,6,'Home Inspector Des','Stunt','?','Privately check the top 3. You may move one to the bottom.')
add(6,5,'Jockey Des','Stunt','↓','Draw from the bottom for this whole turn.')
add(2,5,'Costco Des','Stunt','+1','Start with 1 extra applause, but you must draw all 3 times unless you crash.')
export const meta={
 title:'Party Crash',inspiration:'Exploding Kittens',goal:'Bank 8 applause. Finish the round. Highest score wins.',
 rules:[
 'Deal each player a Defender and two random safe cards. Mix all 15 Cake Crashes into the remaining deck. Start with zero points.',
 'Play up to one power before drawing. Keep Defenders in hand. Draw at least once unless you play Disney. Show every draw. Each safe card joins your hand and adds 1 applause to your pot.',
 'Bank your pot or risk another draw, up to three draws total. Costco forces all three. Trim your hand to 3 after your turn. If you start empty, recover a random discarded power other than Defender, if any.',
 'A Cake Crash ends your turn. Discard the cake, lose your pot and lose 3 points, never below zero. On a required draw only (including all Costco draws), if you have a Defender, discard one instead, bank your pot and put the cake back on top for the next player.',
 'Players with 8 or more points are safe from attacks. Finish the round and compare points. Ties share the win. Recycle discards when out of cards.'
 ],guide:Object.values(cards)
}
function shuffle(a,rng){
 for(let k=a.length-1;k>0;k--){
  const j=Math.floor(rng()*(k+1))
  ;[a[j],a[k]]=[a[k],a[j]]
 }
 return a
}
function drop(a,c){
 const k=a.indexOf(c)
 if(k<0)throw Error('Missing card '+c)
 return a.splice(k,1)[0]
}
export function create(rand=Math.random,first=0){
 const pool=deck.filter(c=>c!==CRASH)
 seats.forEach(()=>drop(pool,GUARD))
 shuffle(pool,rand)
 const hands=seats.map(()=>[GUARD,pool.pop(),pool.pop()])
 return {turn:first,rand,first,hands,deck:shuffle(pool.concat(deck.filter(c=>c===CRASH)),rand),trash:[],top:false,
  points:[0,0,0,0],round:1,log:[],winners:[],draws:[],pot:0,peek:[],bottom:false,forced:false}
}
const risk=g=>g.deck.filter(c=>c===CRASH).length
const pressure=g=>risk(g)+' cakes in '+g.deck.length+' cards'
const names=['You','Ruby','Miles','Vera']
export function view(g,me){
 const last=g.winners.length>0
 return {round:g.round,status:pressure(g),
  players:seats.map(i=>({score:g.points[i]+' / '+GOAL,detail:g.hands[i].length+' in hand'+(g.points[i]>=GOAL?' · Safe':''),cards:[]})),
  hand:g.hands[me].map(c=>cards[c]),center:g.draws.map(c=>cards[c]),
  caption:last?'Final draws':g.pot+' applause at stake',
  note:g.bottom?'Drawing from the bottom':g.top?'Cake on top! Skip, shuffle, inspect or draw from below.':g.forced?'Buy in bulk · three draws required':g.trash.includes(GUARD)?'A Defender is available for Doctor.':'Defenders cover required draws only.'}
}
export function* play(g){
 const {deck,trash,hands,points,rand}=g
 const refill=()=>{if(!deck.length){deck.push(...shuffle(trash.splice(0),rand));g.top=false}}
 for(let t=0;;t++){
  const i=g.turn=(g.first+t)%4,h=hands[i]
  const log=(msg,c)=>g.log.unshift({i,msg,card:cards[c]})
  const ask=function*(type,title,hint,options){return options[yield {i,type,title,hint,options}]}
  const rivals=seats.filter(j=>j!==i&&points[j]<GOAL)
  const targets=c=>rivals.filter(j=>c===4?points[j]>0:hands[j].length)
  g.round=1+Math.floor(t/4);g.draws=[];g.pot=0;g.bottom=false;g.forced=false;g.peek=[]
  refill()
  if(!h.length){
   const pool=trash.filter(x=>x!==CRASH&&x!==GUARD)
   const rescue=trash.indexOf(pool[Math.floor(rand()*pool.length)])
   if(rescue>=0){
    h.push(...trash.splice(rescue,1));log('got a comeback card, '+cards[h[0]].name,h[0])
   }
  }
  const moves=h.map((c,hand)=>({label:'Play '+cards[c].name,hand,card:cards[c]}))
   .filter(({card:{art:c}})=>c!==GUARD&&(c!==0||trash.includes(GUARD))&&(![4,8].includes(c)||targets(c).length))
  moves.push({label:'Just draw',desc:g.top?'A cake is on top.':'Hold your powers for later.'})
  const action=yield* ask('play','Play a power or draw',g.top?'Cake on top! Avoid it or spend a Defender.':'One draw required. Defenders work from hand.',moves)
  const c=action.card?.art
  if(c!=null){
   trash.push(drop(h,c));log('played '+cards[c].name,c)
   if(c===3){g.pot=1;log('skipped the draw',c)}
   if(c===0){h.push(drop(trash,GUARD));log('rescued a Defender',GUARD)}
   if(c===1){shuffle(deck,rand);g.top=false;log('shuffled the deck',c)}
   if(c===6)g.bottom=true
   if(c===2){g.forced=true;g.pot=1}
   if(c===4||c===8){
    const {target:j}=yield* ask('target',c===4?'Call a foul':'Steal one card',cards[c].text,
     targets(c).map(target=>({label:c===4?'Deduct 1 point':'Steal a card',target})))
    if(c===4){points[j]--;log('took 1 point off '+names[j],c)}
    else {h.push(...hands[j].splice(Math.floor(rand()*hands[j].length),1));log('stole a card from '+names[j],c)}
   }
   if(c===7){
    g.peek=deck.slice(-3).reverse()
    const opts=g.peek.map((x,k)=>({card:cards[x],label:'Bury #'+(k+1),k}))
    opts.push({label:'Leave in place'})
    const {k}=yield* ask('peek','Check the next draws','Only you see these. #1 is next. Move one card to the bottom or keep this order.',opts)
    if(k!=null){
     deck.unshift(...deck.splice(-1-k,1));g.peek.splice(k,1)
     if(!k)g.top=false
    }
    log(k==null?'left the deck alone':'buried one card',c)
   }
  }else log('drew without playing a power')
  while(c!==3&&g.draws.length<3){
   refill()
   if(g.draws.length&&!g.forced){
    const a=yield* ask('press','Bank or risk another?',pressure(g)+'. No defense now. A crash costs your pot and up to 3 points.',
     [{label:'Bank '+g.pot,bank:true,desc:'End your turn.'},{label:'Draw again',desc:'One more applause if safe.'}])
    if(a.bank)break
    log('risked another draw')
   }
   const x=g.bottom?deck.shift():deck.pop()
   if(!g.bottom||!deck.length)g.top=false
   g.peek.shift();g.draws.push(x)
   if(x!==CRASH){h.push(x);g.pot++;log('drew '+cards[x].name+' for 1 applause',x);continue}
   if(h.includes(GUARD)&&(g.forced||g.draws.length===1)){
    trash.push(drop(h,GUARD));deck.push(CRASH);g.top=true
    log('blocked a crash and left a cake on top!',CRASH)
   }else{
    trash.push(CRASH)
    const loss=Math.min(3,points[i]);points[i]-=loss
    log('crashed! Lost '+g.pot+' applause and '+loss+' banked',CRASH);g.pot=0
   }
   break
  }
  points[i]+=g.pot
  if(g.pot)log('banked '+g.pot+' applause for '+points[i]+' total')
  g.pot=0;g.forced=false;g.bottom=false;g.peek=[]
  while(h.length>3){
   const {hand}=yield* ask('trim','Discard '+(h.length-3),'Keep three cards. Defenders protect required draws.',
    h.map((x,hand)=>({hand,label:'Discard '+cards[x].name,card:cards[x]})))
   const x=h.splice(hand,1)[0];trash.push(x);log('discarded '+cards[x].name,x)
  }
  if(t%4===3&&Math.max(...points)>=GOAL){
   g.winners=seats.filter(j=>points[j]===Math.max(...points));return
  }
 }
}

// Evaluate the option to bank at each branch of the next three draws.
// Inputs are public counts, the acting player's hand, and their own peek.
function forecast(g,i,known,guards,pot,taken,forced){
 const count=g.deck.length, cakes=risk(g)
 const mine=g.points[i], best=Math.max(...g.points)
 const utility=s=>{
  const total=mine+s
  if(best>=GOAL)return s+(total>best?80:total===best?40:0)
  return s+(total>=GOAL?3+0.4*(total-GOAL):0)
 }
 function roll(n,b,line,p,d){
  if(d===3)return utility(p)
  if(!n)return utility(p)
  const danger=line.length?+(line[0]===CRASH):b/n
  const crash=guards?utility(p)-(guards>1?.28:.66):utility(-Math.min(mine,3))
  const safe=danger===1?0:roll(n-1,b,line.slice(1),p+1,d+1)
  const ev=(1-danger)*safe+danger*crash
  return d>taken&&!forced?Math.max(utility(p),ev):ev
 }
 return roll(count,cakes,known,pot,taken)-utility(pot)
}
export function bot(g,q){
 const {i,type,options}=q,h=g.hands[i],guards=h.filter(x=>x===GUARD).length
 const atRisk=g.points[i],best=Math.max(...g.points),final=best>=GOAL
 const choose=f=>{
  const weights=options.map(a=>f(a)+g.rand()*.0001)
  return weights.indexOf(Math.max(...weights))
 }
 if(type==='target')return choose(a=>g.points[a.target]+.05*g.hands[a.target].length)
 if(type==='trim')return choose(({card:{art:x}})=>{
  let worth=({0:7,5:10,6:4,1:3,7:9,2:5,4:5,8:2,3:6})[x]
  if(h.indexOf(x)!==h.lastIndexOf(x))worth-=x===GUARD?1:3
  if(g.top&&[1,6].includes(x))worth+=3
  return -worth
 })
 if(type==='peek'){
  const k=g.peek.indexOf(CRASH)
  return k<0?options.length-1:k
 }
 if(type==='press'){
  const delta=forecast(g,i,g.peek,0,g.pot,g.draws.length,false)
  if(g.peek.length)return +(g.peek[0]!==CRASH)
  if(final&&atRisk+g.pot<best)return 1
  if(g.bottom&&g.top&&g.deck.length===1)return 0
  return +(delta>0||atRisk<3&&risk(g)/g.deck.length<.4)
 }
 const rate=risk(g)/g.deck.length
 const avoid=g.top?10:0
 const mustPush=final&&best-atRisk>=3
 const ready=atRisk===GOAL-1&&best<GOAL
 const forecastBuy=forecast(g,i,g.top?[CRASH]:[],guards,1,0,true)
 return choose(({card})=>{
  switch(card?.art){
   case 7:return 2+avoid+rate*4
   case 0:return guards?1.3:4.1+avoid*.75
   case 6:case 1:return avoid+rate-.1
   case 2:return (mustPush?14:0)+forecastBuy+(guards?2.4:-.25)-avoid
   case 3:return ready?20:final&&best-atRisk>=1?-10:avoid+rate*5-(guards?1:0)
   case 4:return 1.9+(best>=6&&best<8?1.3:0)-avoid
   case 8:return .95-avoid
   default:return h.length<2?1.25:.25
  }
 })
}

export function speech(g,q,k){
 const a=q.options[k],score=g.points[q.i],total=score+g.pot
 const best=Math.max(...g.points),loss=g.pot+Math.min(3,score)
 if(q.type==='trim')return 'I’m cutting '+a.card.name+' to get down to three.'
 if(q.type==='press'){
  if(!k){
   if(total>=GOAL&&total>=best)return 'Banking '+total+' total. Nobody can hit me now.'
   return 'I’ll keep my '+g.pot+'. A crash would cost me '+loss+'.'
  }
  if(total<best&&best>=GOAL)return 'I need '+(best-total)+' more just to tie. I have to push.'
  if(total+1===GOAL)return 'One safe draw gets me to eight!'
  if(!score)return 'Nothing banked to lose. I’ll risk the pot.'
  if(g.peek.length)return 'I checked the next card. I’ll take another point.'
  return 'I’ll risk '+loss+' for another point and a card.'
 }
 if(q.type==='peek')return 'I’m checking how far I can push this turn.'
 if(q.type==='target'){
  const j=a.target,points=g.points[j]
  if(g.log[0].card?.art===4)return points===7?'One point from eight? Back to six.':'I’ll cut that score from '+points+' to '+(points-1)+'.'
  return g.hands[j].length===1?'I’ll take their last card.':'I’m hoping to steal a Defender.'
 }
 return ({
  0:'I’ll recover a Defender for the required draw.',
  1:g.top?'I’ll shuffle that cake away from the top.':'I’m shaking up the draw order.',
  2:score>=4?'A clean sweep gets me to '+(score+4)+'!':'I’ll take three required draws for a shot at four.',
  3:score===7?'Disney gets me safely to eight!':g.top?'One free point. That cake stays on top.':'I’m skipping the risk for a guaranteed point.',
  4:'I’m taking a point off a rival before I draw.',
  6:g.top&&g.deck.length>1?'I’ll dodge the top cake and draw from below.':'I’ll try the bottom of the deck.',
  7:'I’ll scout the next draws and bury trouble.',
  8:'I’m raiding a rival’s hand before I draw.'
 })[a.card?.art]||(g.top?'That cake’s waiting. I’ll take the hit.':q.options.length===1?'No power to play. I have to draw.':'I’m saving my powers for a worse draw.')
}
