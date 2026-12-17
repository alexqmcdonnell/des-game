// node simulations/contact-rules.mjs random 576 2,4,6
// Pass v28 as the fourth argument to use the published v28 deck instead.
// Load the v27 engine in memory. Keep the deal, seeds, player policies and
// event accounting in interaction.mjs as controls, with no browser changes.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const [variant='plain',games='576',sizes='2,4,6']=process.argv.slice(2)
assert(['plain','random','give','redraw','dj'].includes(variant))
const root=new URL('../',import.meta.url)
const latest=process.argv[5]==='v28'
const commit=latest?'a3147ae514a333563a3878880abfe2e6a49b8a5f':'b1bcc492d62858abd52e53071855a0c9f647f075'
const read=f=>execFileSync('git',['show',commit+':'+f],{cwd:root,encoding:'utf8'})
const moduleURL=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
function patch(source,from,to){
 assert(source.includes(from),'Missing patch point: '+from)
 return source.replace(from,()=>to)
}
let game=read('lineup.mjs'),ai=read('lineup-ai.mjs')
let sim=read('simulations/interaction.mjs')
// Start at the current single-deck rules. Do not enable historical starter deals.
sim=patch(sim,"const [variant='plain',games='1152',sizes='2,4,6']=process.argv.slice(2)",
 "const variant='plain',games="+Number(games)+",sizes="+JSON.stringify(sizes))
sim=patch(sim,'const out={variant,n,N}',"const out={variant:'"+variant+"',n,N}")
if(latest){
 sim=patch(sim,'plain:[4,4,4,5,4,7,5,4,5,4,4,3,2,9,4,4]', 'plain:[3,3,3,5,4,7,5,5,6,4,5,4,2,8,4,4]')
 sim=patch(sim,'h<=9','h<=8')
}
if(['random','give'].includes(variant)){
 // On a miss the named player can still block. An empty hand gives nothing.
 const fallback=variant==='random'?'Math.floor(g.rand()*hands[j].length)':"(yield* ask(j,'trim','Choose a gift','Give one card.',hands[j].map((id,k)=>({...choice(id),k})))).k"
 game=patch(game,'const k=hands[j].indexOf(id)',`let k=hands[j].indexOf(id)
  if(k<0&&hands[j].length){
   k=${fallback}
   const [gift]=hands[j].splice(k,1)
   hands[i].push(gift)
   log(j,'gave up a card.',undefined,-1)
   log(i,'received a card on a miss.',undefined,1,{fallback:true})
   return
  }`)
 // In a block decision the owner knows their own hand but not a future random draw.
 // Evaluate the remaining hand after an average loss or after giving a chosen card.
 ai=patch(ai,"if(dinner&&!hand.includes(q.request))return options.findIndex(o=>o.block==='pass')",
  "const missed=dinner&&!hand.includes(q.request)")
 ai=patch(ai,'const rest=hand.slice()\n   if(!pass)',`const rest=hand.slice()
   if(pass&&missed){
    const gains=hand.map((_,idx)=>nextGain(after,hand.filter((_,k)=>k!==idx)))
    return stars+(${variant==='random'?'gains.reduce((sum,v)=>sum+v,0)/gains.length':'Math.max(...gains)'})-1
   }
   if(!pass)`)
 sim=patch(sim,"'gift','target'","'gift','target','trim'")
 sim=patch(sim,"finish('hand')","if(events.some(e=>e.fallback))raw.fallback=(raw.fallback??0)+1;finish('hand')")
}
if(variant==='redraw'){
 // Once per eligible player, set the old hand aside. Return those cards
 // face down under the deck only after everyone has drawn replacements.
 sim=patch(sim,'const actors=g.seats.map',`const returned=[]
  for(const offset of g.seats){
   const h=g.hands[(g.first+offset)%n]
   if(h.some(id=>id>=7&&id<=12))continue
   returned.push(...h)
   h.length=0
   for(let j=0;j<3;j++)h.push(g.deck.pop())
  }
  g.deck.unshift(...returned)
  raw.redraw=(raw.redraw??0)+returned.length/3
  assert.equal(g.deck.length,72-3*n)
  const actors=g.seats.map`)
}
if(variant==='dj'){
 // Mix your own team OR trade the positions of two distinct rival teammates.
 // A Defender can block, protecting both affected positions.
 game=patch(game,"const remix=yield* ask(i,'remix','Remix','Swap any two spots, then finish Remix.',arrangements(placed),{c})",`const options=arrangements(placed)
   for(const j of seats)if(j!==i){
    const team=rows[j]
    for(let a=0;a<5;a++)for(let b=a+1;b<6;b++){
     if(team[a]==null||team[b]==null||team[a]===team[b])continue
     ${latest?'if(isProtected(team,a)||isProtected(team,b))continue':''}
     const row=clone(team)
     ;[row[a],row[b]]=[row[b],row[a]]
     options.push({target:j,a,b,row})
    }
   }
   const remix=yield* ask(i,'remix','Remix','Own or rival',options,{c})
   if(remix.target!=null){
    const {target:j,a,b,row}=remix
    if(yield* block(i,j,c,a,{verb:'swap',request:b}))return
    rows[j]=row
    log(i,'swapped two rival cards.',undefined,0,{remixed:j})
    return
   }`)
 game=patch(game,'blockSpots(rows[j],slot).map','blockSpots(rows[j],slot).filter(k=>c!==1||k!==request).map')
 ai=patch(ai,'const after=!pass?put(r,o.slot,5):targeted?',`const after=!pass?put(r,o.slot,5):q.c===1?put(put(r,q.slot,r[q.request]),q.request,r[q.slot]):targeted?`)
 if(latest)ai=patch(ai,"score(o.row)+(remaining?cover(o.row):0)+(o.pass?.05:0)","score(o.row)+(o.pass?.05:0)")
 ai=patch(ai,"if(q.type==='remix')return pick(o=>score(o.row)+(o.pass?.05:0))",`if(q.type==='remix')return pick(o=>{
  if(o.target==null)return score(o.row)+${latest?'(remaining?cover(o.row):0)+':''}(o.pass?.05:0)
  const rival=total(o.target)
  return total(i)+pressure*(rival-score(o.row))-.42*(lead-rival)
 })`)
 sim=patch(sim,"if(type==='rival'||","if(type==='remix'&&o.target!=null)attempt(1,i,o.target)\n   if(type==='rival'||")
 sim=patch(sim,"}else if(move){","}else if(events.some(e=>e.remixed===b)){finish('disruptions')}else if(move){")
 sim=patch(sim,"raw={turns:0","raw={disruptions:0,turns:0")
 sim=patch(sim,"const successes=raw.board","const successes=raw.disruptions+raw.board")
 // A rearrangement counts as contact, but not a card loss.
 sim=patch(sim,"actors[kind==='reverse'?i:j].loss=true","if(kind!=='disruptions')actors[kind==='reverse'?i:j].loss=true")
}
// Both modules must resolve the same frozen card definitions, including their counts.
const cardsURL=moduleURL(read('lineup-cards.mjs'))
const withCards=s=>patch(s,latest?"from './lineup-cards.mjs?v=28'":"from './lineup-cards.mjs?v=26'" ,"from '"+cardsURL+"'")
const aiURL=moduleURL(withCards(ai))
game=patch(withCards(game),latest?"from './lineup-ai.mjs?v=28'":"from './lineup-ai.mjs?v=27'","from '"+aiURL+"'")
sim=patch(sim,"from '../lineup.mjs'","from '"+moduleURL(game)+"'")
await import(moduleURL(sim))
