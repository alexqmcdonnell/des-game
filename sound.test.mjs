import test from 'node:test'
import assert from 'node:assert/strict'
import {soundFor} from './sound.mjs'
import {lawnId,pancakeId,stillId} from './lineup-cards.mjs'

test('only Captain sounds the foghorn, including scored card variants',()=>{
 assert.deepEqual([14,18,stillId,lawnId(4),lawnId(5),pancakeId(8)].map(soundFor),[14,18,18,2,2,13])
})

test('Concert has its own stadium sting and DJ keeps the original clip',()=>{
 assert.deepEqual([17,1].map(soundFor),[17,1])
})
