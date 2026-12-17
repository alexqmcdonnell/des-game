// node simulations/pace-styles.mjs 6 2160 full2
// full and full2 compare skipping draws with ordinary turns. final tests
// the extra Disney draw. reserve and reaction replay committed rules directly.
// Read the v29 modules from Git, independent of the working tree.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const n=Number(process.argv[2]),games=Number(process.argv[3]||2160)
const rule=process.argv[4]??'full2'
assert(['full','full2','final','reserve','reaction'].includes(rule))
const threshold=rule==='full'?1:2
const direct=rule==='reserve'||rule==='reaction',rev=rule==='reaction'?'c05f2d1':direct?'62d165f':'880f637'
const styles=['balanced','rush','attack','engine'],orders=[]
assert([2,4,6].includes(n))
function enumerate(order=[]){
 if(order.length===n){
  if(n===2||new Set(order).size===4)orders.push(order)
  return
 }
 for(const id of styles)if(order.filter(x=>x===id).length<(n===6?2:1))enumerate([...order,id])
}
enumerate()
assert(Number.isInteger(games)&&games>0&&games%orders.length===0)
const dir=mkdtempSync(join(tmpdir(),'des-pace-'))
const root=fileURLToPath(new URL('../',import.meta.url))
try{
 for(const file of ['lineup.mjs','lineup-ai.mjs','lineup-cards.mjs']){
  let source=execFileSync('git',['show',rev+':'+file],{cwd:root,encoding:'utf8'})
  if(file==='lineup.mjs'&&!direct){
   const draw='  if(!g.closing||!hands[i].length)draw(i,1)'
   assert.equal(source.split(draw).length,2,'Check v29 normal draw')
   for(const marker of ["'tradeOut'","'offer'","'finalSwap'"])assert(source.includes(marker))
   // The final comparison keeps the two-card threshold on both sides.
   // Only an actual extra play earns one draw, after resolving its power.
   if(rule==='final'){
    const effect='  if(!g.closing)yield* resolve(i,c,extra)'
    assert.equal(source.split(effect).length,2)
    source=source.replace(effect,effect+'\n  if(extra&&g.restrict)draw(i,1)')
   }
   source=source.replace(draw,`  if(!g.closing&&hands[i].length>=${threshold}&&!rows[i].includes(null)){
   g.eligible++
   if(!g.restrict&&${rule!=='final'})draw(i,1)
  }else if(!g.closing||!hands[i].length)draw(i,1)`)
  }
  writeFileSync(join(dir,file),source)
 }
 const M=await import(pathToFileURL(join(dir,'lineup.mjs')))
 const data=[]
 for(let k=0;k<games;k++){
  // Each follow-up uses the committed engine unchanged and
  // the same seeds. No need to simulate its earlier baseline again.
  if(direct){data.push([run(M,k,true)]);continue}
  const normal=run(M,k,false)
  const trial=run(M,k,true)
  assert.equal(normal.deal,trial.deal)
  if(!normal.eligible&&rule!=='final')assert.deepEqual(trial,normal)
  data.push([normal,trial])
 }
 console.log(JSON.stringify(report(data),null,2))
}finally{rmSync(dir,{recursive:true,force:true})}

