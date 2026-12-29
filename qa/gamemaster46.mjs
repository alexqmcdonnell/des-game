import assert from 'node:assert/strict'
import * as M from '../lineup.mjs'
import {countSteps,bonusReason} from '../score-count.mjs'
import {scoreEdges} from '../final.mjs'
const {localScore,getCard}=M.scoringFor(46)
const row=[4,8,23,null,14,20]
assert.equal(localScore(row,1),20) // (3+2) x Ref x Captain
assert.equal(localScore(row,5),3)
assert.equal(localScore(row,4),2) // diagonal
assert.equal(localScore([23,5,23,null,null,null],1),4)
assert.equal(localScore([0,21,23,null,null,null],1),8)
assert.equal(localScore([0,21,23,null,null,null],2),3)
assert.equal(M.scoringFor(45).localScore(row,1),12)
assert.equal(localScore([23,null,null,null,null,null],1),0)
const slots=[23,M.pancakeId(3),14,6,21,20].map(getCard)
const steps=countSteps(slots,46)
assert.equal(steps[1].points,8)
assert.equal(steps[1].intrinsic,4)
assert.equal(steps[3].points,5)
assert.match(bonusReason(steps[1]),/Gamemaster.*Pancake/)
assert.match(scoreEdges(steps,slots,46),/\+2/)
assert.equal(M.buffet([19,9,23,null,null,null],1).mealBonus,4)

for(const version of [46,47]){
function place(id,rules=version,full=false){
 const g=M.create(()=>.3,0,2,undefined,rules)
 g.hands[0]=[id,4];g.hands[1]=[1,11];g.peaceful=false
 g.rows[0].splice(0,6,23,8,3,6,2,full?20:null)
 g.rows[1].splice(0,6,23,8,6,null,null,null)
 const it=M.play(g)
 const first=it.next().value
 const placement=it.next(first.options.findIndex(o=>o.hand===0)).value
 const next=()=>it.next(placement.options.findIndex(o=>o.slot===5)).value
 return {first,placement,next,g,it}
}
const full=place(2,version,true)
assert(full.first.options.some(o=>o.a===0))
assert(full.placement.options.some(o=>o.slot===0))
assert(place(1).next().options.some(o=>o.row[0]!==23))
assert(!place(1,45).next().options.some(o=>o.row[0]!==23))
for(const id of [10,11]){
 const target=place(id).next()
 assert.equal(target.type,'target')
 assert(!target.options.some(o=>o.id===23))
}
const investor=place(12)
const guess=investor.next()
const targets=investor.it.next(guess.options.findIndex(o=>o.n===2)).value
assert.equal(targets.type,'target')
assert(targets.options.some(o=>o.id===23))
}
console.log('PASS adjacency, stacks, doubles, Engineer, replay, swaps, replacement, Remix, protection and Investor')
