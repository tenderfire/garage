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
import {exportMeshFile} from '../src/workers/computeClient.js'
import '../src/stores/useLogStore.js'
import '../src/stores/useMeasurementsStore.js'
import '../src/stores/useScaleBarsStore.js'
import '../src/stores/useWorkflowsStore.js'
installBrowserCoreIo()
setActivePinia(createPinia())
const projects=useProjectsStore(),images=useImagesStore(),recon=useReconstructionStore(),matches=useMatchesStore()
useSensorsStore()
const host=usePipelineHost(),p=host.pipeline
bindConsole({env:host.consoleEnv})
const api=installScriptApi(window)
const compute=useComputeSettings()
let running=false,cancelled=false
export function cancel(){cancelled=true;p.cancelRun()}
export async function reconstruct(files,onStage=()=>{},opts={}){
 if(running)throw Error('already running')
 running=true;cancelled=false
 let project,stage='ingest',unwatch
 const report={input:files.length,stages:{},registered:0,triangles:0,texturePages:0,textureBytes:0,elapsedSeconds:0}
 const start=performance.now(), check=()=>{if(cancelled)throw Error('cancelled')}
 const step=(id,ratio=null)=>{stage=id;onStage({id,ratio,report:{...report}})}
 try{
  // Restrict to classical SIFT: no learned models or third party service.
  const canGpu=opts.gpu!==false&&!!(await navigator.gpu?.requestAdapter().catch(()=>null))
  report.gpu=canGpu
  compute.setUseGpu(canGpu);compute.setWorkerCount(2);compute.setMemBudgetGb(1)
  await projects.loadIndex()
  // Only projects created by this private scanner are touched.
  for(const old of projects.projects.filter(x=>x.name?.startsWith('Garage scan temporary ')))try{await projects.deleteProjectById(old.id)}catch{}
  await projects.createProject('Garage scan temporary '+Date.now(),'object')
  project=projects.currentProjectId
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
  const counts=images.images.map(x=>x.kpCount??0).sort((a,b)=>a-b);report.features={min:counts[0],median:counts[Math.floor(counts.length/2)],max:counts.at(-1),total:counts.reduce((s,n)=>s+n,0)}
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
  await run('depth','run_depth',{quality:'low',maxDim:360,maxSources:4,iterations:3,method:'fast'})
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
  const mesh={nVerts:m.nVerts,count:m.count,pos:m.pos.slice(),idx:m.idx.slice(),uv:m.uv.slice(),...(m.col?{col:m.col.slice()}:{} )}
  const texture={data:m.texture.data.slice(),pages:m.texture.pages.map(p=>({...p})),groups:m.texture.groups.map(g=>({...g}))}
  const {blob}=await exportMeshFile({mesh,format:'glb',texture,name:'garage-toy'})
  report.stages.export=(performance.now()-t)/1000;report.bytes=blob.size
  report.elapsedSeconds=(performance.now()-start)/1000;step('export',1)
  return {blob,report}
 }catch(e){report.failedStage=stage;report.error=String(e?.message||e);report.elapsedSeconds=(performance.now()-start)/1000;return {report}}
 finally{unwatch?.();if(project){try{await flushPersistence();await projects.deleteProjectById(project)}catch{}}running=false}
}
