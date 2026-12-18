import test from 'node:test'
import assert from 'node:assert/strict'
import * as M from './lineup.mjs'
import {newGame} from './checkpoint.mjs'
import {analyze} from './match-history.mjs'

test('public match replay tracks every turn, including blocks, jumps and finales',()=>{
 for(const players of [2,3,4,5,6])for(let seed=0;seed<28;seed++){
  const session=newGame(M,{seed,players,mixed:seed%2===0,first:seed%players})
  let turns=0,upkeep=null
  const actions=[]
  while(session.q){
   const {q,g}=session
   const start=(q.type==='play'&&!q.extra&&!q.mowed&&upkeep!==q.i)||q.type==='mow'||q.type==='finalSwap'
   upkeep=q.type==='mow'?q.i:null
   if(start){
    if(turns){
     assert.equal(session.frames.length,turns)
     assert.deepEqual(session.frames.at(-1).rows,g.rows.map(row=>row.slice()))
    }
    turns++
    actions.push([q.i,g.round,q.type==='finalSwap'])
    if(!q.i&&q.type==='play'&&!q.extra&&!q.options[0].pass){
     session.advance(0)
     assert.equal(session.q.type,'place')
     session.advance(-1)
     assert.equal(session.frames.length,turns-1)
    }
   }
   session.advance(q.i?session.pending:0)
  }
  const {moves,finale}=analyze(session.frames)
  assert.equal(finale,turns-players)
  assert.deepEqual(moves.map(m=>[m.owner,m.round,m.final]),actions)
  assert.deepEqual(moves.at(-1).to,session.g.rows.map(M.score))
  assert.ok(moves.every(m=>m.events.length>0))
  assert.doesNotMatch(JSON.stringify(moves),/let the attack through|"hand":|I’ll|>"|undefined/)
 }
})
