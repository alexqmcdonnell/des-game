// Node 24. See dining.md. Keep the three historical menus frozen at Rules 13.
// Freeze the Jockey experiment at rules 15. Rules 16 use the current checkout.
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const [menu='current',batch='deals',limit,format]=process.argv.slice(2)
const rail = {slope:[3,2,1],rail2:[3,1,1],rail3:[4,1,1]}[menu]
const live=menu==='rules16'
const previous=menu==='rules15'||!!rail
const modern=menu==='rules14'||previous||live
const dashboard=modern||format==='dashboard'
assert(modern||['current','three','two'].includes(menu))
assert(['deals','late','first'].includes(batch))
const count=Number(limit??({deals:2400,late:1000,first:850})[batch])
assert(Number.isSafeInteger(count)&&count>0)
const read=name=>live?readFileSync(new URL('../'+name+'.mjs',import.meta.url),'utf8'):
 execFileSync('git',['show',(previous?'587b7ec:':modern?'c87eb14:':'a6a242e:')+name+'.mjs'],{encoding:'utf8'})
const url=text=>'data:text/javascript;base64,'+Buffer.from(text).toString('base64')
let cards=read('lineup-cards')
if(rail){
 // Patch only the in-memory simulation catalogue. Recompute the valuation
 // seen by the bots, including Hiker, before each move, not just at scoring.
 const base=menu==='slope'?3:1
 cards=cards.replace("['Jockey',0,","['Jockey',"+base+",")
   .replace('(a===6?1:0)+','')
   .replace(' function plus(row,s){',' const rail=(id,s)=>id===6?['+rail.map(x=>x-base)+'][s%3]:0\n function plus(row,s){')
   .replace('ownBonus(row[s]))','ownBonus(row[s])+rail(row[s],s))')
   .replace('let n=ownBonus(id),','let n=ownBonus(id)+rail(id,s),')
}else if(menu==='three'){
 cards=cards.replace("['Diner',0,","['Diner',3,").replace('?2*consumed(id)','?consumed(id)')
}else if(menu==='two'){
 // Each stack occupies one spot. Choose the pair with the best resulting
 // team score, breaking ties in favor of more physical cards eaten.
 cards=cards.replace(' const meal=food.reduce',` if(food.length<=2)return portion(row,eat,food)
 const pairs=food.map(skip=>portion(row,eat,food.filter(s=>s!==skip)))
 return pairs.sort((a,b)=>score(b.row)-score(a.row)||b.meal-a.meal)[0]
}
function portion(row,eat,food){
 const meal=food.reduce`)
}
const catalogue=url(cards)
const link=text=>text.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+catalogue+"'")
const ai=url(link(read('lineup-ai')))
const M=await import(url(link(read('lineup')).replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+ai+"'")))
const history=url(link(read('match-history')))
const {botView}=await import(url(read('checkpoint').replace(/'\.\/match-history\.mjs[^']*'/,"'"+history+"'")))
assert.equal(M.RULES,live?16:previous?15:modern?14:13)
const probe=M.buffet([13,9,13,null,13,null],1,4)
assert.equal(probe.food.length,menu==='two'||modern?2:3)
assert.equal(M.score([9,null,null,null,null,null]),menu==='three'?3:modern?2:0)
assert.equal(M.score(probe.row),6)

if(rail){
 const row=[6,6,6,6,6,6]
 assert.deepEqual(row.map((_,s)=>M.localScore(row,s)),[...rail,...rail])
 assert.deepEqual(row.map((_,s)=>M.getCard(6).stars+M.plus(row,s)),[...rail,...rail])
 assert.equal(M.localScore([6,4,null,14,null,null],0),2*rail[0])
 assert.equal(M.localScore([6,15,null,null,null,null],1),menu==='slope'?1:3)
}

function rng(seed){
 return ()=>{
  seed=(seed+0x6d2b79f5)>>>0
  let x=Math.imul(seed^(seed>>>15),seed|1)
  x^=x+Math.imul(x^(x>>>7),x|61)
  return ((x^(x>>>14))>>>0)/4294967296
 }
}
function start(n,k){
 const seed=Math.imul(k+1,0x95d741eb)^Math.imul(n,0x4a39b70d)
 const r=rng(seed),g=M.create(r,Math.floor(r()*n),n)
 const off=Math.floor(r()*4)
 const styles=g.seats.map(i=>['balanced','rush','engine','attack'][(i+off)%4])
 const rolls=rng(seed^0x384932)
 function choose(q,options=q.options,rand=rolls){
  const view=botView(g,q.i)
  view.rand=rand
  const o=options[M.bot(view,{...q,options},styles[q.i],2)]
  const idx=q.options.indexOf(o)
  assert(idx>=0)
  return idx
 }
 return {g,it:M.play(g,M.names.slice()),choose}
}
const win=(g,i)=>g.winners.includes(i)?1/g.winners.length:0
function deal(n,k){
 const {g,it,choose}=start(n,k)
 const opening=g.hands.map(h=>[...new Set(h)]),meals=[]
 const played=g.seats.map(()=>[]),investor=[]
 let before
 for(let x=it.next();!x.done;){
  const q=x.value,index=choose(q)
  if(dashboard&&q.type==='finalSwap'&&!before)before=g.rows.map(row=>row.slice())
  if(dashboard&&q.type==='place'&&!g.closing){
   played[q.i].push(q.c)
   if(q.c===12)investor.push([0,0])
  }
  if(dashboard&&q.type==='guess'){
   const counts=investor.at(-1)
   counts[0]++
   if(q.options[index].n===g.hands[q.target].length)counts[1]++
  }
  if(q.type==='place'&&q.c===9&&!g.closing){
   const row=g.rows[q.i],{slot,spare}=q.options[index]
   const placed=M.put(row,slot,9),m=M.buffet(placed,slot,spare)
   meals.push({seat:q.i,round:g.round,food:m?.food.length??0,cards:m?.meal??0,net:M.score(m?.row??placed)-M.score(row)})
  }
  x=it.next(index)
 }
 const result={n,k,turns:g.turnNumber,opening,wins:g.seats.map(i=>win(g,i)),meals}
 if(!dashboard)return result
 const diningScores=g.rows.flatMap(row=>row.flatMap((id,s)=>M.baseId(id)===9?[M.localScore(row,s)]:[]))
 return {...result,first:g.first,rows:g.rows,before,played,investor,diningScores,
  ...(rail?{scores:g.rows.map(M.score),slots:g.rows.map(row=>row.map((_,s)=>M.localScore(row,s)))}:{})}
}

// Replay accepted indices to reach the identical state. The alternative is
// a different play or pass now. Either branch can use Dining again later.
function pair(n,k){
 const main=start(n,k),{g,it,choose}=main,prefix=[]
 for(let x=it.next();!x.done;){
  const q=x.value,{i,options}=q,j=choose(q),cur=options[j]
  if(q.type==='play'&&!q.extra&&!g.closing&&cur.mow==null&&g.hands[i].includes(9)&&g.hands[i].some(id=>id!==9)){
   const row=g.rows[i]
   const meals=batch==='late'?[]:M.places(row,9).map(({slot,spare})=>{
     const meal=M.buffet(M.put(row,slot,9),slot,spare)
     return meal&&{...meal,spare}
    })
    .filter(m=>m?.food.length>=2).sort((a,b)=>M.score(b.row)-M.score(a.row)||b.meal-a.meal)
   const late=cur.id===9&&g.rows.every(r=>r.filter(id=>id==null).length<=1)
   if(batch==='late'?late:meals.length>0){
    const seed=Math.imul(k+3,0x841b0379)^Math.imul(n,0x41c64e6d)
    const alt=cur.id!==9?j:choose(q,options.filter(o=>o.id!==9&&o.mow==null),rng(seed))
    const dining=options.findIndex(o=>o.id===9&&o.mow==null)
    const second=start(n,k)
    second.it.next()
    for(const move of prefix)second.it.next(move)
    for(const key of ['rows','hands','deck'])assert.deepEqual(second.g[key],g[key])
    function finish({g,it,choose},index,force){
     const calls={}
     let first=true
     for(let next=it.next(index);!next.done;){
      const u=next.value,key=u.type+u.i
      calls[key]=(calls[key]||0)+1
      const r=seed^Math.imul(g.turnNumber,0x9e3779b1)^Math.imul(u.i+1,0xf6a88c99)^Math.imul(calls[key],0x2b77b141)^Math.imul(u.type.charCodeAt(1),0x3a29061f)
      const l=first&&force&&batch==='first'?
       u.options.findIndex(o=>o.slot===meals[0].eat&&o.spare===meals[0].spare):choose(u,u.options,rng(r))
      assert(l>=0)
      first=false
      next=it.next(l)
     }
     return {turns:g.turnNumber,win:win(g,i),score:M.score(g.rows[i])}
    }
    return {n,k,turn:g.turnNumber,eat:finish(main,dining,true),other:finish(second,alt,false)}
   }
  }
  prefix.push(j)
  x=it.next(j)
 }
}
for(let k=0;k<count;k++)for(let n=2;n<=6;n++){
 const result=batch==='deals'?deal(n,k):pair(n,k+(batch==='late'?18000:9000))
 if(result)console.log(JSON.stringify(result))
}
