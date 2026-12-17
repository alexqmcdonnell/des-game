// Fresh 72-card shoe each heat. Decisions depend only on the visible table.
import {cards} from './roles.mjs'
const pack=cards.slice(0,13)
const seats=[0,1,2,3]
const val=x=>cards[x].value
function shuffled(rng) {
 const a=pack.flatMap(c=>Array(c.count).fill(c.id))
 for(let n=a.length;n>1;n--){
  const k=Math.floor(rng()*n)
  ;[a[n-1],a[k]]=[a[k],a[n-1]]
 }
 return a
}
const total=row=>row.reduce((n,c)=>n+val(c),0)
const best=(arr,score)=>arr.reduce((a,b)=>score(b)>score(a)?b:a)
const names=['Host','Ruby','Miles','Vera']
const heats=4, finish=6, bonus=3
const duo=[[1,11],[2,9],[3,6],[7,12]]
const mate=x=>duo.find(pair=>pair.includes(x))?.find(y=>x!==y)
const colors=['','#156958','#185293','#9c2347','#84340a']
const powers={
 0:'On a bust, keep 3 points instead of zero.',
 4:'On a flip, make one active rival bank now.',
 5:'On a flip, cancel your next repeat. Discard the repeat and keep playing.',
 8:'On a flip, make a rival flip on their next turn.',
 10:'On a flip, knock 2 points off a rival’s unbanked score.'
}
const guide=pack.map(({name,id:art,value,count})=>({
 art,name,badge:String(value),color:colors[value],suit:count+' copies',
 text:powers[art]??('Pair with '+pack[mate(art)].name+' for 3 extra points.')
}))
export const meta={
 title:'Des Double Dare',inspiration:'Flip 7',goal:'Bank the most points over 4 heats.',
 guide,rules:[
 'Each heat starts with three private cards. Pick one starter. Shuffle the other two back. Everyone starts with a scoring card, but only flips fire Defender, Ref, Pickleball and Curling.',
 'Take turns clockwise. Bank to save your points and sit out the heat, or flip one card. A repeated name busts your whole heat. Matching numbers are safe. The table shows your risk of busting on the next flip.',
 'Add the numbers. Each matching duo in the guide adds 3 points. Six different Deses give an extra 3 and bank automatically. Doctor saves 3 on a bust. A flipped Defender ignores your next repeat.',
 'On a flip, Ref makes a rival bank immediately. Pickleball forces a rival to flip next turn. Curling cuts 2 points from a rival’s live total, minimum zero. Choose one eligible rival if possible. A banked score is safe.',
 'When all four players are out, shuffle all 72 cards and rotate the starting seat. After four heats the highest total wins. Exact ties share the win.'
 ]
}
const risk=(g,i)=>g.rows[i].reduce((n,c)=>n+g.left[c],0)
const odds=(g,i)=>Math.round(100*risk(g,i)/g.deck.length)
const points=row=>total(row)+3*duo.filter(pair=>pair.every(c=>row.includes(c))).length+(row.length===finish?bonus:0)
const live=(g,i)=>Math.max(0,points(g.rows[i])-g.dent[i])
const insured=row=>row.includes(0)?3:0
const blank=v=>seats.map(()=>v)
function deal(g){
 g.deck=shuffled(g.rand)
 g.left=pack.map(c=>c.count)
 g.rows=seats.map(()=>[])
 g.hands=seats.map(()=>g.deck.splice(-3))
 g.closed=blank('')
 g.shield=blank(false)
 g.forced=blank(false)
 g.dent=blank(0)
 g.exposed=[]
 g.revealed=false
}
export function create(rand=Math.random,first=0){
 const g={rand,first,round:1,log:[],winners:[],scores:blank(0)}
 deal(g)
 return g
}
function note(g,i,msg,c){
 g.log.unshift({i,msg,card:guide[c]})
}
function close(g,i,reason){
 const pay=reason==='Bust'?insured(g.rows[i]):live(g,i)
 g.scores[i]+=pay
 g.closed[i]=reason+' +'+pay
 g.forced[i]=false
 note(g,i,(reason==='Bust'?'busted and saved ':reason==='Jackpot'?'hit six and banked ':'banked ')+pay+' points. Total '+g.scores[i]+'.')
}
const hit=[4,8,10]
export function* play(g){
 for(;;){
  const order=seats.map(k=>(k+g.first+g.round-1)%4)
  for(const i of order){
   const k=yield {i,title:'Choose a starter',hint:'Choose one for points or a duo. Only flips trigger attacks and Defender.',
    options:g.hands[i].map((c,hand)=>({hand,card:guide[c],label:guide[c].name,desc:guide[c].text}))}
   const c=g.hands[i].splice(k,1)[0]
   g.rows[i].push(c)
   g.shield[i]=false
   g.left[c]--
   note(g,i,'chose a starter.')
  }
  // Return all unchosen cards and randomize, preserving the exact public odds.
  g.deck.push(...g.hands.flat())
  for(let n=g.deck.length;n>1;n--){
   const k=Math.floor(g.rand()*n)
   ;[g.deck[n-1],g.deck[k]]=[g.deck[k],g.deck[n-1]]
  }
  g.hands=seats.map(()=>[])
  g.revealed=true
  for(const i of order)note(g,i,'started with '+guide[g.rows[i][0]].name+'.',g.rows[i][0])
  while(g.closed.some(x=>!x)){
   for(const i of order){
    if(g.closed[i])continue
    const row=g.rows[i],amount=live(g,i),riskPct=odds(g,i)
    const danger=g.shield[i]?'Shield ready · '+riskPct+'% repeat':riskPct+'% bust · '+risk(g,i)+' of '+g.deck.length
    const options=[{label:g.forced[i]?'Forced flip':'Flip',desc:danger}]
    if(!g.forced[i])options.push({label:'Bank '+amount,desc:'Lock points and sit out this heat.'})
    const choice=yield {i,title:g.forced[i]?'Return the serve!':'Flip or bank?',hint:amount+' at stake. '+danger+'. Six names earn a +3 bonus.',options}
    if(choice){close(g,i,'Bank');continue}
    g.forced[i]=false
    const c=g.deck.pop(),name=guide[c].name
    g.left[c]--
    if(row.includes(c)){
     g.exposed.push(c)
     if(g.shield[i]){
      g.shield[i]=false
      note(g,i,'repeated '+name+'. Defender saved the run!',c)
     }else{
      note(g,i,'repeated '+name+'!',c)
      close(g,i,'Bust')
     }
     continue
    }
    row.push(c)
    if(c===5)g.shield[i]=true
    note(g,i,'flipped '+name+(row.includes(mate(c))?' for a +3 duo':'')+'. Now at '+live(g,i)+'.',c)
    if(hit.includes(c)){
     const rivals=seats.filter(j=>j!==i&&!g.closed[j]&&!(c===8&&g.forced[j])&&!(c===10&&!live(g,j)))
     if(rivals.length){
      const k=yield {i,title:name,hint:guide[c].text,options:rivals.map(target=>({target,label:names[target],desc:live(g,target)+' live · '+(g.shield[target]?'shield':odds(g,target)+'% bust')}))}
      const j=rivals[k]
      if(c===4){
       note(g,i,'called time on '+names[j]+'.',c)
       close(g,j,'Ref')
      }else if(c===8){
       g.forced[j]=true
       note(g,i,'served to '+names[j]+'. Forced flip next turn.',c)
      }else{
       const loss=Math.min(live(g,j),2)
       g.dent[j]+=loss
       note(g,i,'knocked '+loss+' points off '+names[j]+'.',c)
      }
     }else note(g,i,'had no eligible rival.',c)
    }
    if(row.length===finish)close(g,i,'Jackpot')
   }
  }
  if(g.round===heats)break
  g.round++
  deal(g)
 }
 g.winners=seats.filter(i=>g.scores[i]===Math.max(...g.scores))
}
export function view(g,me){
 const open=g.revealed&&!g.closed[me]
 return {round:g.round,status:'Heat '+g.round+'/'+heats+' · '+g.deck.length+' left',
  players:seats.map(i=>({score:g.scores[i]+' pts',
   detail:!g.revealed?(g.rows[i].length?'Ready':'Choosing'):g.closed[i]||[live(g,i)+' live',g.shield[i]?'Shield':odds(g,i)+'% bust',g.forced[i]?'Forced':''].filter(Boolean).join(' · '),
   cards:g.revealed?g.rows[i].map(c=>guide[c]):[]})),
  hand:g.hands[me].map(c=>guide[c]),center:g.exposed.map(c=>guide[c]),
  caption:'Repeated Deses',note:open?'6 types bank +3. '+risk(g,me)+' of '+g.deck.length+' would repeat.':g.revealed?'Banked points are safe.':'Starters reveal together.'}
}

