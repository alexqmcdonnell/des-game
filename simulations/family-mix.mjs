// node simulations/family-mix.mjs 2880 standard,casual,fan,attack,rush,soloFan 2,4,6
// One process, one game at a time. Reuse each physical shuffle across mixes.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'

const rev='c4bc2bf13a2911d59c32a7657d2cb110a55344e1'
const variants={base:[],auditDJ:[[12,1]]}
const [amount='2880',selection='standard,casual,fan,attack,rush,soloFan',sizes='2,4,6',offset='0']=process.argv.slice(2)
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
 let x=createHash('sha256').update('family-mix-v30/'+n+'/'+k).digest().readUInt32LE(0)
 return ()=>{x=(x+0x6d2b79f5)>>>0;let t=Math.imul(x^(x>>>15),x|1)
 t^=t+Math.imul(t^(t>>>7),t|61)
 return ((t^(t>>>14))>>>0)/4294967296}
}
// Only use choices the acting player can see. Extra randomness never advances
// the engine's shuffle or throw generator. No intervention on passes for Casual.
function choose(q,index,mode,casual,fan,coin){
 const {i,type,c,options}=q
 if((mode==='casual'||mode==='fan')&&i===casual&&type==='play'&&!options[index].pass){
  const names=new Map()
  options.forEach(({id,pass},j)=>{if(!pass&&id!==options[index].id)names.set(id,j)})
  if(names.size&&coin()<1/3)return [...names.values()][Math.floor(coin()*names.size)]
 }
 if((mode==='fan'||mode==='soloFan')&&i===fan&&(type==='play'||(type==='target'&&c===8))){
  const p=options.findIndex(o=>o.id===8)
  if(p>=0&&options[index].id!==8)return p
 }
 return index
}
const pair=(i,j)=>Math.min(i,j)*10+Math.max(i,j)
const countPickles=h=>h.filter(id=>id===8).length
function game(M,n,k,mode){
 const rand=random(n,k),coin=random('casual'+n,k),g=M.create(rand,k%n,n),it=M.play(g)
 const casual=Math.floor(k/n)%n,fan=(casual+1+Math.floor(k/(n*n))%(n-1))%n
 const tally={turns:0,rallies:0,quick:0,next:0,triple:0,prize:0,replay:0,rematch:0,
  certain:0,otherTake:0,otherReplay:0,casualMoves:0,fanMoves:0,repeatPickle:0,plays:0}
 const last=new Map(),pending=[],history=g.seats.map(()=>[])
 let st=it.next(),awaiting=false,source
 while(!st.done){
  const q=st.value,{type,i,c}=q
  const {rows,log,trash,round,first,seats,closing}=g
  const style=(mode==='attack'||mode==='rush')&&i===casual?mode:'balanced'
  const best=M.bot({rand,rows,log,trash,round,first,turn:g.turn,seats,closing,hands:{[i]:g.hands[i]}},q,style)
  const pick=closing?best:choose(q,best,mode,casual,fan,coin),o=q.options[pick]
  assert(o)
  if(best!==pick)tally[i===casual?'casualMoves':'fanMoves']++
  if(type==='play'&&!closing){
   if(!q.extra)assert(++tally.turns<500)
   source=pending[i]
   pending[i]=null
   if(!o.pass){
    if(o.id===8&&history[i].at(-1)===8)tally.repeatPickle++
    history[i].push(o.id)
    tally.plays++
    if(o.id===8&&source)tally[source.rally?'replay':'otherReplay']++
   }
  }
  if(type==='rival'&&c===8)awaiting=true
  if(type==='rps'&&awaiting){
   awaiting=false
   tally.rallies++
   const id=pair(i,q.j),prev=last.get(id),turn=tally.turns
   const quick=prev&&turn-prev.turn<=n
   const chain=quick?prev.chain+1:1
   last.set(id,{turn,chain})
   if(quick)tally.quick++
   if(prev&&turn-prev.turn===1)tally.next++
   if(chain>=3)tally.triple++
   if(source?.rally&&source.id===id){
    tally.rematch++
    if(source.certain)tally.certain++
   }
  }
  const before=log.length
  // Conservative identity check. Discard certainty on ANY later hand loss
  // or arrival of another Pickle before the next choice. Never used by policy.
  const sole=type==='target'&&o.id===8&&!g.hands[i].includes(8)
  st=it.next(pick)
  for(let a=log.length-before-1;a>=0;a--){
   const e=log[a]
   if(pending[e.i]&&e.delta<0)pending[e.i].certain=false
   if((e.trade&&e.removed===8)||(e.obtained===8&&e.msg.startsWith('stole '))){
    const rally=!e.trade&&c===8
    assert(e.trade||(type==='target'&&(c===8||c===12)&&o.id===8))
    tally[rally?'prize':'otherTake']++
    pending[e.i]={id:pair(e.i,e.target),rally,certain:sole}
   }
  }
  for(const j of seats)if(pending[j]?.certain&&countPickles(g.hands[j])!==1)pending[j].certain=false
 }
 assert(g.winners.length&&tally.certain<=tally.rematch&&tally.rematch<=tally.replay&&tally.replay<=tally.prize)
 const check=M.cards.map(()=>0)
 for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(M.unwrap)])check[id]++
 assert.deepEqual(check,M.cards.map(c=>c.count))
 const eligible=history.filter(h=>h.length>=5)
 tally.coverage=eligible.length/n
 tally.firstFive=eligible.length?eligible.reduce((s,h)=>s+new Set(h.slice(0,5)).size,0)/eligible.length:null
 tally.distinct=new Set(history.flat()).size
 tally.reach=tally.rallies>0?1:0
 for(const key of ['quick','next','triple','replay','rematch','certain','otherReplay','repeatPickle'])tally[key+'Game']=+(tally[key]>0)
 tally.casualWins=+g.winners.includes(casual)/g.winners.length
 tally.fanWins=+g.winners.includes(fan)/g.winners.length
 return tally
}
const base=await load('base'),trial=await load('auditDJ')
for(const mode of selection.split(','))for(const n of sizes.split(',').map(Number)){
 assert(['standard','casual','fan','attack','rush','soloFan'].includes(mode)&&[2,4,6].includes(n))
 const run=M=>Array.from({length:N},(_,k)=>game(M,n,k+start,mode))
 const b=run(base),t=run(trial),out={mode,n,N,start}
 for(const key of Object.keys(b[0])){
  let a=0,z=0,ss=0,m=0
  for(let j=0;j<N;j++){
   const x=b[j][key],y=t[j][key]
   if(x==null||y==null)continue
   a+=x;z+=y;ss+=(y-x)**2;m++
  }
  const delta=(z-a)/m
  const margin=1.96*Math.sqrt(Math.max(0,ss/m-delta**2)/(m-1))
  out[key]=[a/m,z/m,delta,margin,m]
 }
 console.log(JSON.stringify(out))
}
