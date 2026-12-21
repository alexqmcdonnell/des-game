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
   const start=(q.type==='play'&&!q.extra&&!q.mowed&&!q.ate&&!q.stacked&&upkeep!==q.i)||q.type==='mow'||q.type==='finalSwap'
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

test('Play of the Game compares individual actions, favors conflict, then recency on ties',async()=>{
 const {historyRecorder}=await import('./match-history.mjs')
 const history=historyRecorder()
 const g={rows:[Array(6).fill(null),Array(6).fill(null)],log:[]}
 function play(i,round,slot,id,hit){
  g.rows[i][slot]=id
  g.log.unshift({i,card:{id},count:1,slot,msg:'played',hand:2})
  if(hit!=null){
   g.rows[1-i][hit]=null
   g.log.unshift({i,target:1-i,slot:hit,msg:'removed'})
  }
  history.step(g,i,round,false,{type:'play',i:1-i},false,'place')
 }
 play(0,1,0,8)
 play(1,1,0,2)
 play(0,2,1,10,0)
 assert.equal(history.highlight.swing,3)
 assert.equal(history.highlight.slot,1)
 assert.deepEqual(history.highlight.targets,[{i:1,slot:0}])
 assert.deepEqual(history.highlight.stages.map(s=>[s.from,s.to]),[[3,5],[1,0]])
 play(1,2,0,8)
 assert.equal(history.highlight.actor,0)
 assert.deepEqual(history.highlight.table,[[8,null,null,null,null,null],[2,null,null,null,null,null]])
 play(0,3,2,2)
 play(1,3,1,10,2)
 assert.equal(history.highlight.actor,1)
 assert.equal(history.highlight.round,3)
 assert.doesNotMatch(JSON.stringify(history.highlight),/hand|picks|throws|log/)
 play(0,4,3,14)
 assert.equal(history.highlight.swing,5,'Captain doubles Pickle')
 assert.equal(history.highlight.actor,0)
})
