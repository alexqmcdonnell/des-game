// node --test table-motion.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {handOrder,drawGroups,handOrigins,backFlights,handTravel,handReflow} from './table-motion.mjs'

const draw=(i,delta)=>({i,delta,msg:'drew '+delta+' card'+(delta===1?'':'s')+'.'})

test('Costco draws two and the next player draws one separately',()=>{
 assert.deepEqual(drawGroups([
  {i:1,msg:'played Costco Des.',delta:-1},draw(1,2),draw(2,1)
 ]),[{i:1,count:2},{i:2,count:1}])
})

test('a short deck gives only the cards actually drawn',()=>{
 const empty={i:0,msg:'could not draw. The deck is empty.',delta:0}
 assert.deepEqual(drawGroups([draw(0,2),empty]),[{i:0,count:2}])
 assert.deepEqual(drawGroups([empty]),[])
 assert.deepEqual(drawGroups([]),[])
})

test('hand gains from recovery, theft and transfers are not draws',()=>{
 assert.deepEqual(drawGroups([
  {i:0,msg:'recovered Chef Des into your hand.',delta:1},
  {i:2,msg:'stole a stack of 3 Chefs from your team into Miles’s hand.',delta:3},
  {i:1,msg:'received a card to fill an empty spot.',delta:1},
  {i:1,msg:'Ruby drew 1 card.',delta:1},
  draw(0,1)
 ]),[{i:0,count:1}])
})

test('first draw determines order across interleaved recipients, including seat zero',()=>{
 assert.deepEqual(drawGroups([
  {i:0,msg:'recovered Ref Des into your hand.',delta:1},
  draw(5,1),draw(0,2),draw(1,1),draw(5,3),draw(0,1)
 ]),[{i:5,count:4},{i:0,count:3},{i:1,count:1}])
})

test('only positive integer deltas count, even when the message says drew',()=>{
 const invalid=[0,-1,1.5,NaN,Infinity,'2',null,undefined]
 const events=invalid.map(delta=>({...draw(1,2),delta}))
 assert.deepEqual(drawGroups([...events,draw(0,1)]),[{i:0,count:1}])
})


const hand=(...ids)=>ids.map(id=>({id}))

test('hand reflow preserves both coordinates and scale when a card changes rows',()=>{
 const first={left:220,top:450,width:100,height:140}
 const second={left:10,top:600,width:80,height:112}
 const path=handTravel(first,second)
 assert.deepEqual(path[0],{translate:'220px -136px',scale:1.25})
 assert.deepEqual(path.at(-1),{translate:'0px 0px',scale:1})
 assert.deepEqual(handTravel(second,first)[0],{translate:'-220px 136px',scale:.8})
 assert.equal(handTravel(first,{...first,width:0,height:0}),undefined)
 assert.equal(handTravel(first,first),undefined)
})

test('opening deal and Costco draws land left to right, even if a rival draws next',()=>{
 assert.deepEqual(backFlights([draw(0,1)],4),[{i:0,index:3}])
 const events=[{i:0,hand:1,delta:-1},draw(0,2),draw(1,1)]
 assert.deepEqual(handOrigins(hand(6,2,6),hand(6,6,2,6),events),[0,2,null,null])
 assert.deepEqual(backFlights(events,4),[{i:0,index:2},{i:0,index:3},{i:1,index:null}])
})

test('an exact physical copy leaves hand, even between identical roles',()=>{
 assert.deepEqual(handOrigins(hand(6,6,6),hand(6,6),[{i:0,hand:1,delta:-1}]),[0,2])
 assert.deepEqual(handOrigins(hand(6,5,5),hand(6,5),[{i:0,card:{id:5},blocked:7,delta:-1}]),[0,2])
})

test('DJ puts a stack in the offer slot without moving the later copy or treating the stack as a draw',()=>{
 const events=[{i:0,hand:1,trade:true,delta:2,target:1},draw(0,1)]
 assert.deepEqual(handOrigins(hand(13,6,13),hand(13,13,13,13,13,6),events),[0,null,null,null,2,null])
 assert.deepEqual(backFlights(events,6),[{i:0,index:5}])
 const single=[{i:0,hand:0,trade:true,delta:0,target:3}]
 assert.deepEqual(handOrigins(hand(4,4),hand(4,4),single),[null,1])
 assert.deepEqual(backFlights(single,2),[])
})

test('private transfers travel from donor to recipient without identity or a second public reveal',()=>{
 const events=[
  {i:2,delta:-1,msg:'lost a hand card to Home Inspection.'},
  {i:0,delta:1,msg:'inspected Miles’s hand and took a card into your hand.'},
  draw(0,1),draw(1,1)
 ]
 assert.deepEqual(backFlights(events,5),[{from:2,i:0,index:3},{i:0,index:4},{i:1,index:null}])
 assert.deepEqual(backFlights([{...events[0],i:0},{...events[1],i:1}],2),[{from:0,i:1,index:null}])
 assert.deepEqual(backFlights([{...events[0],i:1},{...events[1],i:2}],3),[{from:1,i:2,index:null}])
 assert.deepEqual(backFlights([events[0],{...events[1],card:{id:0},offer:true}],4),[])
 assert.deepEqual(backFlights([events[0],draw(0,1)],4),[{i:0,index:3}])
})

test('a private loss followed by an identical draw keeps the new card distinct',()=>{
 const events=[{i:0,delta:-1},{i:1,delta:1,msg:'inspected your hand.'},draw(0,1)]
 assert.deepEqual(handOrigins(hand(1,8,6),hand(1,6,3),events),[0,2,null])
 assert.deepEqual(handOrigins(hand(1,8,6),hand(1,8,6),events),[0,1,null])
})

test('public stack theft, Doctor and gifts do not generate face-down flights',()=>{
 const events=[
  {i:0,card:{id:16},delta:2,target:1},
  {i:0,card:{id:6},delta:1},
  {i:1,card:{id:15},gift:15,delta:-1}
 ]
 assert.deepEqual(backFlights(events,5),[])
 assert.deepEqual(handOrigins(hand(6,1),hand(6,1,13,13,6),events),[0,1,null,null,null])
})


test('a changing hand preserves scale, angle and the physical rotation pivot',()=>{
 const start={x:200,y:180,width:150,angle:-4}
 const end={x:120,y:450,width:100,angle:2}
 const path=handReflow(start,end)
 assert.deepEqual(path[0],{translate:'80px -270px',scale:1.5,rotate:'-6deg'})
 assert.deepEqual(path.at(-1),{translate:'0px 0px',scale:1,rotate:'0deg'})
 assert.deepEqual(handReflow(start,{...start,angle:0}),[{rotate:'-4deg'},{rotate:'0deg'}])
 assert.equal(handReflow(start,start),undefined)
 assert.equal(handReflow(start,{width:0}),undefined)
})

test('new roles go right, copies join the surviving group and actions keep their real index',()=>{
 const cards=(...ids)=>ids.map(id=>({id}))
 const first=cards(5,7,5,2)
 const order=handOrder(first)
 assert.deepEqual(order,[0,2,1,3])
 const next=cards(7,5,2,7,8)
 const moves=[{i:0,hand:0,delta:-1},draw(0,2)]
 const after=handOrder(next,first,moves,order)
 assert.deepEqual(after,[1,0,3,2,4])
 assert.deepEqual(handOrder(cards(7,1,2,7,8),next,[{i:0,hand:1,trade:true,delta:0}],after),[0,3,2,4,1])
 assert.deepEqual(handOrder(cards(7,2,7,8,5),next,[{i:0,delta:-1,hand:1},draw(0,1)],after),[0,2,1,3,4])
})
