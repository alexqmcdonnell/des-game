// From the repo root: node simulations/slide/paired.mjs [pairs per size] [2,4,6]
// Only this process changes a row. Source, printed rules, bots and app stay intact.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const rev='45c0aab7e5ff4c913a6e4b2eda9e2ec4bd8497bc'
const N=Number(process.argv[2]??4320),sizes=(process.argv[3]??'2,4,6').split(',').map(Number)
assert(Number.isSafeInteger(N)&&N>0)
const read=file=>execFileSync('git',['show',rev+':'+file+'.mjs'],{cwd:new URL('../../',import.meta.url),encoding:'utf8'})
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const {random,botView}=await import(url(read('checkpoint')+'\nexport {random,botView}'))
const cardSrc=url(read('lineup-cards'))
const link=s=>s.replace(/'\.\/lineup-cards.mjs[^']*'/,"'"+cardSrc+"'")
const ai=url(link(read('lineup-ai')))
const engine=link(read('lineup')).replace(/'\.\/lineup-ai.mjs[^']*'/,"'"+ai+"'")
// Takeout only. This statement is reached after any attempted block and
// after vacating the spot. Measure both possible outcomes on this exact hit.
const anchor='rows[j][slot]=gift??null'
assert.equal(engine.split(anchor).length,2)
const {score,create,play,bot,baseId,unwrap,cards}=await import(url(
 engine.replace(anchor,anchor+'\n  if(c===10)g.takeout(j,slot,id)')))
