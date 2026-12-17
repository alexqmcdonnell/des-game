// Compare count changes only, on identical shuffled physical card positions.
// See NIGHT-DECK.md for commands. One Node process = one CPU worker.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const revision='c4bc2bf13a2911d59c32a7657d2cb110a55344e1'
const variants={
 current:[], // Historical baseline at the pinned revision, independent of live counts.
 // [source id, destination id], one physical copy each
 auditDJ:[[12,1]],auditGift:[[12,11]],auditDinner:[[12,9]],auditDoctor:[[12,0]],
 auditHiker:[[12,15]],auditSkip:[[12,10]],auditDisney:[[12,3]],auditRef:[[12,4]],
 pickleDJ:[[8,1]],skipDJ:[[10,1]],guardDJ:[[5,1]],chefDJ:[[13,1]],
 pickleGift:[[8,11]],skipGift:[[10,11]],guardGift:[[5,11]],
 chefHiker:[[13,15]],chefCaptain:[[13,14]],
 relay:[[12,1],[8,11]],flight:[[12,1],[10,3]],stage:[[12,1],[8,11],[10,9]],
 swing:[[12,1],[8,11],[13,15]],duet:[[12,1],[8,1]],
 party:[[12,1],[8,11],[10,0],[5,9]],score:[[12,15],[8,14],[10,4],[5,6]],
 press:[[13,1],[5,11],[8,9]],matches:[[12,9],[5,1],[10,11]],
 equal:[[13,0],[13,1],[13,2],[5,12],[5,12],[8,15]]
}
const examples=Object.keys(variants)
const roles='doctor dj costco disney ref defender jockey contractor pickle dinner skipper bartender spreadsheet chef captain hiker'.split(' ')
// E.g. from-spreadsheet means all 15 ways to replace one Spreadsheet.
const neighbors=roles.map((role,from)=>roles.flatMap((to,j)=>{
 if(j===from)return []
 const variant=role+'-'+to
 variants[variant]=[[from,j]]
 return [variant]
}))
const [spec='current,auditDJ',amount='144',start='0',sizes='2,4,6',mode='mixed',rng='legacy']=process.argv.slice(2)
assert(['legacy','fresh'].includes(rng))
const group=spec.split(',').flatMap(name=>name==='all'?examples:
 name.startsWith('from-')?neighbors[roles.indexOf(name.slice(5))]:[name])
