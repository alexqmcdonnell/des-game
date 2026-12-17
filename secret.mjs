// Secret Des. Suspect numbers 1–8 index a physically separate identity deck.
const seats=[0,1,2,3],names=['Host','Ruby','Miles','Vera']
const cast=['Doctor','DJ','Costco','Ref','Jockey','Home Inspector','Dinner','Spreadsheet']
const art=[0,1,2,4,6,7,9,12]
const colors=['#982634','#612592','#176447','#984009','#985126','#243a65','#963451','#235373']
const ident=cast.map((role,k)=>({name:role+' Des',art:art[k],color:colors[k],badge:String(k+1),suit:'Identity',text:'Keep this identity secret. Only one copy exists.'}))
const tests=['1458',null,'1256',null,'1357',null,'1234','1278']
const full=255, bit=x=>1<<x, ids=cast.map((_,x)=>x), members=m=>ids.filter(x=>m&bit(x))
const digits=m=>members(m).map(x=>x+1).join(' ')
const masks=tests.map(s=>s?ids.reduce((m,x)=>s.includes(x+1)?m|bit(x):m,0):0)
const DJ=1,REF=3,INSPECT=5
const powers=ident.map((c,x)=>({...c,suit:'Lead',text:masks[x]?
 'Privately check if a rival is '+digits(masks[x]).replaceAll(' ', ', ').replace(/, (\d)$/, ' or $1')+'. Then guess their identity.':
 x===DJ?'Shuffle your identity with the spares. Draw a new one. Guess any rival.':
 x===REF?'Guess a rival’s identity twice. Stop at the first hit.':
 'Privately see a rival’s identity. No guess this turn.'}))
