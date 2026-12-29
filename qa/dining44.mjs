import assert from 'node:assert/strict'
import {create, play, buffet, lawnId, localScore, pancakeId, places, moved, cards} from '../lineup.mjs'
import {diningPreview} from '../dining-preview.mjs'

assert.doesNotMatch(cards[9].condition,/No Lawn Care/)
for(let depth=0;depth<=4;depth++){
 const g=create(()=>.4,0,2)
 const tucked=[8,3,13,20].slice(0,depth)
 g.rows[0][0]=lawnId(depth)
 g.tucked[0][0]=tucked.slice()
 g.hands[0]=[9]
 const it=play(g)
 const first=it.next().value
 const placement=it.next(first.options.findIndex(o=>o.hand===0)).value
 const preview=diningPreview(g.rows[0],1)
 assert.equal(preview.meal.mealBonus,1)
 assert.equal(preview.meal.discarded,depth)
 it.next(placement.options.findIndex(o=>o.slot===1))
 assert.deepEqual(g.tucked[0][0],[])
 assert.deepEqual(g.tucked[0][1],[19])
 assert.deepEqual(g.trash,tucked)
 assert.equal(localScore(g.rows[0],1),3)
 assert.equal(moved(g.rows[0][1]),9)
}
const team=[lawnId(3),null,pancakeId(2),null,8,null]
assert.equal(places(team,9).filter(o=>o.slot===1).length,3)
const choice=diningPreview(team,1)
assert.equal(choice.manual,true)
choice.toggle(0);choice.toggle(2)
assert.equal(choice.meal.mealBonus,5)
assert.equal(choice.meal.discarded,3)
assert.equal(choice.keep,4)
assert.equal(buffet([19,9,23,null,null,null],1,undefined,44).mealBonus,1)
assert.equal(buffet([19,9,23,8,2,3],1),null)
console.log('PASS actual play, discard contents at all lawn depths, three choices, Chef, Gamemaster, full team')
