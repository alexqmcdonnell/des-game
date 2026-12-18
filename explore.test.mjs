import test from 'node:test'
import assert from 'node:assert/strict'
import {exploreMove} from './explore.mjs'
import {cards,LAWN,YOGA,pancakeId,lawnId,score,stillId} from './lineup-cards.mjs'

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