assert.equal(cards[10].name,'Skipper Des')
const styles=['balanced','attack','engine','rush']
function perms(a){
 return a.length?a.flatMap(s=>perms(a.filter(x=>x!==s)).map(rest=>[s,...rest])):[[]]
}
const orders=perms(styles)
const sum=a=>a.reduce((t,x)=>t+x,0),mean=a=>sum(a)/a.length
const mask=s=>s.reduce((m,x,i)=>x===Math.max(...s)?m|(1<<i):m,0)
const count=m=>m.toString(2).replaceAll('0','').length
const roleMask=ids=>ids.reduce((m,id)=>m|1<<baseId(id),0)
const key=(n,k)=>createHash('sha256').update('slide-v1:'+n+':'+k).digest().readUInt32LE()
function simulate(n,k,allow){
 const g=create(random(key(n,k)),k%n,n),it=play(g)
 const order=orders[Math.floor(k/n)%orders.length]
 const {rows}=g,stats={turns:0,swings:0,leadChanges:0,skippers:0,hits:0,movable:0,moves:0,
  restored:0,big:0,huge:0,loss:0,lateLostLead:0}
 let first,played=0,leaders=0,prior=0,finals=0
 const hits=[]
 function endTurn(){
  if(!stats.turns)return
  const lead=mask(rows.map(score))
  if(prior&&!(prior&lead))stats.swings++
  if(prior&&prior!==lead)stats.leadChanges++
  if(count(lead)===1)leaders|=lead
  prior=lead
 }
 g.takeout=(j,slot,id)=>{
  const row=rows[j],raw=score(row),a=rows.map(score)
  assert.equal(row[slot],null)
  const old=row.slice()
  old[slot]=id
  a[j]=score(old)
  const before=mask(a),loss=a[j]-raw
  const opts=[]
  row.forEach((card,from)=>{
   if(card==null)return
   const next=row.slice()
   next[slot]=card;next[from]=null
   opts.push({gain:score(next)-raw,from})
  })
  const gain=Math.max(0,...opts.map(x=>x.gain)),from=opts.find(x=>x.gain===gain)?.from
  const lead=points=>mask(a.map((x,i)=>i===j?points:x))
  const knocked=before===(1<<j)&&!(lead(raw)&before)
  const saved=knocked&&!!(lead(raw+gain)&before)
  hits.push({gain,loss,knocked,saved,late:g.round>=5,eligible:opts.length>0,
   sources:opts.filter(x=>x.gain>0).length,role:gain?baseId(row[from]):null})
  if(gain&&!first)first={j,turn:stats.turns,slot,id,old,from,gain,loss,round:g.round}
  if(gain&&allow){
   row[slot]=row[from];row[from]=null
   stats.moves++
   stats.restored+=gain
   assert.equal(score(row),raw+gain)
  }
  const damage=a[j]-score(row)
  stats.hits++
  if(opts.length)stats.movable++
  stats.loss+=damage
  if(damage>=3)stats.big++
  if(damage>=5)stats.huge++
  if(g.round>=5&&knocked&&!(allow&&saved))stats.lateLostLead++
 }
 for(let st=it.next();!st.done;){
  const q=st.value
  if(q.type==='play'&&!q.extra){
   endTurn()
   assert(++stats.turns<500)
  }
  if(q.type==='place'){
   played|=1<<q.c
   if(q.c===10&&!g.closing)stats.skippers++
  }
  if(q.type==='finalSwap'&&!finals++)endTurn()
  const pick=bot(botView(g,q.i),q,order[q.i%4])
  assert(q.options[pick])
  st=it.next(pick)
 }
 const scores=rows.map(score),win=mask(scores)
 assert.equal(finals,n)
 assert.equal(win,g.winners.reduce((m,i)=>m|(1<<i),0))
 assert(rows.every(r=>!r.includes(null)))
 assert.equal(g.deck.length+g.hands.flat().length+g.trash.length+rows.flat().flatMap(unwrap).length,72)
 Object.assign(stats,{leaderCount:count(leaders),roles:count(played),
  winnerRoles:mean(g.winners.map(i=>count(roleMask(rows[i])))),top:Math.max(...scores),
  ties:+(g.winners.length>1),closing:+g.closing,refill:+!!g.refilled})
 const builds=g.winners.map(i=>rows[i].slice().sort((a,b)=>a-b).join('/'))
 return {stats,hits,first,scores,win,builds}
}
function paired(d){
 const m=mean(d)
 if(d.length<2)return {d:m}
 const h=1.96*Math.sqrt(sum(d.map(x=>(x-m)**2))/(d.length*(d.length-1)))
 return {d:m,lo:m-h,hi:m+h}
}
function run(n){
 const boards=[new Map(),new Map()]
 const A=[],B=[],matched=[],hits=[],movers=cards.map(()=>0)
 let changed=0,displaced=0,events=0,example=null
 for(let k=0;k<N;k++){
  const a=simulate(n,k,false),b=simulate(n,k,true)
  A.push(a.stats);B.push(b.stats)
  for(const [r,g] of [a,b].entries())for(const combo of g.builds){
   const m=boards[r]
   m.set(combo,(m.get(combo)??0)+1/g.builds.length)
  }
  hits.push(...a.hits)
  assert.deepEqual(a.first,b.first)
  if(!a.first){
   assert.deepEqual(a,b)
   continue
  }
  const {j}=a.first
  const share=g=>(g.win&(1<<j))?1/count(g.win):0
  matched.push({base:share(a),slide:share(b),stars:b.scores[j]-a.scores[j]})
  if(a.win!==b.win)changed++
  if(!(a.win&b.win))displaced++
  if(!example&&a.first.gain>=3&&a.first.loss>=5)example={k,...a.first}
  for(const h of b.hits)if(h.gain){movers[h.role]++;events++}
 }
 const result={}
 for(const k of Object.keys(A[0])){
  const x=A.map(a=>a[k]),y=B.map(b=>b[k])
  result[k]={base:mean(x),slide:mean(y),...paired(y.map((v,i)=>v-x[i]))}
 }
 const tails=[A,B].map((a,r)=>{
  const t=a.map(x=>x.turns).sort((a,b)=>a-b)
  return {unique:boards[r].size,common:Math.max(...boards[r].values())/N,p50:t[Math.ceil(N*.50)-1],p95:t[Math.ceil(N*.95)-1],max:t.at(-1),
   long:t.filter(x=>x>12*n).length,repeat:a.filter(x=>x.moves>=2).length,
   anyHit:a.filter(x=>x.hits).length,anyHuge:a.filter(x=>x.huge).length}
 })
 const where=f=>hits.filter(f).length
 const opportunities={hits:hits.length,movable:where(h=>h.eligible),useful:where(h=>h.gain),
  twoPlus:where(h=>h.gain>=2),multipleSources:where(h=>h.sources>1),restored:sum(hits.map(h=>h.gain)),
  gross:sum(hits.map(h=>h.loss)),erased:where(h=>h.gain>0&&h.gain>=h.loss),
  reversed:where(h=>h.gain>h.loss),three:where(h=>h.loss>=3),netThree:where(h=>h.loss-h.gain>=3),
  five:where(h=>h.loss>=5),netFive:where(h=>h.loss-h.gain>=5),
  lost:where(h=>h.knocked),saved:where(h=>h.saved),
  lateLost:where(h=>h.late&&h.knocked),lateSaved:where(h=>h.late&&h.saved)}
 const linked=matched.length?{affected:matched.length,changed,displaced,
  base:mean(matched.map(h=>h.base)),slide:mean(matched.map(h=>h.slide)),
  wins:paired(matched.map(h=>h.slide-h.base)),stars:paired(matched.map(h=>h.stars))}:null
 console.log(JSON.stringify({rev,n,N,opportunities,linked,events,movers,tails,result,example},
  (_,v)=>typeof v==='number'?+v.toFixed(6):v))
}
for(const n of sizes)run(n)
