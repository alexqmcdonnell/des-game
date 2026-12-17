// Targeted fixtures deliberately supply specific boards rather than a full deal.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {game,botView} from './model.mjs'
const M=await game(true),stack=M.pancakeId(3)
const full=[14,7,8,5,1,stack]
const partial=[9,13,2,6,10,null]
function setup({row=full,other=partial,hand=[5,5],closing=false}={}){
 const g=M.create(()=>.5,0,2)
 g.closing=closing
 g.hands[0]=hand.slice()
 g.rows=[M.clone(row),M.clone(other)]
 const it=M.play(g)
 return {g,it,q:it.next().value}
}
test('a full team still offers ordinary replacement and pass plus exactly 15 pairs',()=>{
 const {q}=setup({hand:[4,9]})
 assert.deepEqual(q.options.slice(0,3).map(o=>o.id??'pass'),[4,9,'pass'])
 const moves=q.options.filter(x=>x.move)
 assert.equal(moves.length,15)
 assert.equal(new Set(moves.map(o=>o.a+','+o.b)).size,15)
})
test('a third Chef travels with the stack, protection moves and no powers fire',()=>{
 const {q,g,it}=setup()
 const before=g.hands[0].slice()
 assert(M.isProtected(g.rows[0],0))
 const i=q.options.findIndex(o=>o.a===3&&o.b===5)
 const next=it.next(i).value
 assert.equal(next.i,1)
 assert.equal(next.type,'play')
 assert.deepEqual([...g.rows[0]],[14,7,8,stack,1,5])
 assert(!M.isProtected(g.rows[0],0))
 assert(M.isProtected(g.rows[0],2))
 assert.deepEqual(g.hands[0],before)
 assert.deepEqual(g.trash,[])
 assert.equal(g.log.filter(e=>e.i===0).length,1)
 assert.equal(g.log.find(e=>e.move).delta,0)
})
test('a swap cannot replay DJ or the Contractor',()=>{
 const {q,g,it}=setup({hand:[3,8]})
 const {value}=it.next(q.options.findIndex(o=>o.a===1&&o.b===4))
 assert.equal(value.i,1)
 assert.equal(value.type,'play')
 assert.deepEqual(g.hands[0],[3,8])
})
test('a guards-only hand can optimize without discarding a Defender',()=>{
 const {q,g}=setup()
 const view=botView(g,0)
 view.preference='balanced'
 const pick=q.options[M.bot(view,q)]
 assert(pick.move&&q.fallback.pass)
 assert(M.score(pick.row)>M.score(g.rows[0]))
})
test('a partial team or scoring-only close cannot swap',()=>{
 for(const closing of [true,false]){
  const {q}=setup({row:partial,closing})
  assert(!q.options.some(o=>o.move))
 }
})
test('FastPass cannot swap even after placing Disney fills the team',()=>{
 const {q,it}=setup({row:partial,hand:[3,9,9]})
 const place=it.next(q.options.findIndex(o=>o.id===3)).value
 const extra=it.next(place.options.findIndex(o=>o.slot===5)).value
 assert(extra.extra&&extra.type==='play')
 assert(!extra.options.some(o=>o.move))
})
test('the separately scored finale still offers its original adjustments',()=>{
 const {q,it}=setup({row:partial,other:full,hand:[6,9]})
 const place=it.next(q.options.findIndex(o=>o.id===6)).value
 const final=it.next(place.options.findIndex(o=>o.slot===5)).value
 assert.equal(final.type,'finalSwap')
 assert.equal(final.options.filter(o=>o.a!=null).length,15)
 assert(final.options.some(o=>o.pass))
 assert(final.options.some(o=>o.hand!=null))
 assert(!final.options.some(o=>o.move))
})
