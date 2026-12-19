import test from 'node:test'
import assert from 'node:assert/strict'
import {getCard,lawnId,pancakeId} from './lineup-cards.mjs'
import {lastPlay} from './narration.mjs'

test('Dining announces the number of teammates scored when Chefs were stacked',()=>{
 const e={i:1,eat:1,meal:4,food:[0,2]}
 assert.deepEqual(lastPlay([{...e,mealBonus:2}]),[1,' ate 2 teammates (+2★)'])
 assert.deepEqual(lastPlay([{...e,mealBonus:1,food:[0]}]),[1,' ate 1 teammate (+1★)'])
 assert.deepEqual(lastPlay([{...e,mealBonus:4}]),[1,' consumed 4 cards (+4★)'])
 assert.deepEqual(lastPlay([e]),[1,' consumed 4 cards (+8★)'])
})

test('a block keeps both seat tags for the blocker, attacker and spectator',()=>{
 for(const [i,attacker] of [[0,1],[1,0],[2,1]]){
  assert.deepEqual(lastPlay([{i,attacker,blocked:1}]),[i,' blocked ',attacker,attacker?'’s attack!':' attack!'])
 }
})
test('Remix, replacements and theft call out both roles or the stolen stack',()=>{
 const attack={i:1,target:0,gift:0,removed:lawnId(5),slot:2}
 assert.deepEqual(lastPlay([{...attack,trade:true}]),[1,' swapped Doctor for ',0,' Lawn Care'])
 assert.deepEqual(lastPlay([{...attack,trade:true}],true),[1,' swapped with ',0])
 assert.deepEqual(lastPlay([attack],true),[1,' replaced ',0,' Lawn Care'])
 assert.deepEqual(lastPlay([attack]),[1,' replaced ',0,' Lawn Care with Doctor'])
 const take={i:0,target:1,slot:1,card:getCard(pancakeId(3))}
 assert.deepEqual(lastPlay([{...take,delta:3}]),[0,' stole ',1,'’s 3 Chefs'])
 assert.deepEqual(lastPlay([{...take,delta:0}]),[0,' knocked out ',1,'’s 3 Chefs'])
 assert.deepEqual(lastPlay([{...take,delta:0}],true),[0,' removed ',1,'’s 3 Chefs'])
})
test('normal and final plays handle a zero id, replacement and stacking',()=>{
 for(const kind of [{count:1},{final:true}]){
  assert.deepEqual(lastPlay([{i:0,...kind,placed:1,old:0}]),[0,' replaced Doctor with DJ'])
  assert.deepEqual(lastPlay([{i:1,...kind,placed:19,old:7}],true),[1,' put in Lawn Care'])
  assert.deepEqual(lastPlay([{i:0,...kind,placed:pancakeId(2)}]),[0,' stacked 2 Chefs'])
 }
})
test('Due Diligence calls each guess for the player, rival and spectator',()=>{
 for(const [i,target] of [[0,1],[1,0],[1,2]]){
  for(const [guess,result] of [[0,'right!'],[1,'wrong']]){
   const audit={rivals:[target],actual:[0],guess:[guess]}
   const log=[{i,audit,eligible:0}]
   assert.deepEqual(lastPlay(log),[i,' got ',target,(target?'’s ':' ')+'hand size '+result])
   assert.deepEqual(lastPlay(log,true),[i,' guessed '+result])
  }
 }
})
test('Older Due Diligence reports count correct answers, even when there is nothing to steal',()=>{
 const audit={rivals:[0,1,3],actual:[0,2,3],guess:[0,1,3]}
 assert.deepEqual(lastPlay([{i:2,audit,eligible:1}],true),[2,' got 2/3 guesses right'])
 assert.deepEqual(lastPlay([{i:2,audit,eligible:1}]),[2,' got 2/3 right with Due Diligence'])
})
test('Rally reports the point winner first without mutating the log',()=>{
 const point={opponent:0,throws:[0,1],wins:Object.freeze([0,1])}
 assert.deepEqual(lastPlay([{i:1,point}]),[0,' won a point · 1–0'])
 assert.deepEqual(lastPlay([{i:0,rally:{pair:[1,0]}},{i:1,point}]),[0,' won the Rally!'])
})
test('private inspection and public gift use paired seats, never parsed names',()=>{
 const loss={i:0,delta:-1,hand:3}
 assert.deepEqual(lastPlay([{i:1,msg:'inspected DJ’s hand.'},loss]),[1,' took a card from ',0])
 assert.deepEqual(lastPlay([{i:1,msg:'received Chef Des from DJ as a Christmas gift.',card:getCard(13)},loss]),[0,' gave Chef to ',1])
})
test('no preview of plans, face-down identities or unfinished actions',()=>{
 const noise=[{i:1,msg:'targeted your Doctor Des with DJ Des.'},{i:1,quote:true,msg:'I’m playing DJ.'},{i:1,msg:'drew 1 card.'}]
 assert.deepEqual(lastPlay(noise),[])
 assert.deepEqual(lastPlay([...noise,{i:0,msg:'tucked a card face down under Lawn Care.',hand:1}]),[0,' grew Lawn Care by 1★'])
})
