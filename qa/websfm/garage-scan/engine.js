import {chooseWorkerCount,actualDepthStats} from './compute-policy.mjs'
import {autoMask} from './mask.mjs'
import {cleanMesh} from './mesh-clean.mjs'
import {createPinia,setActivePinia} from 'pinia'
import {watch} from 'vue'
import {installBrowserCoreIo} from '../src/utils/installCoreIo.js'
import {useProjectsStore} from '../src/stores/useProjectsStore.js'
import {useImagesStore} from '../src/stores/useImagesStore.js'
import {useSensorsStore} from '../src/stores/useSensorsStore.js'
import {useMatchesStore} from '../src/stores/useMatchesStore.js'
import {useReconstructionStore} from '../src/stores/useReconstructionStore.js'
import {usePipelineHost} from '../src/composables/usePipelineHost.js'
import {bindConsole} from '../src/composables/useCommands.js'
import {installScriptApi} from '../src/composables/useOperations.js'
import {useComputeSettings} from '../src/composables/useComputeSettings.js'
import {flushPersistence} from '../src/utils/persistence.js'
import {getOpfsProjectDir,loadDepthFiles} from '../src/utils/opfs.js'
import {clearProjectStores} from '../src/stores/projectStores.js'
import {releaseIdleWorkers,exportMeshFile} from '../src/workers/computeClient.js'
import '../src/stores/useLogStore.js'
import '../src/stores/useMeasurementsStore.js'
import '../src/stores/useScaleBarsStore.js'
import '../src/stores/useWorkflowsStore.js'
installBrowserCoreIo()
setActivePinia(createPinia())
const projects=useProjectsStore(),images=useImagesStore(),recon=useReconstructionStore(),matches=useMatchesStore()
const sensors=useSensorsStore()
const host=usePipelineHost(),p=host.pipeline
bindConsole({env:host.consoleEnv})
const api=installScriptApi(window)
const compute=useComputeSettings()
let running=false,cancelled=false
const OWNED='garage-websfm-temporary-v1:',LOCK='garage-websfm-scan-exclusive-v1'
const markerIds=()=>Object.keys(localStorage).filter(k=>k.startsWith(OWNED)).map(k=>k.slice(OWNED.length)).filter(id=>/^[a-f0-9-]{36}$/i.test(id))
async function recoverOwned(){
 await projects.loadIndex()
 let recovered=0,remaining=0
 for(const id of markerIds()){
  const name=localStorage.getItem(OWNED+id),entry=projects.projects.find(x=>x.id===id)
  // Leave mismatched or folder-backed records untouched. Only raw projects
  // registered by this scanner before importing images may be removed.
  if(!name?.startsWith('Garage scan temporary ')||entry&&(entry.name!==name||entry.storage==='folder')){remaining++;continue}
  try{
   if(!entry){try{await getOpfsProjectDir(id);remaining++;continue}catch(e){if(e.name!=='NotFoundError')throw e;localStorage.removeItem(OWNED+id);recovered++;continue}}
   const report={};await deleteTemporaryProject(id,report)
   if(report.storageCleanup){localStorage.removeItem(OWNED+id);recovered++}else remaining++
  }catch{remaining++}
 }
 return {recovered,remaining}
}
export async function recoverTemporaryScans(){
 if(!navigator.locks?.request)return {unsupported:true}
 return navigator.locks.request(LOCK,{ifAvailable:true},async lock=>lock?recoverOwned():{busy:true})
}
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function resizeIdlePool(count){
 for(let attempt=0;attempt<15;attempt++){
  if(compute.setWorkerCount(count))return true
  await sleep(100)
 }
 return false
}
// Test-only digest of each persisted depth plane, not project identifiers.
// The sorted source image names make two runs comparable across UUIDs. No map
// bytes are returned or uploaded; digest occurs only in the QA build.
async function depthPlaneFingerprints(project){
 const names=new Map(images.images.map(im=>[im.uuid,im.name]))
 const entries=await loadDepthFiles(project,recon.depthMapsMeta)
 if(entries.length!==recon.depthMapsMeta.length||entries.length===0)throw Error('missing depth files for QA')
 const digest=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('')
 const values=[]
 for(const m of entries.sort((a,b)=>names.get(a.uuid).localeCompare(names.get(b.uuid)))){
  const row={name:names.get(m.uuid),width:m.width,height:m.height,planes:{}}
  for(const key of ['depth','cost','nrm','rgb'])row.planes[key]=m.files[key]?await digest(await m.files[key].arrayBuffer()):null
  row.camera=await digest(new TextEncoder().encode(JSON.stringify([m.K,m.R,m.t])))
  values.push(row)
 }
 const planes=values.map(({name,width,height,planes})=>({name,width,height,planes}))
 return {count:values.length,planesSha256:await digest(new TextEncoder().encode(JSON.stringify(planes))),cameraSha256:await digest(new TextEncoder().encode(JSON.stringify(values.map(({name,camera})=>({name,camera})))))}
}
async function deleteTemporaryProject(id,report){
 // A cancelled persistence operation may reject flushPersistence *after* all writes settle.
 // That isn't a reason to retain photographs. Upstream useProjectLifecycle likewise
 // allows delete after a failed save. Only the exact scanner-owned ID is removed.
 try{await images.flushPendingWork()}catch(e){report.imageFlushError=String(e.message||e)}
 try{await flushPersistence()}catch(e){report.persistenceFlushError=String(e.message||e)}
 for(let attempt=0;attempt<4;attempt++){
  try{
   await projects.deleteProjectById(id)
   // Make another persistence barrier before checking the raw OPFS path.
   try{await flushPersistence()}catch(e){report.persistenceFlushError=String(e.message||e)}
   let gone=false;try{await getOpfsProjectDir(id)}catch(e){if(e.name!=='NotFoundError')throw e;gone=true}
   if(gone&&!projects.projects.some(x=>x.id===id)){report.storageCleanup=true;return}
  }catch(e){report.cleanupError=String(e.message||e)}
  await sleep(100*(attempt+1))
 }
 report.storageCleanup=false
}
export function cancel(){cancelled=true;p.cancelRun()}
export async function reconstruct(files,onStage=()=>{},opts={}){
 cancelled=false
 if(!navigator.locks?.request)return {report:{input:files.length,error:'Browser cannot safely coordinate local scanner storage',storageCleanup:true}}
 return navigator.locks.request(LOCK,{ifAvailable:true},async lock=>{
  if(!lock)return {report:{input:files.length,error:'Another scan is running in a different tab',storageCleanup:true,busy:true}}
  await recoverOwned()
  return reconstructLocked(files,onStage,opts)
 })
}
async function reconstructLocked(files,onStage,opts){
 if(running)throw Error('already running')
 running=true
 let project,stage='ingest',unwatch
 const report={input:files.length,stages:{},registered:0,triangles:0,texturePages:0,textureBytes:0,elapsedSeconds:0}
 const start=performance.now(), check=()=>{if(cancelled)throw Error('cancelled')}
 const step=(id,ratio=null)=>{stage=id;onStage({id,ratio,report:{...report}})}
 try{
  // Restrict to classical SIFT: no learned models or third party service.
  const adapter=opts.gpu!==false?await navigator.gpu?.requestAdapter().catch(()=>null):null
  const canGpu=!!adapter
  report.gpu=canGpu // adapter availability; depthStats is the actual backend
  report.gpuRequested=opts.gpu!==false
  report.adapterAvailable=canGpu
  report.adapterIsFallback=adapter?!!(adapter.isFallbackAdapter||adapter.info?.isFallbackAdapter):null
  const cores=Number(navigator.hardwareConcurrency)||null,deviceMemory=Number(navigator.deviceMemory)||null
  const workerPoolRequested=chooseWorkerCount({cores,deviceMemory,maxPool:compute.MAX_POOL_SIZE,override:opts.qaWorkers})
  const baselineWorkers=chooseWorkerCount({cores,deviceMemory,maxPool:compute.MAX_POOL_SIZE,override:2})
  // Restrict the experiment to Stage A; fusion and texturing use baseline
  // scheduling, as do detector/matcher/reconstruction.
  report.compute={cores,deviceMemory,workerPoolRequested,baselineWorkers,crossOriginIsolated:globalThis.crossOriginIsolated===true,memBudgetGb:1,depthOnly:true}
  compute.setUseGpu(canGpu);compute.setWorkerCount(baselineWorkers);compute.setMemBudgetGb(1)
  await projects.loadIndex()
  // Never delete any other tab's project; this run owns exactly this ID.
  check();const name='Garage scan temporary '+crypto.randomUUID();project=await projects.createProject(name,'object');report.projectId=project;
  localStorage.setItem(OWNED+project,name);check()
  step('ingest')
  const s0=performance.now()
  await images.addImages(files,(done,total)=>{if(Number.isFinite(done)&&total>0)onStage({id:'ingest',ratio:done/total})})
  check()
  report.stages.ingest=(performance.now()-s0)/1000
  unwatch=watch([p.progressCurrent,p.progressTotal,p.progressIndeterminate,p.progressFraction],()=>{
   const fraction=p.progressFraction.value
   onStage({id:stage,ratio:p.progressIndeterminate.value?null:Number.isFinite(fraction)?Math.min(.99,Math.max(0,fraction)):null})
  })
  const run=async(id,op,settings)=>{
   check();step(id);const t=performance.now();const r=await api.run(op,settings);check()
   report.stages[id]=(performance.now()-t)/1000
   if(!r.ok)throw Error(r.reason||r.console||id+' failed')
   step(id,1)
  }
  await run('detect','run_detect',{preset:'medium',maxDimMode:'absolute',maxDim:1200,maxKeypoints:6000,contrastThreshold:.01,faintRetry:true})
  const featureStats=()=>{const counts=images.images.map(x=>x.kpCount??0).sort((a,b)=>a-b);return {min:counts[0],median:counts[Math.floor(counts.length/2)],max:counts.at(-1),total:counts.reduce((s,n)=>s+n,0)}};report.features=featureStats()
  // Upstream has a documented faint-image retry. For unusually feature-poor
  // captures only, try one additional bounded contrast pass (never lower
  // registration gate or bypass geometric verification).
  if(report.features.median<350){report.firstPassFeatures=report.features;await run('detect','run_detect',{preset:'medium',maxDimMode:'absolute',maxDim:1200,maxKeypoints:6000,contrastThreshold:.003,faintRetry:true,overwrite:true});report.features=featureStats()}
  await run('match','run_match',{strategy:'exhaustive',overwrite:true})
  const edges=[...matches.matchStore.values()].filter(x=>x.status==='done'&&!x.weak&&(x.nMatches??0)>0);report.acceptedPairs=edges.length;report.pairInliers=edges.reduce((s,x)=>s+(x.inlierCount??x.nMatches??0),0)
  await run('recon','run_sparse',{})
  report.registered=recon.mainSparseCloud?.cameras?.size??recon.sparseCameras?.size??0
  report.points=recon.mainSparseCloud?.points?.length??0
  const cameras=recon.mainSparseCloud?.cameras;report.missingViews=images.images.map((image,i)=>cameras?.has(image.uuid)?null:i+1).filter(x=>x!==null)
  // Fail safe: do not hand a partial unregistered scene to a child.
  if(report.registered<Math.max(6,Math.ceil(files.length*.75))||report.points<60){
   report.needsMore=true;report.elapsedSeconds=(performance.now()-start)/1000;return {report}
  }
  // Camera alignment is solved from the static scene first. Mask all but the
  // centred foreground before MVS; never train/solve on user images off-origin.
  step('mask');const maskStart=performance.now(),maskFiles=[],maskStats=[],maskCanvas=document.createElement('canvas'),mc=maskCanvas.getContext('2d',{willReadFrequently:true});
  for(let i=0;i<files.length;i++){check();const f=files[i],record=images.images.find(im=>im.name===f.name),registered=!!(record&&cameras?.has(record.uuid));if(!registered){maskStats.push({valid:false,registered:false});continue}
   const im=await createImageBitmap(f);try{const k=Math.min(1,256/Math.max(im.width,im.height)),w=Math.round(im.width*k),h=Math.round(im.height*k);maskCanvas.width=w;maskCanvas.height=h;mc.drawImage(im,0,0,w,h);const out=autoMask(mc.getImageData(0,0,w,h).data,w,h),rgba=mc.createImageData(w,h);for(let p=0;p<out.mask.length;p++){const v=255*out.mask[p];rgba.data[p*4]=rgba.data[p*4+1]=rgba.data[p*4+2]=v;rgba.data[p*4+3]=255}mc.putImageData(rgba,0,0);const png=await new Promise(res=>maskCanvas.toBlob(res,'image/png'));maskFiles.push(new File([png],f.name.replace(/\.[^.]+$/,'.png'),{type:'image/png'}));const {mask,...stats}=out;maskStats.push({...stats,registered:true});}finally{im.close()}
   onStage({id:'mask',ratio:(i+1)/files.length});await new Promise(r=>setTimeout(r,0));
  }
  report.maskValid=maskStats.filter(x=>x.valid).length;report.maskStats=maskStats;report.stages.mask=(performance.now()-maskStart)/1000;
  if(report.maskValid<Math.max(6,Math.ceil(report.registered*.70))){report.needsMore=true;report.error='Не получилось уверенно отделить игрушку от фона';report.elapsedSeconds=(performance.now()-start)/1000;return {report}}
  const installed=await images.importMaskFiles(maskFiles,{existing:'replace'});report.masksInstalled=installed.imported;if(installed.imported!==maskFiles.length)throw Error('foreground mask import incomplete');
  if(!await resizeIdlePool(canGpu?baselineWorkers:workerPoolRequested))throw Error('Compute pool busy before depth stage')
  try{
   await run('depth','run_depth',{quality:'low',maxDim:360,maxSources:4,iterations:3,method:'fast'})
   report.depthStats=actualDepthStats(recon.depthSummary)
  }finally{
   report.compute.workerPoolRestored=await resizeIdlePool(baselineWorkers)
  }
  if(!report.compute.workerPoolRestored)throw Error('Could not restore baseline compute pool')
  if(import.meta.env.MODE==='qa'&&opts.qaDepthHash){
   const t=performance.now();report.depthFingerprint=await depthPlaneFingerprints(project);report.qaHashSeconds=(performance.now()-t)/1000
  }
  await run('dense','run_dense',{})
  await run('mesh','run_mesh',{preset:'low',maxTriangles:50000,texture:true,textureQuality:'low'})
  const m=[...recon.clouds].reverse().find(x=>x.kind==='mesh'&&x.texture)||recon.mainMeshCloud
  if(!m||m.count<100)throw Error('mesh insufficient')
  report.triangles=m.count;report.vertices=m.nVerts
  // Do not call a vertex-colour-only mesh a textured reconstruction.
  report.texturePages=m.texture?.pages?.length??0;report.textureBytes=m.texture?.data?.byteLength??0
  if(!m.texture||!m.uv)throw Error('texture missing')
  check();step('export')
  const t=performance.now()
  const geometry=cleanMesh(m,[...cameras.values()]);report.cleanup=geometry.stats??geometry;
  if(geometry.error){report.needsMore=true;report.error=geometry.error;report.elapsedSeconds=(performance.now()-start)/1000;return {report}}
  const {mesh,texture}=geometry;report.triangles=mesh.count;report.vertices=mesh.nVerts;
  const {blob}=await exportMeshFile({mesh,format:'glb',texture,name:'garage-toy'})
  report.stages.export=(performance.now()-t)/1000;report.bytes=blob.size
  report.elapsedSeconds=(performance.now()-start)/1000;step('export',1)
  return {blob,report}
 }catch(e){report.failedStage=stage;report.error=String(e?.message||e);report.elapsedSeconds=(performance.now()-start)/1000;return {report}}
 finally{
  unwatch?.()
  if(project){await deleteTemporaryProject(project,report);if(report.storageCleanup)try{localStorage.removeItem(OWNED+project)}catch{}}
  else report.storageCleanup=true
  try{images.clearAll();sensors.clearSensors();clearProjectStores();releaseIdleWorkers()}catch(e){report.memoryCleanupError=String(e.message||e)}
  running=false
 }
}
