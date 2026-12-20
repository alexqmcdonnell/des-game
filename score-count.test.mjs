import test from 'node:test'
import assert from 'node:assert/strict'
import {countSteps,bonusReason,doubleReason,countFrames,scoreFormula,scoreReason} from './score-count.mjs'
import {create,view,reviewFinal} from './lineup.mjs?v=43'
import {scoringFor,getCard,localScore,pancakeId,score,tally,isProtected} from './lineup-cards.mjs?v=43'

const disney=3,ref=4,defender=5,jockey=6,pickle=8,skipper=10,captain=14,hiker=15
const steps=row=>countSteps(row.map(getCard))

test('empty spaces keep their indices and Defender can double to zero',()=>{
 const row=[null,defender,null,null,captain,null]
 const result=steps(row)
 assert.equal(result.length,6)
 for(const slot of [0,2,3,5]){
  assert.deepEqual(result[slot],{slot,base:0,add:0,double:false,sources:[],boosters:[],points:0})
 }
 assert.deepEqual(result[1],{slot:1,base:0,add:0,double:true,sources:[],boosters:[4],points:0})
 assert.equal(result[4].points,2)
})

test('two Refs and Captain boost Jockey once across both scoring rules',()=>{
 const team=[ref,jockey,ref,pickle,captain,skipper].map(getCard)
 const result=countSteps(team,15)
 const current=countSteps(team,16)
 assert.deepEqual(current[1],{slot:1,base:1,add:0,double:true,sources:[],boosters:[0,2,4],points:2})
 assert.match(scoreReason(current[1],current,team),/Outside the left column/)
 assert.deepEqual(result[1],{slot:1,base:0,add:3,double:true,sources:[0,2,4],boosters:[0,2,4],points:6})
 assert.deepEqual(result[3].boosters,[0])
 assert.equal(result[3].points,6)
 assert.deepEqual(result[5].boosters,[2])
 assert.equal(result[5].points,4)
})

test('Hiker uses printed stars and excludes every size of Chef stack',()=>{
 for(let n=1;n<=8;n++){
  const result=steps([captain,defender,captain,pancakeId(n),hiker,jockey])
  assert.deepEqual(result[3],{slot:3,base:2,add:2*(n-1),double:true,sources:[],boosters:[0],points:4*n})
  assert.deepEqual(result[4],{slot:4,base:1,add:4,double:false,sources:[1,5],boosters:[],points:5})
 }
})

test('Hiker counts one-star Jockey but excludes two-star Disney and Chef',()=>{
 const result=steps([disney,hiker,pancakeId(1),null,jockey,null])
 assert.deepEqual(result[1],{slot:1,base:1,add:2,double:false,sources:[4],boosters:[],points:3})
 assert.deepEqual(result.map(x=>x.points),[2,3,2,0,1,0])
})

test('opposing Captains and adjacent Hikers count only their own local bonuses',()=>{
 const result=steps([captain,hiker,pickle,captain,hiker,defender])
 assert.deepEqual(result.map(x=>x.points),[4,3,3,4,5,0])
 assert.deepEqual(result.map(x=>x.sources),[[],[4],[],[],[1,5],[]])
 assert.deepEqual(result.map(x=>x.boosters),[[3],[],[],[0],[],[]])
})

test('view snapshots match per-card, team and phase totals across 4096 boards',()=>{
 const g=create(()=>.45)
 let seed=104
 for(let n=0;n<4096;n++){
  const row=Array.from({length:6},()=>{
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   const id=Math.floor((seed/4294967296)*32)
   return id===31?null:id
  })
  g.rows[0]=row
  const player=view(g,0).players[0]
  const result=countSteps(Object.freeze(player.slots))
  const phases=tally(row)
  const sum=f=>result.reduce((a,x)=>a+f(x),0)
  assert.equal(sum(x=>x.base),phases.base)
  assert.equal(sum(x=>x.add),phases.addition)
  assert.equal(sum(x=>x.points-x.base-x.add),phases.boost)
  assert.equal(sum(x=>x.points),score(row))
  assert.equal(sum(x=>x.points),parseInt(player.score))
  for(const x of result)assert.equal(x.points,localScore(row,x.slot))
 }
})

