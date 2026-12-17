// One process per variant. The v29 engine is edited in memory only.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const [variant='normal',count='576',sizes='6,4,2']=process.argv.slice(2)
const N=Number(count)
const gate={normal:'true',discard:'true',once:'true',full:'rows[i].includes(null)',twoFull:'rows[i].includes(null)||hands[i].length<2',threeFull:'rows[i].includes(null)||hands[i].length<3',four:'hands[i].length<4',five:'hands[i].length<5'}
assert(Object.hasOwn(gate,variant)&&Number.isSafeInteger(N)&&N>0)
const read=file=>execFileSync('git',['show','880f637:'+file],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
const moduleURL=text=>'data:text/javascript;base64,'+Buffer.from(text).toString('base64')
const cardURL=moduleURL(read('lineup-cards.mjs'))
const withCards=s=>s.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+cardURL+"'")
const ai=withCards(read('lineup-ai.mjs'))
let src=withCards(read('lineup.mjs')).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+moduleURL(ai)+"'")
assert(src.includes("'tradeOut'")&&src.includes("'offer'")&&ai.includes("'tradeOut'"))
function patch(from,to){
 assert(src.includes(from),from)
 src=src.replace(from,to)
}
patch('if(!g.closing||!hands[i].length)draw(i,1)',`
  if(${variant==='discard'}&&!g.closing&&!rows[i].includes(null)&&trash.length){
   const id=trash.pop()
   hands[i].push(id)
   log(i,'took the top discard.',id,1)
   g.discardDraws=(g.discardDraws||0)+1
  }else if(!hands[i].length||(!g.closing&&(${gate[variant]})))draw(i,1)
  else if(!g.closing)g.skips=(g.skips||0)+1`)
// Recycle only to satisfy a pending draw or to continue an unfinished game.
// Once in closing, leave the normal emergency draw for empty hands alone.
patch('function draw(i,count){',`
 function refill(){
  if(!${variant==='once'}||g.closing||deck.length||g.refilled||!trash.length)return
  g.refilled=trash.length
  deck.push(...shuffle(trash.splice(0),g.rand))
 }
 function draw(i,count){`)
patch('if(!deck.length)break','refill(); if(!deck.length)break')
patch('hands[i].push(deck.pop())',`hands[i].push(deck.pop())
   if(!deck.length&&!g.closing)g.emptyCount=(g.emptyCount||0)+1`)
