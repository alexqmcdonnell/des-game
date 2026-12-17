// Run on the v27 engine. No files are rewritten. Study one variant per process:
// for v in ordinary mutual exposed; do node simulations/protect.mjs "$v" 1152; done
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const [variant='ordinary',count='1152',sizes='2,4,6']=process.argv.slice(2)
const N=Number(count)
assert(['ordinary','mutual','exposed'].includes(variant)&&Number.isSafeInteger(N)&&N>0)

// In-memory copies of the same engine and AI. Every rival team move passes
// through raid(), including the prize after a Rally and each Audit success.
const root=fileURLToPath(new URL('../',import.meta.url))
const read=file=>execFileSync('git',['show','b1bcc49:'+file],{cwd:root,encoding:'utf8'})
const moduleURL=text=>'data:text/javascript;base64,'+Buffer.from(text).toString('base64')
const frozenCards=moduleURL(read('lineup-cards.mjs'))
const abs=s=>s.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+frozenCards+"'")
const change=(src,from,to)=>{
 assert(src.includes(from),from)
 return src.replaceAll(from,to)
}
const helper=`
function open(row,s){
 return row[s]!=null && (${variant==='ordinary'} || (${variant==='exposed'} && row[s]===5)
  || !around(row,s).some(t=>row[t]===5))
}`
let ai=abs(read('lineup-ai.mjs'))+helper
ai=change(ai,'g.rows[j][s]!=null','open(g.rows[j],s)')
ai=change(ai,'g.rows[j][k]!=null','open(g.rows[j],k)')
ai=change(ai,'id==null?[]:[threat(j,s)]','!open(g.rows[j],s)?[]:[threat(j,s)]')
ai=change(ai,'g.rows[j].some(x=>x!=null)','g.rows[j].some((x,s)=>open(g.rows[j],s))')
let engine=abs(read('lineup.mjs')).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+moduleURL(ai)+"'")+helper+'\nexport {open}'
engine=change(engine,'if(!targets.length){log(i,',`
  const legal=targets.filter(t=>open(rows[t.target],t.slot))
  g.probe(c,i,targets,legal)
  targets.splice(0,targets.length,...legal)
  if(!targets.length){log(i,`)
const {create,play,bot,open}=await import(moduleURL(engine))
if(variant!=='ordinary'){
 // Two centre Defenders protect all four corners. Mutual protection also
 // shields each centre itself, making the entire team untargetable.
 const row=[0,5,1,2,5,3]
 assert.deepEqual(row.flatMap((_,s)=>open(row,s)?[s]:[]),variant==='mutual'?[]:[1,4])
}
const styles=['balanced','rush','attack','engine']
function assign(n,k){
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
const pct=(x,d)=>d?+(100*x/d).toFixed(2):null
for(const n of sizes.split(',').map(Number)){
 const seats=Array(n).fill(0),dealt=Array(n).fill(0),dealtWins=Array(n).fill(0)
 const groups={}
 let turns=0,contact=0,attempt=0,attacks=0,noOptions=0,denied=0,restricted=0,blocked=0,moves=0
 let lockGames=0,fullLockGames=0,deniedGames=0,deniedTurns=0,hitGuard=0,onlyGuard=0
 let lockedRows=0,occupiedRows=0,emptyRally=0,blankAudit=0
 for(let k=0;k<N;k++){
  let seed=Math.imul(0x9e3779b1,6242000+n*100000+k)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=create(rand,k%n,n),styles=assign(n,k),it=play(g)
  const starters=g.hands.map(h=>h.includes(5)),fielded=new Set(),guarded=new Set()
  let turn,locked=false,full=false,denial=false
  g.probe=(c,i,all,legal)=>{
   attacks++
   if(!legal.length){
    noOptions++
    if(all.length){
     denial=true;denied++;turn.denied=true
    }
   }
   if(legal.length<all.length)restricted++
   if(legal.length&&legal.every(t=>t.id===5))onlyGuard++
  }
  function tallyTurn(){
   if(!turn)return
   turns++
   if(turn.contact)contact++
   if(turn.attempt)attempt++
   if(turn.denied)deniedTurns++
  }
  for(let st=it.next();!st.done;){
   const q=st.value,{i,type,c}=q
   const {rows,log,trash,round,first,closing}=g
   const idx=bot({rand,rows,log,trash,round,first,turn:g.turn,closing,hands:g.hands.map((h,j)=>i===j?h:null)},q,styles[i])
   const o=q.options[idx]
   assert(o)
   if(type==='play'&&!q.extra){
    tallyTurn()
    turn={}
    if(!closing)for(const j of g.seats){
     const row=rows[j]
     if(j===i||!row.some(id=>id!=null))continue
     occupiedRows++
     if(!row.some((_,s)=>open(row,s))){
      locked=true;lockedRows++
      if(!row.includes(null))full=true
     }
    }
   }
   if(type==='rival'||(type==='target'&&c!==8))turn.attempt=true
   if(type==='target'){
    assert(open(rows[o.target],o.slot))
    if(o.id===5)hitGuard++
   }
   if(type==='rival'&&c===8)turn.contact=true
   if(type==='place'&&c===5)fielded.add(i)
   const before=log.length
   st=it.next(idx)
   for(const e of log.slice(0,log.length-before)){
    if(e.blocked!=null){turn.contact=true;blocked++;fielded.add(e.i);guarded.add(e.i)}
    if(e.target!=null&&e.slot!=null){turn.contact=true;moves++}
    if(e.audit&&e.eligible===0)blankAudit++
    if(e.msg.startsWith('won the Rally')&&st.value?.type!=='target')emptyRally++
    if(e.delta===-1&&(e.msg.startsWith('lost a hand card')||e.msg.startsWith('gave up one hand card')))turn.contact=true
   }
  }
  tallyTurn()
  if(denial)deniedGames++
  if(locked)lockGames++
  if(full)fullLockGames++
  for(const i of g.seats){
   const pos=(i+n-g.first)%n,credit=g.winners.includes(i)?1/g.winners.length:0
   seats[pos]+=credit
   if(starters[i]){dealt[pos]++;dealtWins[pos]+=credit}
   const conditions={dealt:starters[i],notDealt:!starters[i],fielded:fielded.has(i),blocked:guarded.has(i),final:g.rows[i].includes(5)}
   for(const [key,yes] of Object.entries(conditions))if(yes){
    const group=groups[key]??={teams:0,credit:0}
    group.teams++;group.credit+=credit
   }
  }
 }
 for(const group of Object.values(groups))group.win=pct(group.credit,group.teams)
 console.log(JSON.stringify({variant,n,N,turns,contact:pct(contact,turns),attempt:pct(attempt,turns),
  blocks:+(blocked/N).toFixed(2),moves:+(moves/N).toFixed(2),attacks,restricted:pct(restricted,attacks),
  noOptions,denied,deniedGames,deniedTurns,lockGames,fullLockGames,lockedRows,occupiedRows,
  onlyGuard,hitGuard,emptyRally,blankAudit,seats:seats.map(x=>pct(x,N)),
  bySeat:dealtWins.map((x,i)=>pct(x,dealt[i])),groups}))
}