test('replacing a Chef stack with a single Chef clears every extra layer before doubling',()=>{
 const row=[pancakeId(3),hiker,jockey,captain,defender,disney]
 const before=steps(row)
 row[0]=pancakeId(1)
 const after=steps(row)
 assert.equal(before[0].points,12)
 assert.deepEqual(after[0],{slot:0,base:2,add:0,double:true,sources:[],boosters:[3],points:4})
 assert.deepEqual(after.slice(1),before.slice(1))
 assert.equal(after.reduce((sum,x)=>sum+x.points,0),score(row))
})

test('Defender protection neither adds points nor suppresses adjacent scoring',()=>{
 const row=[hiker,defender,jockey,ref,captain,ref]
 assert.deepEqual(row.map((_,s)=>isProtected(row,s)),[true,false,true,false,true,false])
 const result=steps(row)
 assert.deepEqual(result.map(x=>x.points),[5,0,2,1,2,1])
 assert.deepEqual(result[0].sources,[1,3])
 assert.deepEqual(result[2].sources,[])
 assert.deepEqual(result[2].boosters,[5])
 assert.equal(result.reduce((sum,x)=>sum+x.points,0),score(row))
})

test('traded Chef stacks use the new team’s Captain and preserve their own layers',()=>{
 const left=[pancakeId(2),null,null,captain,null,null]
 const right=[pancakeId(3),null,null,null,null,null]
 assert.deepEqual([steps(left)[0].points,steps(right)[0].points],[8,6])
 ;[left[0],right[0]]=[right[0],left[0]]
 assert.deepEqual([steps(left)[0].points,steps(right)[0].points],[12,4])
 assert.deepEqual([steps(left)[0].boosters,steps(right)[0].boosters],[[3],[]])
})

test('the count explains printed-value bonuses, stacks, and stacking doubles',()=>{
 const team=[ref,jockey,hiker,pancakeId(3),captain,disney].map(getCard)
 const board=countSteps(team)
 assert.equal(bonusReason(board[1]),'')
 assert.equal(bonusReason(countSteps(team,15)[1]),'+1 per adjacent card')
 assert.equal(doubleReason(board[1],team),'Ref × Captain')
 assert.equal(bonusReason(board[2]),'+2 per 0–1 star adjacent card')
 assert.equal(bonusReason(board[3]),'2 extra Chefs')
 assert.equal(doubleReason(steps([ref,pickle,disney])[1],[getCard(ref)]),'Ref doubles it')
 assert.equal(bonusReason(board[0]),'')
})

test('seeking across cards reconstructs the same running score, including zero',()=>{
 const row=[jockey,ref,ref,captain,pickle,defender]
 const entries=steps(row)
 const timeline=countFrames(entries)
 assert.equal(timeline[0].total,0)
 assert.equal(timeline.at(-1).total,score(row))
 assert.deepEqual(timeline.filter(x=>x.slot===0).map(x=>[x.phase,x.total]),[
  ['base',0],['add',0],['double',0],['bank',12]
 ])
 const checkpoints=timeline.filter(x=>x.phase==='bank')
 assert.equal(checkpoints.length,6)
 for(const k of [5,1,3,0,1,0,4,2,5]){
  assert.equal(checkpoints[k].total,entries.slice(0,k+1).reduce((sum,s)=>sum+s.points,0))
 }
 assert.deepEqual(countFrames(entries),timeline)
})

test('the count shows every additive and doubling operation in order',()=>{
 const team=[ref,jockey,hiker,pancakeId(3),captain,disney].map(getCard)
 const data=countSteps(team)
 assert.equal(scoreFormula(data[0]),'1 ★')
 assert.equal(scoreReason(data[0],data,team),'Doubles 1 teammate')
 assert.equal(scoreFormula(data[1]),'1 × 2 × 2 = 4 ★')
 assert.equal(scoreReason(data[1],data,team),'Outside the left column · Ref × Captain')
 const old=countSteps(team,15)
 assert.equal(scoreFormula(old[1]),'(0 + 3) × 2 = 6 ★')
 assert.equal(scoreReason(old[1],old,team),'+1 per adjacent card · Doubles only once')
 assert.equal(scoreFormula(data[2]),'1 + 2 = 3 ★')
 assert.equal(scoreFormula(data[3]),'2 + 4 = 6 ★')
 assert.equal(scoreReason(data[3],data,team),'2 extra Chefs')
 assert.equal(scoreReason(data[5],data,team),'Printed stars')
})

