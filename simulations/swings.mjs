// Count actual changes on the live board. One normal turn includes FastPass
// and all reactions. Only actual changes on a victim's six spots qualify as hits.
import {botView} from '../checkpoint.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {bot,create,play,score,baseId,localScore,unwrap,cards,doubled} from '../lineup.mjs'
const N=Number(process.argv[2]||24000)
// The original 4,800-deal stream is also saved in swings-v31.jsonl.
// Version 32 uses the new preferences and an independent stream.
const stream=process.argv[3]||'release32'
assert(Number.isSafeInteger(N)&&N>0)
const randFor=(n,k)=>{
 let seed=createHash('sha256').update('trades-swing-'+stream+'-'+n+'-'+k).digest().readUInt32LE()
 return ()=>{let z=seed=seed+0x6d2b79f5>>>0
  z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61)
  return ((z^z>>>14)>>>0)/4294967296}
}
const leaders=scores=>scores.flatMap((v,j)=>v===Math.max(...scores)?[j]:[])
for(const n of [2,4,6]){
 const m={},examples={},roles={},lengths=[],mix={}
 const quantile=p=>lengths[Math.ceil(lengths.length*p)-1]
 const add=(key,num=1,d=m)=>d[key]=(d[key]||0)+num
 for(let k=0;k<N;k++){
  const started=m.turns||0
  const g=create(randFor(n,k),k%n,n),it=play(g)
  let action,atFour,atFinal,turnLeads=0,decisive=0,regular=0
  const recent=new Map()
  let challenge
  const seen=new Set()
  const game=(key,example)=>{
   if(!seen.has(key)){seen.add(key);add(key)}
   if(example&&!examples[key])examples[key]={k,...example}
  }
  function close(){
   if(!action)return
   const after=g.rows.map(score)
   const nextLeaders=leaders(after)
   if(action.start.length===1&&nextLeaders.length===1&&action.start[0]!==nextLeaders[0]){
    turnLeads++
    if(action.points[nextLeaders[0]]+3<=Math.max(...action.points))decisive++
   }
   if(action.hit)add('hitTurns')
   if(action.impact>=3)add('threeTurns')
   if(action.impact>=5)add('fiveTurns')
   if(action.contact)add('contact')
   action=null
  }
  for(let st=it.next();!st.done;){
   const q=st.value,{type,i,c}=q
   const {rand,rows,trash,log,round,turn,seats,first,closing}=g
   const pick=bot(botView(g,i),q)
   const o=q.options[pick]
   assert(o)
   if(type==='play'&&!q.extra){
    close()
    add('turns')
    if(round===5&&i===first){atFour=rows.map(score);add('reachedFour')}
    regular++
    const points=rows.map(score)
    action={contact:false,hit:false,impact:0,points,start:leaders(points)}
    if(closing)game('closing')
   }
   if(type==='finalSwap'){
    close()
    atFinal??=rows.map(score)
    if(o.row&&score(o.row)-score(rows[i])>=3)game('finalGains3')
   }
   if(type==='rival'||type==='target'&&c!==8&&!o.pass)action.contact=true
   if(type==='rival'&&c===8)challenge=true
   if(type==='rps'&&challenge){
    challenge=false
    add('rallies')
    const key=[i,q.j].sort().join('-'),prev=recent.get(key)
    const chain=prev&&regular-prev.last<=n?prev.chain+1:1
    if(chain>=2)game('rematch')
    if(chain>=3)game('loop')
    recent.set(key,{chain,last:regular})
   }
   if(type==='place')action.role=c
   if(type==='block'&&o.block!=='pass')game('defense')
   // Copy only the targeted row after target choice and before any reaction.
   // The engine removes/replaces the card during target, gift or block.
   const j=type==='target'?o.target:['gift','block'].includes(type)?action.target:null
   if(type==='target'){action.target=j;action.slot=o.slot;action.role=c}
   const old=j!=null?rows[j].slice():null
   const oldLength=g.log.length
   st=it.next(pick)
   const move=g.log.slice(0,g.log.length-oldLength).find(e=>e.target!=null&&e.slot!=null)
   if(!move)continue
   assert.equal(move.target,j)
   assert.equal(move.slot,action.slot)
   const a=move.i,s=move.slot,after=rows.map(score)
   const before=after.slice()
   before[j]=score(old)
   const loss=before[j]-after[j]
   const name=cards[action.role].name
   const mRole=roles[name]??={}
   const side=old.reduce((sum,id,slot)=>sum+(slot===s?0:localScore(old,slot)-localScore(rows[j],slot)),0)
   action.hit=true; action.impact=Math.max(action.impact,loss)
   add('hits');add('hits',1,mRole);add('lost',loss,mRole)
   if(loss<0)add('helped',1,mRole)
   if(loss>=3){game('three');add('three',1,mRole)}
   if(loss>=5){game('five');add('five',1,mRole)}
   if(side>=2)game('splash',{round,name,old,slot:s,now:rows[j].slice(),loss,side})
   if(old.some((v,l)=>v!=null&&l!==s&&doubled(old,l)&&!doubled(rows[j],l)))game('cutDouble')
   if(old.filter(v=>v!=null).length>=4&&loss>=3)game('lateThree')
   if(round>=5&&leaders(before).length===1&&leaders(before)[0]===j&&!leaders(after).includes(j)){
    game('dethroned',{round,name,actor:a,victim:j,slot:s,before,after,old,now:rows[j].slice()})
    add('dethroned',1,mRole)
    if(leaders(after).length===1&&leaders(after)[0]===a)game('directOvertake')
   }
  }
  assert(g.winners.length&&atFinal)
  lengths.push(m.turns-started)
  add('leadChanges',turnLeads)
  add('decisive',decisive)
  if(turnLeads)game('leaderChanged')
  if(decisive)game('fromBehind')
  if(g.refilled)game('reshuffled')
  if(g.winners.length>1)game('tied')
  for(const winner of g.winners){
   const r=g.rows[winner]
   const key=[r.some((id,s)=>doubled(r,s)&&localScore(r,s)>0),r.some(id=>unwrap(id).length>1),r.includes(15),r.includes(6)].map(Number).join('')
   add(key,1/g.winners.length,mix)
  }
  if((k+1)%3000===0)console.error(n,k+1,new Date().toISOString())
  const strongest=leaders(atFinal)
  if(g.winners.every(i=>!strongest.includes(i)))game('newWinnerAfterFinal')
  if(strongest.length===1&&!g.winners.includes(strongest[0]))game('clearLeaderLostFinal')
  if(g.winners.some(i=>!strongest.includes(i)))game('newOrJointAfterFinal')
  if(atFour){
   const wins=g.winners
   const gap=i=>Math.max(...atFour)-atFour[i]
   if(wins.some(i=>gap(i)>=4))game('cameBack4')
   if(wins.length===1&&gap(wins[0])>=4)game('wonFrom4',{atFour,atFinal,final:g.rows.map(score)})
   if(wins.length===1&&gap(wins[0])>=7)game('wonFrom7')
  }
  const counts=cards.map(()=>0)
  for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(unwrap)])counts[id]++
  assert.deepEqual(counts,cards.map(c=>c.count))
 }
 lengths.sort((a,b)=>a-b)
 const pace={median:quantile(.5),p90:quantile(.90),p95:quantile(.95),p99:quantile(.99)}
 const effective=1/Object.values(mix).reduce((s,v)=>s+(v/N)**2,0)
 console.log(JSON.stringify({n,N,stream,m,roles,examples,pace,mix,effective}))
}
