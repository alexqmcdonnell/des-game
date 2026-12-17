// node simulations/night-deck-report.mjs [--paired] [--fields=turns,contact,...] <JSONL files...>
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const args=process.argv.slice(2),paired=args.includes('--paired')
const selected=args.find(a=>a.startsWith('--fields='))?.split('=')[1].split(',')
const rows=args.filter(p=>!p.startsWith('--')).flatMap(f=>readFileSync(f,'utf8').split('\n').filter(Boolean).map(s=>JSON.parse(s)))
const sum=a=>a.reduce((x,y)=>x+y,0)
const mean=a=>sum(a)/a.length
const effective=a=>sum(a)**2/sum(a.map(x=>x*x))
const pctTurn=new Set('contact landed hit dead pass skipped solo'.split(' '))
const per100=new Set('crack broken heavy overkill late stolen tactical gain remixGain damage'.split(' '))
const pctGame=new Set('quiet flip tie silent untouched dogpile hard rematch long refill closing first last double stack hiker jockey empty second auditPlay dealtAudit lastFinish'.split(' '))

function measures(row){
 const {matrix,fields,N,stats,n,mode}=row
 const result={}
 function estimate(k,values,scale=1,den=null){
  const avg=den?mean(den):1
  const raw=mean(values)/avg
  // Influence values for a ratio of totals. Pair entire games, never turns.
  const psi=paired&&values.map((v,i)=>scale*(v-raw*(den?den[i]:1))/avg)
  result[k]={value:raw*scale,psi}
 }
 const col=k=>matrix.map(a=>a[fields.indexOf(k)])
 const turns=col('turns')
 for(const key of fields){
  if(key.startsWith('signature')||selected&&!selected.includes(key))continue
  const perTurn=pctTurn.has(key)||per100.has(key)
  estimate(key,col(key),perTurn||pctGame.has(key)||key.startsWith('seat')?100:1,perTurn?turns:null)
 }
 estimate('agency',col('options'),1,turns)
 if(fields.includes('dealtShare')){
  estimate('auditWin',col('dealtShare'),100,col('dealtSeats'))
  estimate('recipientWin',col('receivedWin'),100,col('received'))
  estimate('dealRate',col('dealtSeats'),100/n)
 }
 const duration=turns.toSorted((a,b)=>a-b)
 result.p95={value:duration[Math.ceil(.95*N)-1]}
 result.p99={value:duration[Math.ceil(.99*N)-1]}
 result.longest={value:duration.at(-1)}
 const value=effective(stats.builds)
 result.builds={value}
 if(paired&&fields.includes('signature0')){
  const p=stats.builds.map(x=>x/N)
  const start=fields.indexOf('signature0')
  result.builds.psi=matrix.map(row=>-2*value**2*(p.reduce((acc,x,k)=>acc+x*row[start+k],0)-1/value))
 }
 result.roles={value:effective(stats.roles)}
 result.played={value:effective(stats.choices)}
 const labels=['balanced','rush','attack','engine']
 if(mode==='mixed'){
  // Every 4*n consecutive games cover each style equally.
  assert.equal(N%(4*n),0)
  stats.playstyles.forEach((x,i)=>{
   if(fields.includes(labels[i]))estimate(labels[i],col(labels[i]),400/n)
   else result[labels[i]]={value:x*400/(N*n)}
  })
 }else if(fields.includes(mode)){
  estimate(mode,col(mode),100/n)
 }
 return result
}
const summaries=rows.map(row=>({...row,metrics:measures(row)}))
const use=selected||'turns p95 refill closing contact hit broken dead hard reopen position flip builds'.split(' ')
console.log(['players','deck','games',...use].join('\t'))
for(const row of summaries.sort((a,b)=>a.n-b.n)){
 const {N,n,mode,offset,revision,name,metrics}=row
 const base=summaries.find(r=>r.name==='current'&&r.n===n&&r.mode===mode&&r.offset===offset&&r.N===N&&r.revision===revision&&r.rng===row.rng)
 if(paired)assert(base,'No matching current deck')
 const numbers=use.map(key=>{
  assert(metrics[key],'Unknown metric '+key)
  const {value,psi}=metrics[key]
  if(!paired)return value.toFixed(2)
  if(!psi)return '—'
  const ref=base.metrics[key],delta=value-ref.value
  const se=Math.sqrt(sum(psi.map((x,i)=>(x-ref.psi[i])**2))/(N*(N-1)))
  return delta.toFixed(2)+' ± '+(1.96*se).toFixed(2)
 })
 console.log([n,name,N,...numbers].join('\t'))
}
