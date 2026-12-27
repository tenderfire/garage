// Do not trade geometry quality for speed. Let upstream split identical CPU
// depth maps across a capped worker pool, with the existing 1 GiB memory
// preflight retained. navigator.deviceMemory is rounded down / unavailable on
// some browsers, so increase concurrency only on positive hardware evidence.
export function chooseWorkerCount({cores,deviceMemory,maxPool,override}={}){
 const c=Number(cores)||4,m=Number(deviceMemory)||0,max=Math.max(1,Math.min(8,Math.floor(Number(maxPool)||1)))
 const preferred=c>=6&&m>=8?4:c>=4&&m>=4?3:2
 const forced=Number(override)
 // Override is exclusively used by the QA Vite build to compare 2 vs 3/4.
 return Math.max(1,Math.min(max,Number.isInteger(forced)&&forced>0?Math.min(4,forced):preferred))
}

// depthSummary, not the initial adapter probe, describes the actual backend.
// Keep these numbers local and omit vendor/device identifiers.
export function actualDepthStats(s){
 if(!s||typeof s!=='object')return null
 const number=k=>Number.isFinite(s[k])?s[k]:null
 return {
  backend:['gpu','gpu→wasm','wasm'].includes(s.backend)?s.backend:'unknown',
  gpuFallbacks:number('gpuFallbacks'),workers:Number.isFinite(s.workers)?s.workers:1,
  nMaps:number('nMaps'),nImages:number('nImages'),medianCoveragePct:number('medianCoveragePct'),
  medianCostMedian:number('medianCostMedian'),medianMsPerImage:number('medianMsPerImage'),
  totalMs:number('totalMs'),projectedPeakBytes:number('projectedPeakBytes'),budgetBytes:number('budgetBytes')
 }
}
export function diagnosticsLine(r){
 const d=r?.depthStats
 const time=v=>Number.isFinite(v)?v.toFixed(1)+'s':'n/a'
 return 'WebSfM: '+(d?.backend??'unknown')+' · workers '+(d?.workers??'n/a')+
  ' · processing '+time(r?.processingSeconds)+' · depth '+time(r?.stages?.depth)+
  ' · views '+(r?.registered??'n/a')+'/'+(r?.input??'n/a')
}
