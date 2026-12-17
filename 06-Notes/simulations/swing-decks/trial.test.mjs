import test from 'node:test'
import assert from 'node:assert/strict'
import {boundary,hit,recipe,trial} from './trial.mjs'

test('count changes preserve the physical inventory and protected roles',()=>{
 const base=recipe([]),other=recipe([[2,10],[8,10]])
 assert.equal(other.counts.reduce((x,y)=>x+y),72)
 assert.equal(other.counts[10],7)
 assert.equal(other.slots.length,2)
 assert.deepEqual(base,recipe([]))
 for(const pair of [[12,1],[5,12],[1,8],[5,13],[13,5]])assert.throws(()=>recipe([pair]))
})

test('a tied boundary breaks continuity, a three-star comeback qualifies',()=>{
 const m={comparisons:0,switches:0,clear:0}
 boundary(m,null,[5,1])
 boundary(m,[5,1],[6,6])
 boundary(m,[6,6],[6,9])
 assert.equal(m.comparisons,2)
 assert.equal(m.clear,0)
 assert.equal(m.switches,0)
 boundary(m,[6,9],[12,10])
 assert.equal(m.switches,1)
 assert.equal(m.clear,1)
 assert.equal(m.reversal,1)
 assert(!m.firstSwitch)
})

test('strict unseating at attack resolution, including a tie among new leaders',()=>{
 const m={hits:0,ousts:0,heavyHits:0,via10:0,hardHits:0}
 const row=(id=null)=>[id,null,null,null,null,null]
 const event={i:1,target:0}
 const hitLeader=(before,victim,c=10,late=true)=>hit(m,{before,c,victim:0,late},event,[row(victim),row(9),row(9)])
 hitLeader([6,3,3],9) // Leader drops to a tie.
 hitLeader([3,3,3],null) // No sole leader to start.
 hitLeader([5,3,3],null,10,false) // Too early.
 hitLeader([5,3,3],null,12) // Audit has no Sword.
 assert.equal(m.audit,1)
 assert.equal(m.ousts,0)
 hitLeader([5,3,3],null)
 assert.equal(m.ousts,1)
 assert.equal(m.via10,1)
 assert.equal(m.heavyHits,1)
 assert(!m.takeLead)
})

test('matched deals reproduce independently of run order or changed deck',()=>{
 const a=recipe([]),b=recipe([[2,10]])
 const first=trial(a,4,5,'test','balanced')
 trial(b,4,5,'test','balanced')
 assert.deepEqual(trial(a,4,5,'test','balanced'),first)
 assert.equal(trial(a,4,5,'test','balanced','policy').changed,0)
})
