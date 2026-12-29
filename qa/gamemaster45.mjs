import assert from 'node:assert/strict'
import {create,play,reviewFinal} from '../lineup.mjs'

function search(deck,rules){
 const game=create(()=>.4,0,2,undefined,rules)
 game.hands[0]=[23]
 game.deck=[...deck,2] // normal start-of-turn draw
 const turns=play(game)
 const first=turns.next().value
 const placement=turns.next(first.options.findIndex(o=>o.hand===0)).value
 const next=turns.next(placement.options.findIndex(o=>o.slot===1)).value
 assert.equal(game.rows[0][1],23)
 return next.type==='search'?next.options.map(o=>o.id):[]
}
assert.deepEqual(search([23,4,14,2,2]),[2,4,14])
assert.deepEqual(search([23]),[])
assert.deepEqual(search([23],44),[23])
const example={row:[23,21,0,2,2,2],hand:[],actual:9}
assert.deepEqual(reviewFinal(example,45).move.row.slice(0,3),[0,21,23])
assert.equal(reviewFinal(example,44).move.row[0],23)
console.log('PASS private search eligibility, no eligible card, Coach swap, old rules')
