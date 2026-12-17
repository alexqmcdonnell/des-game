// A pair is two different roles in the same club. One matching copy of
// each is protected. Surplus copies remain exposed and can pay a bill.
export const clubs=[
 ['Nightlife',1,11],['Checkup',0,7],['Food',2,9],
 ['Adventure',3,6],['Court',4,8],['Ice',5,10]
]
const club=id=>clubs.find(([,a,b])=>a===id||b===id)
const partner=id=>club(id)?.slice(1).find(x=>x!==id)
function complete(row){return clubs.filter(([,a,b])=>row.includes(a)&&row.includes(b))}
function remove(a,x){
 const k=a.indexOf(x)
 if(k<0)throw Error('Card missing: '+x)
 return a.splice(k,1)[0]
}
function exposed(row){
 const loose=row.slice()
 for(const [,a,b] of complete(row)){remove(loose,a);remove(loose,b)}
 return loose
}
const uniq=a=>[...new Set(a)]
function shuffle(a,rng){
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
const catalog=[
 ['Doctor Des',6,2,'Second Chance','Take one discarded Des into hand. If none, draw one.'],
 ['DJ Des',6,2,'Remix','Trade your remaining hand for three new cards.'],
 ['Costco Des',6,1,'Buy in Bulk','Draw two cards.'],
 ['Disney Des',6,2,'FastPass','Take one extra play. Limit one bonus play per turn.'],
 ['Ref Des',6,2,'Offside','Return one exposed Des to a rival’s hand.'],
 ['Defender Des',6,2,'Not Today','Draw one. Or discard from hand when attacked to block.'],
 ['Jockey Des',6,1,'Photo Finish','Draw one. If it’s a Des, draw another.'],
 ['Home Inspector Des',6,1,'Inspection','Charge one rival $2.'],
 ['Pickleball Des',6,1,'Serve','Charge one rival $1. Charge $3 if you have Ref.'],
 ['Dinner Des',6,1,'Check Please','Collect $2 from one rival.'],
 ['Curling Des',6,2,'Takeout','Swap one of your exposed Deses for a rival’s.'],
 ['Bartender Des',6,1,'Happy Hour','Draw one. Draw two instead if you have DJ.'],
 ['Hostile Takeover',6,2,'Audit','Steal one exposed Des from a rival.'],
 ['Pizza',6,3,'Cash','Deposit $3 in your bank.'],
 ['Carrot Cake',6,5,'Cash','Deposit $5 in your bank.'],
 ['Switcheroo',4,2,'Trade','Swap one of your exposed Deses for a rival’s.'],
 ['Rain Check',4,2,'Take Back','Return one exposed Des to a rival’s hand.'],
 ['Double Shift',4,2,'Overtime','Draw two and take one bonus play. Limit one per turn.'],
 ['Party Crash',5,2,'Rent','Collect $2 plus $1 per complete club from one rival.'],
 ['Full House',5,2,'Rent','Collect $1 per different club you have started, complete or not.']
]
const colors=['#652497','#a90d38','#186235','#15489b','#a44200','#106477']
const art=[12,13,14,10,4,3,11,9]
const cards=catalog.map(([name,count,value,power,text],id)=>{
 const team=club(id)
 const suit=team?team[0]:[13,14].includes(id)?'Money':'Action'
 return {id,name,count,value,power,art:id<12?id:art[id-12],suit,badge:'$'+value,
  color:team?colors[clubs.indexOf(team)]:suit==='Money'?'#36592f':'#2e2745',
  text:(team?'Pair with '+catalog[partner(id)][0]+'. ':'')+text}
})
export const meta={
 title:'Des Club Deal',inspiration:'Monopoly Deal',
 goal:'Complete three different clubs. Each needs its two named Deses.',
 rules:[
 'Deal three each. In round one, draw 1, 2, 2 or 3 after your first play, in seating order. Later rounds start with a draw of two, or five with an empty hand. Play up to two cards, then discard down to seven. You can end early.',
 'A Des joins your table and uses its power right away. With no legal target, draw one instead. One copy of each partner makes a protected pair. Extras stay exposed. Three different pairs win immediately, even on someone else’s turn.',
 'Spend a play to bank a Money or Action card for its dollar amount. You can instead use an Action once and discard it. Cards in the bank only pay bills. Deses never go in the bank.',
 'Charge one rival. They choose which bank cards to pay first, then exposed Deses if still short. Move payments to the matching area of the creditor’s table. No change and no remaining debt. You never pay from hand.',
 'Only exposed Deses can be taken, swapped or returned. Transferred cards never fire. When targeted, discard a Defender from hand to cancel the entire attack. A Defender already on the table can’t block.',
 'Finish the resolving play before checking victory. If a swap finishes both players, they share the win. After 20 rounds, most clubs wins, then most banked dollars. Equal scores share the win.'
 ],guide:cards
}
const seats=[0,1,2,3],names=['Host','Ruby','Miles','Vera']
const title=id=>cards[id].name
const dollars=stack=>stack.reduce((n,x)=>n+cards[x].value,0)
const payables=(g,i)=>[...g.bank[i],...exposed(g.rows[i])]
const attackType=c=>({4:'bounce',7:'bill',8:'bill',9:'bill',10:'swap',12:'steal',15:'swap',16:'bounce',18:'bill',19:'bill'})[c]
const amount=(g,i,c)=>c===8?(g.rows[i].includes(4)?3:1):c===19?new Set(g.rows[i].map(club)).size:c===18?2+complete(g.rows[i]).length:2
function targets(g,i,c){
 const type=attackType(c)
 if(c===19&&!g.rows[i].length)return []
 if(type==='swap'&&!exposed([...g.rows[i],...(c===10?[10]:[])]).length)return []
 return seats.filter(j=>i!==j&&(type==='bill'?payables(g,j):exposed(g.rows[j])).length)
}
export function create(rand=Math.random,first=0){
 const deck=shuffle(cards.flatMap(c=>Array(c.count).fill(c.id)),rand)
 return {rand,first,deck,hands:seats.map(()=>deck.splice(0,3)),rows:seats.map(()=>[]),
  bank:seats.map(()=>[]),trash:[],log:[],winners:[],round:1,turn:first,using:null}
}
function tableCard(id,locked){
 return {...cards[id],suit:locked?'✓ '+cards[id].suit:cards[id].suit}
}
export function view(g,me){
 return {round:g.round,status:g.deck.length+' in deck',players:seats.map(i=>{
  const row=g.rows[i],sets=complete(row)
  return {score:sets.length+'/3',detail:g.hands[i].length+' in hand · $'+dollars(g.bank[i])+' banked',
   cards:[...sets.flatMap(([,a,b])=>[tableCard(a,true),tableCard(b,true)]),
    ...exposed(row).map(x=>tableCard(x,false)),...g.bank[i].map(id=>({...cards[id],suit:'Bank',text:'Banked for $'+cards[id].value+'. Can only pay bills.'}))]}
 }),hand:g.hands[me].map(x=>cards[x]),center:g.trash.slice(-3).reverse().map(x=>cards[x]),
 caption:'Latest discards',note:'✓ marks a protected pair. Complete three different clubs.'}
}
export function* play(g){
 const {rows,bank,hands,deck,trash}=g
 function log(i,msg,id){g.log.unshift({i,msg,...(id===undefined?{}:{card:cards[id]})})}
 function draw(i,n){
  const received=[]
  while(n-->0){
   if(!deck.length)deck.push(...shuffle(trash.splice(0),g.rand))
   if(!deck.length)break
   const id=deck.pop();hands[i].push(id);received.push(id)
  }
  log(i,'drew '+received.length+' card'+(received.length===1?'':'s')+'.')
  return received
 }
 function* ask(i,type,title,hint,options,c){
  const idx=yield {i,type,title,hint,options,c}
  return options[idx]
 }
 const pick=(id,label,extra={})=>({id,card:cards[id],label,...extra})
 for(let t=0;t<80;t++){
  const i=g.turn=(g.first+t)%4,h=hands[i],r=rows[i]
  g.round=Math.floor(t/4)+1
  if(t>=4)draw(i,h.length?2:5)
  let left=2,bonus=false,opening=t<4
  function* attack(c){
   const type=attackType(c),bill=type==='bill'?amount(g,i,c):0
   const rivals=seats.filter(j=>j!==i&&(bill?payables(g,j):exposed(rows[j])).length)
   const own=exposed(r)
   if(!rivals.length||type==='swap'&&!own.length){log(i,'found no legal target.');draw(i,1);return}
   const verb={bill:'Charge $'+bill,swap:'Swap',steal:'Steal',bounce:'Return'}[type]
   const opts=rivals.flatMap(target=>bill?[{target,label:names[target],desc:'$'+dollars(bank[target])+' in bank'}]:
    uniq(exposed(rows[target])).map(id=>pick(id,names[target]+' · '+title(id),{target})))
   const {target:j,id:x}=yield* ask(i,'target',verb,'Choose a rival'+(bill?' to pay rent.':' and an exposed Des.'),opts,c)
   const other=rows[j],k=hands[j]
   const out=type==='swap'?(yield* ask(i,'swap','Give a Des','Choose your half of the trade.',uniq(own).map(id=>pick(id,title(id),{target:j,take:x})),c)).id:null
   const intent=bill?'a $'+bill+' bill':type==='swap'?title(out)+' for '+title(x):verb.toLowerCase()+' '+title(x)
   log(i,'targeted '+names[j]+' with '+intent+'.',c)
   if(k.includes(5)){
    const answer=yield* ask(j,'defend','Use Defender?',names[i]+' played '+title(c)+' • '+intent,
     [pick(5,'Block attack',{hand:k.indexOf(5),block:true,target:i,bill,x}),{label:'Let it happen',block:false}],c)
    if(answer.block){trash.push(remove(k,5));log(j,'discarded Defender to block '+title(c)+'.',5);return}
    log(j,'let the attack through.')
   }
   if(bill){
    let debt=bill
    while(debt>0){
     const cash=bank[j].length>0,available=cash?bank[j]:exposed(other)
     if(!available.length)break
     const {id}=yield* ask(j,'pay','Pay $'+debt+' to '+names[i],cash?'Pay from your bank. No change.':'No cash left. Pay with an exposed Des.',
      uniq(available).map(id=>pick(id,title(id)+' · $'+cards[id].value,{target:i,debt})),c)
     remove(cash?bank[j]:other,id);(cash?bank[i]:r).push(id)
     debt-=cards[id].value
     log(j,'paid '+names[i]+' with '+title(id)+' ($'+cards[id].value+').',id)
    }
    if(debt>0)log(j,'ran out of assets. $'+debt+' waived.')
   }else{
    remove(other,x)
    if(type==='swap'){remove(r,out);other.push(out);r.push(x);log(i,'traded '+title(out)+' for '+title(x)+'.',x)}
    if(type==='steal'){r.push(x);log(i,'took '+title(x)+' from '+names[j]+'.',x)}
    if(type==='bounce'){k.push(x);log(i,'sent '+title(x)+' back to '+names[j]+'’s hand.',x)}
   }
  }
  while(left&&h.length){
   const options=[]
   h.forEach((id,hand)=>{
    if(id<12||![13,14].includes(id)&&(!attackType(id)||targets(g,i,id).length)){
     options.push(pick(id,(id<12?'Play ':'Use ')+title(id),{hand,mode:'play'}))
    }
    if(id>=12)options.push(pick(id,'Bank $'+cards[id].value,{hand,mode:'bank'}))
   })
   options.push({label:'End turn',mode:'end'})
   const choice=yield* ask(i,'move',left+' play'+(left===1?'':'s')+' left',opening?'Play a card to draw '+[1,2,2,3][t]+'.':'Play a Des, use an action or bank money.',options)
   if(choice.mode==='end'){log(i,'ended early.');break}
   left--
   const takeOpening=()=>{if(opening){draw(i,[1,2,2,3][t]);opening=false}}
   const c=remove(h,choice.id)
   if(choice.mode==='bank'){bank[i].push(c);log(i,'banked '+title(c)+' for $'+cards[c].value+'.',c);takeOpening();continue}
   if(c<12)r.push(c)
   else g.using=c
   log(i,'played '+title(c)+'.',c)
   if(attackType(c))yield* attack(c)
   if(c===0){
    const opts=uniq(trash.filter(x=>x<12)).map(id=>pick(id,title(id)))
    if(opts.length){
     const {id}=yield* ask(i,'recover','Recover a Des','Take a discarded Des into hand.',opts,c)
     h.push(remove(trash,id));log(i,'recovered '+title(id)+'.',id)
    }else draw(i,1)
   }
   if(c===1){log(i,'discarded '+h.length+' cards for a new hand.',c);trash.push(...h.splice(0));draw(i,3)}
   if(c===2||c===17)draw(i,2)
   if(c===3||c===17){
    if(!bonus){bonus=true;left++;log(i,'earned an extra play.',c)}
    else log(i,'already used the bonus play.',c)
   }
   if(c===5)draw(i,1)
   if(c===6){
    const [x]=draw(i,1)
    if(x!==undefined){log(i,'revealed '+title(x)+'.',x);if(x<12)draw(i,1)}
   }
   if(c===11)draw(i,r.includes(1)?2:1)
   if(g.using!==null){trash.push(c);g.using=null}
   takeOpening()
   g.winners=seats.filter(j=>complete(rows[j]).length>=3)
   if(g.winners.length)return
  }
  while(h.length>7){
   const {id}=yield* ask(i,'discard','Discard to seven','Choose a card to discard.',h.map((id,hand)=>pick(id,title(id),{hand})))
   trash.push(remove(h,id));log(i,'discarded '+title(id)+'.',id)
  }
 }
 const score=i=>complete(rows[i]).length*1000+dollars(bank[i])
 g.winners=seats.filter(i=>score(i)===Math.max(...seats.map(score)))
}
// Only public assets and the acting seat's hand are evaluated.
export function bot(g,q,policy='balanced'){
 const {i,options}=q,r=g.rows[i],h=g.hands[i],bank=dollars(g.bank[i])
 const pressure=policy==='raid'?1.5:policy==='sprint'?.6:1
 const join=(row,id)=>!row.includes(id)&&row.includes(partner(id))
 const two=complete(r).length===2
 function worth(id){
  if(id>=12)return id===12?10:id===17?9:id===15?6:3
  if(join(r,id))return two?100:18
  if(r.includes(id))return 1
  return h.includes(partner(id))?11:6
 }
 function evaluate(o){
  const {id,target:j}=o
  if(q.type==='defend'){
   if(!o.block)return 0
   if(o.bill&&dollars(g.bank[i])>=o.bill&&h.length<5)return -1
   return 1
  }
  if(q.type==='target'){
   const row=g.rows[j],lead=complete(row).length
   if(id===undefined){
    const cash=dollars(g.bank[j])
    return lead*2+(cash<amount(g,i,q.c)?Math.max(0,...exposed(row).map(worth)):0)+Math.min(3,cash)
   }
   if([4,16].includes(q.c))return lead*4+(id===5?-2:0)+(id===1?2:0)
   return worth(id)+lead*2
  }
  if(q.type==='swap'||q.type==='pay'){
   const risk=join(g.rows[j],id)?(complete(g.rows[j]).length===2?100:9):0
   if(id>=12)return -Math.abs(cards[id].value-o.debt)
   return -risk-(h.includes(partner(id))?8:0)+(r.filter(x=>x===id).length>1?3:0)+cards[id].value
  }
  if(q.type==='recover')return worth(id)+(id===5?2:0)
  if(q.type==='discard')return -worth(id)+(h.indexOf(id)!==h.lastIndexOf(id)?10:0)
  if(o.mode==='end')return 0
  if(o.mode==='bank')return (bank?1:policy==='guard'?7:4)+cards[id].value*.45
  let v=id<12?worth(id):0
  if(id===1&&h.some(x=>x!==1&&worth(x)>9))v-=8
  if(id===17)v=12
  if(id===3)v+=4
  if(id===5&&v<10)v-=4
  if([2,6,11].includes(id))v+=1
  if(attackType(id)){
   const victims=targets(g,i,id)
   if(victims.length){
    const loose=victims.flatMap(j=>exposed(g.rows[j]))
    const match=loose.some(x=>join(r,x))
    if(id===12)v=match?(two?110:21):8
    if(id===10||id===15)v+=match?12:1
    if(attackType(id)==='bill')v+=pressure*(victims.some(j=>dollars(g.bank[j])<amount(g,i,id))?6:2)
    if([4,16].includes(id))v+=pressure*3
   }
  }
  return v
 }
 let pick=0,top=-Infinity
 options.forEach((o,k)=>{const v=evaluate(o)+g.rand()*.05;if(v>top){top=v;pick=k}})
 return pick
}

export function speech(g,q,index){
 const o=q.options[index],id=o.id,row=g.rows[q.i]
 const adds=x=>row.includes(partner(x))&&!row.includes(x)
 if(q.type==='defend'){
  if(!o.block)return 'I can cover this from the bank.'
  return o.bill?'I’ll block the bill to protect my team.':'Defender keeps my lineup intact.'
 }
 if(q.type==='target'){
  const name=names[o.target],cash=dollars(g.bank[o.target])
  if(id===undefined)return cash<amount(g,q.i,q.c)&&exposed(g.rows[o.target]).length
    ?name+'’s cash won’t cover it. I want a Des.'
    :'I’ll collect rent from '+name+' to build my bank.'
  if(q.c===4||q.c===16)return 'I’ll make '+name+' spend a play to bring that Des back.'
  if(adds(id))return 'I want '+title(id)+' to finish '+cards[id].suit+'.'
  return complete(g.rows[o.target]).length===2
    ?name+' needs one club. I’m taking a spare.'
    :'I’ll take '+title(id)+' and build toward '+cards[id].suit+'.'
 }
 if(q.type==='pay'){
  if(id>=12)return cards[id].value>=o.debt?'This pays the bill and protects my team.':'Cash first. I want to keep my teammates.'
  if(row.filter(x=>x===id).length>1)return 'I can pay with a spare and keep my pair.'
  return 'Out of cash. I have to give up a teammate.'
 }
 if(q.type==='swap')return 'I’ll trade '+title(id)+' for '+title(o.take)+'.'
 if(q.type==='recover')return adds(id)?'I can use that to complete '+cards[id].suit+'.':'I’ll recover '+title(id)+' for later.'
 if(q.type==='discard')return 'I’m clearing space for better plays.'
 if(o.mode==='end')return 'I’ll save my cards for the next round.'
 if(o.mode==='bank')return 'That gives me $'+(dollars(g.bank[q.i])+cards[id].value)+' against rent.'
 if(adds(id))return complete(row).length===2?'That’s my third club!':'That locks in my '+cards[id].suit+' pair.'
 if(id<12&&row.includes(id))return 'I’ll use a spare for its power.'
 if(id===5||id===6)return 'I’m setting up a '+cards[id].suit+' pair.'
 return ['I’ll search the discards for a partner.','I want three fresh chances at a pair.','Two draws should help me find a partner.','I’m going for an extra play.','I want to slow down a rival.','I’ll put Defender on the table and draw.','I’m hoping to draw twice.','I’ll charge rent to put a team at risk.','Time to put pressure on a bank.','I’ll collect $2 to shore up my bank.','I’m looking for a better pairing.','I’ll draw for my next pair.','I want a teammate without spending cash.','','','I’m trading for a better fit.','I’ll delay a rival’s next pair.','Two more cards and another shot at a pair.','My clubs can bring in rent.','I’ll turn my open clubs into rent.'][id]
}
