import {bot,create,meta,play,speech,view} from './match.mjs'
import assert from 'node:assert/strict'
let seed=8127
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const N=Number(process.argv[2]||5000)
for(const control of [false,true]){
  const wins=[0,0,0,0],first=[0,0,0,0],hands=[0,0,0,0,0,0]
  let human=0,turns=0,longest=0,balances=0,rallies=0,blocks=0,reversals=0,two=0,draw=0,maximum=0
  for(let k=0;k<N;k++){
    const g=create(rand,k%4),runner=play(g)
    const randomSeat=control?Math.floor(k/4)%4:-1
    let t=0,cur=0,prev=0
    for(let s=runner.next();!s.done;){
      assert(++t<1000)
      const q=s.value,i=q.i
      if(g.handNo!==cur){
        assert(g.hands.every(h=>h.length===3));cur=g.handNo
      }
      if(k<200){
        const state=view(g,i)
        assert.deepEqual(state.hand,g.hands[i])
        assert.equal(state.center.length,2)
        assert(!/[<>]/.test(JSON.stringify({q,state})))
        const all=[...g.deck,...g.piles,...g.trash,...g.hands.flat()]
        for(const c of meta.guide)assert.equal(all.filter(x=>x===c).length,c.badge==='★'?4:5)
      }
      const safe={...g,hands:g.hands.map((h,j)=>j===i?h:{length:h.length}),deck:undefined}
      const ix=i===randomSeat?Math.floor(rand()*q.options.length):bot(safe,q)
      assert(q.options[ix]&&speech(safe,q,ix))
      const {card,hand,lane}=q.options[ix]
      assert(!card||g.hands[i][hand]===card)
      if(card&&g.pressure)assert.equal(lane,g.hot)
      if(!card)draw++
      if(card?.badge==='3')reversals++
      if(g.pressure&&card?.badge==='★')blocks++
      if(!g.pressure&&card?.badge==='2')rallies++
      if(q.options.length>1)two++
      if(i===0)human++
      maximum=Math.max(maximum,...g.hands.map(h=>h.length))
      s=runner.next(ix)
      if(g.handNo!==cur||s.done){
        if(cur===1)first[(i+4-g.first)%4]++
        assert(t-prev>=5)
        prev=t
      }
    }
    assert.equal(g.winners.length,1)
    const w=g.winners[0]
    assert.equal(g.wins[w],2)
    if(w===randomSeat)balances++
    wins[(w+4-g.first)%4]++;hands[g.handNo]++
    turns+=t;longest=Math.max(t,longest)
  }
  const avg=n=>+(n/N).toFixed(2)
  console.log({N,control,wins,first,hands,randomWins:balances,turns:avg(turns),longest,human:avg(human),rallies:avg(rallies),blocks:avg(blocks),reversals:avg(reversals),choices:avg(two),draw:avg(draw),maximum})
}
