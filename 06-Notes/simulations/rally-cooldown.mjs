// See RALLY-COOLDOWN.md for the groups, metrics, commands and results.
// Each array gives mean, mean change from base and paired 95% half-width.
// Test one focal player against AI opponents. All edits are in memory.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const rev='45c0aab7e5ff4c913a6e4b2eda9e2ec4bd8497bc'
const read=f=>execFileSync('git',['show',rev+':'+f],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const cardsURL=url(read('lineup-cards.mjs'))
const link=s=>s.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+cardsURL+"'")
const ai=link(read('lineup-ai.mjs'))
const game=link(read('lineup.mjs')).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+url(ai)+"'")
const M=await import(url(game))
assert.equal(M.cards[12].count,1)
const tune=(src,from,to)=>{assert(src.includes(from));return src.replace(from,to)}
let adjusted=tune(ai,'q.c===8&&rivals.length===1','q.c===8&&g.prize>0')
adjusted=tune(adjusted,'?duelPrizeCost:0','?g.prize:0')
adjusted=tune(adjusted,'&&rivals.length===1&&recentPickle','&&recentPickle')
adjusted=tune(adjusted,'?duelRepeatCost:0','?g.repeat:0')
// Optional duel follow-up. Reuse the existing public board evaluation.
adjusted=tune(adjusted,'if(rally)return future-rallyLoss+.35','if(rally)return future-rallyLoss+.35-(g.cool?5:0)')
// Optional change of opponent. Public matchups come from actual throws.
adjusted=tune(adjusted,'return prizes.length?Math.max(...prizes):-100',
 'return prizes.length?Math.max(...prizes)-(g.again?.has(j)?g.deter:0):-100')
