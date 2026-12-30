import test from 'node:test'
import assert from 'node:assert/strict'
import {exploreMove} from './explore.mjs'
import {cards,DINER,consumed,LAWN,YOGA,pancakeId,lawnId,score,stillId} from './lineup-cards.mjs'

test('Explore recomputes Inside Rail across both rows and stacks Ref with Captain',()=>{
 const team=[null,4,6,14,null,null]
 assert.equal(score(team),5)
 const left=exploreMove(team,'swap',0,2)
 assert.equal(score(left),15)
 const bottom=exploreMove(left,'swap',3,0)
 assert.equal(score(bottom),9)
 const elsewhere=exploreMove(bottom,'swap',4,3)
 assert.equal(score(elsewhere),5)
})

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

test('Explore caps each Lawn Care at +4 for both drags and the + shortcut',()=>{
 const row=[lawnId(3),LAWN,null,14,null,null]
 const full=exploreMove(row,'tuck',0,12)
 assert.deepEqual(exploreMove(row,'more',0),full)
 assert.equal(score(full),13)
 assert.equal(exploreMove(full,'tuck',0,8),full)
 assert.equal(exploreMove(full,'more',0),full)
 assert.equal(exploreMove(full,'tuck',1,8)[1],lawnId(1))
 assert.deepEqual(exploreMove(full,'less',0),row)
 assert.equal(exploreMove(full,'swap',0,2)[2],LAWN)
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

test('Dining eats the two chosen spots, counting the Chef stack but shedding Lawn Care tucks',()=>{
 const start=[pancakeId(3),null,lawnId(4),null,0,null]
 assert.equal(exploreMove(start,'draw',1,DINER),start)
 assert.equal(exploreMove(start,'draw',1,DINER,[],3),start)
 const meal=exploreMove(start,'draw',1,DINER,[],4)
 assert.deepEqual(meal.map(consumed),[0,4,0,0,0,0])
 assert.equal(score(meal),10)
 const keepChef=exploreMove(start,'draw',1,DINER,[],0)
 assert.equal(keepChef[0],pancakeId(3))
 assert.equal(consumed(keepChef[1]),2)
 const keepLawn=exploreMove(start,'draw',1,DINER,[],2)
 assert.equal(keepLawn[2],lawnId(4))
 assert.equal(consumed(keepLawn[1]),4)
 assert.equal(score(keepLawn),14)
 assert.deepEqual(exploreMove(keepLawn,'swap',1,2),[null,LAWN,DINER,null,null,null])
})

test('Dining stays worth two base stars and sheds its meal on a move without eating again',()=>{
 const start=exploreMove([null,null,null,null,null,null],'draw',0,DINER)
 assert.equal(score(start),2)
 const neighbor=exploreMove(start,'draw',1,8)
 const moved=exploreMove(neighbor,'swap',2,0)
 assert.deepEqual(moved,[null,8,DINER,null,null,null])
 assert.equal(score(moved),5)
 const replaced=exploreMove(moved,'draw',1,DINER)
 assert.equal(consumed(replaced[1]),1)
 assert.equal(score(replaced),4)
 const doubled=exploreMove(replaced,'draw',4,14)
 assert.equal(score(doubled),10)
 const shifted=exploreMove(doubled,'swap',1,0)
 assert.equal(score(shifted),4)
 assert.equal(shifted[0],DINER)
})

test('Dining counts only a previous host and reserves the physical copies still tucked',()=>{
 const first=exploreMove([pancakeId(6),null,null,null,null,null],'draw',1,DINER)
 const tucks=[[],Array(6).fill(13),[],[],[],[]]
 const last=exploreMove(first,'draw',0,13,tucks)
 assert.equal(exploreMove(last,'more',0,null,tucks),last)
 assert.equal(exploreMove(last,'draw',3,13,tucks),last)
 const second=exploreMove(first,'draw',2,DINER,tucks)
 assert.equal(consumed(second[2]),1)
 assert.equal(score(second),4)
 const max=cards.reduce((sum,c)=>sum+c.count,0)-6
 const limited=[null,13,null,null,null,lawnId(max)]
 assert.equal(exploreMove(limited,'draw',0,DINER),limited)
})

test('Explore skips Dining’s meal on a last spot or full-team replacement',()=>{
 for(const prior of [null,0]){
  const row=[pancakeId(3),prior,5,8,4,6]
  assert.deepEqual(exploreMove(row,'draw',1,DINER),[pancakeId(3),DINER,5,8,4,6])
 }
})
