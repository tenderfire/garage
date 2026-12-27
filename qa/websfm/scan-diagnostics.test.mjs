import test from 'node:test'
import assert from 'node:assert/strict'
import {actualDepthStats,diagnosticsLine} from './garage-scan/scan-diagnostics.mjs'
test('report actual depth backend rather than a GPU adapter guess',()=>{
 assert.equal(actualDepthStats(null),null)
 const r={gpu:true,depthStats:actualDepthStats({backend:'gpu→wasm',gpuFallbacks:2,nMaps:39,workers:1}),input:41,registered:39,processingSeconds:117,stages:{depth:90}}
 assert.equal(r.depthStats.backend,'gpu→wasm')
 assert.equal(diagnosticsLine(r),'WebSfM: gpu→wasm · workers 1 · processing 117.0s · depth 90.0s · views 39/41')
 assert.equal(actualDepthStats({backend:'wasm'}).workers,1)
 assert.equal(actualDepthStats({backend:'other'}).backend,'unknown')
 assert.doesNotMatch(diagnosticsLine({gpu:true}),/WebSfM: gpu/)
})