function run(M,k,restrict){
 let seed=Math.imul(k+123855+n*17007,0x9e3779b1)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const first=k%n,g=M.create(rand,first,n),it=M.play(g)
 const deal=JSON.stringify([g.hands,g.deck])
 g.eligible=0;g.restrict=restrict
 const table=orders[k%orders.length].map(style=>({style,full:0,pass:0,lateDJ:0,dj:0,gain:0,fullHands:0,one:0}))
 const at=i=>table[(i-first+n)%n]
 let turns=0,attacks=0,blocks=0,firstFull=[],pendingDJ,lateTrade=0
 for(let step=it.next();!step.done;){
  const q=step.value,i=q.i,a=at(i)
  const move=M.bot({...g,hands:{[i]:g.hands[i]}},q,a.style),o=q.options[move]
  assert(o)
  if(q.type==='play'&&!q.extra){
   turns++
   if(!firstFull.length)firstFull=g.seats.filter(j=>!g.rows[j].includes(null))
   if(!g.rows[i].includes(null)){
    assert(!g.closing)
    a.full++
    a.fullHands+=g.hands[i].length
    a.one+=+(g.hands[i].length===1)
    if(o.pass)a.pass++
    if(o.id===1){
     a.lateDJ++
     pendingDJ={before:M.score(g.rows[i]),owner:i}
    }
   }
  }
  if(q.type==='place'&&q.c===1&&!g.closing)a.dj++
  if(q.type==='target'&&q.c===1&&pendingDJ)lateTrade++
  if(q.type==='rival'||q.type==='target'&&q.c!==8)attacks++
  if(q.type==='block'&&o.block==='place')blocks++
  if(q.type==='finalSwap'){
   a.hand=g.hands[i].length
   a.replace=+(o.hand!=null)
  }
  step=it.next(move)
  if(q.type==='remix'&&pendingDJ){
   assert.equal(i,pendingDJ.owner)
   a.gain+=M.score(g.rows[i])-pendingDJ.before
   pendingDJ=null
  }
 }
 assert(g.winners.length&&!pendingDJ)
 for(const i of g.seats){
  const a=at(i)
  a.win=g.winners.includes(i)?1/g.winners.length:0
  a.stars=M.score(g.rows[i])
 }
 const leader=firstFull.length===1?at(firstFull[0]):null
 return {deal,table,turns,attacks,blocks,lateTrade,eligible:g.eligible,closing:+g.closing,refilled:+!!g.refilled,empty:+!!(g.refilled||g.closing||!g.deck.length),
  unique:+!!leader,leadWin:leader?.win??0}
}
function report(data){
 const sum=xs=>xs.reduce((a,b)=>a+b,0),r=x=>+x.toFixed(2)
 const arms=direct?[0]:[0,1]
 function compare(select){
  const ratios=arms.map(j=>{
   const groups=data.map(pair=>pair[j].table.filter(select))
   const count=sum(groups.map(g=>g.length))
   const credits=groups.map(g=>sum(g.map(a=>a.win)))
   const mean=sum(credits)/count
   return {count,mean,e:credits.map((v,k)=>(v-mean*groups[k].length)/count)}
  })
  if(direct)return {counts:[ratios[0].count],win:[r(ratios[0].mean*100)]}
  const [a,b]=ratios,d=b.mean-a.mean
  const width=1.96*Math.sqrt(games/(games-1)*sum(a.e.map((x,i)=>(b.e[i]-x)**2)))
  return {counts:[a.count,b.count],win:[a.mean,b.mean].map(x=>r(x*100)),change:[d,d-width,d+width].map(x=>r(x*100))}
 }
 const summary=arms.map(j=>{
  const tables=data.map(p=>p[j]),seats=tables.flatMap(t=>t.table)
  const g=k=>sum(tables.map(t=>t[k])),s=k=>sum(seats.map(a=>a[k]))
  const avg=k=>r(g(k)/games),pct=k=>r(g(k)*100/games)
  return {turns:avg('turns'),attacks:avg('attacks'),blocks:avg('blocks'),closing:pct('closing'),empty:pct('empty'),
   fullTurns:s('full'),fullPerGame:r(s('full')/games),...(direct?{refillPct:pct('refilled')}:{eligible:avg('eligible')}),handOnFull:r(s('fullHands')/s('full')),
   oneCardPct:r(100*s('one')/s('full')),passPct:r(100*s('pass')/s('full')),firstFullGames:g('unique'),firstFullWin:r(100*g('leadWin')/g('unique')),
   dj:s('dj'),lateDJ:s('lateDJ'),lateTrade:g('lateTrade'),lateDJgain:r(s('gain')/s('lateDJ')),
   replacePct:r(100*s('replace')/seats.length),finalHand:r(s('hand')/seats.length),stars:r(s('stars')/seats.length)}
 })
 return {n,games,rule,summary,styles:Object.fromEntries(styles.map(s=>[s,compare(a=>a.style===s)])),
  clockwise:Array.from({length:n},(_,i)=>compare((a,k)=>k===i)),lateDJ:compare(a=>a.lateDJ>0),noLateDJ:compare(a=>a.lateDJ===0)}
}
