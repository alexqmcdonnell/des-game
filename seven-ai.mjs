import {cards} from './roles.mjs'
import {names} from './seven-engine.mjs'

// A banked trio permanently retires exactly one recipe. Count what is
// still useful before judging a gift, swap, theft, or sacrifice.
const recipes = [[1,2,4],[1,3,3],[2,2,3]]
const val = id => cards[id].value
function missing(bank) {
  const used=bank.map(set=>set.map(val).sort().join(''))
  return recipes.filter(set=>!used.includes(set.join('')))
}
function counts(row) {
  const n=[0,0,0,0,0]
  for(const id of row) n[val(id)]++
  return n
}
function without(row,id) {
  const next=row.slice()
  next.splice(next.indexOf(id),1)
  return next
}
function best(list,score) {
  let winner,high=-Infinity
  for(const choice of list) {
    const v=score(choice)
    if(v>high){winner=choice;high=v}
  }
  return winner
}
function deficit(values,recipe) {
  const left=values.slice()
  let need=0
  for(const v of recipe) if(--left[v]<0) need++
  return need
}
function evaluate(row,needs) {
  const n=counts(row),want=[0,0,0,0,0]
  let short=3
  for(const recipe of needs) {
    short=Math.min(short,deficit(n,recipe))
    for(const v of recipe) want[v]++
  }
  let useful=0
  for(let v=1;v<=4;v++) useful+=Math.min(want[v],n[v])
  const ready=short===0
  const points=useful*9+(ready?(needs.length===1?120:25):short===1?4:0)
  return {n,want,short,points,ready}
}
const swap=c=>c===10||c===15
// Estimate the audit from two rounds of visible plays. Start with the usual
// three cards, count public changes and assume the normal end-turn refill.
// Older surplus cards and an exhausted draw pile can fool the estimate.
function audit(g,q){
  const sizes=[3,3,3,3]
  let last
  const adjust=(name,n)=>{
    const j=names.indexOf(name)
    if(j>=0)sizes[j]+=n
  }
  for(const {i,turn,msg,c,round} of g.log.slice(0,250).reverse()){
    if(round<g.round-2)continue
    if(last!=null&&turn!==last)sizes[last]=Math.max(3,sizes[last])
    last=turn
    if(msg.startsWith('played ')&&c<15)sizes[i]--
    else if(msg.startsWith('remixed '))sizes.fill(3)
    else if(msg.startsWith('drew '))sizes[i]+=Number(msg.split(' ')[1])
    else if(msg.startsWith('kept '))sizes[i]+=Number(msg.split(' ')[1])||1
    else if(msg.startsWith('recovered ')||msg.startsWith('took a card '))sizes[i]++
    else if(msg.startsWith('blocked ')&&msg.endsWith('from hand'))sizes[i]--
    else if(msg.startsWith('returned '))adjust(msg.slice(9).split('’')[0],1)
    else if(msg.startsWith('served ')){sizes[i]--;adjust(msg.split(' to ')[1],1)}
    else if(msg.startsWith('received ')||msg.includes(' food from ')){
      const n=msg.startsWith('received ')?1:Number(msg.split(' ')[1])
      sizes[i]+=n
      adjust(msg.split(' from ')[1],-n)
    }
  }
  return q.rivals.map(j=>Math.max(0,sizes[j]))
}
export function choose(g,q,style='balance') {
  const {i,type,options:o,c}=q
  if(type==='guess')return style==='random'?q.rivals.map(()=>Math.floor(g.rand()*7)):audit(g,q)
  if(style==='random')return o[Math.floor(g.rand()*o.length)]
  if(o.length===1)return o[0]
  const h=g.hands[i],r=g.rows[i],b=g.bank[i]
  const needs=missing(b),me=evaluate(r,needs)
  const pressure=style==='attack'?1.55:style==='race'?.45:1
  const cover=style==='guard'?2:1
  const gain=row=>evaluate(row,needs).points-me.points
  const rivals=[0,1,2,3].filter(j=>j!==i&&g.bank[j].length<3)
  const cache=[]
  function read(j){
    if(!cache[j]){
      const sets=missing(g.bank[j])
      const state=evaluate(g.rows[j],sets)
      cache[j]={sets,...state,threat:Math.min(state.points,57)+g.bank[j].length*32}
    }
    return cache[j]
  }
  function demand(x) {
    const v=val(x)
    return v?me.want[v]-me.n[v]:0
  }
  // Keep a hidden shield and avoid hoarding duplicate values after banking.
  function keep(x){
    const v=val(x)
    const special=[4,1,4,11,7,10*cover,1,7,2,2,6,2,1,3,4][x]
    if(!v)return special
    return special + (demand(x)>0?10:0) + (demand(x)>=h.filter(y=>val(y)===v).length?5:0)
      + (gain([...r,x])>=25?13:0)
  }
  function take(x){
    const v=val(x)
    return keep(x)+(v&&demand(x)>h.filter(y=>val(y)===v).length?10:0)
  }
  function damage(j,x,out){
    const after=without(g.rows[j],x)
    if(out!=null)after.push(out)
    const opponent=read(j)
    return opponent.points-evaluate(after,opponent.sets).points
  }
  function trade(j,out,x){
    const incoming=gain([...without(r,out),x])
    const harm=damage(j,x,out)
    return incoming+pressure*harm*.72-(out===5?5*cover:0)+(x===5?4*cover:0)
  }
  function target(j){
    const row=g.rows[j],s=read(j)
    if(c===11)return -s.threat
    let score=s.threat*.22-(row.includes(5)?19:0)
    if(swap(c)){
      let change=-Infinity
      for(const out of new Set(r))for(const x of new Set(row))change=Math.max(change,trade(j,out,x))
      score+=change
    }else if(c===4||c===16){
      score+=Math.max(0,...row.map(x=>damage(j,x)))*pressure
    }else if(c===8){
      // The receiver wins ties. Don't hand a nearly finished rival a cheap steal.
      score+=Math.max(0,...row.map(x=>gain([...r,x])))*.3
      if(s.sets.length===1&&s.short<=1)score-=60
    }
    return score
  }
  if(type==='target')return best(o,j=>target(j)+.001*((i-j+4)%4))
  if(type==='live'){
    if(swap(c)){
      if(q.j===i)return best(o,out=>Math.max(...g.rows[q.target].map(x=>trade(q.target,out,x))))
      return best(o,x=>trade(q.j,q.out,x))
    }
    return best(o,x=>damage(q.j,x)*pressure+(c===8?gain([...r,x]):0))
  }
  if(type==='block'){
    const harmful=[4,8,10,15,16].includes(c)
    const lethal=read(q.j).sets.length===1
    if(o.includes('hand')&&(harmful||c===7||lethal||h.filter(x=>x===5).length>1))return 'hand'
    if(o.includes('team')&&harmful&&(
      lethal||demand(5)<0||[8,10,15].includes(c)||style==='guard'
    ))return 'team'
    return 'pass'
  }
  if(type==="rps")return o[Math.floor(g.rand()*o.length)]
  if(type==='give'||type==='match')return best(o,x=>-keep(x))
  if(['revive','jockey','inspect'].includes(type))return best(o,take)
  if(type==='number'){
    const own=counts([...r,...h])
    return best(o,n=>10*(me.want[n]-own[n])+(n===4?-2:0))
  }
  if(type==='push'){
    const cardsOut=g.tray||[]
    if(cardsOut.some(x=>gain([...r,x])>=25))return false
    return cardsOut.length<2||cardsOut.every(x=>demand(x)<=0)
  }
  if(type==='bank'){
    return best(o,set=>{
      if(!set)return -1e5
      let rest=r
      for(const x of set)rest=without(rest,x)
      const after=missing([...b,set])
      const potential=evaluate([...rest,...h],after).points
      return potential+evaluate(rest,after).points+(rest.includes(2)?4:0)+(rest.includes(5)?5*cover:0)
    })
  }
  function playScore(x){
    const extra=gain([...r,x])
    const useful=demand(x)>0
    const opposite=rivals.some(j=>g.rows[j].length&&!g.rows[j].includes(5))
    const values=[
      g.trash.length?3:1, h.length>=6?-5:0, r.includes(2)?1:5,
      h.some(y=>val(y)===1||val(y)===2)?14:0, opposite?6*pressure:0,
      h.length<3?2*cover:-1, 1, 5*pressure, opposite&&h.length>=4?1:-7,
      2, opposite?4*pressure:0, h.length>2?3:0, 1
    ]
    // A mandatory swap or losing a Rally can break a ready trio.
    return extra+(useful?1:0)+values[x]-(me.ready&&[8,10].includes(x)?20:0)
  }
  if(type==='bonus')return best(o,playScore)
  if(type==='turn'){
    const canPlay=o.some(a=>a.play!=null)
    return best(o,a=>{
      if(a.done)return 0
      if(a.food!=null)return a.food===13?190:185
      if(a.play!=null)return 35+playScore(a.play)
      if(me.ready&&needs.length===1)return -1
      if(a.trick===17)return 34
      if(a.trick===19)return canPlay&&h.every(x=>demand(x)<=0)?60:9
      if(a.trick===18)return canPlay&&h.every(x=>demand(x)<=0)?54:8*pressure
      const targets=rivals.filter(j=>g.rows[j].length)
      if(a.trick===16)return targets.some(j=>read(j).short<=1)?20*pressure:6
      if(a.trick===15){
        let top=-Infinity
        for(const j of targets)for(const out of new Set(r))for(const x of new Set(g.rows[j])){
          top=Math.max(top,trade(j,out,x))
        }
        return top>0?Math.min(100,top)+(canPlay?-8:0):-1
      }
      return 0
    })
  }
  throw new Error('Missing AI policy for '+type)
}

