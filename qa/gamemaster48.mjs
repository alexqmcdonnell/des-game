import assert from 'node:assert/strict'
import {create,play,getCard,RULES} from '../lineup.mjs'
assert.equal(RULES,48)
assert.doesNotMatch(getCard(23).condition,/Cannot choose/)
for(const rules of [47,48]){
 const game=create(()=>.4,0,2,undefined,rules)
 game.hands[0]=[23]
 game.deck=[23,2]
 const it=play(game)
 const first=it.next().value
 const place=it.next(first.options.findIndex(o=>o.hand===0)).value
 const pick=it.next(place.options.findIndex(o=>o.slot===1)).value
 if(rules===47){
  assert.notEqual(pick.type,'search')
  continue
 }
 assert.equal(pick.type,'search')
 assert.deepEqual(pick.options.map(o=>o.id),[23])
 const next=it.next(0).value
 assert.notEqual(next.type,'search')
 assert.equal(game.rows[0][1],23)
 assert.deepEqual(game.hands[0],[2,23])
 assert(!game.deck.includes(23))
 assert.equal(game.log.filter(e=>e.revealed).length,1)
}
console.log('PASS second Gamemaster as only choice, reveal, hand transfer, no chain and legacy restriction')
