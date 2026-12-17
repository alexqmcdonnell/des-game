// node simulations/late-swap/run.mjs 576 2,4,6 base,balanced,cautious,passOnly,eager 0
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {game,revision,botView} from './model.mjs'

const [amount='576',sizes='2,4,6',list='base,balanced,cautious,passOnly,eager',start='0']=process.argv.slice(2)
const N=Number(amount),offset=Number(start)
assert(Number.isSafeInteger(N)&&N>1&&Number.isSafeInteger(offset)&&offset>=0)
const old=await game(false),trial=await game(true)
const {score,pile,put,places,cards,tally,stackSize,unwrap}=old
function random(n,k){
 let x=createHash('sha256').update('late-swap-31/'+n+'/'+k).digest().readUInt32LE()
 return ()=>{x=(x+0x6d2b79f5)>>>0;let t=Math.imul(x^(x>>>15),x|1)
 t^=t+Math.imul(t^(t>>>7),t|61)
 return ((t^(t>>>14))>>>0)/4294967296}
}
const sum=a=>a.reduce((x,y)=>x+y,0)
const top=points=>points.map((x,j)=>x===Math.max(...points)?j:-1).filter(j=>j!==-1)
const margin=points=>{
 const [a,b]=points.toSorted((x,y)=>y-x)
 return a-b
}
const displaced=(a,b)=>!a.some(x=>b.includes(x))

// Compare immediately available scoring choices, before any play effects.
function opportunities(row,hand){
 const now=score(row)
 let fromHand=now,fromBoard=now,positive=0
 for(const id of new Set(hand))if(id!==5){
  for(const {slot} of places(row,id)){
   fromHand=Math.max(fromHand,score(put(row,slot,pile(row,slot,id))))
  }
 }
 const copy=row.slice()
 for(let a=0;a<5;a++)for(let b=a+1;b<6;b++){
  copy[a]=row[b];copy[b]=row[a]
  const total=score(copy)
  fromBoard=Math.max(fromBoard,total)
  positive+=+(total>now)
  copy[a]=row[a];copy[b]=row[b]
 }
 return {fromHand:fromHand-now,fromBoard:fromBoard-now,positive}
}

