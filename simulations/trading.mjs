// node simulations/trading.mjs 576 2,4,6
// Compare the released v28 engine to v29 and a DJ-only trade variant. Re-run the first late
// DJ attempt in each eligible live game with "skip trade" at that decision.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

async function pinned(revision){
 const dir=mkdtempSync(join(tmpdir(),'trade-v28-'))
 try{
  for(const file of ['lineup.mjs','lineup-ai.mjs','lineup-cards.mjs']){
   const data=execFileSync('git',['show',revision+':'+file],{cwd:new URL('../',import.meta.url)})
   writeFileSync(join(dir,file),data)
  }
  return await import(pathToFileURL(join(dir,'lineup.mjs')))
 }finally{rmSync(dir,{recursive:true,force:true})}
}
const old=await pinned('a3147ae514a333563a3878880abfe2e6a49b8a5f')
const live=await pinned('880f6378c1e49f1a9ac59375dd9c1a82265cf5cf')
const N=Number(process.argv[2]||576)
assert(Number.isSafeInteger(N)&&N>0)
const styles=['balanced','rush','attack','engine']
function assign(n,k){
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
const sum=values=>values.reduce((a,b)=>a+b,0)
const round=x=>+x.toFixed(2)
const ratio=(x,y)=>y?round(x/y):null
const pct=(x,y)=>ratio(100*x,y)
function run(version,n,k,skip=null){
 assert(['v28','v29','self'].includes(version))
 const engine=version==='v28'?old:live
 let seed=Math.imul(0x9e3779b1,6242000+n*100000+k)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const {create,play,bot,score,unwrap,cards}=engine
 const g=create(rand,k%n,n),policy=assign(n,k),it=play(g)
 const starts=g.hands.map(h=>h.slice()),turns=[],trades=[],early=new Set(),waiting=new Set(g.seats)
 let dinner=0,requests=0,offers=0,dinnerBlocks=0,remixes=0,tradePrompts=0,active,skipped=false,decision=0
 for(let step=it.next();!step.done;){
  const q=step.value,{i,type,c}=q
  const {rows,log,trash,round,first,closing}=g
  // The trade prompt follows placement immediately. Restrict the actual
  // offered slot (even when the player already had another DJ).
  let prompt=q
  if(type==='tradeOut'&&version==='self'){
   const options=q.options.filter(o=>o.pass||o.slot===log[0].slot)
   assert.equal(options.length,2)
   assert.equal(options[0].id,1)
   prompt={...q,options}
  }
  const pick=bot({rand,rows,log,trash,round,first,turn:g.turn,closing,hands:g.hands.map((h,j)=>i===j?h:null)},prompt,policy[i])
  let idx=q.options.indexOf(prompt.options[pick])
  assert(q.options[idx])
  decision++
  if(type==='play'&&!q.extra){turns.push(false);waiting.delete(i)}
  if(type==='tradeOut'){
   tradePrompts++
   if(skip?.decision===decision){
    assert.equal(i,skip.i)
    assert.equal(JSON.stringify(rows),skip.board)
    assert(!q.options[idx].pass)
    idx=q.options.findIndex(o=>o.pass)
    assert(idx>=0)
    skipped=true
   }
   if(!q.options[idx].pass)active={decision,i,board:JSON.stringify(rows),me:score(rows[i])}
  }
  if(type==='target'&&c===1){
   const j=q.options[idx].target
   active.j=j
   active.late=[i,j].every(seat=>rows[seat].filter(id=>id!=null).length>=5)
   active.them=score(rows[j])
   active.closer=rows.every(row=>!row.includes(null))
   active.leader=active.them===Math.max(...rows.map(score))&&active.me<active.them
   active.self=q.gift===1
   if(version==='self')assert(active.self)
  }
  if(type==='request')requests++
  const before=log.length
  step=it.next(idx)
  let contact=type==='rps'||type==='inspect'
  for(const e of log.slice(0,log.length-before)){
   if(e.blocked!=null||e.target!=null&&e.slot!=null)contact=true
   if(e.blocked===9)dinnerBlocks++
   if(e.blocked===1)active.blocked=true
   if(e.trade){active.traded=true;assert.equal(e.target,active.j)}
   if(['request','offer','inspect','block'].includes(type)&&(c===9||c===7)&&e.delta===-1&&e.blocked==null){
    if(waiting.has(e.i))early.add(e.i)
    if(c===9){dinner++;if(e.offer)offers++;contact=true}
   }
  }
  if(contact)turns[turns.length-1]=true
  if(type==='remix'){
   remixes++
   if(active){
    assert(!!active.blocked!==!!active.traded)
    const gain=score(rows[i])-active.me,loss=active.them-score(rows[active.j])
    active.ahead=rows.every((r,j)=>j===i||score(r)<score(rows[i]))
    trades.push({...active,gain,loss,swing:gain+loss})
    active=undefined
   }
  }
 }
 assert(engine===live?dinner+dinnerBlocks===requests:dinner+dinnerBlocks<=requests)
 assert(!active&&g.winners.length&&skipped===!!skip)
 const inventory=cards.map(()=>0)
 for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(unwrap)])inventory[id]++
 assert.deepEqual(inventory,cards.map(c=>c.count))
 const wins=g.seats.map(i=>g.winners.includes(i)?1/g.winners.length:0)
 return {starts,wins,policy,turns:turns.length,contact:turns.filter(Boolean).length,early:+!!early.size,
  requests,dinner,dinnerBlocks,offers,remixes,tradePrompts,trades,empty:+(g.closing||!g.deck.length),closing:+g.closing}
}
function summarize(n,version){
 const rows=[],stats={DJ:[],Dinner:[]},replays=[]
 const seats=Array(n).fill(0),styleWins=styles.map(()=>[])
 for(let k=0;k<N;k++){
  const r=run(version,n,k)
  rows.push(r)
  for(const [i,w] of r.wins.entries()){
   seats[(i+n-k%n)%n]+=w
   styleWins[styles.indexOf(r.policy[i])].push(w)
   if(r.starts[i].includes(1))stats.DJ.push(w)
   if(r.starts[i].includes(9))stats.Dinner.push(w)
  }
  for(const t of r.trades)t.win=r.wins[t.i]
  const late=r.trades.find(t=>t.late)
  if(late){
   const other=run(version,n,k,late)
   replays.push({win:late.win,skip:other.wins[late.i]})
  }
 }
 const total=key=>sum(rows.map(r=>r[key]))
 const trades=rows.flatMap(r=>r.trades)
 function describe(events){
  const hits=events.filter(t=>t.traded)
  const mean=key=>ratio(sum(hits.map(t=>t[key])),hits.length)
  const swings=hits.map(t=>t.swing).sort((a,b)=>a-b)
  const raids=hits.filter(t=>t.leader)
  return {attempts:events.length,completed:hits.length,blocked:events.length-hits.length,
   self:hits.filter(t=>t.self).length,raids:raids.length,tookLead:raids.filter(t=>t.ahead).length,
   soleWins:raids.filter(t=>t.win===1).length,gain:mean('gain'),loss:mean('loss'),
   swing:mean('swing'),p90:swings[Math.ceil(.9*hits.length)-1],win:pct(sum(hits.map(t=>t.win)),hits.length)}
 }
 const win=values=>pct(sum(values),values.length)
 const diff=replays.map(r=>r.win-r.skip),m=diff.length?sum(diff)/diff.length:0
 const se=Math.sqrt(sum(diff.map(v=>(v-m)**2))/(diff.length*(diff.length-1)))
 return {version,n,N,turns:ratio(total('turns'),N),contact:pct(total('contact'),total('turns')),exhausted:pct(total('empty'),N),
  closing:pct(total('closing'),N),early:pct(total('early'),N),requests:total('requests'),dinner:total('dinner'),offers:total('offers'),
  dinnerBlocks:total('dinnerBlocks'),remixes:total('remixes'),tradePrompts:total('tradePrompts'),
  all:describe(trades),last:describe(trades.filter(t=>t.closer)),late:describe(trades.filter(t=>t.late)),
  replays:{games:diff.length,attempt:win(replays.map(r=>r.win)),skip:win(replays.map(r=>r.skip)),delta:diff.length?round(100*m):null,margin:diff.length>1?round(196*se):null},
  DJ:win(stats.DJ),DJdealt:stats.DJ.length,Dinner:win(stats.Dinner),seats:seats.map(x=>pct(x,N)),styles:styleWins.map(win)}
}
for(const n of (process.argv[3]||'2,4,6').split(',').map(Number)){
 for(const version of (process.argv[4]||'v28,v29,self').split(','))console.log(JSON.stringify(summarize(n,version)))
}
