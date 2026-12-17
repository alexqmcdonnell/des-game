import assert from 'node:assert/strict'
import {create,play,bot,score,cards,unwrap,isProtected} from '../lineup.mjs'
const N=Number(process.argv[2]||1152)
assert(Number.isSafeInteger(N)&&N>0)
const styles=['balanced','rush','attack','engine']
function assign(n,k){
 const rot=Math.floor(k/n)%4
 const order=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]][Math.floor(k/(4*n))%6]
 return Array.from({length:n},(_,i)=>styles[(order[i%4]+rot)%4])
}
for(const n of [2,4,6]){
 const m={},seats=Array(n).fill(0),style={},roles={}
 const add=(s,x=1)=>m[s]=(m[s]||0)+x
 for(let k=0;k<N;k++){
  let seed=Math.imul(0x9e3779b1,6242000+n*100000+k)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=create(rand,k%n,n),p=assign(n,k),it=play(g)
  const hands=g.hands.map(h=>new Set(h)),turns=[],targets=new Set(),sources=new Set()
  let extra=0,role,remixed=false
  for(let st=it.next();!st.done;){
   const q=st.value,{i,type,c}=q,{rows,log,trash,round,first,closing,seats}=g
   const idx=bot({rand,rows,log,trash,round,first,turn:g.turn,seats,closing,hands:g.hands.map((h,j)=>i===j?h:null)},q,p[i])
   const o=q.options[idx]
   assert(o,type)
   if(type==='play'&&!q.extra){
    turns.push(false)
    extra=0
    assert(turns.length<500)
    if(o.pass)add('pass')
   }
   if(type==='place'){
    if(q.extra){add('extra');if(++extra>1)add('chain')}
    if(!closing)add('plays'+c)
    if(!closing&&c===1)remixed=false
   }
   if(type==='remix')remixed=true
   if((type==='rival'||(type==='target'&&c!==8))&&!o.pass){
    role=c
    add('attempts');add('attempt'+c)
    turns[turns.length-1]=true
    sources.add(i);targets.add(o.target)
    if(c===12&&isProtected(rows[o.target],o.slot))add('bypass')
    if(c===1)assert(remixed)
   }
   if(type==='block')assert(cards[c].attack)
   if(type==='recover')add('recover')
   if(type==='recoverTo'&&o.slot!=null)add('boardRecover')
   const before=log.length
   st=it.next(idx)
   for(const e of log.slice(0,log.length-before)){
    if(e.blocked!=null){add('blocks');add('blocked'+e.blocked)}
    if(e.target!=null&&e.slot!=null){
     add('moves');add('move'+role)
    }
    if(e.msg.includes('won the Rally'))add('rally')
    if(['inspect','request','offer','block'].includes(type)&&[7,9].includes(c)&&e.delta===-1&&e.blocked==null)add('hand')
    if(e.audit)add('audit')
   }
  }
  assert(g.winners.length)
  const inv=cards.map(()=>0)
  for(const id of [...g.deck,...g.trash,...g.hands.flat(),...g.rows.flat().flatMap(unwrap)])inv[id]++
  assert.deepEqual(inv,cards.map(c=>c.count))
  add('turns',turns.length);add('interactive',turns.filter(Boolean).length);add('quiet',+!turns.slice(0,n).some(Boolean))
  add('closing',+!!g.closing);add('refill',+!!g.refilled);add('passive',n-sources.size);add('untouched',n-targets.size)
  add('tie',+(g.winners.length>1))
  for(const i of g.seats){
   const w=g.winners.includes(i)?1/g.winners.length:0
   seats[(i+n-g.first)%n]+=w
   const r=style[p[i]]??=[0,0]
   r[0]+=w;r[1]++
   add('score',score(g.rows[i])/n)
   for(const id of hands[i]){
    const a=roles[id]??=[0,0]
    a[0]+=w;a[1]++
   }
  }
 }
 const pct=(x,y)=>+(100*x/y).toFixed(2)
 console.log(JSON.stringify({n,N,m,perGame:Object.fromEntries(Object.entries(m).map(([k,x])=>[k,+(x/N).toFixed(2)])),contact:pct(m.interactive,m.turns),quiet:pct(m.quiet,N),seats:seats.map(x=>pct(x,N)),styles:styles.map(s=>pct(...style[s])),open:cards.map(c=>pct(...roles[c.id]))}))
}
