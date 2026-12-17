// node simulations/fastpass-draw.mjs 4 2160
// v27, five two-star Disney cards, one shuffle and hand replacement finale.
// Only the temporary trial copy draws after an actual FastPass play.
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as base from '../lineup.mjs'

const n=Number(process.argv[2]),games=Number(process.argv[3]||2160)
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
assert.equal(base.cards[3].count,5)
assert.equal(base.cards[3].stars,2)
const dir=mkdtempSync(join(tmpdir(),'des-fastpass-'))
try{
 for(const file of ['lineup.mjs','lineup-ai.mjs','lineup-cards.mjs']){
  let source=readFileSync(new URL('../'+file,import.meta.url),'utf8')
  if(file==='lineup.mjs'){
   const action='  if(!g.closing)yield* resolve(i,c,extra)\n }\n function* resolve(i,c,extra=false){'
   assert.equal(source.split(action).length,2,'Unexpected playOne implementation')
   assert.equal(source.split('  if(c===3&&!extra)yield* playOne(i,true)\n }').length,2,'Check FastPass chain rule')
   assert(source.includes('hands[(first+offset)%playerCount].push(deck.pop())'))
   assert(source.includes("options.push({hand,id,slot,old,row,label:'Replace '"))
   source=source.replace(action,`  if(!g.closing)yield* resolve(i,c,extra)
  if(extra){
   g.bonusAttempts++
   if(deck.length)g.bonusDraws++
   draw(i,1)
  }
 }
 function* resolve(i,c,extra=false){`)
  }
  writeFileSync(join(dir,file),source)
 }
 const trial=await import(pathToFileURL(join(dir,'lineup.mjs')))
 checkTriggers(trial)
 const data=[]
 for(let k=0;k<games;k++){
  const order=orders[k%orders.length]
  const pair=[run(base,k,order),run(trial,k,order)]
  assert.equal(pair[0].deal,pair[1].deal)
  if(!pair[1].draws&&!pair[1].extras)assert.deepEqual(pair[0].table,pair[1].table)
  data.push(pair)
 }
 console.log(JSON.stringify(report(data),null,2))
}finally{rmSync(dir,{recursive:true,force:true})}

// Draw Disney first. If used, take the first other card as the extra play.
// The next seat's choice must follow, including after an extra Disney.
function checkTriggers(M){
 for(const [hand,deck,skip,expected,attempts,draws] of [
  [[],[4,0,3],false,[],0,0],
  [[1],[4,0,3],true,[1],0,0],
  [[3],[4,0,3],false,[0],1,1],
  [[2],[1,7,5,4,3],false,[4,5,7],1,1],
  [[2],[3],false,[],1,0]
 ]){
  const g=M.create(()=>.42,0,2)
  g.bonusAttempts=g.bonusDraws=0
  g.deck=deck.slice()
  g.hands[0]=hand.slice()
  const it=M.play(g)
  let q=it.next().value
  q=it.next(q.options.length-1).value
  assert.equal(q.c,3)
  q=it.next(0).value
  if(hand.length){
   assert(q.extra)
   q=it.next(skip?q.options.length-1:0).value
   if(!skip)q=it.next(0).value
  }
  assert.equal(q.i,1)
  assert.deepEqual(g.hands[0],expected)
  assert.equal(g.bonusAttempts,attempts)
  assert.equal(g.bonusDraws,draws)
 }
}

