import test from 'node:test'
import assert from 'node:assert/strict'
import {cardSounds,soundFor} from './sound.mjs'
import {lawnId,pancakeId,stillId,YOGA} from './lineup-cards.mjs'

test('only Captain sounds the foghorn, including scored card variants',()=>{
 assert.deepEqual([14,18,stillId,lawnId(4),lawnId(5),pancakeId(8)].map(soundFor),[14,18,18,2,2,13])
})

test('Concert has its own crowd cheer and DJ keeps the original clip',()=>{
 assert.deepEqual([17,1].map(soundFor),[17,1])
})


test('Concert and Yoga each load their revised sound once for plays and scoring',async t=>{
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
 assert.deepEqual(urls,['sounds/17.mp3?v=60','sounds/18.mp3?v=80'])
 assert.deepEqual(starts,[decoded,decoded,decoded,decoded])
})