// Public-information search. Weight every possible draw by its remaining copies.
// A safe follow-up may be banked or pressed again. No deck order is read.
function valueOfFlip(row,shield,counts,n,score,depth){
 let sum=0
 for(let c=0;c<counts.length;c++){
  const copies=counts[c]
  if(!copies)continue
  if(row.includes(c)){
   sum+=copies*(shield?score:insured(row))
   continue
  }
  let next=score+val(c)+(row.includes(mate(c))?3:0)
  if(row.length===finish-1)next+=bonus
  else if(depth){
   counts[c]--;row.push(c)
   next=Math.max(next,valueOfFlip(row,shield||c===5,counts,n-1,next,depth-1))
   row.pop();counts[c]++
  }
  sum+=copies*next
 }
 return sum/n
}
const initial=[2.6,3.5,2,4.4,4.3,1.9,2.2,3.1,3,1.8,4.25,3.5,1.9]
export function bot(g,q,style=['balance','bold','balance','safe'][q.i]){
 const {options:o,i}=q
 if(o.length===1)return 0
 if(style==='random')return Math.floor(g.rand()*o.length)
 if(o[0].hand!=null)return o.indexOf(best(o,x=>initial[x.card.art]))
 const row=g.rows[i],s=live(g,i)
 if(o[0].target!=null){
  const c=row.at(-1)
  const priority=({target:j})=>{
   const value=live(g,j),threat=g.scores[j]+value
   if(c===4)return .35*threat-value+3*g.shield[j]-(g.round===heats&&threat>g.scores[i]+s?10:0)
   if(c===8)return threat*.3+(g.shield[j]?-10:value*risk(g,j)/g.deck.length)
   return threat+Math.min(value,2)
  }
  return o.indexOf(best(o,priority))
 }
 if(style==='always')return 0
 if(style==='three')return +(row.length>=3)
 const others=seats.filter(j=>j!==i)
 const gap=Math.max(...others.map(j=>g.scores[j]+(g.closed[j]?0:live(g,j))))-g.scores[i]-s
 if(g.round===heats){
  const floor=Math.max(...others.map(j=>g.scores[j]))-g.scores[i]
  if(s<floor)return 0
  if(others.every(j=>g.closed[j])&&s>floor)return 1
 }
 if(g.shield[i]||row.length<2)return 0
 const estimate=valueOfFlip(row,false,g.left,g.deck.length,s,1)
 const bias=style==='bold'?1.15:style==='safe'?-.9:0
 const urgency=g.round===heats?(gap>0?Math.min(3,.6*gap):-Math.min(1,-.15*gap)):Math.min(.7,Math.max(-.4,.06*gap))
 return +(estimate+bias+urgency<s)
}

