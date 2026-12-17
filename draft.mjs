// A 72-card draft. The art IDs refer to Des illustrations only.
import {cards} from './roles.mjs'
const seats=[0,1,2,3], names=['You','Ruby','Miles','Vera']
const suits=[
 {suit:'Party',badge:'P',color:'#923451',text:'Different Party roles score 1, 4, 7 or 11 total. Repeats add nothing.'},
 {suit:'Crew',badge:'C',color:'#164c86',text:'Every two Crew score 5. They can be the same role.'},
 {suit:'Sports',badge:'S',color:'#006351',text:'1 point each. Most Sports earns 4 extra. Tied leaders get 2 each.'}
]
const family=[1,0,0,0,2,1,2,1,2,0,2,0,1]
const face=family.map((s,art)=>({art,name:cards[art].name,...suits[s]}))
const deckList=face.flatMap(({art})=>Array(cards[art].count).fill(art))
const art=c=>face[c]
const name=c=>face[c].name
const flow=g=>g.round===2?-1:1
const next=(g,i)=>(i+flow(g)+4)%4
const points=n=>n+' pt'+(n===1?'':'s')
export const meta={
 title:'Des After Hours', inspiration:'Sushi Go!',
 goal:'Draft three lineups of four Deses. Highest total score wins.',
 rules:[
 'Use all 72 numbered Deses. Ignore their original rules and numbers. Deal three cards each. Everyone secretly picks one. Reveal together, keep your pick face up, pass the other two and draw one fresh card. Pass clockwise in rounds 1 and 3, counterclockwise in round 2.',
 'After four picks, score your lineup and set it aside. Discard your two unused cards instead of passing. Start the next round with three fresh cards. After round 3 the highest total wins, sharing ties.',
 'Party rewards different names. One, two, three or four different Party roles score 1, 4, 7 or 11 points total. Each pair of Crew earns 5 points even if both cards match. Each Sports card earns 1 point. Most Sports gets 4 extra, or 2 per tied leader. Zero Sports never wins a bonus.',
 'Encore! When two or more people pick the same role on the same reveal, each gets 2 extra points. Different roles of the same suit do not count. You keep these points even for a repeat.',
 'Read your neighbor’s lineup before passing. If they have one Crew and only one pick left, handing them a Crew may give them 5 points. If they already have three Sports, let them have a fourth and pursue a different combo.'
 ],guide:face
}
export function create(rand=Math.random,first=0){
 const deck=deckList.slice()
 for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(rand()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]
 }
 return {deck,rand,first,log:[],round:1,pick:1,rows:seats.map(()=>[]),hands:seats.map(()=>[]),
  discarded:[],score:[0,0,0,0],encore:[0,0,0,0],last:[],winners:[]}
}
function counts(row){
 let crew=0,sports=0
 const party=new Set()
 for(const id of row){
  if(family[id]===0)party.add(id)
  if(family[id]===1)crew++
  if(family[id]===2)sports++
 }
 return {party:party.size,crew,sports}
}
function scores(g){
 const groups=g.rows.map(counts)
 const max=Math.max(...groups.map(c=>c.sports))
 const lead=groups.filter(c=>c.sports===max).length===1?4:2
 return groups.map(({party,crew,sports},i)=>{
  const p=party*(party+1)/2+(party>=2?1:0),c=5*Math.floor(crew/2),s=sports+(sports&&sports===max?lead:0),e=g.encore[i]
  return {total:p+c+s+e,detail:'Party '+p+' · Crew '+c+' · Sports '+s+' · Encore '+e}
 })
}
export function* play(g){
 for(let round=1;round<=3;round++){
  g.round=round
  g.rows=seats.map(()=>[]);g.encore=seats.map(()=>0)
  g.hands=seats.map(()=>g.deck.splice(-3))
  for(let pick=1;pick<=4;pick++){
   g.pick=pick
   // Keep choices local until the reveal. Even the public hand counts stay constant.
   const chosen=[]
   for(const k of seats){
    const i=(k+g.first)%4
    const options=g.hands[i].map((id,hand)=>({hand,card:art(id),label:'Keep '+name(id),desc:art(id).text}))
    const idx=yield {i,title:'Pick '+pick+' of 4',hint:pick===4?'Last pick. The other two cards are discarded.':'Keep one in secret. Pass two to '+names[next(g,i)]+'.',options}
    if(!options[idx])throw Error('Invalid draft choice')
    chosen[i]=idx
    g.log.unshift({i,msg:'locked in a secret pick.'})
   }
   g.last=g.hands.map((hand,i)=>hand.splice(chosen[i],1)[0])
   for(const i of seats){
    const id=g.last[i],matched=g.last.some((x,j)=>j!==i&&x===id)
    g.rows[i].push(id)
    if(matched)g.encore[i]+=2
    g.log.unshift({i,msg:'revealed '+name(id)+(matched?' and scored 2 for an Encore!':'.'),card:art(id)})
   }
   if(pick<4){
    const passed=[]
    for(const i of seats)passed[next(g,i)]=[...g.hands[i],g.deck.pop()]
    g.hands=passed
   }
  }
  for(const [i,s] of scores(g).entries()){
   g.score[i]+=s.total
   g.log.unshift({i,msg:'scored '+points(s.total)+' in round '+round+'. '+s.detail+'.'})
   g.discarded.push(...g.hands[i].splice(0))
   if(round<3)g.discarded.push(...g.rows[i])
  }
 }
 const top=Math.max(...g.score)
 g.winners=seats.filter(i=>g.score[i]===top)
}
export function view(g,me){
 const final=g.winners.length>0,now=scores(g)
 return {round:g.round,status:final?'Final scores':'Pick '+g.pick+' of 4 · Pass '+(flow(g)>0?'clockwise':'counterclockwise'),
 players:seats.map(i=>({score:points(g.score[i]+(final?0:now[i].total)),detail:now[i].detail,cards:g.rows[i].map(art)})),
 hand:g.hands[me].map(art),center:g.last.map(art),caption:g.last.length?'Last reveal in seat order':'New lineup',
 note:g.last.length?g.last.map((c,i)=>(i===me?'You':names[i])+' · '+name(c).replace(' Des','')).join(' / '):'Match a rival’s exact pick to earn 2 Encore points each.'}
}
// A model of the other seats' public incentives. Never inspect their hands.
function utility(g,i,c,style){
 const row=g.rows[i],{party,crew,sports}=counts(row),left=4-g.pick
 let value
 if(family[c]===0)value=row.includes(c)?0:party+1+(party===1?1:0)+left*.55
 if(family[c]===1)value=crew%2?5:[0,1.55,2.1,2.25][left]
 if(family[c]===2){
  const high=Math.max(...seats.filter(j=>i!==j).map(j=>counts(g.rows[j]).sports))
  const majority=n=>n>high?4:n===high&&n?2:0
  value=1+(majority(sports+1)-majority(sports))*(1-left*.15)
 }
 return value+(['party','crew','sports'][family[c]]===style?1.2:0)
}
export function bot(g,q,style=['balance','party','crew','sports'][q.i]){
 const i=q.i,h=g.hands[i]
 if(style==='random')return Math.floor(g.rand()*h.length)
 const neighbor=next(g,i)
 const risk=g.pick===4?0:g.pick===3?.42:.21
 const pressure=1+Math.max(-.25,Math.min(.4,(g.score[neighbor]-g.score[i])/15))
 const scores=h.map(c=>{
  const take=utility(g,i,c,style)
  // If either of the other two cards is just as useful, denying this one
  // accomplishes little. Consider the *best* card left behind.
  const sent=h.slice();sent.splice(sent.indexOf(c),1)
  const feed=risk?Math.max(...sent.map(x=>utility(g,neighbor,x,'balance'))):0
  // More remaining copies and rivals with matching goals make an Encore
  // more likely. Never use the order of the stock or hidden submissions.
  const publicCount=g.rows.reduce((n,r)=>n+r.filter(x=>x===c).length,0)
  const copies=Math.max(0,cards[c].count-h.filter(x=>x===c).length-publicCount)
  const demand=seats.reduce((n,j)=>n+(j===i?0:Math.max(0,utility(g,j,c,'balance')-1)),0)
  const encore=copies*demand*.012
  return take-risk*pressure*feed+encore+g.rand()*.15
 })
 return scores.indexOf(Math.max(...scores))
}
export function speech(g,q){
 // Picks are simultaneous. Explain incentives visible before the reveal,
 // never the chosen card or the cards the next player will receive.
 const i=q.i,row=g.rows[i],r=counts(row),j=next(g,i),other=counts(g.rows[j])
 const high=Math.max(...seats.filter(k=>k!==i).map(k=>counts(g.rows[k]).sports))
 if(!row.length)return [
  'I’m looking for a flexible start. Three picks follow.',
  'I want four different Party guests for 11.',
  'Two Crew pairs would give me 10.',
  'I’m chasing the four-point Sports bonus.'
 ][i]
 if(g.pick===3&&other.crew%2&&r.crew%2===0)
  return 'I’d rather not pass '+(j?names[j]:'you')+' a five-point Crew pair.'
 if(r.crew%2)return r.crew===3?'One more Crew would finish two pairs for 10.':'I need a Crew partner to turn zero into five.'
 if(r.party>=2)return r.party===3?'One new Party guest takes me from 7 to 11.':'A third Party name would take me from 4 to 7.'
 if(r.sports||i===3){
  if(r.sports>high)return 'I’m defending my Sports lead for four extra points.'
  if(r.sports===high)return 'One more Sports card could put me ahead for four.'
  if(r.sports+1===high)return 'I’m one Sports card from a tie worth two extra.'
 }
 if(g.pick===4)return 'Last pick. Matching a rival’s role would add two.'
 if(r.party)return 'A different Party name takes me from 1 to 4.'
 return 'My Crew pair is secure. I can chase another five.'
}
