import test from 'node:test'
import assert from 'node:assert/strict'
import {decisionTime} from './pace.mjs'

test('Normal varies with the public decision and leaves time for the hand fan',()=>{
 const time=(type,sample=0)=>decisionTime({type},'Normal',sample)
 assert(time('play')>1600)
 assert(time('play',1)>time('play'))
 assert(time('finalSwap')>time('play'))
 assert(time('rps')<time('target'))
 assert(time('guess')>1850+205,'Calculating must follow the longest ticker call')
 assert(time('target')<time('remix'))
 assert.equal(time('block'),decisionTime({type:'block',options:[{block:'pass'}]},'Normal',0))
 assert.equal(decisionTime({type:'play'},'Fast'),250)
 assert(decisionTime({type:'play'},'Learn',0)>time('play'))
})