export function speech(g,q,index){
 const a=q.options[index],i=q.i,row=g.rows[i]
 // Opening selections stay secret until all four starters are locked.
 if(a.hand!=null)return 'I’m weighing opening points against the odds of a repeat.'
 if(a.target!=null){
  const j=a.target,stake=live(g,j)
  if(row.at(-1)===4)return 'I’m capping that run at '+stake+' before it grows.'
  if(row.at(-1)===8)return g.shield[j]?'A forced flip might burn that shield.':'I’ll force a flip with a '+odds(g,j)+'% bust risk.'
  return 'That run drops from '+stake+' to '+Math.max(0,stake-2)+'.'
 }
 const amount=live(g,i),total=g.scores[i]+amount
 const others=seats.filter(j=>j!==i)
 const high=Math.max(...others.map(j=>g.scores[j]))
 if(index){
  if(g.round===heats&&total>high&&others.every(j=>g.closed[j]))return 'Banking '+amount+' seals the win at '+total+'!'
  return 'I’ll bank '+amount+' instead of risking a '+odds(g,i)+'% bust.'
 }
 if(g.forced[i])return g.shield[i]?'Forced flip. My shield covers a repeat.':'Forced flip! '+amount+' points are on the line.'
 if(g.round===heats&&high>total)return 'I need '+(high-total)+' more to catch the top score.'
 if(row.length===finish-1)return 'One fresh name earns the six-card bonus!'
 if(g.shield[i])return 'My shield covers a repeat. I can safely push.'
 const partner=row.map(mate).find(c=>c!=null&&!row.includes(c)&&g.left[c])
 if(partner!=null)return 'I’m chasing '+guide[partner].name+' for a three-point duo.'
 if(insured(row))return 'Doctor saves three if I bust. I’m pushing.'
 return 'A '+odds(g,i)+'% bust risk is worth a shot at more points.'
}