patch('if(!g.closing&&!deck.length){','refill(); if(!g.closing&&!deck.length){')
const {create,play,bot,cards,unwrap}=await import(moduleURL(src))
const styles=['balanced','rush','attack','engine']
function assign(n,k){
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
const round=x=>+x.toFixed(2)
const mean=a=>round(a.reduce((x,y)=>x+y,0)/a.length)
const pct=(x,d)=>round(100*x/d)
function quantile(a,p){
 const sorted=a.slice().sort((a,b)=>a-b)
 return sorted[Math.ceil(a.length*p)-1]
}
for(const n of sizes.split(',').map(Number)){
 const alreadyFull=[],handByLap=[[],[],[]]
 let fullPass=0,fullHit=0,fullEmpty=0,fullHasAttack=0
 const lengths=[],rounds=[],regularHands=[],finalHands=[],fills=[],refills=[]
 const seats=Array(n).fill(0),appear=styles.map(()=>0),wins=styles.map(()=>0)
 let discardDraws=0,turns=0,passes=0,contacts=0,empty=0,second=0,skips=0,dj=0,dinner=0
 for(let k=0;k<N;k++){
  let seed=Math.imul(0x9e3779b1,6242000+n*100000+k)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=create(rand,k%n,n),policy=assign(n,k),it=play(g)
  let t=0,fill=0,contact=false,pending,full=false
  for(let st=it.next();!st.done;){
   const q=st.value,{i,type,c}=q
   const {rows,log,trash,round,first,closing,seats}=g
   const idx=bot({rand,rows,log,trash,round,first,turn:g.turn,seats,closing,
    hands:g.hands.map((h,j)=>i===j?h:null)},q,policy[i])
   const o=q.options[idx]
   assert(o)
   if(type==='play'&&!q.extra){
    assert(!pending)
    if(contact){contacts++;if(full)fullHit++}
    contact=false
    t++
    assert(t<500)
    full=!closing&&!rows[i].includes(null)
    if(closing)fill++
    else{
     const h=g.hands[i]
     regularHands.push(h.length)
     handByLap[round<=3?0:round<=6?1:2].push(h.length)
     if(full){
      alreadyFull.push(h.length)
      if(o.pass)fullPass++
      if(h.length===1&&log[0]?.i===i&&log[0].msg==='drew 1 card.')fullEmpty++
      if(h.some(id=>id===1||id>=7&&id<=12))fullHasAttack++
     }
    }
    if(o.pass)passes++
   }
   if(type==='finalSwap'&&!q.finalIndex)finalHands.push(...g.hands.map(h=>h.length))
   if(type==='rival'||type==='target'&&c!==8){
    assert(!pending&&o.target!==i&&!closing)
    pending={role:c,victim:o.target}
   }
   const before=log.length
   st=it.next(idx)
   if(!pending)continue
   const {role,victim}=pending,events=log.slice(0,log.length-before)
   const blocked=events.some(e=>e.blocked===role)
   const moved=events.some(e=>e.target!=null&&e.slot!=null)
   const taken=(role===7||role===9)&&events.some(e=>e.i===victim&&e.delta===-1)
   if(!blocked&&!moved&&!taken&&['request','inspect','block','offer','rps','gift','target'].includes(st.value?.type))continue
   if(blocked||moved||taken||role===8){
    contact=true
    if(role===1)dj++
    if(role===9)dinner++
   }else assert.equal(role,9)
   pending=null
  }
  assert(!pending&&g.winners.length)
  const inventory=cards.map(()=>0)
  for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(unwrap)])inventory[id]++
  assert.deepEqual(inventory,cards.map(c=>c.count))
  if(contact){contacts++;if(full)fullHit++}
  empty+=Number(g.emptyCount>0)
  second+=Number(g.emptyCount>1)
  if(g.refilled)refills.push(g.refilled)
  if(fill)fills.push(fill)
  assert.equal(!!fill,!!g.closing)
  discardDraws+=g.discardDraws||0
  skips+=g.skips||0
  turns+=t
  lengths.push(t)
  rounds.push(g.round)
  for(const i of g.seats){
   const credit=g.winners.includes(i)?1/g.winners.length:0,j=styles.indexOf(policy[i])
   seats[(i+n-g.first)%n]+=credit
   appear[j]++;wins[j]+=credit
  }
 }
 assert.equal(finalHands.length,N*n)
 console.log(JSON.stringify({variant,n,N,turns:mean(lengths),p95:quantile(lengths,.95),max:Math.max(...lengths),
  rounds:mean(rounds),round95:quantile(rounds,.95),roundMax:Math.max(...rounds),
  empty,second,refills:refills.length,refillSize:refills.length?mean(refills):0,
  closing:fills.length,closePct:pct(fills.length,N),fillTurns:fills.length?mean(fills):0,
  discardDraws:round(discardDraws/N),contacts:pct(contacts,turns),passes:pct(passes,turns),skips:pct(skips,regularHands.length),dj,dinner,
  hands:mean(regularHands),p95Hand:quantile(regularHands,.95),over6:pct(regularHands.filter(x=>x>6).length,regularHands.length),
  handByLap:handByLap.map(mean),alreadyFull:alreadyFull.length,fullHand:mean(alreadyFull),
  fullHit:pct(fullHit,alreadyFull.length),fullPass:pct(fullPass,alreadyFull.length),
  fullEmpty:pct(fullEmpty,alreadyFull.length),fullOne:pct(alreadyFull.filter(x=>x===1).length,alreadyFull.length),
  fullHasAttack:pct(fullHasAttack,alreadyFull.length),
  final:mean(finalHands),seats:seats.map(x=>pct(x,N)),styles:wins.map((x,j)=>pct(x,appear[j]))}))
}
