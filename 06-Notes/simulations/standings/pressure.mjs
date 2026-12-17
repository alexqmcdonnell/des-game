// Counterfactual bot experiment. No shipped rules or bot code are changed.
// Use identical starts and run the ordinary policy from round five in both arms.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {botView} from '../../checkpoint.mjs'
import {bot,create,play,score} from '../../lineup.mjs'
const read=file=>readFileSync(new URL('../../'+file,import.meta.url),'utf8')
const uri=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64')
let src=read('lineup-ai.mjs').replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+uri(read('lineup-cards.mjs'))+"'")
// Keep board damage, gifts, prize value, cover, probability of blocking and memory.
// Remove only the bonus for pointing a move at the player who is ahead.
for(const [old,repl] of [
 ['-Math.min(10,lead-total(j))*(remaining?.42:1)',''],
 ['loss*Math.max(.2,1-(lead-total(j))*.1)','loss'],
 ['+total(j)*.15','']
]){
 assert.equal(src.split(old).length,2)
 src=src.replace(old,repl)
}
const soften=(await import(uri(src))).bot
const N=Number(process.argv[2]||18432)
assert(N%12===0&&N>0&&Number.isSafeInteger(N))
function rng(n,k){
 let s=createHash('sha256').update('family-leader-pressure-32/'+n+'/'+k).digest().readUInt32LE()
 return ()=>{let x=s=(s+0x6d2b79f5)>>>0
  x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296}
}
function first(scores){
 const hi=Math.max(...scores),j=scores.indexOf(hi)
 return j===scores.lastIndexOf(hi)?j:-1
}
function trial(n,k,test){
 const g=create(rng(n,k),k%n,n),it=play(g)
 const m={turns:0,early:0,contact:0,targets:0,atLeader:0,leadExists:0,changes:0,big:0,late:0}
 let a,opening,mid
 const close=()=>{
  if(!a)return
  if(a.contact)m.contact++
  const j=first(a.scores),l=first(g.rows.map(score))
  if(j!==-1&&l!==-1&&l!==j){
   m.changes++
   if(a.scores[j]-a.scores[l]>=3)m.big++
   if(a.round>=5)m.late++
  }
  a=null
 }
 for(let st=it.next();!st.done;){
  const q=st.value
  const ai=test&&g.round<=4?soften:bot
  const o=ai(botView(g,q.i),q),option=q.options[o]
  if(q.type==='play'&&!q.extra){
   close()
   a={round:g.round,contact:false,scores:g.rows.map(score)}
   m.turns++
   if(g.round<=4)m.early++
   if(q.i===g.first&&g.round===3)opening=a.scores
   if(q.i===g.first&&g.round===5)mid=a.scores
  }
  if(q.type==='finalSwap')close()
  // Count free choice of a victim only once per attack. Audit requires the
  // victims to be chosen for each correct guess. A Rally prize has one victim.
  if(q.type==='rival'||q.type==='target'&&q.c!==8&&!option.pass){
   a.contact=true
   if(g.round<=4&&q.c!==12){
    const scores=g.rows.map((r,j)=>j===q.i?-1:score(r))
    const lead=first(scores)
    m.targets++
    if(lead>=0){
     m.leadExists++
     if(lead===option.target)m.atLeader++
    }
   }
  }
  st=it.next(o)
 }
 const share=i=>g.winners.includes(i)?1/g.winners.length:0
 for(const [s,label] of [[opening,'R2'],[mid,'R4']]){
  const j=s?first(s):-1
  m['sole'+label]=+(j>=0)
  m['win'+label]=share(j)
 }
 m.refill=+!!g.refilled
 m.first=share(g.first)
 m.last=share((g.first+n-1)%n)
 return m
}
const stats={
 leaderPressure:['atLeader','leadExists'],winR2:['winR2','soleR2'],winR4:['winR4','soleR4'],
 contact:['contact','turns'],refill:['refill'],first:['first'],last:['last'],
 changes:['changes',null,1],fromThree:['big',null,1],late:['late',null,1],turns:['turns',null,1]
}
for(const n of [2,4,6]){
 const pairs=[]
 for(let k=0;k<N;k++){
  const a=trial(n,k,false),b=trial(n,k,true)
  if(n===2)assert.deepEqual(a,b)
  pairs.push([a,b])
  if((k+1)%2304===0)console.error(n,k+1,new Date().toISOString())
 }
 const results={}
 for(const [key,[x,y,scale=100]] of Object.entries(stats)){
  const [a,b]=[0,1].map(i=>{
   const den=y?pairs.reduce((v,p)=>v+p[i][y],0):N
   return {den,rate:pairs.reduce((v,p)=>v+p[i][x],0)/den}
  })
  const err=(v,w)=>(v[x]-w.rate*(y?v[y]:1))/w.den
  const ss=pairs.reduce((v,p)=>v+(err(p[1],b)-err(p[0],a))**2,0)
  results[key]={base:a.rate*scale,trial:b.rate*scale,difference:(b.rate-a.rate)*scale,
   margin95:1.96*Math.sqrt(ss*N/(N-1))*scale,denominators:[a.den,b.den]}
 }
 console.log(JSON.stringify({n,N,results}))
}
