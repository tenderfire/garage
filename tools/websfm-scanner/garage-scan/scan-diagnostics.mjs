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
