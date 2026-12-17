// One-worker count experiment. Every table uses the same pinned, unedited
// game code. No dependency on the current rule files in the working tree.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
export const revision='45c0aab7e5ff4c913a6e4b2eda9e2ec4bd8497bc'
const cwd=new URL('../../',import.meta.url)
function pin(file,imports={}){
 let src=execFileSync('git',['show',revision+':'+file],{cwd,encoding:'utf8'})
 for(const [name,url] of Object.entries(imports)){
  const spec='./'+name+'.mjs?v=31.4'
  assert.ok(src.includes(spec))
  src=src.replace(spec,url)
 }
 return 'data:text/javascript;base64,'+Buffer.from(src).toString('base64')
}
const refs={'lineup-cards':pin('lineup-cards.mjs')}
refs['lineup-ai']=pin('lineup-ai.mjs',refs)
const {cards,create,play,bot,score,put,pile,unwrap,tally,baseId,stackSize}=await import(pin('lineup.mjs',refs))
export const stock=cards.map(c=>c.count)
export const names=cards.map(c=>c.name.slice(0,-4))
assert.deepEqual(stock,[3,4,3,5,4,7,5,5,6,4,5,4,1,8,4,4])
const original=stock.flatMap((count,id)=>Array(count).fill(id))
export function recipe(changes){
 const deal=original.slice(),counts=stock.slice()
 assert(changes.length<=2)
 for(const [from,to] of changes){
  assert(from!==to&&counts[from]>1&&counts[to]>0)
  const slot=deal.lastIndexOf(from)
  assert(slot>=0&&original[slot]===from)
  deal[slot]=to
  counts[from]--
  counts[to]++
 }
 // The Chef cap and the one Spreadsheet never change.
 assert(counts[8]<=6&&counts[12]===1&&counts[13]===8)
 return {counts,slots:deal.flatMap((to,i)=>to!==original[i]?[[i,to]]:[])}
}

