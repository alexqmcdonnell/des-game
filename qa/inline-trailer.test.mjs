import test from 'node:test'
import assert from 'node:assert/strict'
import {trailerResponse} from '../test-trailer.mjs'

test('Trailer supports mobile playback probes, cross-chunk seeking and the end of the film',async()=>{
 const reads=[]
 const store={async get(key){
  reads.push(key)
  return new Uint8Array(750000).fill(Number(key.split('-')[1])).buffer
 }}
 const read=range=>trailerResponse(new Request('https://example.org/testing/expansion-trailer.mp4',{headers:{range}}),store,false,{})
 const first=await read('bytes=0-1')
 assert.equal(first.status,206)
 assert.equal(first.headers.get('content-range'),'bytes 0-1/15116589')
 assert.equal((await first.arrayBuffer()).byteLength,2)
 const seek=await read('bytes=749998-750001')
 assert.deepEqual([...new Uint8Array(await seek.arrayBuffer())],[0,0,1,1])
 const tail=await read('bytes=-2')
 assert.deepEqual([...new Uint8Array(await tail.arrayBuffer())],[20,20])
 assert.equal((await read('bytes=15116589-')).status,416)
 assert.deepEqual(reads,['ny40c-0','ny40c-0','ny40c-1','ny40c-20'])
})