const N=Number(amount),offset=Number(start)
assert(Number.isSafeInteger(N)&&N>0&&Number.isSafeInteger(offset)&&offset>=0)
const styles=['balanced','rush','attack','engine']
assert(['mixed',...styles].includes(mode))
function assign(n,k){
 if(mode!=='mixed')return Array(n).fill(mode)
 // Begin with every pair of distinct styles for 2P. Include all permutations
 // for 4P and repeat the first pair at 6P. Rotate starting position.
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
function generator(key){
 if(rng==='fresh'){
  // xoshiro128** with a hashed, independent state per game. No wall-clock entropy.
  const state=createHash('sha256').update('des-night-'+key).digest()
  let [a,b,c,d]=[0,4,8,12].map(offset=>state.readUInt32LE(offset))
  return ()=>{
   const x=Math.imul(b,5),out=Math.imul((x<<7)|(x>>>25),9)
   const t=b<<9
   c^=a;d^=b;b^=c;a^=d;c^=t;d=(d<<11)|(d>>>21)
   return (out>>>0)/4294967296
  }
 }
 let seed=Math.imul(0x9e3779b1,key)>>>0
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
const src=Object.fromEntries(['lineup.mjs','lineup-cards.mjs','lineup-ai.mjs'].map(f=>[f,execFileSync('git',['show',revision+':'+f],{encoding:'utf8',cwd:new URL('../',import.meta.url)})]))
// Locate the physical copy of Spreadsheet changed by one-card variants.
// With a shared seed, this seat receives that exact draw in either deck.
const countsAtStart=JSON.parse(src['lineup-cards.mjs'].match(/const copies=(\[.*?\])/)[1])
const auditIndex=countsAtStart.slice(0,13).reduce((a,b)=>a+b)-1
function initialRecipient(key,n,first){
 const rand=generator(key)
 let slot=auditIndex
 for(let i=71;i>=72-3*n;i--){
  const j=Math.floor(rand()*(i+1))
  if(slot===j)return (first+71-i)%n
  if(slot===i)slot=j
 }
 return -1
}
async function load(variant){
 const swaps=variants[variant]
 assert(swaps,'Unknown deck '+variant)
 const orig=src['lineup-cards.mjs'].match(/const copies=(\[.*?\])/)[1]
 const counts=JSON.parse(orig)
 const deck=counts.flatMap((n,id)=>Array(n).fill(id))
 for(const [from,to] of swaps){
  assert(counts[from]>1)
  deck[deck.lastIndexOf(from)]=to
  counts[from]--
  counts[to]++
 }
 assert.equal(deck.length,72)
 // The shuffle still runs in the real engine. Substituted copies retain
 // their original pre-shuffle indices, avoiding accidental wholesale redeals.
 const replace='cards.flatMap(c=>Array(c.count).fill(c.id))'
 assert(src['lineup.mjs'].includes(replace))
 const dir=mkdtempSync(join(tmpdir(),'night-deck-'))
 try{
  for(const [file,s] of Object.entries(src)){
   const change=file==='lineup-cards.mjs'?s.replace(orig,JSON.stringify(counts)):
    file==='lineup.mjs'?s.replace(replace,JSON.stringify(deck)):s
   writeFileSync(join(dir,file),change)
  }
  const game=await import(pathToFileURL(join(dir,'lineup.mjs')))
  assert.deepEqual(game.cards.map(c=>c.count),counts)
  return game
 }finally{rmSync(dir,{recursive:true,force:true})}
}

function simulate(M,n,k){
 const {create,play,bot,score,cards,tally,unwrap,stackSize,baseId}=M
 const key=38000000+1000000*n+k
 const rand=generator(key),g=create(rand,k%n,n)
 const recipient=initialRecipient(key,n,g.first)
 if(recipient>=0&&cards[12].count===2)assert(g.hands[recipient].includes(12))
 const {seats,rows,hands,log,trash}=g,profile=assign(n,k),it=play(g)
 const m={turns:0,contact:0,quiet:1,landed:0,damage:0,hit:0,crack:0,heavy:0,hand:0,blocks:0,
  wipe:0,swap:0,hurts:0,late:0,gain:0,tactical:0,remix:0,remixGain:0,broken:0,overkill:0,closingTurns:0,rally:0,repeat:0,dead:0,options:0,
  pass:0,skipped:0,stolen:0,multi:0,reopen:0,unchanged:0,contactGap:0,first:0}
 const incoming=new Set(),active=new Set(),hits=seats.map(()=>0)
 const choices=Array(cards.length).fill(0),initial=hands.map(h=>new Set(h))
 const hold=seats.map(()=>false)
 m.audits=0;m.protected=0;m.repeatTarget=0;m.immediate=0;m.choices=0;m.prompts=0;m.rps=0;m.solo=0
 let lastVictim=-1
 let pending,turn,pre,latestRally=-99,chain=0
 for(let st=it.next();!st.done;){
  const q=st.value,{i,type,c}=q
  const view={rand,rows,log,trash,round:g.round,first:g.first,turn:g.turn,seats,closing:g.closing,hands:hands.map((h,j)=>i===j?h:null)}
  const idx=bot(view,q,profile[i]),o=q.options[idx]
  assert(o,type)
  m.prompts++
  if(q.options.length>1)m.choices++
  if(type==='rps')m.rps+=.5
  if(type==='play'&&!q.extra&&!g.closing&&!q.options.some(x=>x.pass)&&new Set(q.options.map(x=>x.id)).size===1)m.solo++
  if(type==='play'&&!q.extra){
   assert(++m.turns<500)
   turn={contact:false,hit:false,landed:false}
   if(g.closing)m.closingTurns++
   const live=new Set(q.options.filter(a=>!a.pass).map(a=>a.id)).size
   m.dead+=+(live<=1)
   m.options+=live
   if(o.pass){m.pass++;if(!live)m.skipped++}
  }
  if(type==='place'&&!g.closing){
   if(c===12){m.audits++;hold[i]=true}
   choices[c]++
   const r=rows[i], scores=q.options.map(a=>score(M.put(r,a.slot,M.pile(r,a.slot,c))))
   const gain=scores[idx]-scores.reduce((x,y)=>x+y,0)/scores.length
   m.gain+=gain
   m.tactical+=+(Math.max(...scores)-Math.min(...scores)>=2)
  }
  if(type==='remix'){
   m.remix++
   m.remixGain+=score(o.row)-score(rows[i])
  }
  if(type==='finalSwap'&&!pre)pre=rows.map(score)
  // Count contact on targeting. A Rally already chose its rival before the prize.
  if(type==='rival'||(type==='target'&&c!==8)){
   m.contact+=+!turn.contact
   turn.contact=true
   if(m.turns<=n)m.quiet=0
   incoming.add(o.target);active.add(i)
  }
  if(type==='target'){
   const row=rows[o.target]
   if(c===12&&M.isProtected(row,o.slot))m.protected++
   pending={target:o.target,c,score:score(row),base:tally(row).base,full:!row.includes(null)}
  }
  const before=log.length
  st=it.next(idx)
  for(let j=log.length-before-1;j>=0;j--){
   const e=log[j]
   if(e.blocked!=null){m.blocks++;pending=null}
   if(e.msg.includes('won the Rally')){
    m.rally++
    if(m.turns-latestRally<=2)m.repeat++
    latestRally=m.turns
   }
   if(e.audit)m.multi+=+(e.eligible>=2)
   if(e.blocked==null&&e.placed!=null&&!e.final&&e.count===1&&e.i===g.first&&m.turns===1&&e.placed===12)m.immediate++
   // Compare the public board before a legal target and after the actual
   // resolution. This excludes blocked moves and measures net damage after a gift.
   if(e.target!=null&&e.slot!=null){
    assert.equal(e.target,pending.target)
    const after=rows[e.target],delta=pending.score-score(after),loss=delta-pending.base+tally(after).base
    if(pending.c===12)m.stolen++
    m.repeatTarget+=+(lastVictim===e.target)
    lastVictim=e.target
    if(e.gift==null){m.wipe++;if(pending.full)m.reopen++}
    else m.swap++
    m.landed+=+!turn.landed;turn.landed=true
    m.damage+=delta
    m.crack+=+(loss>=2)
    m.unchanged+=+(delta<=0)
    if(delta>=3){
     m.hit+=+!turn.hit;turn.hit=true
     m.hurts++;hits[e.target]++
     m.late+=+pending.full
    }
    if(delta>=6)m.heavy++
    if(delta>=9)m.overkill++
    if(loss>=2&&delta>=3)m.broken++
    pending=null
   }
   if(['inspect','request','offer','block'].includes(type)&&[7,9].includes(c)&&e.delta===-1&&e.blocked==null){
    m.hand++
    m.landed+=+!turn.landed;turn.landed=true
   }
  }
  if(!st.done&&(st.value.type==='finalSwap'||(st.value.type==='play'&&!st.value.extra))&&type!=='finalSwap'){
   chain=turn.contact?0:chain+1
   m.contactGap=Math.max(m.contactGap,chain)
  }
 }
 assert(!pending)
 assert(m.hit<=m.landed&&m.landed<=m.contact&&m.contact<=m.turns)
 assert(g.winners.length&&rows.every(r=>!r.includes(null)))
 const inv=cards.map(()=>0)
 for(const id of [...g.deck,...trash,...hands.flat(),...rows.flat().flatMap(unwrap)])inv[id]++
 assert.deepEqual(inv,cards.map(c=>c.count))
 const after=rows.map(score),top=Math.max(...pre),leaders=seats.filter(i=>pre[i]===top)
 const sorted=after.slice().sort((a,b)=>b-a)
 assert.deepEqual(g.winners,seats.filter(i=>after[i]===sorted[0]))
 m.flip=+!g.winners.some(i=>leaders.includes(i))
 m.margin=sorted[0]-sorted[1]
 m.tie=+(g.winners.length>1)
 m.final=after.reduce((a,x,i)=>a+x-pre[i],0)/n
 m.max=sorted[0]
 m.score=after.reduce((a,b)=>a+b)/n
 m.silent=(n-active.size)/n
 m.untouched=(n-incoming.size)/n
 m.dogpile=+(Math.max(...hits)>=4)
 m.hard=+(m.multi>0)
 m.rematch=+(m.repeat>0)
 m.long=+(m.turns>=12*n)
 m.empty=+(!!g.refilled||!g.deck.length||g.closing)
 m.second=+(!!g.refilled&&(!g.deck.length||g.closing))
 m.refill=+!!g.refilled
 m.closing=+!!g.closing
 m.round=g.round
 const wins=seats.map(i=>g.winners.includes(i)?1/g.winners.length:0)
 m.first=wins[g.first]
 m.last=wins[(g.first+n-1)%n]
 m.auditPlay=+hold.some(Boolean)
 m.dealtAudit=+initial.some(h=>h.has(12))
 m.dealtShare=seats.reduce((sum,i)=>sum+(initial[i].has(12)?wins[i]:0),0)
 m.dealtSeats=initial.filter(h=>h.has(12)).length
 m.received=+(recipient>=0)
 m.receivedWin=wins[recipient]??0
 m.lastFinish=wins[g.turn]
 const playstyles=styles.map(s=>seats.reduce((a,i)=>a+(profile[i]===s?wins[i]:0),0))
 const roles=cards.map(()=>0),builds=Array(16).fill(0)
 Object.assign(m,{double:0,stack:0,hiker:0,jockey:0,variety:0,position:0,earned:0})
 for(const i of g.winners){
  const r=rows[i],w=wins[i],{boost,addition}=tally(r)
  const a=+(boost>0),b=+r.some(id=>stackSize(id)>1),c=+r.includes(15),d=+r.includes(6)
  m.double+=w*a;m.stack+=w*b;m.hiker+=w*c;m.jockey+=w*d
  m.earned+=w*(addition+boost)
  m.position+=w*(addition+boost-r.reduce((a,id)=>a+Math.max(0,stackSize(id)-1)*2,0))
  builds[8*a+4*b+2*c+d]+=w
  m.variety+=w*new Set(r.map(baseId)).size
  for(const id of r)roles[baseId(id)]+=w
 }
 for(const [index,style] of styles.entries())m[style]=playstyles[index]
 for(const [j,value] of builds.entries())m['signature'+j]=value
 for(const i of seats)m['seat'+((i+n-g.first)%n)]=wins[i]
 return {m,choices,roles,builds,playstyles}
}

for(const name of group){
 const game=await load(name)
 for(const n of sizes.split(',').map(Number)){
  const start=performance.now(),matrix=[],stats={}
  let fields
  for(let j=0;j<N;j++){
   const {m,...rest}=simulate(game,n,offset+j)
   fields??=Object.keys(m)
   matrix.push(fields.map(f=>m[f]))
   for(const [key,values] of Object.entries(rest)){
    stats[key]??=values.map(()=>0)
    values.forEach((x,i)=>stats[key][i]+=x)
   }
  }
  console.log(JSON.stringify({revision,name,n,N,offset,mode,rng,counts:game.cards.map(c=>c.count),stats,fields,matrix}))
  console.error(name,n,N,((performance.now()-start)/1000).toFixed(1)+'s')
 }
}
