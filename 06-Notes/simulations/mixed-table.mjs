// Run with node simulations/mixed-table.mjs 6912
// One process, no workers. Twice as many duel deals for matchup comparisons.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'

const revision='45c0aab7e5ff4c913a6e4b2eda9e2ec4bd8497bc'
const read=f=>execFileSync('git',['show',revision+':'+f],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const cardsURL=url(read('lineup-cards.mjs'))
const link=s=>s.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+cardsURL+"'")
const aiURL=url(link(read('lineup-ai.mjs')))
const {create,play,bot,score,tally,stackSize,cards,unwrap}=await import(url(link(read('lineup.mjs')).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+aiURL+"'")))
// Use the app's own public-information whitelist, without the browser storage code.
const checkpoint=read('checkpoint.mjs')
const {botView}=await import(url('export '+checkpoint.slice(checkpoint.indexOf('function botView('),checkpoint.indexOf('function plan('))))
const N=Number(process.argv[2]||6912)
assert(Number.isSafeInteger(N)&&N>0&&N%36===0)
const styles=['rush','engine','attack']
function random(n,k){
 let x=createHash('sha256').update('mixed-table/'+n+'/'+k).digest().readUInt32LE()
 return ()=>{x=(x+0x6d2b79f5)>>>0;let t=Math.imul(x^(x>>>15),x|1)
 t^=t+Math.imul(t^(t>>>7),t|61)
 return ((t^(t>>>14))>>>0)/4294967296}
}
function match(n,k,varied){
 // Both change on every deal. Cross each offset with every possible lead.
 const offset=k%3,first=(Math.floor(k/3)+offset)%n
 const g=create(random(n,k),first,n),it=play(g)
 const {seats,rows,log}=g
 const players=seats.map(i=>({group:i===0?'player':styles[(i-1+offset)%3],turns:0,contact:0,opener:null}))
 const m={turns:0,contact:0,hit:0,blocks:0,rallies:0,focalHit:0,refill:0,closing:0}
 let active,participant,pending
 for(let st=it.next();!st.done;){
  const q=st.value,{i,type,c}=q
  const idx=bot(botView(g,i),q,varied&&i!==0?players[i].group:'balanced')
  const o=q.options[idx]
  assert(o)
  if(type==='play'&&!q.extra){
   assert(++m.turns<500)
   participant=players[i];participant.turns++
   participant.opener??=o.id??-1
   active={contact:false,hit:false}
  }
  if(type==='rival'||(type==='target'&&c!==8)){
   if(!active.contact){m.contact++;participant.contact++;active.contact=true}
  }
  if(type==='target')pending={target:o.target,before:score(rows[o.target])}
  const before=log.length
  st=it.next(idx)
  for(let j=log.length-before-1;j>=0;j--){
   const e=log[j]
   if(e.blocked!=null){m.blocks++;pending=null}
   if(e.msg.includes('won the Rally'))m.rallies++
   if(e.target!=null&&e.slot!=null){
    assert.equal(e.target,pending.target)
    if(pending.before-score(rows[e.target])>=3){
     if(!active.hit)m.hit++
     if(!e.target)m.focalHit++
     active.hit=true
    }
    pending=null
   }
  }
 }
 const inv=cards.map(()=>0)
 for(const id of [...g.deck,...g.trash,...g.hands.flat(),...rows.flat().flatMap(unwrap)])inv[id]++
 assert.deepEqual(inv,cards.map(c=>c.count))
 assert(g.winners.length&&!pending&&rows.every(r=>!r.includes(null)))
 m.refill=+!!g.refilled;m.closing=+g.closing
 m.tie=+(g.winners.length>1)
 const signatures=Array(16).fill(0),winners=signatures.slice(),opening=cards.map(()=>0).concat(0)
 for(const i of seats){
  const r=rows[i],{boost,addition}=tally(r),p=players[i]
  p.win=g.winners.includes(i)?1/g.winners.length:0
  p.bonus=boost+addition
  const sig=8*+(boost>0)+4*+r.some(id=>stackSize(id)>1)+2*+r.includes(15)+ +r.includes(6)
  signatures[sig]+=1/n;winners[sig]+=p.win
  if(i)opening[p.opener+1]+=1/(n-1)
 }
 m.win=players[0].win
 m.first=players[first].win
 m.winner=g.winners.join('-')
 return {m,players,signatures,winners,opening}
}
const sum=a=>a.reduce((x,y)=>x+y,0)
const mean=a=>sum(a)/a.length
const round=x=>+x.toFixed(2)
function compare(pairs){
 function paired(measure){
  const [a,b]=[0,1].map(i=>measure(pairs.map(p=>p[i])))
  const d=b.value-a.value
  const se=Math.sqrt(sum(a.psi.map((x,i)=>(b.psi[i]-x)**2))/(pairs.length*(pairs.length-1)))
  return [a.value,b.value,d,1.96*se].map(round)
 }
 function ratio(num,den=()=>1,scale=100){
  return paired(items=>{
   const vals=items.map(num),counts=items.map(den),avg=mean(counts)
   const value=scale*mean(vals)/avg
   return {value,psi:vals.map((x,i)=>(scale*x-value*counts[i])/avg)}
  })
 }
 function diversity(field){
  return paired(items=>{
   const p=items[0][field].map((_,k)=>mean(items.map(a=>a[field][k])))
   const value=1/sum(p.map(x=>x*x))
   return {value,psi:items.map(a=>-2*value**2*(sum(p.map((x,i)=>x*a[field][i]))-1/value))}
  })
 }
 const stats={games:pairs.length}
 for(const key of ['win','first','refill','closing','tie'])stats[key]=ratio(a=>a.m[key])
 for(const key of ['turns','rallies','blocks','focalHit'])stats[key]=ratio(a=>a.m[key],undefined,1)
 for(const key of ['contact','hit'])stats[key]=ratio(a=>a.m[key],a=>a.m.turns)
 for(const field of ['signatures','winners','opening'])stats[field]=diversity(field)
 stats.winnerChanged=round(100*mean(pairs.map(([a,b])=>+(a.m.winner!==b.m.winner))))
 for(const group of ['player',...styles]){
  const count=(a,k)=>sum(a.players.map(p=>p.group===group?(k?p[k]:1):0))
  if(!pairs.some(([a])=>count(a)))continue
  stats[group]={win:ratio(a=>count(a,'win'),a=>count(a)),
   contact:ratio(a=>count(a,'contact'),a=>count(a,'turns')),
   bonus:ratio(a=>count(a,'bonus'),a=>count(a),1)}
 }
 return stats
}
for(const n of [2,4,6]){
 const pairs=[]
 for(let k=0;k<N*(n===2?2:1);k++)pairs.push([match(n,k,false),match(n,k,true)])
 const tables=compare(pairs)
 if(n===2)tables.duels=styles.map((s,i)=>compare(pairs.filter((_,k)=>k%3===i)).win)
 console.log(JSON.stringify({n,tables}))
}
