import test from 'node:test'
import assert from 'node:assert/strict'
import {cardSounds,soundFor} from './sound.mjs'
import {lawnId,pancakeId,stillId,LAWN,YOGA} from './lineup-cards.mjs'

test('scored variants keep their own base card sounds',()=>{
 assert.deepEqual([14,18,stillId,lawnId(4),lawnId(5),pancakeId(8)].map(soundFor),[14,18,18,19,19,13])
})

test('Concert has its own crowd cheer and DJ keeps the original clip',()=>{
 assert.deepEqual([17,1].map(soundFor),[17,1])
})


test('Concert, Yoga, Lawn Care and expansion cards each load their revised sound once for plays and scoring',async t=>{
 const urls=[],starts=[]
 const decoded={}
 const ctx={
  currentTime:1,decodeAudioData:async()=>decoded,
  createBufferSource:()=>({connect:node=>node,start(){starts.push(this.buffer)},stop(){}}),
  createGain:()=>({gain:{cancelScheduledValues(){},setTargetAtTime(){}},connect(){}})
 }
 globalThis.window={}
 globalThis.document={hidden:false}
 t.after(()=>{delete globalThis.window;delete globalThis.document})
 t.mock.method(globalThis,'fetch',async url=>{urls.push(url);return new Response('audio')})
 const samples=cardSounds(ctx,{})
 await samples.play(soundFor(17))
 await samples.play(soundFor(17),true)
 await samples.play(soundFor(YOGA))
 await samples.play(soundFor(stillId),true)
 await samples.play(soundFor(LAWN))
 await samples.play(soundFor(lawnId(3)),true)
 assert.deepEqual(urls,['sounds/17.mp3?v=60','sounds/18.mp3?v=80','sounds/19.mp3'])
 assert.deepEqual(starts,Array(6).fill(decoded))
 // A single update may carry a mow alongside the next card reveal.
 await Promise.all([samples.mow(),samples.play(17),samples.mow()])
 assert.equal(starts.length,9)
 assert.equal(urls.length,3)
 const pending=samples.mow()
 samples.stop()
 await pending
 assert.equal(starts.length,9,'Muting cancels pending mower starts')
 for(const id of [20,21,22,23]){
  await samples.play(soundFor(id))
  await samples.play(soundFor(id),true)
 }
 assert.deepEqual(urls.slice(3),[
  '/expansion/20.mp3?v=lock396448','/expansion/21.mp3?v=ratchet386208',
  '/expansion/22.mp3?v=choir578335','/expansion/23.mp3?v=thunder672776-436794'
 ])
 assert.equal(starts.length,17,'Each expansion clip plays for both placement and scoring')
})
