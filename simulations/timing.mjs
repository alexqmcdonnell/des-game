// Paired counterfactuals. Load the shuffled Disney-draw engine
// and let the simulator resume a regular turn at its post-draw play prompt.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const n=Number(process.argv[2]??4),N=Number(process.argv[3]??({2:96,4:136,6:56})[n])
assert([2,4,6].includes(n)&&Number.isInteger(N)&&N>=2)
const read=file=>execFileSync('git',['show','c05f2d1:'+file],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
const url=text=>'data:text/javascript;base64,'+Buffer.from(text).toString('base64')
const cardURL=url(read('lineup-cards.mjs'))
const link=s=>s.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+cardURL+"'")
const ai=url(link(read('lineup-ai.mjs')))
let src=link(read('lineup.mjs')).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+ai+"'")
function patch(a,b){
 assert(src.includes(a))
 src=src.replace(a,b)
}
patch('for(let turn=0;;turn++){','for(let turn=g.resume??0;;turn++){')
patch('if(!hands[i].length||(!g.closing&&(rows[i].includes(null)||hands[i].length<2)))draw(i,1)',
 'if(turn!==g.resume&&(!hands[i].length||(!g.closing&&(rows[i].includes(null)||hands[i].length<2))))draw(i,1)')
const {create,play,bot,score,cards,clone}=await import(url(src))
const styles=['balanced','rush','attack','engine']
function pick(g,q,policy,legal=()=>true){
 const {rand,rows,log,trash,round,first,turn,closing,seats}=g,i=q.i
 const options=q.options.filter(legal)
 assert(options.length)
 const idx=bot({rand,rows,log,trash,round,first,turn,closing,seats,hands:{[i]:g.hands[i]}},
  {...q,options},policy[i])
 return q.options.indexOf(options[idx])
}
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const outcome=(g,i)=>[g.winners.includes(i)?1/g.winners.length:0,score(g.rows[i])]
function branch(g,q,policy,seed,action,defer){
 const resume=(g.round-1)*n+(q.i+n-g.first)%n
 const b={...g,resume,rand:rng(seed),hands:g.hands.map(h=>h.slice()),deck:g.deck.slice(),
  rows:g.rows.map(clone),log:g.log.slice(),trash:g.trash.slice(),tray:[],winners:[]}
 const it=play(b),opening=it.next().value
 assert(opening.type==='play'&&opening.i===q.i&&!opening.extra)
 assert.deepEqual(opening.options.map(o=>o.id),q.options.map(o=>o.id))
 let sameTurn=true
 for(let st=it.next(action);!st.done;){
  const p=st.value
  if(p.type==='play'&&!p.extra)sameTurn=false
  const idx=pick(b,p,policy,sameTurn&&p.type==='play'&&p.extra?o=>o.id!==defer||o.pass:undefined)
  st=it.next(idx)
 }
 return outcome(b,q.i)
}
const samples=cards.map(c=>c.id===5?[]:[[],[]])
let k=0
while(samples.some(phases=>phases.some(a=>a.length<N))){
 assert(k<50000)
 const seed=Math.imul(0x9e3779b1,k+99191+n*19721)>>>0
 let state=seed
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 const g=create(rand,k%n,n),it=play(g)
 const policy=g.seats.map(i=>styles[(i+Math.floor(k/n))%4])
 const offset=Math.floor(k/(n*4))%n
 let test=null
 for(let st=it.next();!st.done;){
  const q=st.value,i=q.i
  const move=pick(g,q,policy)
  const turn=(g.round-1)*n+(i+n-g.first)%n
  const phase=turn>=4*n+offset&&g.rows[i].filter(c=>c!=null).length>=4?1:
   turn>=offset&&g.round<=2?0:-1
  const roster=phase>=0&&q.type==='play'&&!q.extra&&!g.closing
   ?new Set(q.options.filter(o=>!o.pass).map(o=>o.id)):null
  if(roster?.size>=2){
   assert(!roster.has(5))
   const cache=new Map()
   const fork=(action,defer)=>{
    // Disney as the alternative may not play the deferred role on FastPass.
    const block=q.options[action].id===3?defer:null
    const key=action+':'+block
    if(!cache.has(key))cache.set(key,branch(g,q,policy,state,action,block))
    return cache.get(key)
   }
   for(const id of roster){
    const a=samples[id][phase]
    if(a.length>=N||a.at(-1)?.k===k)continue
    const index=q.options.findIndex(o=>o.id===id)
    const alt=pick({...g,rand:rng(state)},q,policy,o=>!o.pass&&o.id!==id)
    assert(alt!==index&&alt>=0)
    const now=fork(index,null),wait=fork(alt,id)
    a.push({k,now:now[0],wait:wait[0],d:now[0]-wait[0],stars:now[1]-wait[1]})
   }
   if(k%50===0&&!test)test={i,ref:fork(move,null).slice(0,2)}
  }
  st=it.next(move)
 }
 if(test)assert.deepEqual(test.ref,outcome(g,test.i))
 k++
 if(k%200===0)console.error(n,k,Math.min(...samples.flat().map(a=>a.length)))
}
const sum=a=>a.reduce((x,y)=>x+y,0)
const f=x=>+x.toFixed(2)
function report(a){
 const avg=field=>sum(a.map(x=>x[field]))/N,d=avg('d')
 const h=1.96*Math.sqrt(sum(a.map(x=>(x.d-d)**2))/(N*(N-1)))
 return {now:f(100*avg('now')),wait:f(100*avg('wait')),d:f(100*d),lo:f(100*(d-h)),hi:f(100*(d+h)),stars:f(avg('stars'))}
}
const results=samples.map(([a,b],id)=>{
 if(id===5)return null
 // A single base deal can contribute once in each phase. Combine residuals
 // per deal before estimating uncertainty of the late-minus-early contrast.
 const groups=new Map()
 for(const [values,sign] of [[a,-1],[b,1]]){
  const mean=sum(values.map(x=>x.d))/N
  for(const x of values)groups.set(x.k,(groups.get(x.k)??0)+sign*(x.d-mean))
 }
 const slope=100*sum(b.map((x,i)=>x.d-a[i].d))/N
 const h=196*Math.sqrt(sum([...groups.values()].map(v=>v**2))/(N*(N-1)))
 return {id,name:cards[id].name,early:report(a),late:report(b),shift:f(slope),lo:f(slope-h),hi:f(slope+h)}
}).filter(Boolean)
assert.equal(results.length,15)
console.log(JSON.stringify({n,N,deals:k,results}))
