// node simulations/late-swap/report.mjs /tmp/swaps-main.jsonl /tmp/swaps-sensitivity.jsonl
// Defaults compare all variants with the first N baseline games at each size.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const blocks=args.filter(x=>!x.startsWith('--')).flatMap(file=>readFileSync(file,'utf8').trim().split('\n').filter(Boolean).map(x=>JSON.parse(x)))
const round=x=>+x.toFixed(3)
const mean=x=>x.reduce((a,b)=>a+b,0)/x.length
const set=keys=>new Set(keys.split(' '))
const perGame=set('anyMove lateChange lateTurnover finalTurnover endTurnover close tie first refill closing canCatch clutch hold')
const per100=set('contact hit breaks')
const perFull=set('move pass play canMove canPlace better newPath newPathUsed improved fullContact fullHit fullIdle fullDJ fullRally atRisk')
const perMove=set('passInstead attackInstead powerInstead djInstead chefInstead stackMoved consecutive moveLead moveFromBehind moveToFirst repaired protected')
const perSeat=set('offered used finalePlace finaleSwap finaleAction finaleBig')
const perLate=set('lateContact lateHit lateMove')
function unit(key,n){
 if(perGame.has(key))return [1,100]
 if(per100.has(key))return ['turns',100]
 if(perFull.has(key))return ['full',100]
 if(perMove.has(key))return ['move',100]
 if(perSeat.has(key)||perLate.has(key))return [n,100]
 if(key==='positive')return ['full',1]
 if(key==='moveStars'||key==='handKept')return ['move',1]
 if(key==='finaleGain')return [n,1]
 return [1,1]
}
function measure(key,items,n){
 const [denom,scale]=unit(key,n)
 const d=typeof denom==='string'?mean(items.map(x=>x[denom])):denom
 if(!d)return null
 const value=scale*mean(items.map(x=>x[key]))/d
 const psi=items.map(x=>(scale*x[key]-value*(typeof denom==='string'?x[denom]:denom))/d)
 return {value,psi}
}
function margin(psi){
 return round(1.96*Math.sqrt(mean(psi.map(x=>x*x))/(psi.length-1)))
}
function compare(base,variant,n){
 const table={}
 for(const key of Object.keys(variant[0])){
  const a=measure(key,base,n),b=measure(key,variant,n)
  if(!b)continue
  // For swap-only measurements there is no counterpart in control games.
  table[key]=a?[round(a.value),round(b.value),round(b.value-a.value),margin(b.psi.map((z,i)=>z-a.psi[i]))]:
   [null,round(b.value),null,margin(b.psi)]
 }
 return table
}
const fields=args.find(a=>a.startsWith('--fields='))?.split('=')[1].split(',')
if(fields)console.log(['n','mode','games',...fields].join('\t'))
for(const {n,N,mode,offset,revision,data} of blocks){
 if(mode==='base')continue
 const baseline=blocks.find(b=>b.n===n&&b.mode==='base'&&b.offset===offset&&b.revision===revision&&b.N>=N)
 assert(baseline&&data.length===N)
 const base=baseline.data.slice(0,N)
 if(mode==='off')assert.deepEqual(data,base)
 const table=compare(base,data,n)
 if(fields){
  console.log([n,mode,N,...fields.map(key=>{
   const entry=table[key]
   if(!entry)return '—'
   return args.includes('--paired')?entry.join('/'):entry[1]
  })].join('\t'))
 }else console.log(JSON.stringify({n,N,mode,table}))
}
