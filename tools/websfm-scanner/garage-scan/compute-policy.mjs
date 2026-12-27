// The only proven acceleration is three workers during CPU depth maps.
// Unreported / low memory and GPU (including adapter fallback mid-run) stay
// on the established two-worker path. Upstream's hardware cap still applies.
export function depthWorkerPolicy({cores,deviceMemory,maxPool,canGpu}={}) {
 const max=Number.isFinite(maxPool)&&maxPool>=1?Math.floor(maxPool):1
 const baseline=Math.min(2,max)
 const qualified=Number.isFinite(cores)&&cores>=4&&Number.isFinite(deviceMemory)&&deviceMemory>=4
 return {baseline,depth:canGpu===false&&qualified?Math.min(3,max):baseline}
}

// The upstream preference setter persists the requested size even when busy.
// Always restore baseline after trying expansion, including errors/cancellation.
// A busy expansion is optional: run baseline if it can be restored. Never enter
// fusion with an expanded pool because fusion/mesh partitioning affects output.
export async function withDepthWorkers({baseline,depth,resize},run) {
 if(depth===baseline)return run()
 try {
  if(!await resize(depth)&&!await resize(baseline))throw Error('Compute pool busy before depth stage')
  return await run()
 }finally{
  if(!await resize(baseline))throw Error('Could not restore baseline compute pool')
 }
}
