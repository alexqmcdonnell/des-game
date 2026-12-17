export const cards=[
 ['Doctor',1,'Take any discard into your hand. If none, draw 2.'],
 ['DJ',0,'Discard your whole hand. Draw 5.'],
 ['Costco',0,'Draw 3 cards.'],
 ['Disney',2,'Play a common Des from your hand now. Its power fires too.'],
 ['Ref',2,'Discard any one Des from a rival’s team.'],
 ['Officer',1,'Block the next attack on you. Turn this card sideways when used.'],
 ['Jockey',0,'Reveal the top card. Keep it. If it’s common, draw 2 more.'],
 ['Home Inspector',1,'Look at a rival’s hand. Take 1 card. They draw 1.'],
 ['Pickleball',1,'Return a rival’s newest Des to their hand, unless it’s Pickleball.'],
 ['Dinner',0,'Draw 2 cards. Draw 2 more if this is your first Des.'],
 ['Curling',2,'Take a Des you lack from a rival who led you by 2 or more before this play.'],
 ['Bartender',1,'Reveal 3 cards. Choose a rival to keep 1. Keep 2 and draw 1.']
].map(([name,tier,text],id)=>({name:name+' Des',tier,text,id,count:[9,5,3][tier],rarity:['Common','Uncommon','Rare'][tier]}))
export const seats=[0,1,2,3], names=['You','Ruby','Miles','Vera']
const powers=['Resuscitate','Remix','Buy in Bulk','FastPass','Flag on the Play','Security System','Photo Finish','Just a Quick Look','Kitchen Violation','Anything Gluten-Free?','Takeout','Soft Drink Special']
cards.forEach((card,i)=>card.power=powers[i])
const unique=a=>[...new Set(a)],remove=(a,c)=>a.splice(a.indexOf(c),1)[0]
export function create(rand=Math.random){
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 const deck=shuffle(cards.flatMap(c=>Array(c.count).fill(c.id)))
 const hands=seats.map(i=>{let h=[];while(h.length<2)h.push(remove(deck,deck.find(c=>!cards[c].tier&&!h.includes(c))))
 return shuffle([...h,...deck.splice(0,[1,1,2,3][i])])})
 return {hands,deck,rand,shuffle,rows:seats.map(()=>[]),shield:seats.map(()=>false),trash:[],round:1,turn:0,log:[],winners:[]}
}
export function targets(g,i,c,before){
 const options=[]
 for(const j of seats){
  const r=g.rows[j]
  if(j===i||r.length>=6)continue
  if(c===7)options.push({j})
  if(c===8&&r.length&&r.at(-1)!==8)options.push({j,x:r.at(-1)})
  if(c===4||c===10&&r.length>=before+2)
   for(const x of r)if(c===4||!g.rows[i].includes(x))options.push({j,x})
 }
 return options
}
export function* play(g){
 const {rows,hands,trash,shield}=g
 function draw(i,n=1){
  while(n-->0){
   if(!g.deck.length)g.deck=g.shuffle(trash.splice(0))
   if(!g.deck.length)break
   hands[i].push(g.deck.pop())
  }
 }
 for(let t=0;;t++){
  const i=g.turn=t%4,h=hands[i],r=rows[i]
  g.round=1+Math.floor(t/4)
  const ask=(type,options)=>({type,options:unique(options),i})
  const log=(msg,c)=>g.log.unshift({i,msg,c,round:g.round})
  let c=yield ask('play',h)
  for(;;){
   const before=r.length
   remove(h,c)
   if(r.includes(c))trash.push(remove(r,c))
   r.push(c)
   log('played '+cards[c].name,c)
   if(c===5)shield[i]=true
   if(c===0){
    if(!trash.length)draw(i,2)
    else {let x=yield ask('revive',trash.slice().reverse());h.push(remove(trash,x));log('recovered '+cards[x].name,x)}
   }
   if(c===1){trash.push(...h.splice(0));draw(i,5)}
   if(c===2)draw(i,3)
   if(c===9)draw(i,before?2:4)
   if(c===11){
    draw(i,3)
    g.tray=h.splice(-3)
    const j=yield ask('offer',seats.filter(j=>j!==i))
    const x=yield {i:j,type:'drink',options:unique(g.tray)}
    hands[j].push(remove(g.tray,x)); h.push(...g.tray)
    log('served '+cards[x].name+' to '+(j?names[j]:'you'),x)
    delete g.tray;draw(i)
   }
   if(c===6){
    draw(i)
    const x=h.at(-1)
    log('revealed '+cards[x].name,x)
    if(!cards[x].tier)draw(i,2)
   }
   if(c===3){
    const common=h.filter(x=>!cards[x].tier)
    if(common.length){c=yield ask('bonus',common);continue}
    log('had no common to play')
   }
   if([4,7,8,10].includes(c)){
    const opts=targets(g,i,c,before)
    if(opts.length){
     const {j,x}=yield ask('attack',opts)
     const victim=j?names[j]:'you'
     if(shield[j]){shield[j]=false;log('was blocked by '+victim,5)}
     else if(c===7){
      const k=hands[j]
      const pick=yield {...ask('inspect',unique(k)),j,shown:k.slice()}
      h.push(remove(k,pick));draw(j)
      log('took a card from '+victim)
     }else{
      remove(rows[j],x)
      if(x===5)shield[j]=false
      if(c===4)trash.push(x)
      if(c===8)hands[j].push(x)
      if(c===10)r.push(x)
      log(({4:'discarded ',8:'bounced ',10:'stole '})[c]+cards[x].name+' from '+victim,x)
     }
    }else {draw(i,2);log('had no target and drew 2')}
   }
   break
  }
  while(h.length>4){
   let x=yield ask('discard',h)
   trash.push(remove(h,x));log('discarded '+cards[x].name,x)
  }
  draw(i,4-h.length)
  if(r.length>=6){
   g.winners=seats.filter(j=>rows[j].length>=6)
   if(g.winners.length)return
  }
 }
}