adjusted=tune(adjusted,'&&recentPickle(g.log,i)','&&(g.tableOnly?g.log.find(e=>e.count===1&&e.placed!=null)?.placed===8:recentPickle(g.log,i))')
const modified=(await import(url(adjusted))).bot
function random(n,k){
 let x=createHash('sha256').update('rally-cooldown-v31/'+(stream?stream+'/':'')+n+'/'+k).digest().readUInt32LE(0)
 return ()=>{x=(x+0x6d2b79f5)>>>0;let t=Math.imul(x^(x>>>15),x|1)
 t^=t+Math.imul(t^(t>>>7),t|61)
 return ((t^(t>>>14))>>>0)/4294967296}
}
function run(n,k,fan,mode){
 // Preference penalties for play, prize and (optionally) same rival.
 // The guest stays on the published policy except for fan choices below.
 const original=n===2?[1.5,1]:[0,0]
 const choices={
  base:original,soft:[1.5,1],play:[5,original[1]],prize:[original[0],5],both:[5,5],
  block:original,guard:[5,original[1]],light:[1.5,original[1]],medium:[3.5,original[1]],
  spread:[0,0,3.5],hybrid:[1.5,0,3.5],
  rotate:[3.5,0,3.5],table:[3.5,0],guarded:[3.5,original[1]],middle:[3.5,2.5]
 }
 const tableOnly=mode==='rotate'||mode==='table'
 const [repeat,prize,deter=0]=choices[mode]
 const rand=random(n,k),g=M.create(rand,k%n,n),it=M.play(g),focus=Math.floor(k/n)%n
 let st=it.next(),firstThrow=false,run=0,replay=false
 const history=new Map(),pending=[]
 const out={turns:0,rallies:0,tiedThrows:0,rounds:0,quick:0,chain:0,consecutive:0,
  rematch:0,blocks:0,otherConflict:0,rallySteal:0,prizePickle:0,exchanges:0,passes:0,flips:0,big:0,drama:0,lateWin:0}
 let beforeTurn=null,preFinal
 // Resolve the entire regular turn, including any FastPasses and blocks,
 // before comparing the sole new leader with the previous high score.
 function closeTurn(){
  if(!beforeTurn)return
  const scores=g.rows.map(r=>M.score(r)),best=Math.max(...scores),who=scores.indexOf(best)
  if(who===scores.lastIndexOf(best)){
   const deficit=Math.max(...beforeTurn)-beforeTurn[who]
   if(deficit>0)out.flips++
   if(deficit>=3){out.big++;out.drama=1}
  }
  beforeTurn=null
 }
 while(!st.done){
  const q=st.value,{type,i,c,options}=q
  const {rows,log,trash,round,first,seats,closing}=g
  if((type==='play'&&!q.extra)||type==='finalSwap'){
   closeTurn()
   if(type==='finalSwap')preFinal??=rows.map(r=>M.score(r))
   else if(!closing)beforeTurn=rows.map(r=>M.score(r))
  }
  const view={rand,rows,log,trash,round,first,turn:g.turn,seats,closing,hands:{[i]:g.hands[i]}}
  // A previous actual Rally between these two people is visible to both.
  const last=type==='block'&&c===8&&history.get(Math.min(i,q.attacker)*10+Math.max(i,q.attacker))
  const cool=(mode==='guard'||mode==='block'||mode==='guarded')&&last&&out.turns-last.turn<=n
  const again=deter&&type==='rival'&&c===8?new Set(seats.filter(j=>{
   const encounter=history.get(Math.min(i,j)*10+Math.max(i,j))
   return encounter&&out.turns-encounter.turn<=n
  })):null
  const test=i!==focus&&mode!=='base'&&(again||cool||type==='play'||(type==='target'&&c===8))
  let pick=test?modified({...view,repeat,prize,cool,again,deter,tableOnly},q):M.bot(view,q)
  if(fan&&i===focus&&!closing&&(type==='play'||(type==='target'&&c===8))){
   const p=options.findIndex(o=>o.id===8)
   if(p>=0&&options[pick].id!==8)pick=p
  }
  const o=options[pick]
  assert(o)
  if(!closing&&type==='play'){
   if(!q.extra){assert(++out.turns<500);if(o.pass)out.passes++}
   run=o.id===8?run+1:0
   if(run>=3)out.consecutive=1
   replay=pending[i]
   pending[i]=null
  }
  if(type==='rival'&&c===8)firstThrow=true
  if(type==='rps'&&firstThrow){
   // One Rally per challenge regardless of ties or total throws.
   firstThrow=false
   out.rallies++
   const key=Math.min(i,q.j)*10+Math.max(i,q.j),prev=history.get(key)
   const chain=prev&&out.turns-prev.turn<=n?1+prev.chain:1
   if(chain>=2)out.quick=1
   if(chain>=3)out.chain=1
   if(replay===q.j)out.rematch=1
   history.set(key,{turn:out.turns,chain})
  }
  if(type==='target'&&c===8){
   out.rallySteal++
   if(o.id===8){pending[i]=o.target;out.prizePickle++}
  }
  const before=log.length
  st=it.next(pick)
  for(let a=log.length-before-1;a>=0;a--){
   const e=log[a]
   if(e.msg.startsWith('threw ')){out.rounds++;if(e.msg.includes('Tie.'))out.tiedThrows++}
   if(e.blocked!=null)out.blocks++
   if(e.trade||e.gift!=null||/^(removed |lost a hand card|gave up one hand card|gave a card to )/.test(e.msg)||
      (e.msg.startsWith('stole ')&&c===12))out.otherConflict++
  }
 }
 assert(g.winners.length&&out.rounds>=2*out.rallies&&out.rallies>=out.rallySteal)
 const check=M.cards.map(()=>0)
 for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(M.unwrap)])check[id]++
 assert.deepEqual(check,M.cards.map(c=>c.count))
 out.lateWin=+(g.winners.length===1&&Math.max(...preFinal)-preFinal[g.winners[0]]>=3)
 out.ties=+(g.winners.length>1)
 out.focusWin=+g.winners.includes(focus)/g.winners.length
 out.exchanges=out.otherConflict+out.rallySteal
 return out
}
const [amount='3456',sizes='2',modes='base,play,prize,both',stream='']=process.argv.slice(2)
const N=Number(amount)
assert(Number.isInteger(N)&&N>1&&modes.startsWith('base,'))
for(const n of sizes.split(',').map(Number))for(const fan of [false,true]){
 let original
 for(const mode of modes.split(',')){
  const samples=Array.from({length:N},(_,k)=>run(n,k,fan,mode))
  original??=samples
  const row={n,N,fan,mode,stream}
  for(const key of Object.keys(samples[0])){
   let total=0,sum=0,sq=0
   samples.forEach((s,j)=>{const d=s[key]-original[j][key];total+=s[key];sum+=d;sq+=d*d})
   const margin=1.96*Math.sqrt(Math.max(0,sq/N-(sum/N)**2)/(N-1))
   row[key]=[total/N,sum/N,margin]
  }
  console.log(JSON.stringify(row))
 }
}
