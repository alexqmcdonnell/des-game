// node simulations/fair-start.mjs 6912 base,auditDJ 2,4,6
// One process, one game at a time. Reuse each physical shuffle across mixes.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'

const rev='c4bc2bf13a2911d59c32a7657d2cb110a55344e1'
const variants={base:[],auditDJ:[[12,1]],pickleDJ:[[8,1]]}
const [amount='6912',selection='base,auditDJ',sizes='2,4,6',offset='0']=process.argv.slice(2)
const N=Number(amount),start=Number(offset)
assert(Number.isSafeInteger(N)&&N>0&&Number.isSafeInteger(start)&&start>=0)
const read=f=>execFileSync('git',['show',rev+':'+f],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
const source=read('lineup-cards.mjs'),engine=read('lineup.mjs'),ai=read('lineup-ai.mjs')
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
// Pin the published logic. Only deck composition changes, in memory. Keep
// the swapped copy at the original physical index before the normal shuffle.
async function load(key){
 const literal=source.match(/const copies=(\[.*?\])/)[1]
 const counts=JSON.parse(literal),deck=counts.flatMap((c,i)=>Array(c).fill(i))
 assert(variants[key])
 for(const [from,to] of variants[key]){
  assert(counts[from]>1)
  deck[deck.lastIndexOf(from)]=to
  counts[from]--
  counts[to]++
 }
 const cardURL=url(source.replace(literal,JSON.stringify(counts)))
 const link=s=>s.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+cardURL+"'")
 const aiURL=url(link(ai))
 const original='cards.flatMap(c=>Array(c.count).fill(c.id))'
 assert(engine.includes(original))
 const src=link(engine).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+aiURL+"'")
 const result=await import(url(key==='base'?src:src.replace(original,JSON.stringify(deck))))
 assert.deepEqual(result.cards.map(c=>c.count),counts)
 return result
}
// Independent SHA-256 start per trial, then Mulberry32 for the engine.
function random(n,k){
 let x=createHash('sha256').update('fair-start-v30/'+n+'/'+k).digest().readUInt32LE(0)
 return ()=>{x=(x+0x6d2b79f5)>>>0;let t=Math.imul(x^(x>>>15),x|1)
 t^=t+Math.imul(t^(t>>>7),t|61)
 return ((t^(t>>>14))>>>0)/4294967296}
}
// For a second cross-check, infer hand changes entirely from the visible
// sentences. A stack earns its size. DJ pays one card to take it.
function visibleDelta(msg){
 if(msg.startsWith('drew '))return Number(msg.split(' ')[1])
 if(/^(played |blocked |replaced |lost a hand |gave |discarded )/.test(msg))return -1
 if(/^(inspected |asked for |received )/.test(msg))return 1
 if(msg.startsWith('recovered ')&&msg.includes(' into '))return 1
 if(/^(put |stole )/.test(msg)){
  const count=Number(msg.match(/stack of (\d+) Chefs/)?.[1]??1)
  return count-Number(msg.startsWith('put '))
 }
 return 0
}
// Independently reproduce the default guess from 20 public events. Replay
// oldest first, using any disclosed count as a new anchor for that rival.
function recall(events,target){
 let size=3,anchored=events.length<=20
 for(const e of events.slice(0,20).reverse()){
  if(e.i===target){
   const change=visibleDelta(e.msg)
   assert.equal(change,e.delta,e.msg)
   size+=change
  }
  const k=e.audit?.rivals.indexOf(target)??-1
  if(k>=0){size=e.audit.actual[k];anchored=true}
 }
 return [Math.max(0,size),anchored]
}
const sum=xs=>xs.reduce((a,b)=>a+b,0)
function run(M,key,n){
 const stats={},seats=Array.from({length:n},()=>({wins:0,stolen:0,multi:0,short:0,one:0,pass:0,attempted:0,blocked:0,hitWins:0,hitNarrow:0})),absolute=Array(n).fill(0)
 const add=(field,x=1)=>stats[field]=(stats[field]??0)+x
 const wins=[]
 for(let k=start;k<start+N;k++){
  const rand=random(n,k),g=M.create(rand,k%n,n),it=M.play(g)
  const position=i=>(i+n-g.first)%n
  const started=Array(n).fill(false),losses=Array(n).fill(0),attempts=Array(n).fill(0),guards=Array(n).fill(0)
  const guessList=[],hadAudit=Array(n).fill(false),lostToAudit=Array(n).fill(0)
  let st=it.next(),audits=0,rapid=false,consecutive=false,previous=-Infinity,maxTaken=0,turn=0
  while(!st.done){
   const q=st.value,{type,i,c}=q
   const {rows,log,trash,round,first,seats:ids,closing}=g
   // Even asking for another player's hand throws. The bot receives no deck.
   const hands=new Proxy({[i]:g.hands[i]},{get:(obj,k)=>{assert.equal(k,String(i));return obj[k]}})
   const pick=M.bot({rand,rows,log,trash,round,first,turn:g.turn,seats:ids,closing,hands},q)
   const o=q.options[pick]
   assert(o)
   if(type==='play'&&!q.extra){
    assert(++turn<500)
    if(!started[i]){
     started[i]=true
     const stat=seats[position(i)],choices=new Set(q.options.filter(x=>!x.pass).map(x=>x.id)).size
     stat.short+=+(g.hands[i].length<4)
     stat.one+=+(choices<=1)
     stat.pass+=+(choices===0)
     add(losses[i]?'hitFirst':'cleanFirst')
     if(choices<=1)add(losses[i]?'hitNarrow':'cleanNarrow')
     if(losses[i])stat.hitNarrow+=+(choices<=1)
    }
   }
   if(type==='rival'&&(c===7||c===9)&&!started[o.target]){
    attempts[o.target]++
    add('attempt'+c)
   }
   if(type==='guess'){
    assert.equal(q.options.length,73) // no option bounds based on hidden sizes
    assert.equal(q.options[72].n,72)
    const [guess,anchor]=recall(log,q.target)
    assert.equal(o.n,guess)
    guessList.push([guess,anchor])
   }
   const before=log.length
   st=it.next(pick)
   for(let idx=log.length-before-1;idx>=0;idx--){
    const e=log[idx]
    // A block spends a Defender, but it does not give a hand card to a rival.
    if(!started[e.i]&&e.delta===-1){
     if(e.blocked!=null){guards[e.i]++;continue}
     assert(/lost a hand card|gave up one hand card|gave a card to/.test(e.msg),e.msg)
     losses[e.i]++
     add(e.msg.startsWith('lost')?'contractorLoss':'dinnerLoss')
    }
    if(e.target!=null&&type==='target'&&c===12&&e.slot!=null)lostToAudit[e.target]++
    if(e.audit){
     assert.equal(guessList.length,n-1)
     const prior=audits++
     const hits=e.audit.guess.filter((x,k)=>x===e.audit.actual[k]).length
     add('audits');add('guesses',n-1);add('hits',hits);add('taken',e.eligible)
     add('allRight',+(hits===n-1));add('allTeams',+(e.eligible===n-1))
     add('lap1',+(turn<=n))
     add('recur',+hadAudit[e.i]);hadAudit[e.i]=true
     if(turn-previous<=n)rapid=true
     if(turn-previous<=1)consecutive=true
     previous=turn
     maxTaken=Math.max(maxTaken,e.eligible)
     for(const [j,[guess,anchor]] of guessList.entries()){
      assert.equal(guess,e.audit.guess[j])
      const actual=e.audit.actual[j],correct=+(actual===guess)
      if(anchor)assert.equal(correct,1)
      for(const category of [anchor?'anchored':'uncertain',prior?'later':'first',turn<=n?'opening':'after']){
       add(category+'Guesses');add(category+'Correct',correct)
      }
      add('flat3',+(actual===3))
     }
     guessList.length=0
    }
   }
  }
  assert(g.winners.length&&started.every(Boolean)&&!guessList.length)
  const check=M.cards.map(()=>0)
  for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(M.unwrap)])check[id]++
  assert.deepEqual(check,M.cards.map(c=>c.count))
  add('repeatedVictim',+lostToAudit.some(x=>x>=2))
  add('repeatVictims',lostToAudit.filter(x=>x>=2).length)
  add('auditLoss',sum(lostToAudit))
  add('auditGames',+(audits>0));add('repeatGames',+(audits>1));add('threeGames',+(audits>=3))
  add('rapidGames',+rapid);add('backToBack',+consecutive);add('multiSweep',+(maxTaken>=3))
  add('earlyGames',+losses.some(Boolean));add('multiGames',+losses.some(x=>x>=2))
  add('ties',+(g.winners.length>1));add('turns',turn)
  const result=Array(n).fill(0)
  for(const i of g.seats){
   const stat=seats[position(i)],credit=g.winners.includes(i)?1/g.winners.length:0
   stat.wins+=credit
   absolute[i]+=credit
   result[position(i)]=credit
   stat.stolen+=+(losses[i]>0)
   stat.multi+=+(losses[i]>1)
   stat.blocked+=+(guards[i]>0)
   stat.attempted+=+(attempts[i]>0)
   if(losses[i]){add('hitWins',credit);stat.hitWins+=credit}
   assert(attempts[i]>=losses[i])
  }
  assert(Math.abs(sum(result)-1)<1e-8)
  wins.push(result[0]-sum(result.slice(1))/(n-1))
 }
 assert.equal(stats.auditLoss,stats.taken??0)
 const gap=sum(wins)/N
 const margin=1.96*Math.sqrt(sum(wins.map(x=>(x-gap)**2))/(N*(N-1)))
 console.log(JSON.stringify({key,n,N,start,stats,seats,absolute,gap,margin}))
}
for(const key of selection.split(',')){
 const M=await load(key)
 for(const n of sizes.split(',').map(Number))run(M,key,n)
}
