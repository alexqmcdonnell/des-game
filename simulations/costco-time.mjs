// node simulations/costco-time.mjs 576 2,4,6
// Pin the deal, AI and engine. Only change when Costco draws cards.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'

const N=Number(process.argv[2]||576)
assert(Number.isSafeInteger(N)&&N>0)
const rev='dad2589dd45c7e6e55b084e070c2e4804bf1dc6e'
const read=file=>execFileSync('git',['show',rev+':'+file],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
const url=text=>'data:text/javascript;base64,'+Buffer.from(text).toString('base64')
const cardsURL=url(read('lineup-cards.mjs'))
const withCards=text=>text.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+cardsURL+"'")
const aiURL=url(withCards(read('lineup-ai.mjs')))
async function build(passive){
 let source=withCards(read('lineup.mjs')).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+aiURL+"'")
 function edit(from,to){assert(source.includes(from));source=source.replace(from,to)}
 edit('if(!hands[i].length||(!g.closing&&(rows[i].includes(null)||hands[i].length<2)))draw(i,1)',`
  const skip=!rows[i].includes(null)&&hands[i].length>=2
  if(!hands[i].length||(!g.closing&&!skip))draw(i,1)
  if(${passive}&&!g.closing&&rows[i].includes(2)&&hands[i].length<4&&deck.length){
   draw(i,1)
   g.repeats[i]++
   if(skip)g.onSkip++
  }`)
 edit('if(c===2)draw(i,2)',`
  if(c===2){
   const before=deck.length
   draw(i,${passive?1:2})
   g.immediate+=before-deck.length
   g.costcoPlays++
  }`)
 return import(url(source))
}
const current=await build(false),delayed=await build(true)
function assign(n,k){
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>['balanced','rush','attack','engine'][(order[i%4]+rot)%4])
}
function run(engine,n,k,force=-1){
 let seed=Math.imul(0x9e3779b1,6242000+n*100000+k)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const {create,play,bot,cards,unwrap}=engine
 const g=create(rand,k%n,n),policy=assign(n,k),it=play(g)
 Object.assign(g,{immediate:0,costcoPlays:0,onSkip:0,repeats:Array(n).fill(0)})
 const hands=g.hands.map(h=>h.slice()),turns=[],waiting=new Set(g.seats)
 let earlyLoss=false,focus=null,choice=null,firstPlay=-1,firstRepeat=-1
 let regular=0,hand=0,large=0,one=0,distinct=0,passes=0,full=0,fullChoices=0
 for(let step=it.next();!step.done;){
  const q=step.value,{i,type,c}=q
  const {rows,log,trash,round,first,closing,seats}=g
  const idx=bot({rand,rows,log,trash,round,first,turn:g.turn,closing,seats,hands:g.hands.map((h,j)=>i===j?h:null)},q,policy[i])
  let pick=idx
  if(type==='play'&&!q.extra){
   turns.push(false)
   waiting.delete(i)
   if(!closing){
    const h=g.hands[i],types=new Set(h).size
    regular++;hand+=h.length;distinct+=types
    if(h.length>6)large++
    if(types===1)one++
    if(!rows[i].includes(null)){full++;fullChoices+=types}
    if(round===1&&hands[i].includes(2)&&h.includes(2)&&focus==null){
     focus=i
     choice=q.options[idx].id
     if(force===i)pick=q.options.findIndex(o=>o.id===2)
    }
    if(q.options[pick].pass)passes++
   }
  }
  assert(q.options[pick])
  if(type==='play'&&!q.extra&&i===force&&firstPlay<0)firstPlay=turns.length
  if(type==='play'&&!q.extra&&i===force&&g.repeats[i]&&firstRepeat<0)firstRepeat=turns.length
  const before=log.length
  step=it.next(pick)
  let contact=type==='rps'||type==='inspect'
  for(const e of log.slice(0,log.length-before)){
   if(e.blocked!=null||e.target!=null&&e.slot!=null)contact=true
   if(['request','offer','inspect','block'].includes(type)&&(c===9||c===7)&&e.delta===-1&&e.blocked==null){
    if(waiting.has(e.i))earlyLoss=true
    contact=true
   }
  }
  if(contact)turns[turns.length-1]=true
 }
 assert(g.winners.length&&(force<0||force===focus))
 const inventory=cards.map(()=>0)
 for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(unwrap)])inventory[id]++
 assert.deepEqual(inventory,cards.map(c=>c.count))
 return {hands,focus,choice,nextTurn:firstRepeat===firstPlay+n,turns:turns.length,contact:turns.filter(Boolean).length,earlyLoss:+earlyLoss,
  regular,hand,distinct,large,one,passes,full,fullChoices,empty:+(g.closing||!g.deck.length),closing:+g.closing,
  draws:g.immediate,plays:g.costcoPlays,onSkip:g.onSkip,repeats:g.repeats,wins:g.seats.map(i=>g.winners.includes(i)?1/g.winners.length:0)}
}
const sum=xs=>xs.reduce((a,b)=>a+b,0),mean=xs=>sum(xs)/xs.length
const fmt=x=>+x.toFixed(3)
function paired(rows){
 const a=sum(rows.map(r=>r[0])),b=sum(rows.map(r=>r[1])),n=sum(rows.map(r=>r[2]))
 const lift=(b-a)/n
 // Cluster by game because multiple seats can be dealt Costco.
 const se=Math.sqrt(sum(rows.map(([x,y,m])=>(y-x-m*lift)**2))*rows.length/(rows.length-1))/n
 return {seats:n,control:fmt(100*a/n),experiment:fmt(100*b/n),delta:fmt(100*lift),margin95:fmt(196*se)}
}
function summary(rows){
 const total=key=>sum(rows.map(r=>r[key]))
 const pct=(key,d=N)=>fmt(100*total(key)/d)
 const reg=total('regular'),turns=total('turns')
 return {turns:fmt(turns/N),contacts:pct('contact',turns),empty:pct('empty'),closing:pct('closing'),
  earlyLoss:pct('earlyLoss'),hand:fmt(total('hand')/reg),distinct:fmt(total('distinct')/reg),large:pct('large',reg),one:pct('one',reg),
  fullChoices:fmt(total('fullChoices')/total('full')),passes:pct('passes',reg),plays:total('plays'),
  immediate:total('draws'),repeat:sum(rows.map(r=>sum(r.repeats))),onSkip:total('onSkip')}
}
for(const n of (process.argv[3]||'2,4,6').split(',').map(Number)){
 const now=[],later=[],open=[],natural=[],forced=[],tempo=[],rewards=[],nextTurn=[]
 for(let k=0;k<N;k++){
  const a=run(current,n,k),b=run(delayed,n,k)
  now.push(a);later.push(b)
  assert.deepEqual(a.hands,b.hands)
  const seats=a.hands.flatMap((h,i)=>h.includes(2)?[i]:[])
  open.push([sum(seats.map(i=>a.wins[i])),sum(seats.map(i=>b.wins[i])),seats.length])
  const i=a.focus
  // An earlier player could draw Costco naturally and alter the first circuit.
  // Restrict forced comparisons to a common eligible player.
  if(i==null||i!==b.focus)continue
  const x=a.choice===2?a:run(current,n,k,i)
  const y=run(delayed,n,k,i)
  natural.push([a.wins[i],b.wins[i],1])
  forced.push([x.wins[i],y.wins[i],1])
  if(b.choice!==2)tempo.push([b.wins[i],y.wins[i],1])
  rewards.push(y.repeats[i])
  nextTurn.push(+y.nextTurn)
 }
 console.log(JSON.stringify({n,N,now:summary(now),later:summary(later),opening:paired(open),eligible:paired(natural),
  forced:paired(forced),tempo:paired(tempo),nextTurn:fmt(100*mean(nextTurn)),repeatMean:fmt(mean(rewards)),none:fmt(100*rewards.filter(x=>!x).length/rewards.length),
  twoPlus:fmt(100*rewards.filter(x=>x>=2).length/rewards.length)}))
}
