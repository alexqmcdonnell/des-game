import assert from 'node:assert/strict'
import {buffet,pancakeId,lawnId,getCard,localScore,moved,places,scoringFor} from '../lineup.mjs'
import {diningPreview} from '../dining-preview.mjs'
const meal=row=>buffet(row,1,null,43)
for(const exclude of [19,lawnId(2),23]){
 const row=[pancakeId(3),9,exclude,null,8,null]
 const res=meal(row)
 assert.deepEqual(res.food,[0,4])
 assert.equal(res.meal,4)
 assert.equal(res.mealBonus,9)
 assert.equal(localScore(res.row,1),11)
 assert.equal(getCard(res.row[1]).meal,4)
 assert.equal(moved(res.row[1],43),9)
 assert.equal(res.row[2],exclude)
 row[1]=null
 assert.equal(places(row,9,false,43).filter(x=>x.slot===1).length,1)
 assert.equal(diningPreview(row,1,43).meal.mealBonus,9)
}
assert.equal(meal([8,9,1,3,5,1]),null)
assert.equal(meal([19,9,23,null,null,null]),null)
const zero=meal([5,9,19,null,null,null])
assert.equal(getCard(zero.row[1]).mealBonus,0)
assert.equal(localScore(zero.row,1),2)
assert.equal(scoringFor(42).localScore([0,22,8,3,6,0],1),6)
assert.equal(localScore([0,22,8,3,6,0],1),3)
assert.equal(localScore([0,21,8,3,6,0],1),6)
console.log('PASS Dining exclusions, meal, movement, full team, preview and legacy scores')
