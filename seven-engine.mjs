import {cards} from './roles.mjs'
export const seats=[0,1,2,3],names=['Host','Ruby','Miles','Vera']
const unique=a=>[...new Set(a)],value=x=>cards[x].value,food=x=>x===13||x===14
const label=x=>cards[x].name,signature=t=>t.map(value).sort().join('')
const mainSize=cards.slice(0,15).reduce((n,c)=>n+c.count,0)
export function validateGuess(a){
 return Array.isArray(a)&&a.length===3&&Array.from(a).every(n=>Number.isInteger(n)&&n>=0&&n<=mainSize)
}
function remove(a,x){
 const index=a.indexOf(x)
 if(index<0)throw Error('Missing card '+x)
 return a.splice(index,1)[0]
}
function shuffle(a,rand){
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export function create(rand=Math.random,first=0){
 const stack=a=>shuffle(a.flatMap(c=>Array(c.count).fill(c.id)),rand)
 const deck=stack(cards.slice(0,15)),trickDeck=stack(cards.slice(15))
 const hands=seats.map(()=>Array.from({length:3},()=>remove(deck,deck.find(x=>!food(x)))))
 // Set aside the opening food and randomize it back into the draw pile.
 shuffle(deck,rand)
 return {rand,first,turn:first,round:1,hands,deck,trickDeck,tricks:trickDeck.splice(0,3),
  rows:seats.map(()=>[]),bank:seats.map(()=>[]),trash:[],trickTrash:[],tray:[],using:null,
  winners:[],stalled:false,log:[],last:null}
}
export function trios(row,bank=[]){
 const used=bank.map(signature),results=new Map()
 for(let a=0;a<row.length;a++)for(let b=a+1;b<row.length;b++)for(let c=b+1;c<row.length;c++){
  const ids=[row[a],row[b],row[c]].sort((x,y)=>value(x)-value(y)||x-y)
  if(ids.reduce((n,id)=>n+value(id),0)===7&&!used.includes(signature(ids)))results.set(ids.join(','),ids)
 }
 return [...results.values()]
}
export function* play(g){
 const {rows,hands,bank,tricks,trash,tray}=g
 function log(i,msg,c){
  g.last={i,msg,turn:g.turn,round:g.round,...(c==null?{}:{c})}
  g.log.unshift(g.last)
 }
 function draw(dest,count,trick=false){
  const pile=trick?g.trickDeck:g.deck,pool=trick?g.trickTrash:trash
  const before=dest.length
  while(count-->0){
   if(!pile.length)pile.push(...shuffle(pool.splice(0),g.rand))
   if(!pile.length)break
   dest.push(pile.pop())
  }
  return dest.length-before
 }
 for(let t=0;t<60;t++){
  const i=g.turn=(t+g.first)%4,h=hands[i],row=rows[i]
  g.round=1+Math.floor(t/4)
  const rivals=seats.filter(j=>j!==i&&bank[j].length<3)
  const ask=(type,options,title,hint,extra={})=>({type,i,options,title,hint,...extra})
  const numbered=()=>unique(h.filter(x=>!food(x)))
  function gain(n,c){
   const amount=draw(h,n)
   log(i,'drew '+amount+' card'+(amount===1?'':'s'),c)
  }
  function victims(c){
   if([4,8,10,15,16].includes(c))return rivals.filter(j=>rows[j].length)
   if(c===7)return rivals.filter(j=>hands[j].length)
   return rivals
  }
  function* retrieve(c){
   const options=unique(trash.slice().reverse().filter(x=>!food(x)))
   if(!options.length){if(c===0)gain(2,c);else log(i,'found no discarded Des',c);return}
   const x=yield ask('revive',options,'Choose a discard','Take one card into your hand.',{c})
   h.push(remove(trash,x));log(i,'recovered '+label(x),x)
  }
  let desPlays=0
  function* bonus(c){
   if(desPlays>=2){log(i,'reached the two-Des limit',c);return}
   const options=numbered().filter(x=>c!==3||value(x)<=2)
   if(!options.length){gain(1,c);return}
   const x=yield ask('bonus',options,'Play another Des',c===3?'Play a 1 or 2 and use its power.':'Play a second Des and use its power.',{c})
   yield* use(x)
  }
  function* use(c){
   if(c<15){
    remove(h,c)
    if(food(c))g.using=c
    else {row.push(c);desPlays++}
   }
   log(i,'played '+label(c),c)
   if(c===0||c===14){yield* retrieve(c);return}
   if(c===2||c===13){gain(c===2?1:2,c);return}
   if(c===5)return
   if(c===1){
    const inPlay=seats.filter(j=>bank[j].length<3)
    for(const j of inPlay)g.deck.push(...hands[j].splice(0))
    g.deck.push(...trash.splice(0));shuffle(g.deck,g.rand)
    for(const j of inPlay)draw(hands[j],3)
    log(i,'remixed all active hands and the discards. Everyone redealt.',c);return
   }
   if(c===6){
    draw(tray,2)
    if(tray.length===2&&value(tray[0])!==value(tray[1])){
     const x=yield ask('jockey',tray.slice(),'Photo Finish','Keep one card. Discard the other.',{c})
     h.push(remove(tray,x));log(i,'kept '+label(x),x)
    }
    log(i,'discarded '+(tray.map(label).join(' and ')||'nothing'),c)
    trash.push(...tray.splice(0));return
   }
   if(c===3||c===17){yield* bonus(c);return}
   if(c===19){
    while(tray.length<3&&draw(tray,1)){
     const x=tray.at(-1)
     log(i,'revealed '+label(x),x)
     if(unique(tray.map(value)).length<tray.length){
      log(i,'repeated a number and lost the whole draw',c)
      trash.push(...tray.splice(0));return
     }
     if(tray.length===3||!g.deck.length&&!trash.length)break
     if(!(yield ask('push',[true,false],'One More!','Draw again or keep the revealed cards. A repeated number loses them all.',{c,shown:tray.slice()})))break
    }
    log(i,'kept '+tray.length+' cards',c);h.push(...tray.splice(0));return
   }
   if(c===12){
    const others=seats.filter(j=>j!==i)
    const guess=yield ask('guess',[true],'Audit the table','Guess each rival’s hand size, including food. Draw one per correct answer.',{c,rivals:others})
    if(!validateGuess(guess))throw Error('Expected three nonnegative hand counts')
    const actual=others.map(j=>hands[j].length)
    const hits=guess.filter((n,k)=>n===actual[k]).length
    const results=others.map((j,k)=>names[j]+' '+guess[k]+' vs '+actual[k]).join(' · ')
    log(i,'audited the table (guess vs actual) • '+results+' • '+hits+'/3 correct',c)
    g.last.audit={rivals:others,guess,actual}
    if(hits)gain(hits,c)
    return
   }
   const available=victims(c)
   if(!available.length||c===11&&!h.length){gain(1,c);return}
   const j=yield ask('target',available,'Choose a rival',cards[c].text,{c})
   const k=hands[j],other=rows[j],name=names[j]
   if(c===11){
    const x=yield ask('give',unique(h),'Serve '+name,'Give one hand card, then draw two.',{c,j})
    k.push(remove(h,x));log(i,'served a card to '+name,c);gain(2,c);return
   }
   const live=(owner,chooser,title,extra={})=>ask('live',unique(rows[owner]),title,'Pick a live Des from '+names[owner]+'’s team.',{c,i:chooser,j:owner,target:j,...extra})
   const swap=c===10||c===15
   const out=swap?yield live(i,i,'Who will you trade?'):undefined
   const x=swap||c===4||c===16?yield live(j,i,'Pick a rival’s Des',{out}):undefined
   const number=c===18?yield ask('number',[1,2,3,4],'Call a number',name+' must give you a matching Des if able.',{c,j}):undefined
   const detail=swap?label(out)+' for '+label(x):x!==undefined?label(x):number?'number '+number:cards[c].power
   log(i,'targeted '+name+' with '+detail,c)
   const blocks=['pass']
   if(k.includes(5))blocks.push('hand')
   if(other.includes(5))blocks.push('team')
   if(blocks.length>1){
    const block=yield ask('block',blocks,'Block '+names[i]+'?','Discard Defender to stop '+label(c)+' • '+detail,{i:j,j:i,c,x,out,number})
    if(block!=='pass'){
     trash.push(remove(block==='hand'?k:other,5));log(j,'blocked '+label(c)+' from '+block,5);return
    }
   }
   if(swap){
    remove(row,out);remove(other,x);row.push(x);other.push(out)
    log(i,'traded '+label(out)+' for '+name+'’s '+label(x),x)
   }else if(c===4||c===16){
    remove(other,x);(c===4?trash:k).push(x)
    log(i,(c===4?'discarded ':'returned ')+name+'’s '+label(x),x)
   }else if(c===7){
    const take=yield ask('inspect',unique(k),'Inspect '+name+'’s hand','Take a card. They draw a replacement.',{c,j,shown:k.slice()})
    h.push(remove(k,take));draw(k,1);log(i,'took a card from '+name+' after inspecting their hand',c)
   }else if(c===9){
    const snacks=k.filter(food)
    for(const snack of snacks)h.push(remove(k,snack))
    if(snacks.length)log(i,'took '+snacks.length+' food from '+name,c)
    else gain(1,c)
   }else if(c===18){
    const opts=unique(k.filter(id=>value(id)===number))
    if(opts.length){
     const match=yield ask('match',opts,'Give a '+number,'Choose a matching Des to give '+names[i]+'.',{c,i:j,j:i,number})
     h.push(remove(k,match));log(i,'received '+label(match)+' from '+name,match)
    }else{
     yield ask('reveal',[true],name+' has no '+number,'Review their hand, then continue.',{c,j,shown:k.slice()})
     log(i,'found no '+number+' in '+name+'’s hand',c)
    }
   }else if(c===8){
    const shots=['Rock','Paper','Scissors']
    let home=0,away=0,previous=''
    const shoot=(player,rival)=>ask('rps',shots,'Rally against '+names[rival],
     previous+names[i]+' '+home+' – '+away+' '+name+'. First to 2 steals a live Des.',
     {c,i:player,j:rival})
    while(home<2&&away<2){
     const a=yield shoot(i,j),b=yield shoot(j,i)
     const result=(shots.indexOf(a)-shots.indexOf(b)+3)%3
     if(result===1)home++
     if(result===2)away++
     previous=names[i]+' threw '+a+', '+name+' threw '+b+'. '+(result?names[result===1?i:j]+' scored. ':'Tie. ')
     log(i,'threw '+a+' against '+name+'’s '+b+' • '+home+' – '+away,c)
    }
    const winner=home===2?i:j,loser=winner===i?j:i
    log(winner,'won the Rally',c)
    const prize=yield live(loser,winner,'Steal a live Des')
    rows[winner].push(remove(rows[loser],prize));log(winner,'stole '+label(prize)+' from '+names[loser],prize)
   }
  }
  if(!h.length)gain(3)
  if(row.includes(2))gain(1,2)
  let played=false,usedFood=false,usedTrick=false
  for(;;){
   const options=[],choices=numbered()
   if(!played)for(const play of choices)options.push({play})
   if(!usedFood)for(const id of unique(h.filter(food)))options.push({food:id})
   if(!usedTrick)for(const trick of unique(tricks)){
    if(trick===17?played&&desPlays<2&&choices.length:trick===19?g.deck.length||trash.length:victims(trick).length&&(trick!==15||row.length))options.push({trick})
   }
   if(played||!choices.length)options.push({done:true})
   if(options.length===1&&options[0].done)break
   const action=yield ask('turn',options,played?'Finish your turn':'Play a Des','Use up to one Trick and one food before or after your Des.',{played,usedFood,usedTrick})
   if(action.done)break
   if(action.play!==undefined){played=true;yield* use(action.play)}
   if(action.food!==undefined){usedFood=true;yield* use(action.food);trash.push(g.using);g.using=null}
   if(action.trick!==undefined){
    usedTrick=true;g.using=remove(tricks,action.trick)
    yield* use(g.using)
    g.trickTrash.push(g.using);g.using=null
   }
  }
  const groups=trios(row,bank[i])
  if(groups.length){
   const group=yield ask('bank',[null,...groups],'Bank a seven','Lock one new trio or keep your live team.',{ })
   if(group){
    for(const id of group)remove(row,id)
    bank[i].push(group);log(i,'banked '+signature(group).split('').join(' + '),group[0])
   }
  }
  draw(h,3-h.length)
  draw(tricks,3-tricks.length,true)
  if(t%4===3){
   const top=Math.max(...bank.map(b=>b.length))
   if(top===3||g.round===15){
    g.stalled=top<3
    g.winners=seats.filter(j=>bank[j].length===top)
    return
   }
  }
 }
}
