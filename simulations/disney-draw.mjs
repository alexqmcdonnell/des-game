// node simulations/disney-draw.mjs 1152 [2,4,6]
// One paired unit = one seed, deal, seat order and set of mixed policies.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
// Instrument an in-memory copy of the v27 engine. This keeps draws inside
// resolve(), before the engine checks deck exhaustion or advances the turn.
// The pre-draw must happen before playOne builds the new hand options.
const url=new URL('../lineup.mjs',import.meta.url)
const source=await readFile(url,'utf8')
const hook='if(c===3&&!extra)yield* playOne(i,true)'
assert.equal(source.split(hook).length,2,'Review Disney implementation before rerunning')
const experiment=source.replace(/from '(\.\/[^']+)'/g,(_,path)=>"from '"+new URL(path,url).href+"'")
 .replace(hook,`if(c===3&&!extra){
   function bonus(){
    const old=deck.length
    draw(i,1)
    g.reward=old-deck.length
   }
   if(g.trial==='before')bonus()
   yield* playOne(i,true)
   if(g.trial==='after'&&g.accepted)bonus()
   g.trial=null
  }`)
const {create,play,bot,score,getCard}=await import('data:text/javascript;base64,'+Buffer.from(experiment).toString('base64'))
const N=Number(process.argv[2]??1152),sizes=(process.argv[3]??'2,4,6').split(',').map(Number)
const styles=['balanced','attack','rush','engine']
assert(Number.isInteger(N)&&N>=2)
const Disney=3
function run(n,k,arm){
 let seed=Math.imul(0x85ebca6b,k+197241)>>>0
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const first=k%n,focal=(first+Math.floor(k/n)%n)%n
 const g=create(rand,first,n),it=play(g),hand=g.hands[focal]
 let tag=-1,own=0,turns=0,firstFull=0,hand3,spots3,draw,offered=false,used=false,played=false
 let signature,choices=0,preFinal,follow
 const spots=()=>g.rows[focal].filter(id=>id!=null).length
 const trace=()=>{
  if(!firstFull&&spots()===6)firstFull=turns
  if(own===3&&hand3==null){hand3=hand.length;spots3=spots()}
 }
 for(let st=it.next();!st.done;){
  const q=st.value,i=q.i
  if(q.type==='play'&&!q.extra){
   trace()
   turns++
   if(i===focal){
    own++
    if(own===1){
     // The engine already pushed the draw. Swap before the first decision.
     tag=hand.length-1
     draw=hand[tag]
     signature=JSON.stringify([seed,draw,g.hands,g.rows,g.deck])
     if(draw!==Disney){
      const pool=g.deck.flatMap((id,j)=>id===Disney?[j]:[])
      if(!pool.length)return null
      // Independent deterministic selection, consuming none of the bot RNG.
      const j=pool[Math.floor((Math.imul(k+2627,0x9e3779b1)>>>0)/4294967296*pool.length)]
      if(arm!=='random'){
       hand[tag]=Disney;g.deck[j]=draw
       // The engine has already materialized the choices before yielding.
       const card=getCard(Disney)
       q.options[tag]={hand:tag,id:Disney,card,label:'Place '+card.name,desc:card.condition}
      }
     }
     // Engine removals are via splice. Follow this exact copy through index
     // changes until it leaves the hand. Theft, gifts or later recovery end tagging.
     Object.defineProperty(hand,'splice',{value:function(start,count,...items){
      if(tag>=start)tag=tag<start+count?-1:tag+items.length-count
      return Array.prototype.splice.call(this,start,count,...items)
     }})
    }
   }
  }
  const {seats,rows,log,trash,round,closing}=g
  const view={rand,seats,rows,log,trash,round,closing,hands:{[i]:g.hands[i]}}
  const style=styles[(Math.floor(k/(n*n))+i)%4]
  if(q.type==='play')for(const option of q.options)if(!option.pass){
   assert.equal(g.hands[i][option.hand],option.id)
   assert.equal(option.card,getCard(option.id))
  }
  if(q.type==='place')assert.equal(g.hands[i][q.hand],q.c)
  let idx=bot(view,q,style)
  if(arm!=='random'&&tag>=0)assert.equal(hand[tag],Disney)
  const tagged=i===focal&&q.type==='place'&&tag>=0&&q.hand===tag&&q.c===Disney&&!q.extra&&!closing
  if(q.type==='finalSwap'&&i===focal)preFinal=hand.length
  if(tagged){played=true;g.trial=arm}
  const stNext=it.next(idx)
  if(tagged&&stNext.value?.type==='play'&&stNext.value.extra){
   const extra=stNext.value
   assert.equal(extra.i,focal)
   offered=true
   choices=extra.options.length-1
   assert.equal(choices,hand.length)
   for(const o of extra.options)if(!o.pass)assert.equal(hand[o.hand],o.id)
   idx=bot(view,extra,style)

   assert(idx>=0)
   used=!extra.options[idx].pass
   g.accepted=used;follow=extra.options[idx].id
   st=it.next(idx)
  }else st=stNext
 }
 trace()
 assert(hand3!=null&&firstFull>0&&preFinal!=null)
 return {signature,draw,played,offered,used,choices,hand3,spots3,firstFull,turns,preFinal,follow,reward:g.reward??0,closing:Number(g.closing),
  finalHand:hand.length,stars:score(g.rows[focal]),
  win:g.winners.includes(focal)?1/g.winners.length:0}
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length
const round=x=>+x.toFixed(3)
function effect(trials,a,b,key){
 const delta=trials.map(t=>(t[a][key]-t[b][key])*(key==='win'?100:1))
 const m=mean(delta),h=1.96*Math.sqrt(mean(delta.map(d=>(d-m)**2))/(delta.length-1))
 return [m,m-h,m+h].map(round)
}
for(const n of sizes){
 const trials=[]
 let excluded=0
 const arms=['normal','random','after','before']
 for(let k=0;trials.length<N;k++){
  const normal=run(n,k,'normal')
  if(!normal){excluded++;continue}
  const random=run(n,k,'random'),after=run(n,k,'after'),before=run(n,k,'before')
  assert([random,after,before].every(r=>r.signature===normal.signature))
  assert.equal(after.played,normal.played)
  assert.equal(before.played,normal.played)
  assert.equal(after.used,normal.used)
  assert.equal(after.follow,normal.follow)
  assert(!after.reward||after.used)
  assert(!before.reward||before.played)
  if(!after.reward)assert.deepEqual(after,normal)
  if(!before.reward)assert.deepEqual(before,normal)
  if(normal.draw===Disney)assert.deepEqual(normal,random)
  trials.push({normal,random,after,before})
 }
 const used=trials.filter(t=>t.normal.used)
 const keys=['win','hand3','spots3','firstFull','turns','preFinal','stars','closing']
 const averages=Object.fromEntries(arms.map(arm=>[arm,
  Object.fromEntries(keys.map(key=>[key,round(mean(trials.map(t=>t[arm][key]))*(key==='win'?100:1))]))]))
 const rates=Object.fromEntries(arms.map(a=>[a,Object.fromEntries(['played','offered','used','reward'].map(k=>[k,trials.filter(t=>t[a][k]).length]))]))
 const differences={}
 for(const [a,b] of [['normal','random'],['after','normal'],['before','normal'],['after','random'],['before','random'],['before','after']]){
  differences[a+'-'+b]=Object.fromEntries(keys.map(k=>[k,effect(trials,a,b,k)]))
 }
 console.log(JSON.stringify({n,N,excluded,natural:trials.filter(t=>t.normal.draw===Disney).length,
  changedFollow:trials.filter(t=>t.normal.follow!==t.before.follow).length,
  rates,averages,differences,afterVsNormalUsed:effect(used,'after','normal','win')}))
}
