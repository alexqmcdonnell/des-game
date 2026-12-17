// Simulation-only edits to immutable Git source. Never writes game files.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
export const revision='45c0aab7e5ff4c913a6e4b2eda9e2ec4bd8497bc'
const read=path=>execFileSync('git',['show',revision+':'+path],{cwd:new URL('../../',import.meta.url),encoding:'utf8'})
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
const cardsURL=url(read('lineup-cards.mjs'))
const link=s=>s.replace(/'\.\/lineup-cards\.mjs[^']*'/,"'"+cardsURL+"'")
const ai=link(read('lineup-ai.mjs'))
const engine=link(read('lineup.mjs'))
const checkpoint=read('checkpoint.mjs')
export const {botView}=await import(url('export '+checkpoint.slice(checkpoint.indexOf('function botView('),checkpoint.indexOf('function plan('))))
function patch(text,marker,replacement){
 assert.equal(text.split(marker).length,2,'Expected exactly one '+marker)
 return text.replace(marker,()=>replacement)
}
export function game(trial){
 let source=engine,policy=ai
 if(trial){
  // Keep all normal options first. Swaps are a separate action that ends
  // the turn, even with only Defenders in hand. The finale is untouched.
  const pass="if(canPass)options.push({pass:true,label:'Pass'})"
  source=patch(source,pass,pass+`
  if(!extra&&!g.closing&&!row.includes(null)){
   for(let a=0;a<5;a++)for(let b=a+1;b<6;b++){
    const moved=clone(row)
    moved[a]=row[b];moved[b]=row[a]
    options.push({move:true,row:moved,a,b,label:'Swap two teammates'})
   }
  }`)
  const selected="const pick=yield* ask(i,'play',title,prompt,options,{extra,skippedDraw})"
  source=patch(source,selected,selected+`
   if(pick.move){
    rows[i]=clone(pick.row)
    log(i,'swapped two teammates.',undefined,0,{move:true,swap:[pick.a,pick.b]})
    return
   }`)
  // Expose the production evaluator as a local callback. First take the exact
  // ordinary action, including the normal random tie break. Do not consume any
  // random numbers for swap choices, so identical histories stay synchronized.
  policy=patch(policy,'const ratings=new Map()\n  return pick(o=>{','const ratings=new Map()\n  const ordinaryRate=o=>{')
  policy=patch(policy,'return ratings.get(o.id)-(repeat?duelRepeatCost:0)\n  })',`return ratings.get(o.id)-(repeat?duelRepeatCost:0)
  }
  const cut=options.findIndex(o=>o.move)
  if(cut===-1)return pick(ordinaryRate)
  const actions=options.slice(0,cut)
  const index=cut===1?0:maxIndex(actions,ordinaryRate,g.rand)
  const fallback=actions[index]
  q.fallback=fallback
  if(g.preference==='off'||(g.preference==='passOnly'&&!fallback.pass))return index
  const margin=({balanced:.05,cautious:1.05,eager:-.70,passOnly:0})[g.preference]
  let best=ordinaryRate(fallback)+margin,selected=index
  // Eager swaps may narrowly beat a higher-rated play, but never count a
  // rearrangement as progress if it preserves or lowers the current score.
  const current=score(r)
  for(let k=cut;k<options.length;k++){
   const row=options[k].row
   const points=score(row)
   if(points<=current)continue
   const value=points+ahead*nextGain(row,hand)+(remaining?cover(row):0)
   if(value>best){best=value;selected=k}
  }
  return selected`)
 }
 return import(url(source.replace(/'\.\/lineup-ai\.mjs[^']*'/,"'"+url(policy)+"'")))
}
