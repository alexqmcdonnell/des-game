import test from 'node:test'
import assert from 'node:assert/strict'
import {diningPreview} from './dining-preview.mjs'
import {DINER,lawnId,pancakeId,places} from './lineup-cards.mjs'

test('Dining ignores diagonals and automatically selects every available neighbor up to two',()=>{
 const team=[null,null,null,5,null,8]
 assert.equal(diningPreview(team,1).meal,null)
 team[0]=5
 assert.equal(diningPreview(team,1).title,'Eat 1 card?')
 team[0]=pancakeId(3)
 const one=diningPreview(team,1)
 assert.equal(one.title,'Eat 3 cards?')
 one.toggle(0)
 assert.deepEqual(one.meal.food,[0])
 assert.equal(one.meal.mealBonus,3)
 team[4]=lawnId(4)
 const two=diningPreview(team,1)
 two.toggle(4)
 assert.deepEqual(two.meal.food,[0,4])
 assert.equal(two.meal.mealBonus,4)
 assert.equal(two.meal.discarded,4)
 assert.equal(team[4],lawnId(4))
})

test('each selected pair maps to exactly one legal Dining placement before the team fills',()=>{
 const row=[0,null,5,null,pancakeId(3),18]
 const moves=places(row,DINER).filter(o=>o.slot===1)
 for(const {spare} of moves){
  const preview=diningPreview(row,1)
  const [a,b]=preview.choices.filter(s=>s!==spare)
  assert.equal(preview.meal,null)
  preview.toggle(a)
  assert.equal(preview.meal,null)
  preview.toggle(b)
  assert.equal(preview.title,spare===4?'Eat 2 cards?':'Eat 4 cards?')
  assert.equal(preview.keep,spare)
  assert.deepEqual(preview.meal.food,[a,b])
  assert.equal(preview.meal.row[spare],row[spare])
  preview.toggle(spare)
  assert.equal(preview.keep,a)
  preview.toggle(b)
  assert.equal(preview.meal,null)
 }
})
