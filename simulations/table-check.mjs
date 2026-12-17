// node simulations/table-check.mjs 720 2,3,4,5,6
// Live shuffle, no limit. One public-only view per question. Count outcomes
// once per turn even when Disney or Spreadsheet touches several rivals.
import assert from 'node:assert/strict'
import {snapshot} from './snapshot.mjs'
const {create,play,bot,tally,score,unwrap,cards}=await snapshot('v29')
const N=+(process.argv[2]||720)
const balanced=process.argv[4]==='balanced'
const round=x=>+x.toFixed(2)
const styles=['balanced','rush','attack','engine']
const seatsOrder=[[0,1,2,3],[0,2,3,1],[0,3,1,2],[0,1,3,2],[0,3,2,1],[0,2,1,3]]
for(const n of (process.argv[3]||'2,3,4,5,6').split(',').map(Number)){
 const total={},seats=Array(n).fill(0),rows=[],phases=[0,1,2].map(()=>({turns:0,choices:0,contact:0,single:0,full:0}))
 const inc=(key,x=1)=>total[key]=(total[key]||0)+x
 for(let k=0;k<N;k++){
  let seed=Math.imul(0x9e3779b1,(balanced?6917000:4848000)+n*100000+k)>>>0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const g=create(rand,k%n,n),it=play(g),order=seatsOrder[Math.floor(k/(4*n))%6]
  const style=g.seats.map(i=>balanced?'balanced':styles[(order[i%4]+Math.floor(k/n))%4])
  const hit=Array(n).fill(0),seen=Array(n).fill(false)
  let t=0,ct=0,contact=false,phase=null,streak=0,drought=0,pre,firstHit=false
  function end(){
   if(!phase)return
   if(contact){ct++;phase.contact++;streak=0}
   else drought=Math.max(drought,++streak)
   contact=false
  }
  for(let step=it.next();!step.done;){
   const q=step.value,{type,i}=q
   const idx=bot({...g,deck:undefined,hands:g.hands.map((h,j)=>j===i?h:null)},q,style[i])
   const o=q.options[idx];assert(o)
   if(type==='play'&&!q.extra){
    end();t++;assert(t<500)
    phase=phases[g.round<3?0:g.round<6?1:2]
    seen[i]=true
    const size=new Set(q.options.filter(x=>!x.pass).map(x=>x.id)).size
    if(!size)inc('onlyGuards')
    phase.turns++;phase.choices+=size;phase.single+=Number(size===1);phase.full+=Number(!g.rows[i].includes(null))
    if(o.pass)inc('pass')
   }
   if(type==='play'&&q.extra)inc(o.pass?'skipExtra':'extra')
   if(type==='finalSwap'&&!pre)pre=g.rows.map(score)
   const before=g.log.length
   step=it.next(idx)
   for(const e of g.log.slice(0,g.log.length-before)){
    if(e.blocked!=null){contact=true;inc('blocks');hit[e.i]++}
    if(e.msg==='won the Rally.'){contact=true;inc('rallies')}
    if(e.target!=null&&e.slot!=null){
     hit[e.target]++;contact=true
     inc(e.trade?'trade':e.gift!=null?'bar':e.delta>0?'steal':'remove')
    }
    if(e.delta===-1&&/^(gave up one hand card|lost a hand card|gave a card to)/.test(e.msg)){
     if(!seen[e.i])firstHit=true
     contact=true;inc('handLost');hit[e.i]++
    }
   }
  }
  end();rows.push([t,ct]);inc('turns',t);inc('contact',ct)
  inc('dry',+(drought>=n));inc('preFirst',+firstHit)
  inc('zero',hit.filter(x=>!x).length/n);inc('hot',Math.max(...hit))
  inc('closing',+g.closing);inc('empty',+(g.closing||!g.deck.length||!!g.refilled));inc('reshuffle',+!!g.refilled)
  inc('tie',+(g.winners.length>1));inc('finalUpset',+g.winners.every(i=>pre[i]<Math.max(...pre)))
  const stock=cards.map(()=>0)
  for(const c of [...g.rows.flat().flatMap(unwrap),...g.trash,...g.deck,...g.hands.flat()])stock[c]++
  assert.deepEqual(stock,cards.map(c=>c.count))
  for(const [i,r] of g.rows.entries()){
   assert(!r.includes(null))
   const win=g.winners.includes(i)?1/g.winners.length:0
   seats[(i+n-g.first)%n]+=win
   const {boost,addition}=tally(r)
   inc('pts',win*score(r));inc('multi',+(boost>0)/n);inc('winMulti',win*+(boost>0))
   inc('winFlat',win*+(addition>0));inc('winStack',win*+r.some(x=>x>=16))
  }
 }
 const rate=total.contact/total.turns
 const ci=1.96*Math.sqrt(N*rows.reduce((s,[t,c])=>s+(c-rate*t)**2,0)/(N-1))/total.turns
 console.log(JSON.stringify({n,N,contactPct:round(rate*100),halfWidth:round(ci*100),perGame:Object.fromEntries(Object.entries(total).map(([k,v])=>[k,round(v/N)])),seats:seats.map(w=>round(100*w/N)),phases:phases.map(({turns,choices,single,contact,full})=>({turns,choices:round(choices/turns),single:round(100*single/turns),contact:round(100*contact/turns),full:round(100*full/turns)})),rates:Object.fromEntries(['dry','preFirst','zero','closing','empty','reshuffle','tie','finalUpset','multi','winMulti','winFlat','winStack'].map(key=>[key,round(total[key]/N*100)]))}))
}