// The engine draws one Mulberry32 stream for the shuffle, moves and Rally.
// Hash the test phase, table size, style group and pair, never the variant.
function random(key){
 let seed=createHash('sha256').update('des-swing-45c0aab/'+key).digest().readUInt32LE()
 return ()=>{
  seed=(seed+0x6d2b79f5)>>>0
  let x=Math.imul(seed^(seed>>>15),seed|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
 }
}
function table(n,k,key,deck){
 const rand=random(key)
 // Mirror the game's 71 Fisher-Yates draws to identify the exact physical
 // positions. Replace only the named copies, before play or the first draw.
 const order=Array.from({length:72},(_,i)=>i)
 let end=71
 const g=create(()=>{
  assert(end>0)
  const x=rand(),j=Math.floor(x*(end+1))
  ;[order[end],order[j]]=[order[j],order[end]]
  end--
  return x
 },k%n,n)
 assert.equal(end,0)
 g.rand=rand
 for(const [slot,to] of deck.slots){
  const pos=order.indexOf(slot),when=71-pos
  const pile=when<3*n?g.hands[(g.first+when)%n]:g.deck
  const index=when<3*n?Math.floor(when/n):pos
  assert.equal(pile[index],original[slot])
  pile[index]=to
 }
 return g
}

const styles=['balanced','rush','attack','engine']
const orders=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]]
function assign(n,k,mode){
 if(mode==='balanced')return Array(n).fill('balanced')
 assert.equal(mode,'mixed')
 const order=orders[Math.floor(k/(4*n))%6],rot=Math.floor(k/n)%4
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
function sole(scores){
 const best=Math.max(...scores)
 const i=scores.indexOf(best)
 return i===scores.lastIndexOf(best)?i:-1
}

// R4 → R5 is the first comparison. A skipped or partial lap, the whole
// finale, and a tie at either boundary cannot produce a change of clear lead.
export function boundary(m,previous,now){
 if(previous==null)return
 const a=sole(previous),b=sole(now)
 m.comparisons++
 if(a<0||b<0)return
 m.clear++
 if(a===b)return
 m.switches++
 m.switch=1
 if(m.comparisons===1)m.firstSwitch=1
 if(previous[a]-previous[b]>=3)m.reversal=1
}

// Immediate before/after, never crediting the attack for the earlier gain
// of playing its source card, a Remix, or a subsequent final adjustment.
export function hit(m,pending,e,rows){
 const {before,c}=pending,j=e.target
 assert.equal(j,pending.victim)
 const scores=rows.map(score)
 for(let i=0;i<rows.length;i++)if(i!==j)assert.equal(before[i],scores[i])
 const damage=before[j]-scores[j]
 if(damage>=3)m.hardHits++
 if(!pending.late)return
 m.hits++
 if(sole(before)!==j||scores[j]===Math.max(...scores))return
 m.anyRaid=1
 if(c===12){m.audit=1;return}
 assert(cards[c].attack)
 m.oust=1
 m.ousts++
 m['via'+c]++
 if(damage>=3)m.strong=1
 if(damage>=5){m.heavy=1;m.heavyHits++}
 if(sole(scores)===e.i)m.takeLead=1
}
export function trial(deck,n,k,phase,mode,probe=null){
 const g=table(n,k,[phase,n,mode,k].join('/'),deck)
 const focus=Math.floor(k/n)%n,coin=probe&&random([phase,n,'placements',k].join('/'))
 let opportunities=0,changed=0,targeted=0,hitCount=0,lost=0
 const profile=assign(n,k,mode),{seats,rows,trash,log,rand,hands}=g,it=play(g)
 const m={turns:0,contact:0,quiet:1,late:0,hits:0,hardHits:0,comparisons:0,clear:0,
  switches:0,switch:0,firstSwitch:0,fromFour:0,reversal:0,oust:0,ousts:0,heavy:0,heavyHits:0,strong:0,takeLead:0,
  anyRaid:0,audit:0,via1:0,via8:0,via10:0,via11:0,
  tactical:0,premium:0,live:0,remix:0,rally:0,loop:0,run:0,repeat:0,dead:0,bigTurn:0,
  combo:0,winDouble:0,first:0,last:0,tie:0}
 let previous=null,atFour,beforeFinal,pending,turn,run=0
 const last=Array(n).fill(null),rallies=new Map()
 function finish(){
  assert(!pending)
  if(!turn)return
  if(turn.late){
   m.late++
   const after=rows.map(score)
   const leader=sole(turn.start)
   // From 3+ behind a sole rival to first, by at least a six-star
   // improvement in the margin over the strongest rival, within one turn.
   if(leader>=0&&sole(after)===turn.i){
    const deficit=turn.start[leader]-turn.start[turn.i]
    const lead=after[turn.i]-Math.max(...after.filter((_,j)=>j!==turn.i))
    if(deficit>=3&&deficit+lead>=6)m.bigTurn=1
   }
  }
  if(turn.contact){
   m.contact++
   if(turn.round===1)m.quiet=0
  }
  if(turn.regular&&turn.round>=4&&turn.i===(g.first+n-1)%n){
   const current=rows.map(score)
   if(turn.round===4)atFour=current
   if(atFour&&sole(atFour)>=0&&sole(current)>=0&&sole(current)!==sole(atFour))m.fromFour=1
   boundary(m,previous,current)
   previous=current
  }
  turn=null
 }
 for(let st=it.next();!st.done;){
  const q=st.value,{i,type,c}=q,{turn:actor,round,first,closing}=g
  let index=bot({rand,rows,trash,log,round,first,seats,closing,turn:actor,
   hands:hands.map((h,j)=>i===j?h:null)},q,profile[i])
  // Deliberately narrow intervention. Leave blocks, replacements, stacking,
  // final choices and the engine's random stream alone. The actor must
  // already have chosen a card and be deciding among empty spaces only.
  if(probe&&i===focus&&type==='place'&&!closing&&q.options.length>=2&&
      q.options.every(a=>rows[i][a.slot]==null)){
   opportunities++
   if(probe==='uniform'){
    const alternate=Math.floor(coin()*q.options.length)
    if(alternate!==index)changed++
    index=alternate
   }
  }
  const o=q.options[index]
  assert(o,type)
  if(type==='play'){
   if(!q.extra){
    finish()
    assert(++m.turns<500)
    turn={i,round,regular:!closing,late:round>=5&&!closing,contact:false,start:rows.map(score)}
    if(new Set(q.options.filter(a=>!a.pass).map(a=>a.id)).size<2)m.dead++
   }
   if(!closing){
    const pickle=o.id===8
    run=pickle?run+1:0
    if(run>=3)m.run=1
    if(pickle&&last[i]===8)m.repeat=1
    last[i]=o.id
   }
  }
  if(type==='finalSwap'&&!beforeFinal){
   finish()
   beforeFinal=rows.map(score)
  }
  if(type==='place'&&!closing){
   m.live++
   const values=q.options.map(a=>score(put(rows[i],a.slot,pile(rows[i],a.slot,c))))
   if(Math.max(...values)-Math.min(...values)>=2)m.tactical++
   m.premium+=values[index]-values.reduce((a,b)=>a+b)/values.length
  }
  if(type==='remix')m.remix++
  if(type==='rival'||(type==='target'&&c!==8))turn.contact=true
  if(type==='target'){
   assert(!pending)
   pending={victim:o.target,c,before:rows.map(score),late:turn.late}
   if(o.target===focus)targeted++
  }
  if(type==='rps'&&i===actor&&!q.wins[0]&&!q.wins[1]&&!turn.rally){
   // Each Rally has a new play card and can include several tied throws.
   turn.rally=true
   m.rally++
   const pair=Math.min(i,q.j)*n+Math.max(i,q.j)
   if(m.turns-(rallies.get(pair)??-100)<=n)m.loop=1
   rallies.set(pair,m.turns)
  }
  const length=log.length
  st=it.next(index)
  for(let z=log.length-length-1;z>=0;z--){
   const e=log[z]
   if(e.blocked!=null)pending=null
   if(e.target!=null&&e.slot!=null){
    hit(m,pending,e,rows)
    if(e.target===focus){
     hitCount++
     lost+=pending.before[focus]-score(rows[focus])
    }
    pending=null
   }
  }
 }
 const {winners}=g
 assert(!pending&&winners.length&&beforeFinal)
 assert.equal(m.ousts,m.via1+m.via8+m.via10+m.via11)
 assert(m.switches<=m.clear&&m.clear<=m.comparisons)
 assert(m.ousts<=m.late&&m.heavyHits<=m.ousts)
 const inv=Array(16).fill(0)
 for(const id of [...g.deck,...trash,...hands.flat(),...rows.flat().flatMap(unwrap)])inv[id]++
 assert.deepEqual(inv,deck.counts)
 const win=i=>winners.includes(i)?1/winners.length:0
 if(probe){
  // Use only the normal, all-Balanced side of these pairs to measure the
  // mix of winning teams. Match NIGHT-DECK.md's four binary characteristics.
  const teams=probe==='policy'?winners.map(i=>{
   const row=rows[i],roles=row.map(baseId)
   const signature=8*(tally(row).boost>0)+4*row.some(id=>stackSize(id)>1)+2*roles.includes(15)+Number(roles.includes(6))
   return {roles,signature}
  }):null
  const result={win:win(focus),points:score(rows[focus]),opportunities,changed,teams}
  if(phase==='pressure'){
   const early=atFour??beforeFinal
   const leaders=seats.filter(i=>beforeFinal[i]===Math.max(...beforeFinal))
   Object.assign(result,{early:early[focus],firstFour:100*(sole(early)===focus),
    targeted,hitCount,lost,pre:beforeFinal[focus],adjustment:result.points-beforeFinal[focus],
    preShare:leaders.includes(focus)?100/leaders.length:0,share:100*result.win})
  }
  return result
 }
 m.flip=+winners.every(i=>beforeFinal[i]!==Math.max(...beforeFinal))
 m.comeback=+(!!atFour&&winners.length===1&&Math.max(...atFour)-atFour[winners[0]]>=4)
 m.refill=+!!g.refilled
 m.closing=+g.closing
 m.long=+(m.turns>=n*12)
 m.first=win(g.first)
 m.last=win((g.first+n-1)%n)
 m.tie=+(winners.length>1)
 for(const i of winners){
  const {addition,boost}=tally(rows[i])
  m.combo+=win(i)*(addition+boost)
  if(boost>0)m.winDouble+=win(i)
 }
 if(mode==='mixed')for(const style of styles)
  m[style]=seats.reduce((s,i)=>s+(profile[i]===style?win(i):0),0)*4/n
 return m
}
