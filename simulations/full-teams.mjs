// node simulations/full-teams.mjs [games per deck per size] [2,4,6]
// Serial, matched draws, default Balanced policy. No edits to the game files.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const revision='45c0aab7e5ff4c913a6e4b2eda9e2ec4bd8497bc'
const read=f=>execFileSync('git',['show',revision+':'+f],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
const source=read('lineup-cards.mjs'),engine=read('lineup.mjs'),ai=read('lineup-ai.mjs')
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const N=Number(process.argv[2]??3456)
assert(Number.isSafeInteger(N)&&N>1)
async function version(original){
 const literal=source.match(/const copies=(\[.*?\])/)[1]
 const counts=JSON.parse(literal)
 const deck=counts.flatMap((n,id)=>Array(n).fill(id))
 assert.equal(deck.length,72)
 assert.equal(counts[1],4);assert.equal(counts[12],1)
 // Replace just the fourth DJ with the second Spreadsheet, keeping every
 // other physical position unchanged through the engine's single shuffle.
 if(original){deck[deck.lastIndexOf(1)]=12;counts[1]--;counts[12]++}
 const cardURL=url(source.replace(literal,JSON.stringify(counts)))
 const link=s=>s.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+cardURL+"'")
 const src=link(engine).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+url(link(ai))+"'")
 const template='cards.flatMap(c=>Array(c.count).fill(c.id))'
 assert(src.includes(template))
 return import(url(original?src.replace(template,JSON.stringify(deck)):src))
}
function random(n,k){
 let x=createHash('sha256').update('full-teams/'+n+'/'+k).digest().readUInt32LE()
 return ()=>{x=(x+0x6d2b79f5)>>>0;let t=Math.imul(x^(x>>>15),x|1)
 t^=t+Math.imul(t^(t>>>7),t|61)
 return ((t^(t>>>14))>>>0)/4294967296}
}
const sum=a=>a.reduce((x,y)=>x+y,0)
const mean=a=>sum(a)/a.length
const round=x=>+x.toFixed(2)
function run(M,n,k){
 const rand=random(n,k),g=M.create(rand,k%n,n)
 const {rows,hands,trash,log,seats,first}=g
 const {score,put,pile}=M
 const stats=seats.map(()=>({full:0,streak:0,longest:0,pass:0,forced:0,best:0,gain:0,
  repeat:0,repeatBest:0,repeatGain:0,repeatPass:0,repeatContact:0,repeatNeither:0,
  intervals:0,longWait:0,steps:0,waits:[],postFull:0,postRepeated:0}))
 const it=M.play(g)
 let action
 function end(){
  if(!action)return
  const {i,isFull,repeat,contact,before}=action,s=stats[i]
  const gain=score(rows[i])>before
  if(isFull){
   s.gain+=+gain
   if(repeat){
    s.repeatGain+=+gain
    s.repeatContact+=+contact
    s.repeatNeither+=+(!contact&&!gain)
   }
  }
  if(!rows[i].includes(null))s.wait={turns:0,steps:0,full:isFull,repeat}
  action=null
 }
 function stop(s){
  if(s.wait?.steps){
   s.intervals++;s.steps+=s.wait.steps
   s.waits.push(s.wait.steps)
   s.longWait+=+(s.wait.turns>=2)
   s.postFull+=+s.wait.full
   s.postRepeated+=+s.wait.repeat
  }
  delete s.wait
 }
 for(let st=it.next();!st.done;){
  const q=st.value,{i,type,extra,c}=q,s=stats[i]
  const normal=type==='play'&&!extra
  if(normal||type==='finalSwap')end()
  if(type==='finalSwap')stats.forEach(stop)
  else{
   // At a stop the player might have to respond even outside their turn.
   stop(s)
   for(const other of stats)if(other.wait){
    other.wait.steps++
    if(normal)other.wait.turns++
   }
  }
  const view={rows,hands:hands.map((h,j)=>j===i?h:null),trash,log,seats,rand,first,
   round:g.round,turn:g.turn,closing:g.closing}
  const idx=M.bot(view,q,'balanced'),o=q.options[idx]
  assert(o)
  if(normal){
   const r=rows[i],isFull=!g.closing&&!r.includes(null),before=score(r)
   const repeat=isFull&&s.full>0
   action={i,isFull,before,repeat,contact:false}
   if(!isFull)s.streak=0
   else{
    assert(q.options.some(a=>a.pass))
    const canGain=q.options.some(a=>!a.pass&&M.places(r,a.id).some(({slot})=>score(put(r,slot,pile(r,slot,a.id)))>before))
    s.full++;s.longest=Math.max(s.longest,++s.streak)
    s.best+=+canGain;s.pass+=+!!o.pass;s.forced+=+(q.options.length===1)
    if(repeat){s.repeat++;s.repeatBest+=+canGain;s.repeatPass+=+!!o.pass}
   }
  }
  if(type==='rival'||(type==='target'&&c!==8))action.contact=true
  st=it.next(idx)
 }
 assert(g.winners.length&&rows.every(r=>!r.includes(null)))
 assert(stats.every(s=>s.repeat===Math.max(0,s.full-1)))
 return stats
}
function report(all){
 const flat=all.flat(),full=flat.map(s=>s.full).sort((a,b)=>a-b)
 const total=key=>sum(flat.map(s=>s[key]))
 const pct=(x,y=flat.length)=>round(100*x/y)
 const turns=total('full'),repeat=total('repeat'),waits=flat.flatMap(s=>s.waits).sort((a,b)=>a-b)
 const p=(list,level)=>list[Math.ceil(list.length*level)-1]
 return {games:N,seats:flat.length,fullTurns:turns,repeatTurns:repeat,
  meanFull:round(mean(full)),any:pct(full.filter(Boolean).length),two:pct(full.filter(x=>x>=2).length),
  three:pct(full.filter(x=>x>=3).length),four:pct(full.filter(x=>x>=4).length),
  consecutive:pct(flat.filter(s=>s.longest>=2).length),p95:p(full,.95),max:full.at(-1),
  tableTwo:pct(all.filter(game=>game.some(s=>s.full>=2)).length,N),
  canGain:pct(total('best'),turns),gained:pct(total('gain'),turns),pass:pct(total('pass'),turns),
  forcedPass:pct(total('forced'),turns),repeatCanGain:pct(total('repeatBest'),repeat),
  repeatGained:pct(total('repeatGain'),repeat),repeatPass:pct(total('repeatPass'),repeat),
  repeatContact:pct(total('repeatContact'),repeat),repeatNeither:pct(total('repeatNeither'),repeat),
  waitSeat:pct(flat.filter(s=>s.intervals).length),longWaitSeat:pct(flat.filter(s=>s.longWait).length),
  meanSpans:round(total('intervals')/flat.length),afterFull:pct(flat.filter(s=>s.postFull).length),
  afterRepeated:pct(flat.filter(s=>s.postRepeated).length),medianSteps:p(waits,.5),p95Steps:p(waits,.95)}
}
const [old,now]=await Promise.all([version(true),version(false)])
for(const n of (process.argv[3]||'2,4,6').split(',').map(Number)){
 const a=[],b=[],delta=[]
 const rate=game=>100*mean(game.map(s=>+(s.full>=2)))
 for(let k=0;k<N;k++){
  a.push(run(old,n,k));b.push(run(now,n,k))
  delta.push(rate(b[k])-rate(a[k]))
 }
 // Pair whole games to account for dependent seats within each table.
 const avg=mean(delta),se=Math.sqrt(sum(delta.map(d=>(d-avg)**2))/(N*(N-1)))
 console.log(JSON.stringify({n,previous:report(a),current:report(b),pp:round(avg),margin95:round(1.96*se)}))
}