export function talk(g,q,a,multi=false) {
  const {type,i,c}=q
  const who=j=>j?['','Ruby','Miles','Vera'][j]:multi?'the host':'you'
  const name=id=>cards[id]?.name
  if(type==='turn'){
    if(a.done){
      const needs=missing(g.bank[i]),state=evaluate(g.rows[i],needs)
      if(state.ready)return needs.length===1?'My last trio is ready!':'Time to lock in a seven.'
      for(const set of needs){
        if(deficit(state.n,set)!==1)continue
        const remaining=state.n.slice()
        const last=set.find(v=>--remaining[v]<0)
        return 'I need a '+last+' to bank '+set.join(' + ')+'.'
      }
      return 'I’ll save the rest for next turn.'
    }
    if(a.food!=null)return a.food===13?'Pizza first. I want more options.':'Cake gets me a second chance at a discard.'
    if(a.trick!=null)return [
      'I’m trading for a better fit.','I’ll break up a promising pair.','Time for a second play!',
      'Let’s see who’s holding my number.','I could use a few more cards.'
    ][a.trick-15]
    const x=a.play
    const missingSets=missing(g.bank[i]),row=g.rows[i]
    const ready=evaluate([...row,x],missingSets).ready
    if(ready&&!evaluate(row,missingSets).ready&&![8,10].includes(x))
      return 'That '+val(x)+' gives me a seven!'
    return [
      'I can recover a missing number or draw two if the pile is empty.',
      'A fresh deal could wipe out a hidden Defender.',
      row.includes(2)?'Another 2 for my team.':'I want that extra draw every turn.',
      'FastPass! Can I sneak in another play?',
      'I want to remove a number before a rival can bank it.',
      'A little insurance against the next attack.',
      'Two cards. Let’s see which fits better.',
      'I’ll see their whole hand and take the card that fits my team.',
      'A Rally could win me a missing number, but I could lose one too.',
      'I get their Food cards or draw one if they have none.',
      'Let’s trade someone I can spare.',
      'I’ll give one away to draw two.',
      'I get one draw for each hand size I predict correctly.'
    ][x]
  }
  if(type==='target'){
    const person=who(a)
    if(c===11)return a===0&&!multi?'You get a card. I draw two.':person+' gets a card. I draw two.'
    if(c===8)return 'I challenge '+person+' to a Rally!'
    if(c===9)return 'I’m asking '+person+' for the gluten-free food.'
    if(c===7)return a===0&&!multi?'Let’s see your hand.': 'I’ll check '+person+'’s hand.'
    if(swap(c))return 'I want a trade with '+person+'.'
    return 'Time to slow down '+person+'.'
  }
  if(type==='bank')return a?'Banking '+a.map(val).sort().join(' + ')+'. That’s safe now!':'I’ll wait for another trio.'
  if(type==='block')return a==='pass'?'I’ll let this one through.':'Not today! Defender stops that.'
  if(type==='live'){
    if(q.j===i)return 'I can spare '+name(a)+'.'
    const wants=missing(g.bank[q.j]),their=g.rows[q.j]
    if(evaluate(without(their,a),wants).short>evaluate(their,wants).short)
      return 'Taking that '+val(a)+' breaks up a trio in progress.'
    return 'I’m going after '+name(a)+'.'
  }
  if(type==='bonus')return name(a)+' gets the extra play!'
  if(type==='number')return 'I’m calling '+a+'.'
  if(type==='guess')return 'I count '+a.join(', ')+'. Let’s check!'
  if(type==='rps')return i===g.turn?'I’ll serve. Make your pick!':'Let’s see that serve!'
  if(type==='push')return a?'One more. I’ll risk it.':'That’s enough. I’ll keep these.'
  if(type==='revive')return 'Back from the discard pile, '+name(a)+'!'
  if(type==='jockey')return 'I’m keeping '+name(a)+'.'
  if(type==='inspect')return 'This one will do nicely.'
  if(type==='give')return 'Here’s one I can spare.'
  if(type==='match')return 'Fine, you can have it.'
  return 'I see how it is.'
}