test('zero can double and an eight-layer stack reaches 32 without changing its neighbors',()=>{
 const row=[defender,ref,pancakeId(8),captain,hiker,captain]
 const team=row.map(getCard)
 const data=countSteps(team)
 assert.equal(scoreFormula(data[0]),'0 × 2 = 0 ★')
 assert.equal(scoreFormula(data[2]),'(2 + 14) × 2 = 32 ★')
 assert.equal(scoreReason(data[2],data,team),'7 extra Chefs · Captain doubles it')
 assert.equal(scoreFormula(data[4]),'1 + 2 = 3 ★')
 assert.equal(countFrames(data).at(-1).total,score(row))
})

test('the final count never opens while a player can still act',async()=>{
 const {showCount}=await import('./count-show.mjs?v=43')
 const fail=()=>assert.fail('A live game cannot enter the score presentation')
 showCount({winners:[],phase:'finalSwap'},fail,{},fail)
 showCount({phase:'play'},fail,{},fail)
})

test('Deja Vu uses horizontal sources before Captain, with the original double on saved games',()=>{
 const slots=[1,17,17,5,14,0].map(getCard)
 const team=countSteps(slots)
 assert.deepEqual(team[1].sources,[0,2])
 assert.deepEqual(team[1].boosters,[4])
 assert.deepEqual(team[2].sources,[1])
 assert.equal(scoreFormula(team[1]),'(2 + 4) × 2 = 12 ★')
 assert.match(scoreReason(team[1],team,slots),/2★ teammate directly left or right · Captain doubles it/)
 assert.equal(countFrames(team).at(-1).total,21)
 const saved=countSteps(slots,10)
 assert.equal(saved[1].points,4)
 assert.deepEqual(saved[1].sources,[])
 assert.equal(doubleReason(saved[2],slots),'Deja Vu doubles it')
})

test('Inside Rail counts as its own bonus before stacked doubles in either row',()=>{
 for(const slot of [0,3]){
  const row=[null,hiker,disney,null,hiker,disney]
  row[slot]=jockey
  row[3-slot]=captain
  row[slot+1]=ref
  const team=row.map(getCard),steps=countSteps(team)
  assert.deepEqual(steps[slot].sources,[])
  assert.equal(bonusReason(steps[slot]),'+2 in the left column')
  assert.equal(scoreFormula(steps[slot]),'(1 + 2) × 2 × 2 = 12 ★')
  assert.equal(doubleReason(steps[slot],team),slot===0?'Ref × Captain':'Captain × Ref')
  assert.equal(countFrames(steps).at(-1).total,score(row))
 }
})

test('three Refs turn Pickle into 24 stars in scoring, the count and Coach Des',()=>{
 const row=[ref,pickle,ref,7,ref,18]
 const team=row.map(getCard)
 const data=countSteps(team)
 assert.deepEqual(data.map(s=>s.points),[1,24,1,1,1,1])
 assert.equal(score(row),29)
 assert.deepEqual(tally(row),{base:8,addition:0,boost:21})
 assert.equal(scoreFormula(data[1]),'3 × 2 × 2 × 2 = 24 ★')
 assert.equal(countFrames(data).at(-1).total,29)
 const review=reviewFinal({row:[pickle,ref,ref,7,ref,18],hand:[],actual:29})
 assert.equal(review.perfect,true)
 assert.deepEqual([...review.move.row],row)
 assert.equal(scoringFor(22).score(row),11)
 assert.equal(scoreFormula(countSteps(team,22)[1]),'3 × 2 = 6 ★')
})

test('Captain above Pickle and a Ref alongside give 12, while a sideways Captain adds nothing',()=>{
 for(const [id,stars] of [[pickle,3],[skipper,2],[jockey,1]]){
  const row=[ref,captain,null,ref,id,captain]
  assert.equal(localScore(row,4),stars*4)
  row[5]=ref
  assert.equal(localScore(row,4),stars*8)
 }
})
