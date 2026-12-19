import test from 'node:test'
import assert from 'node:assert/strict'
import {exploreMove} from './explore.mjs'
import {cards,DINER,consumed,LAWN,YOGA,pancakeId,lawnId,score,stillId} from './lineup-cards.mjs'

test('Explore combines whole Chef stacks, caps at deck count and scores Captain last',()=>{
 const start=[pancakeId(3),pancakeId(3),null,14,null,null]
 const combined=exploreMove(start,'swap',0,1)
 assert.deepEqual(combined,[pancakeId(6),null,null,14,null,null])
 const full=exploreMove(combined,'draw',0,13)
 assert.equal(score(full),30)
 assert.equal(exploreMove(full,'draw',2,13),full)
 assert.equal(exploreMove(full,'more',0),full)
 assert.deepEqual(exploreMove(full,'less',0),combined)
 assert.equal(score(exploreMove(full,'remove',0)),2)
 assert.equal(start[1],pancakeId(3))
})

test('Explore discards tucks from a moved Lawn Care and preserves other tucks',()=>{
 const start=[LAWN,lawnId(2),null,14,null,null]
 const tucked=exploreMove(start,'tuck',0,13)
 assert.equal(score(tucked),9)
 assert.deepEqual(exploreMove(tucked,'swap',2,0),[null,lawnId(2),LAWN,14,null,null])
 assert.deepEqual(exploreMove(tucked,'swap',1,0),[LAWN,LAWN,null,14,null,null])
 assert.deepEqual(exploreMove(tucked,'less',0),start)
})

test('Explore applies a single Yoga hold to current and newly added Yogas',()=>{
 const start=[YOGA,null,null,14,YOGA,null]
 const held=exploreMove(start,'hold',0)
 assert.equal(score(held),14)
 const added=exploreMove(held,'draw',2,YOGA)
 assert.equal(added[2],stillId)
 assert.equal(score(added),18)
 assert.equal(score(exploreMove(added,'hold',4)),6)
})

test('Explore reserves enough physical cards to fill all six spots',()=>{
 const max=cards.reduce((sum,c)=>sum+c.count,0)-6
 const row=[lawnId(max),null,null,null,null,null]
 assert.equal(exploreMove(row,'more',0),row)
 assert.equal(exploreMove(row,'tuck',0,0),row)
 assert.equal(exploreMove(row,'draw',1,0)[1],0)
})

test('Gluten-Free Menu immediately consumes every Chef and Lawn Care without its tucks, then moves intact',()=>{
 const start=[pancakeId(3),null,lawnId(4),null,0,null]
 const meal=exploreMove(start,'draw',1,DINER)
 assert.deepEqual(meal.map(consumed),[0,5,0,0,0,0])
 assert.equal(score(meal),10)
 const moved=exploreMove(meal,'swap',1,4)
 assert.equal(score(moved),10)
 const full=exploreMove(moved,'draw',1,13)
 assert.equal(score(full),12)
 assert.equal(consumed(full[4]),5)
})

test('Explore cannot save Gluten-Free Menu for a later neighbor or trigger it on a move',()=>{
 const start=exploreMove([null,null,null,null,null,null],'draw',0,DINER)
 const neighbor=exploreMove(start,'draw',1,8)
 const moved=exploreMove(neighbor,'swap',2,0)
 assert.deepEqual(moved,[null,8,DINER,null,null,null])
 assert.equal(score(moved),3)
 const replaced=exploreMove(moved,'draw',1,DINER)
 assert.equal(consumed(replaced[1]),1)
 assert.equal(score(replaced),2)
})

test('Explore counts nested meals and reserves the copies under Dining',()=>{
 const first=exploreMove([pancakeId(6),null,null,null,null,null],'draw',1,DINER)
 const second=exploreMove(first,'draw',2,DINER)
 assert.equal(consumed(second[2]),7)
 const tucks=[[],[],[DINER,...Array(6).fill(13)],[],[],[]]
 const last=exploreMove(second,'draw',0,13,tucks)
 assert.equal(exploreMove(last,'more',0,null,tucks),last)
 assert.equal(exploreMove(last,'draw',3,13,tucks),last)
 const max=cards.reduce((sum,c)=>sum+c.count,0)-6
 const limited=[null,13,null,null,null,lawnId(max)]
 assert.equal(exploreMove(limited,'draw',0,DINER),limited)
})