function run(M,k,order){
 let seed=Math.imul(k+772083+10001*n,0x9e3779b1)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const first=k%n,g=M.create(rand,first,n),it=M.play(g)
 const deal=JSON.stringify([g.hands,g.deck])
 const table=order.map((style,offset)=>({style,initial:g.hands[(first+offset)%n].includes(3),uses:0,extras:0}))
 g.bonusAttempts=g.bonusDraws=0
 let turns=0,uses=0,extras=0,offers=0,early=0,short=0,refill=0,chain=0
 for(let step=it.next();!step.done;){
  const q=step.value,i=q.i,a=table[(i+n-first)%n]
  const move=M.bot({...g,hands:{[i]:g.hands[i]}},q,a.style),o=q.options[move]
  if(q.type==='play'){
   if(q.extra){
    assert.equal(chain,1)
    chain=0
    offers++
    if(!o.pass){extras++;a.extras++}
   }else{
    turns++;chain=0
    if(!g.closing){
     if(g.hands[i].length<=2)short++
     if(g.hands[i].length===1)refill++
     if(o.id===3){uses++;a.uses++;chain=1;if(g.round===1)early++}
    }
   }
  }
  if(q.type==='finalSwap'){
   a.hand=g.hands[i].length
   a.replaced=+(o.hand!=null)
  }
  step=it.next(move)
 }
 assert.equal(g.bonusAttempts,M===base?0:extras)
 for(const [pos,a] of table.entries()){
  const i=(pos+first)%n
  a.win=g.winners.includes(i)?1/g.winners.length:0
  a.stars=M.score(g.rows[i])
 }
 return {deal,table,turns,uses,offers,extras,draws:g.bonusDraws,early,short,refill,
  empty:+(g.closing||!g.deck.length),closing:+g.closing,tie:+(g.winners.length>1)}
}

function report(data){
 const sum=a=>a.reduce((s,x)=>s+x,0),r=x=>+x.toFixed(2)
 // Ratios use whole games as clusters so shared outcomes and repeat
 // styles are accounted for. Paired contrasts retain the deal covariance.
 function rate(select,key='win'){
  return [0,1].map(j=>{
   const groups=data.map(pair=>pair[j].table.filter(select))
   const count=sum(groups.map(g=>g.length))
   const values=groups.map(g=>sum(g.map(a=>a[key])))
   const mean=sum(values)/count
   return {count,mean,residual:values.map((v,k)=>(v-groups[k].length*mean)/count)}
  })
 }
 function sub(a,b){
  return {mean:a.mean-b.mean,residual:a.residual.map((x,i)=>x-b.residual[i])}
 }
 function ci(a){
  const w=1.96*Math.sqrt(games/(games-1)*sum(a.residual.map(x=>x*x)))
  return [a.mean,a.mean-w,a.mean+w].map(x=>r(100*x))
 }
 function compare([a,b]){return {v27:ci(a),trial:ci(b),delta:ci(sub(b,a))}}
 const summary=[0,1].map(j=>{
  const total=key=>sum(data.map(p=>p[j][key]))
  const pct=key=>r(100*total(key)/games)
  const avg=key=>r(total(key)/games)
  const table=data.flatMap(p=>p[j].table)
  return {turns:avg('turns'),emptyPct:pct('empty'),closingPct:pct('closing'),ties:pct('tie'),
   plays:total('uses'),offers:total('offers'),extras:total('extras'),draws:total('draws'),
   extraPct:r(100*total('extras')/total('uses')),skip:total('offers')-total('extras'),
   short:avg('short'),refill:avg('refill'),hand:r(sum(table.map(a=>a.hand))/table.length),
   replace:r(100*sum(table.map(a=>a.replaced))/table.length)}
 })
 const yes=rate(a=>a.initial),no=rate(a=>!a.initial),gap=yes.map((y,j)=>sub(y,no[j]))
 const starting=flag=>[0,1].map(j=>{
  const group=data.flatMap(pair=>pair[j].table.filter(a=>a.initial===flag))
  return {count:group.length,use:r(100*group.filter(a=>a.uses>0).length/group.length),
   score:r(sum(group.map(a=>a.stars))/group.length),finalHand:r(sum(group.map(a=>a.hand))/group.length)}
 })
 return {n,games,summary,withDisney:compare(yes),withoutDisney:compare(no),gap:compare(gap),
  initially:[starting(true),starting(false)],first:compare(rate((a,i)=>i===0)),
  styles:Object.fromEntries(styles.map(s=>[s,compare(rate(a=>a.style===s))]))}
}