function simulate(n,k,mode){
 const M=mode==='base'?old:trial
 const g=M.create(random(n,k),k%n,n)
 const it=M.play(g),{seats,rows,log,hands}=g
 const turns=[],seen=new Set(),opportunitiesTaken=new Set(),m={
  full:0,pass:0,play:0,move:0,moveStars:0,passInstead:0,powerInstead:0,
  attackInstead:0,djInstead:0,chefInstead:0,stackMoved:0,
  canMove:0,better:0,positive:0,canPlace:0,newPath:0,newPathUsed:0,
  improved:0,fullContact:0,fullHit:0,fullIdle:0,fullDJ:0,fullRally:0,
  moveLead:0,moveFromBehind:0,moveToFirst:0,consecutive:0,
  atRisk:0,repaired:0,protected:0,handKept:0,
  finalePlace:0,finaleSwap:0,finaleGain:0,finaleAction:0,finaleBig:0,
  hits:0,breaks:0,blocks:0,reopens:0,rallies:0,remixes:0
 }
 const lastMove=seats.map(()=>false),recentLoss=seats.map(()=>false)
 let t,target,pre
 function finish(){
  if(!t)return
  const after=rows.map(score)
  t.displaced=displaced(top(t.before),top(after))
  t.after=after
  const gain=after[t.i]-t.before[t.i]
  if(t.full){
   m.improved+=+(gain>0)
   m.fullContact+=+t.contact;m.fullHit+=+t.hit
   m.fullIdle+=+(!t.contact&&gain<=0)
   if(t.move){
    assert(gain>0&&rows[t.i].every(id=>id!=null))
    m.moveStars+=gain
    m.moveLead+=+t.displaced
    if(!top(t.before).includes(t.i)){
     m.moveFromBehind++
     m.moveToFirst+=+top(after).includes(t.i)
    }
   }
  }
  t=null
 }
 for(let state=it.next();!state.done;){
  const q=state.value,{i,type,c}=q
  const normal=type==='play'&&!q.extra
  if(normal||type==='finalSwap')finish()
  const view=botView(g,i)
  view.preference=mode
  const index=M.bot(view,q,'balanced'),o=q.options[index]
  assert(o)
  if(normal){
   const full=!g.closing&&!rows[i].includes(null)
   t={i,full,before:rows.map(score),contact:false,hit:false,move:!!o.move}
   turns.push(t);assert(turns.length<500)
   if(full){
    m.full++
    const {fromBoard,fromHand,positive}=opportunities(rows[i],hands[i])
    m.canMove+=+(fromBoard>0)
    if(fromBoard>0)opportunitiesTaken.add(i)
    m.positive+=positive
    m.canPlace+=+(fromHand>0)
    m.better+=+(fromBoard>fromHand)
    m.newPath+=+(fromHand===0&&fromBoard>0)
    m.atRisk+=+recentLoss[i]
    if(o.pass)m.pass++
    else if(o.move){
     m.move++;seen.add(i)
     const alt=q.fallback
     assert(alt&&!alt.move)
     m.passInstead+=+!!alt.pass
     m.powerInstead+=+(cards[alt.id]?.timing==='play')
     m.attackInstead+=+(!!cards[alt.id]?.attack||alt.id===12)
     m.djInstead+=+(alt.id===1)
     m.chefInstead+=+(alt.id===13)
     m.newPathUsed+=+(fromHand===0)
     m.repaired+=+recentLoss[i]
     m.consecutive+=+lastMove[i]
     m.stackMoved+=+(Math.max(stackSize(rows[i][o.a]),stackSize(rows[i][o.b]))>1)
     m.handKept+=hands[i].length
     m.protected+=+(o.row.includes(5))
    }else{
     m.play++;m.fullDJ+=+(o.id===1);m.fullRally+=+(o.id===8)
    }
   }
   lastMove[i]=!!o.move
   recentLoss[i]=false
  }
  if(type==='finalSwap'){
   pre??=rows.map(score)
   const gain=score(o.row)-score(rows[i])
   assert(gain>=0)
   m.finaleGain+=gain
   m.finaleBig+=+(gain>=3)
   m.finaleAction+=+!o.pass
   if(!o.pass){
    if(o.hand!=null)m.finalePlace++
    else m.finaleSwap++
   }
  }
  const moves=q.options.filter(x=>x.move)
  if(mode!=='base')assert.equal(moves.length,normal&&t?.full?15:0)
  if(type==='rival'||(type==='target'&&c!==8))t.contact=true
  if(type==='remix')m.remixes++
  if(type==='target'){
   const row=rows[o.target]
   target={j:o.target,score:score(row),base:tally(row).base,full:!row.includes(null)}
  }
  const before=log.length
  const kept=o.move?hands[i].slice():null
  state=it.next(index)
  if(o.move){
   assert.deepEqual(rows[i],o.row)
   assert.deepEqual(hands[i],kept)
   assert(log.slice(0,log.length-before).some(e=>e.move&&e.delta===0))
  }
  for(let j=log.length-before-1;j>=0;j--){
   const e=log[j]
   if(e.blocked!=null){m.blocks++;target=null}
   if(e.msg.includes('won the Rally'))m.rallies++
   if(e.target!=null&&e.slot!=null){
    assert.equal(e.target,target.j)
    const row=rows[target.j],lost=target.score-score(row)
    if(lost>=3){
     t.hit=true;m.hits++
     recentLoss[e.target]=true
     if(lost-target.base+tally(row).base>=2)m.breaks++
    }
    if(target.full&&e.gift==null)m.reopens++
    target=null
   }
  }
 }
 const inv=cards.map(()=>0)
 for(const id of [...g.deck,...g.trash,...hands.flat(),...rows.flat().flatMap(unwrap)])inv[id]++
 assert.deepEqual(inv,cards.map(c=>c.count))
 assert(!target&&!t&&pre&&rows.every(r=>!r.includes(null)))
 assert.equal(m.full,m.pass+m.play+m.move)
 const scores=rows.map(score)
 assert.deepEqual(top(scores),g.winners)
 assert.equal(sum(scores)-sum(pre),m.finaleGain)
 const late=turns.slice(-n),leaders=top(pre),prior=top(late[0].before)
 const count=(list,key)=>list.filter(t=>t[key]).length
 m.turns=turns.length
 m.contact=count(turns,'contact')
 m.hit=count(turns,'hit')
 m.anyMove=+(m.move>0)
 m.used=seen.size
 m.offered=opportunitiesTaken.size
 // Behind at the end of normal play, but the best legal finale option can
 // actually overtake the highest pre-adjustment score. The leader may reply.
 m.canCatch=+seats.some(i=>pre[i]<Math.max(...pre)&&scores[i]>Math.max(...pre))
 m.clutch=+seats.some(i=>pre[i]<Math.max(...pre)&&g.winners.includes(i))
 m.hold=+seats.some(i=>leaders.includes(i)&&g.winners.includes(i)&&pre[i]<Math.max(...scores.filter((_,j)=>i!==j)))
 m.lateMove=count(late,'move')
 m.lateContact=count(late,'contact')
 m.lateHit=count(late,'hit')
 m.lateShifts=count(late,'displaced')
 m.lateChange=+(m.lateShifts>0)
 m.lateTurnover=+displaced(prior,leaders)
 m.finalTurnover=+displaced(leaders,g.winners)
 m.endTurnover=+displaced(prior,g.winners)
 m.margin=margin(pre)
 m.close=+(m.margin<=2)
 m.finalMargin=margin(scores)
 m.tie=+(g.winners.length>1)
 m.score=sum(scores)/n
 m.winning=Math.max(...scores)
 m.bonus=sum(rows.map(r=>{const {boost,addition}=tally(r);return boost+addition}))/n
 m.first=g.winners.includes(g.first)?1/g.winners.length:0
 m.refill=+!!g.refilled
 m.closing=+g.closing
 m.maxFull=Math.max(...seats.map(i=>turns.filter(t=>t.full&&t.i===i).length))
 return m
}

for(const n of sizes.split(',').map(Number)){
 for(const mode of list.split(',')){
  assert(['base','off','balanced','cautious','passOnly','eager'].includes(mode))
  const startTime=performance.now(),data=[]
  for(let j=0;j<N;j++)data.push(simulate(n,offset+j,mode))
  console.log(JSON.stringify({revision,n,N,offset,mode,data}))
  console.error(n,mode,N,((performance.now()-startTime)/1000).toFixed(1)+'s')
 }
}
