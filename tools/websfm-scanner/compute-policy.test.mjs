import {test} from 'node:test'
import assert from 'node:assert/strict'
import {depthWorkerPolicy,withDepthWorkers} from './garage-scan/compute-policy.mjs'

const capable={cores:8,deviceMemory:8,maxPool:7,canGpu:false}
test('eligible CPU depth pool maxes out at the measured three workers',()=>{
 assert.deepEqual(depthWorkerPolicy(capable),{baseline:2,depth:3})
 assert.deepEqual(depthWorkerPolicy({...capable,cores:4,deviceMemory:4,maxPool:3}),{baseline:2,depth:3})
 assert.deepEqual(depthWorkerPolicy({...capable,cores:32,deviceMemory:32,maxPool:8}),{baseline:2,depth:3})
})
test('GPU available or unspecified keeps the baseline unchanged',()=>{
 for(const canGpu of [true,undefined,null])assert.deepEqual(depthWorkerPolicy({...capable,canGpu}),{baseline:2,depth:2})
})
test('unknown, malformed or low hardware signals never expand',()=>{
 for(const input of [{deviceMemory:undefined},{deviceMemory:0},{deviceMemory:2},{deviceMemory:NaN},{deviceMemory:Infinity},{deviceMemory:'8'},{cores:undefined},{cores:2},{cores:NaN},{cores:Infinity}])
  assert.deepEqual(depthWorkerPolicy({...capable,...input}),{baseline:2,depth:2})
})
test('upstream cap applies to baseline and depth',()=>{
 assert.deepEqual(depthWorkerPolicy({...capable,maxPool:2}),{baseline:2,depth:2})
 assert.deepEqual(depthWorkerPolicy({...capable,maxPool:1}),{baseline:1,depth:1})
})
test('restore baseline before caller can invoke fusion or mesh',async()=>{
 const events=[]
 const resize=async n=>{events.push(n);return true}
 const result=await withDepthWorkers({baseline:2,depth:3,resize},async()=>{events.push('depth');return 'map'})
 events.push('fusion')
 assert.equal(result,'map');assert.deepEqual(events,[3,'depth',2,'fusion'])
})
test('GPU and low memory path do not resize',async()=>{
 const resize=async()=>{throw Error('unexpected resize')}
 assert.equal(await withDepthWorkers({baseline:2,depth:2,resize},async()=>1),1)
})
test('busy expansion safely falls back to baseline',async()=>{
 const events=[];const resize=async n=>{events.push(n);return n===2}
 await withDepthWorkers({baseline:2,depth:3,resize},async()=>events.push('depth'))
 assert.deepEqual(events,[3,2,'depth',2])
})
test('cancellation/error restores baseline; failed restore blocks next stage',async()=>{
 const events=[];const resize=async n=>{events.push(n);return true}
 await assert.rejects(withDepthWorkers({baseline:2,depth:3,resize},async()=>{throw Error('cancelled')}),/cancelled/)
 assert.deepEqual(events,[3,2])
 await assert.rejects(withDepthWorkers({baseline:2,depth:3,resize:async n=>n===3},async()=>1),/Could not restore baseline/)
})
