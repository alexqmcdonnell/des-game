import assert from 'node:assert/strict'
import * as M from '../lineup.mjs'
import {countSteps} from '../score-count.mjs'
assert.match(M.scoringFor(47).getCard(23).condition,/Cannot choose/)
assert.equal(M.getCard(23).stars,3)
assert.doesNotMatch(M.getCard(23).condition,/adjacent/)
assert.match(M.scoringFor(46).getCard(23).condition,/adjacent/)
const row=[4,8,23,null,14,20]
assert.equal(M.localScore(row,1),12)
assert.equal(countSteps(row.map(id=>id===null?null:M.getCard(id)),47)[1].points,12)
assert.equal(M.localScore([0,21,23,null,null,null],1),6)
assert.equal(M.localScore([14,null,null,23,null,null],3),6)
const g=M.create(()=>.3,0,2)
g.hands[0]=[6]
g.hands[1]=[23]
g.rows[0].splice(0,6,0,1,2,3,4,null)
g.rows[1].splice(0,6,0,1,2,3,4,5)
const it=M.play(g)
const play=it.next().value
const place=it.next(play.options.findIndex(o=>o.hand===0)).value
const final=it.next(place.options.findIndex(o=>o.slot===5)).value
assert.equal(final.type,'finalSwap')
const pick=final.options.findIndex(o=>o.id===23&&o.slot===0)
assert(pick>=0)
const next=it.next(pick).value
assert.notEqual(next?.type,'search')
assert.equal(g.rows[1][0],23)
assert(!g.log.some(e=>e.revealed))
console.log('PASS 3★, no adjacent boost, Engineer, Captain, final placement without search')
