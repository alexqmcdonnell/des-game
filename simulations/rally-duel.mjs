// node simulations/rally-duel.mjs [matched deals, default 3600]
// The two policies run against the same engine. Both use only public events,
// public teams and their own cards. No changes to the on-disk game.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bot,play,create} from '../lineup.mjs'
const games=Number(process.argv[2]??3600)
assert(Number.isSafeInteger(games)&&games>0&&games%4===0)
const file=new URL('../lineup-ai.mjs',import.meta.url)
const ai=readFileSync(file,'utf8')
const costs='const duelRepeatCost=1.5,duelPrizeCost=1'
assert.equal(ai.split(costs).length,2,'Check Rally preferences before running')
const control=ai.replace(costs,'const duelRepeatCost=0,duelPrizeCost=0')
 .replace(/from '(\.\/[^']+)'/g,(_,src)=>"from '"+new URL(src,file).href+"'")
const {bot:stock}=await import('data:text/javascript;base64,'+Buffer.from(control).toString('base64'))

function duel(k,changed){
 let seed=Math.imul(k+4732,0x9e3779b1)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const first=(k>>1)%2,seat=(first+k%2)%2,g=create(rand,first,2),it=play(g)
 const prev=[false,false]
 let turns=0,rallies=0,throws=0,repeat=false,streak=0,longest=0
 let eligible=0,taken=0,firstThrow=false
 for(let step=it.next();!step.done;){
  const q=step.value,i=q.i
  const choose=changed===2||(changed===1&&i===seat)?bot:stock
  const a=choose({...g,hands:{[i]:g.hands[i]}},q,'balanced')
  const o=q.options[a]
  assert(o)
  if(q.type==='play'){
   if(!q.extra)turns++
   const pickle=o.id===8&&!g.closing
   if(pickle&&prev[i])repeat=true
   prev[i]=pickle
   streak=pickle?streak+1:0
   longest=Math.max(longest,streak)
   firstThrow=pickle
  }
  if(q.type==='rps'){
   if(firstThrow)rallies++
   firstThrow=false
   throws++
  }
  if(q.type==='target'&&q.c===8){
   const pickle=x=>g.rows[x.target][x.slot]===8
   if(q.options.some(pickle)&&q.options.some(x=>!pickle(x))){
    eligible++
    taken+=+pickle(o)
   }
  }
  step=it.next(a)
 }
 assert(g.winners.length)
 return {turns,rallies,throws:throws/2,repeat,three:longest>=3,four:longest>=4,
  eligible,taken,win:g.winners.includes(seat)?1/g.winners.length:0}
}
const sum=a=>a.reduce((a,b)=>a+b,0),mean=a=>sum(a)/a.length
const baseline=[]
for(const changed of [0,1,2]){
 const rows=Array.from({length:games},(_,k)=>duel(k,changed))
 if(!changed)baseline.push(...rows)
 const delta=rows.map((v,k)=>100*(v.win-baseline[k].win)),lift=mean(delta)
 const halfWidth=1.96*Math.sqrt(mean(delta.map(x=>(x-lift)**2))/(games-1))
 const total=key=>sum(rows.map(a=>a[key]))
 const stats={changed,games,turns:total('turns')/games,rallies:total('rallies')/games,
  throws:total('throws')/games,repeat:total('repeat'),three:total('three'),four:total('four'),
  taken:total('taken'),eligible:total('eligible'),prizePct:100*total('taken')/total('eligible'),
  winPct:100*total('win')/games}
 if(changed===1)Object.assign(stats,{lift,ci:[lift-halfWidth,lift+halfWidth]})
 console.log(JSON.stringify(stats,(_,v)=>typeof v==='number'?+v.toFixed(4):v))
}