const copies=[4,5,4,5,4,5,4,4]
const goal=3,limit=12
export const meta={
 title:'Secret Des',inspiration:'Love Letter',goal:'Unmask three rivals. You can solve the same rival again.',
 rules:[
 'Keep one numbered identity face down. Four different identities are in play. Four stay hidden in reserve. Your three hand cards are leads from a separate deck. Their numbers do not give away your identity.',
 'Play one lead and pick a rival. Most leads privately tell you whether their number belongs to a group of four. Guess one of their remaining identities. Your notebook remembers clues and rules out impossible guesses.',
 'Home Inspector sees the exact answer but gives up this turn’s guess. DJ shuffles your identity with the four spares before you guess, erasing clues about you. Ref lets you try twice against one rival.',
 'A miss rules out that number for everyone. A hit scores one case. The exposed player shuffles their identity with the spares and draws again. The same identity can come back. Refill to three leads. Recycle used leads when needed.',
 'Finish the round when someone solves three cases, or after 12 rounds. Most cases wins. Break ties in favor of whoever was exposed fewest times. If still tied, share victory.'
 ],guide:powers
}
function shuffle(a,rng){
 for(let k=a.length-1;k>0;k--){const j=Math.floor(rng()*(k+1));[a[k],a[j]]=[a[j],a[k]]}
 return a
}
export function create(rand=Math.random,first=0){
 const reserve=shuffle(ids.slice(),rand),deck=shuffle(ids.flatMap(x=>Array(copies[x]).fill(x)),rand)
 const secret=reserve.splice(0,4)
 return {rand,first,secret,reserve,deck,trash:[],hands:seats.map(()=>deck.splice(0,3)),score:[0,0,0,0],
  notes:seats.map(i=>seats.map(j=>i===j?bit(secret[i]):full^bit(secret[i]))),
  caught:[0,0,0,0],heat:[0,0,0,0],round:1,winners:[],log:[]}
}
// Enforce unique identities. A set of k players restricted to k suspects
// rules those suspects out for everybody else (Hall's marriage theorem).
function deduce(row){
 let changed
 do{
  changed=false
  for(let s=1;s<15;s++){
   let union=0,count=0
   for(const j of seats)if(s&bit(j)){union|=row[j];count++}
   if(pop[union]!==count)continue
   for(const j of seats)if(!(s&bit(j))&&(row[j]&union)){
    row[j]&=~union;changed=true
   }
  }
 }while(changed)
}
const pop=Array.from({length:256},(_,x)=>members(x).length)
function reset(g,j){
 g.reserve.push(g.secret[j]);g.secret[j]=shuffle(g.reserve,g.rand).pop()
 g.heat[j]=0
 for(const i of seats){
  g.notes[i][j]=i===j?bit(g.secret[j]):full
  deduce(g.notes[i])
 }
}
export function view(g,me){
 return {round:g.round,status:'Round '+g.round+' of '+limit,
 players:seats.map(i=>({score:g.score[i]+'/3',detail:'Caught '+g.caught[i]+' · '+(i===me?'Secret #'+(g.secret[i]+1):'Maybe '+digits(g.notes[me][i])),
 cards:i===me?[ident[g.secret[i]]]:members(g.notes[me][i]).length===1?[ident[members(g.notes[me][i])[0]]]:[]})),
 hand:g.hands[me].map(x=>powers[x]),center:ident,
 caption:'Suspect lineup',note:'Your private notebook shows possible numbers at each seat. You are #'+(g.secret[me]+1)+' '+cast[g.secret[me]]+'.'}
}
export function* play(g){
 for(let t=0;t<limit*4;t++){
  const i=(g.first+t)%4
  g.round=1+Math.floor(t/4)
  const log=(msg,card)=>g.log.unshift({i,msg,card})
  const rivals=seats.filter(j=>j!==i),hand=g.hands[i]
  const index=yield {i,title:'Play a lead',hint:'Pick a clue, reveal a secret or change your disguise.',type:'lead',
   options:hand.map((a,k)=>({label:powers[a].name,desc:powers[a].text,hand:k,card:powers[a]}))}
  const [a]=hand.splice(index,1)
  g.trash.push(a)
  if(a===DJ)reset(g,i)
  log('played '+powers[a].name+(a===DJ?' and changed identity.':'.'),powers[a])
  const j=rivals[yield {i,title:'Choose a rival',hint:a===DJ?'Your new identity is #'+(g.secret[i]+1)+'. Guess a rival.':powers[a].text,type:'target',a,
   options:rivals.map(target=>({label:names[target],target,desc:'Possible numbers · '+digits(g.notes[i][target])}))}]
  let clue=''
  if(masks[a]||a===INSPECT){
   const yes=!!(masks[a]&bit(g.secret[j]))
   const mask=a===INSPECT?bit(g.secret[j]):yes?masks[a]:full^masks[a]
   g.notes[i][j]&=mask;deduce(g.notes[i])
   g.heat[j]+=a===INSPECT?4:1
   log('investigated '+names[j]+(a===INSPECT?' and saw their identity.':' privately.'),powers[a])
   clue=names[j]+(yes?' is in ':' is outside ')+'the group '+digits(masks[a])+'. '
   if(a===INSPECT){
    const c=ident[g.secret[j]]
    yield {i,title:'Secret revealed',hint:names[j]+' is '+c.name+'. Guess next turn unless their identity changes.',type:'peek',options:[{label:'Remember and end turn',card:c}]}
   }
  }
  for(let tries=a===INSPECT?0:a===REF?2:1;tries>0;tries--){
   const possible=members(g.notes[i][j])
   const x=possible[yield {i,type:'guess',j,title:'Who is '+names[j]+'?',hint:clue+(tries===2?'Two tries.':'One guess. A miss is public.'),
    options:possible.map(k=>({label:ident[k].name,card:ident[k]}))}]
   if(g.secret[j]===x){
    g.score[i]++;g.caught[j]++
    log('unmasked '+names[j]+' as '+ident[x].name+'! +1 case. '+names[j]+' drew a fresh identity.',ident[x])
    reset(g,j);break
   }
   for(const row of g.notes){row[j]&=~bit(x);deduce(row)}
   log('missed. '+names[j]+' is not '+ident[x].name+'.',ident[x])
   clue='Try once more. '
  }
  if(!g.deck.length)g.deck=shuffle(g.trash.splice(0),g.rand)
  hand.push(g.deck.pop())
  if(t%4===3&&(Math.max(...g.score)>=goal||g.round===limit)){
   const leaders=seats.filter(k=>g.score[k]===Math.max(...g.score))
   const fewest=Math.min(...leaders.map(k=>g.caught[k]))
   g.winners=leaders.filter(k=>g.caught[k]===fewest)
   if(leaders.length>g.winners.length)log('finished the round. Fewest times caught broke the tie.')
   return
  }
 }
}
// Estimate likelihood by counting assignments consistent with my notebook.
// Do not read another hand, secret, notes, or the reserve.
function estimates(g,i){
 const rivals=seats.filter(j=>j!==i),[a,b,c]=rivals
 const weight=seats.map(()=>ids.map(()=>0)),row=g.notes[i]
 let total=0
 for(const x of members(row[a]))for(const y of members(row[b])){
  if(y===x)continue
  const rem=row[c]&~(bit(x)|bit(y)),ways=pop[rem]
  weight[a][x]+=ways;weight[b][y]+=ways;total+=ways
  for(const z of ids)if(rem&bit(z))weight[c][z]++
 }
 for(const j of rivals)weight[j]=weight[j].map(w=>w/total)
 return weight
}
function best(scores,rng){
 let value=-Infinity,index=0
 for(let k=0;k<scores.length;k++){
  const n=scores[k]+rng()*.0001
  if(n>value){value=n;index=k}
 }
 return index
}
export function bot(g,q,style='detective'){
 const {i,type,options}=q
 if(options.length===1)return 0
 if(style==='random')return Math.floor(g.rand()*options.length)
 const probs=estimates(g,i)
 if(type==='guess'){
  const candidates=members(g.notes[i][q.j])
  return best(candidates.map(x=>probs[q.j][x]),g.rand)
 }
 const final=g.round===limit||Math.max(...g.score)>=goal
 function plan(a,j){
  const weights=probs[j],sorted=weights.slice().sort((a,b)=>b-a)
  const hit=a===INSPECT?0:a===DJ?sorted[0]:a===REF?sorted[0]+sorted[1]:
   Math.max(...weights.map((w,k)=>masks[a]&bit(k)?w:0))+Math.max(...weights.map((w,k)=>masks[a]&bit(k)?0:w))
  if(final||style==='rush')return hit
  const danger=g.heat[i]
  const soon=g.score[i]===goal-1||Math.max(...g.score)>=goal-1
  const edge=a===INSPECT?(style==='peek'?.93:soon?.29:.49)*(1-sorted[0]):
   a===DJ?(danger>=4?.42:danger*.085):masks[a]?.12*(1-hit):0
  return hit+edge-.012*g.heat[j]
 }
 if(type==='target')return best(options.map(o=>plan(q.a,o.target)),g.rand)
 return best(g.hands[i].map(a=>Math.max(...seats.filter(j=>j!==i).map(j=>plan(a,j)))),g.rand)
}
export function speech(g,q,k){
 const {i,type}=q
 if(type==='guess'){
  if(g.score[i]===goal-1)return 'One more hit gets me to three cases.'
  if(q.hint.startsWith('Try once'))return 'That miss ruled one out. I get a second guess.'
  return 'I’m counting how many ways each suspect fits the clues.'
 }
 if(type==='peek')return 'I’ll need to act before they change disguises.'
 if(type==='target'){
  const j=q.options[k].target,who=j?names[j]:'you'
  if(q.a===INSPECT)return 'I’ll give up my guess to see '+(j?who+'’s':'your')+' identity.'
  if(q.a===REF)return 'I get two tries against '+who+' if the first misses.'
  if(q.a===DJ)return 'Fresh disguise. Now I’ll try to catch '+who+'.'
  return 'I’ll test '+who+' against the group on my card.'
 }
 const a=g.hands[i][k]
 if(a===DJ)return g.heat[i]?'I’m wiping out their clues about me before I guess.':'I’ll change disguises and still get a guess.'
 if(a===REF)return 'Two guesses give me a better shot at a case.'
 if(a===INSPECT)return 'I’m trading this guess for a look at the answer.'
 return 'I’ll check the group '+digits(masks[a]).split(' ').join(', ')+' to narrow my guess.'
}
