import test from 'node:test'
import assert from 'node:assert/strict'
import {chooseWorkerCount as pick,actualDepthStats,diagnosticsLine} from './garage-scan/compute-policy.mjs'
test('keep pool conservative when hardware memory is unknown, or small',()=>{
 assert.equal(pick({cores:8,maxPool:7}),2)
 assert.equal(pick({cores:8,deviceMemory:2,maxPool:7}),2)
 assert.equal(pick({cores:2,deviceMemory:8,maxPool:1}),1)
})
test('increase only with sufficient hardware and never exceed upstream cap',()=>{
 assert.equal(pick({cores:4,deviceMemory:4,maxPool:3}),3)
 assert.equal(pick({cores:8,deviceMemory:8,maxPool:7}),4)
 assert.equal(pick({cores:8,deviceMemory:8,maxPool:2}),2)
 assert.equal(pick({cores:16,deviceMemory:16,maxPool:8}),4)
})
test('QA override bounded and ignores invalid values',()=>{
 assert.equal(pick({cores:8,deviceMemory:8,maxPool:7,override:2}),2)
 assert.equal(pick({cores:8,deviceMemory:8,maxPool:7,override:99}),4)
 assert.equal(pick({cores:8,deviceMemory:8,maxPool:7,override:-1}),4)
 assert.equal(pick({cores:4,deviceMemory:4,maxPool:3,override:4}),3)
})
test('report actual depth backend rather than a GPU adapter guess',()=>{
 assert.equal(actualDepthStats(null),null)
 const r={gpu:true,depthStats:actualDepthStats({backend:'gpu→wasm',gpuFallbacks:2,nMaps:39,workers:1}),input:41,registered:39,processingSeconds:117,stages:{depth:90}}
 assert.equal(r.depthStats.backend,'gpu→wasm')
 assert.equal(diagnosticsLine(r),'WebSfM: gpu→wasm · workers 1 · processing 117.0s · depth 90.0s · views 39/41')
 assert.equal(actualDepthStats({backend:'wasm'}).workers,1)
 assert.equal(actualDepthStats({backend:'other'}).backend,'unknown')
 assert.doesNotMatch(diagnosticsLine({gpu:true}),/WebSfM: gpu/)
})
