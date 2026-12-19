import test from 'node:test'
import assert from 'node:assert/strict'
import {specialDecision} from './decisions.mjs'

test('Security uses Allow for incoming attacks and preserves the consequence and pass index',()=>{
 const state={players:[{slots:[{name:'Chef Des'}]}],hand:[]}
 for(const c of [1,7,8,9,10,11]){
  const prompt={type:'block',i:0,attacker:1,c,slot:0,gift:3,request:2,options:[{block:'play'},{block:'pass'}]}
  const html=specialDecision(prompt,()=> 'Ruby',state)
  assert.match(html,/data-action="1" aria-label="Allow\. [^"]+" title="[^"]+">Allow<\/button>/)
  if(c===11)assert.match(html,/Chef Des → discard pile/)
 }
})
