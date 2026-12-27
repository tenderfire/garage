// CPU A/B on one running browser/node and identical ordered files. The app
// MUST be built with --mode qa so qaWorkers takes effect. No uploads; uses
// the same publicly licensed fixtures as the scanner's production QA.
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile,readdir,mkdir,writeFile,stat} from 'node:fs/promises'
import {join,resolve,extname} from 'node:path'
import {execSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const dist=resolve(process.argv[2]||'garage-scan-dist'),fixture=resolve(process.argv[3]||'fixture'),out=resolve(process.argv[4]||'perf-reports')
await mkdir(out,{recursive:true})
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1'),p0=resolve(dist,'.'+decodeURIComponent(u.pathname))
 if(p0!==dist&&!p0.startsWith(dist+'/'))throw Error('path')
 const f=await stat(p0),p=f.isDirectory()?join(p0,'index.html'):p0,b=await stat(p)
 if(!b.isFile())throw Error('not file')
 res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p))
}catch{res.writeHead(404);res.end('not found')}})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const base='http://127.0.0.1:'+server.address().port,route=process.env.WEBSFM_ROUTE||'',scanUrl=base+route+'/garage-scan/index.html'
const cases=(process.env.WEBSFM_CASES||'41,48').split(',').map(Number)
function glbHashes(glb,j){
 const jsonLen=glb.readUInt32LE(12),offset=20+jsonLen
 if(glb.readUInt32LE(offset+4)!==0x004e4942)throw Error('missing BIN chunk')
 const bin=glb.subarray(offset+8,offset+8+glb.readUInt32LE(offset))
 const bytes=createHash('sha256'),geometry=createHash('sha256')
 // Hash the actual accessors, excluding arbitrary JSON metadata/container date.
 // WebSfM exports packed buffers; handle byteStride too.
 const dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},componentBytes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}
 for(const mesh of j.meshes??[])for(const primitive of mesh.primitives??[]){
  const attrs=Object.entries(primitive.attributes??{}).sort(([a],[b])=>a.localeCompare(b))
  if(primitive.indices!=null)attrs.push(['INDICES',primitive.indices])
  for(const [name,idx] of attrs){const a=j.accessors[idx],v=j.bufferViews[a.bufferView];if(a.sparse)throw Error('unexpected sparse GLB accessor')
   const size=dims[a.type]*componentBytes[a.componentType],stride=v.byteStride??size,begin=(v.byteOffset??0)+(a.byteOffset??0)
   if(!size||begin+(a.count-1)*stride+size>bin.length)throw Error('invalid GLB accessor')
   geometry.update(JSON.stringify([name,a.type,a.componentType,a.count]))
   for(let i=0;i<a.count;i++){const start=begin+i*stride;geometry.update(bin.subarray(start,start+size))}
  }
 }
 return {binarySha256:bytes.update(bin).digest('hex'),geometrySha256:geometry.digest('hex')}
}
const results=[]
let browser
try{
 browser=await chromium.launch({channel:'chrome',headless:true})
 const cpuInfo=await browser.newPage().then(async p=>{try{return await p.evaluate(()=>({cores:navigator.hardwareConcurrency,mem:navigator.deviceMemory}))}finally{await p.close()}})
 // Same physical runner, genuine hardware limits, no mocking core count.
 const candidate=Math.min(4,Math.max(1,cpuInfo.cores-1))
 if(candidate<=2)throw Error('runner too small for 2 vs 3/4 comparison: '+JSON.stringify(cpuInfo))
 console.log('PERF RUNNER',JSON.stringify(cpuInfo),'candidate',candidate)
 for(const [ci,n] of cases.entries()){
  // Reverse order on second fixture to reduce warm-cache/order bias.
  const pools=ci%2?[candidate,2,2]:[2,candidate,2]
  const dir=join(fixture,String(n)),files=(await readdir(dir)).filter(f=>f.endsWith('.jpg')).sort().map(f=>join(dir,f))
  const hash=createHash('sha256');for(const file of files)hash.update(await readFile(file))
  const inputSha=hash.digest('hex')
  for(const [runIndex,workers] of pools.entries()){
   const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,acceptDownloads:true})
   const page=await context.newPage(),errors=[],network=[]
   page.on('pageerror',e=>errors.push(String(e.message)))
   page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))network.push(r.url())})
   let maxRssKb=0,baseRssKb=0
   function rss(){const rows=execSync('ps -eo comm,rss',{encoding:'utf8'}).split('\n').map(l=>l.trim().split(/\s+/)).filter(([c])=>c==='chrome'||c==='chromium');return rows.reduce((s,[,v])=>s+Number(v),0)}
   try{baseRssKb=rss()}catch{}
   const tick=setInterval(()=>{try{maxRssKb=Math.max(maxRssKb,rss())}catch{}},1000)
   const id=n+'-cpu'+workers+(runIndex===2?'-repeat':'')
   try{
    await page.goto(scanUrl+'?cpu=1&qa=1&qaWorkers='+workers,{waitUntil:'domcontentloaded'})
    const t0=Date.now();await page.locator('#files').setInputFiles(files)
    await page.waitForFunction(()=>window.__scanResult!=null,{},{timeout:420000})
    const report=await page.evaluate(()=>window.__scanResult)
    report.wallSeconds=(Date.now()-t0)/1000
    report.baseRssMb=Math.round(baseRssKb/1024);report.maxRssMb=Math.round(maxRssKb/1024)
    report.rssDeltaMb=Math.round(Math.max(0,maxRssKb-baseRssKb)/1024)
    report.inputSha=inputSha;report.runner=cpuInfo;report.requestedWorkers=workers;report.browserErrors=errors;report.offOriginRequests=network
    if(report.bytes){
     await page.waitForFunction(()=>window.__scanPreview===true,{},{timeout:20000})
     await page.locator('#scanDiagnostic').waitFor({state:'visible'})
     report.diagnostics=await page.locator('#scanDiagnostic').textContent()
     await page.screenshot({path:join(out,id+'-front.jpg'),type:'jpeg',quality:90})
     const b=await page.locator('#model').boundingBox();await page.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await page.mouse.down();await page.mouse.move(b.x+b.width*.85,b.y+b.height*.5,{steps:10});await page.mouse.up()
     await page.screenshot({path:join(out,id+'-rotated.jpg'),type:'jpeg',quality:90})
     const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);await download.saveAs(join(out,id+'.glb'))
     const glb=await readFile(join(out,id+'.glb')),j=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString().trim())
     report.glb={magic:glb.subarray(0,4).toString(),textures:j.textures?.length??0,meshes:j.meshes?.length??0,sha256:createHash('sha256').update(glb).digest('hex'),...glbHashes(glb,j)}
     const pos=j.accessors?.[j.meshes?.[0]?.primitives?.[0]?.attributes?.POSITION];report.glb.positionBounds=pos?{min:pos.min,max:pos.max}:null
    }
    const ok=report.compute?.workerPoolRequested===workers&&report.compute?.workerPoolRestored===true&&report.depthFingerprint?.count===report.depthStats?.nMaps&&report.depthStats?.backend==='wasm'&&report.depthStats?.workers===workers&&report.storageCleanup&&report.glb?.magic==='glTF'&&report.glb?.textures>0&&report.triangles>=100&&!errors.length&&!network.length
    results.push({id,ok,report})
    console.log('PERF RESULT',id,JSON.stringify({ok,stages:report.stages,processingSeconds:report.processingSeconds,depthStats:report.depthStats,depthFingerprint:report.depthFingerprint,qaHashSeconds:report.qaHashSeconds,registered:report.registered,triangles:report.triangles,cleanup:report.cleanup,glb:report.glb,wallSeconds:report.wallSeconds,maxRssMb:report.maxRssMb,rssDeltaMb:report.rssDeltaMb,inputSha}))
   }catch(e){results.push({id,ok:false,error:String(e)});try{await page.screenshot({path:join(out,id+'-failed.jpg'),type:'jpeg'})}catch{}}
   finally{clearInterval(tick);await context.close();await writeFile(join(out,'performance-summary.json'),JSON.stringify(results,null,2))}
  }
 }
 const pairs=cases.map(n=>{
  const a=results.find(r=>r.id===n+'-cpu2'),b=results.find(r=>r.id===n+'-cpu'+candidate),ra=a?.report,rb=b?.report
  const depthSpeedup=ra?.stages?.depth/rb?.stages?.depth
  const totalSpeedup=(ra?.processingSeconds-ra?.qaHashSeconds)/(rb?.processingSeconds-rb?.qaHashSeconds)
  // The workers should process identical maps; this change alters concurrency,
  // not geometry parameters. Require exact output geometry and binary textures.
  // If a baseline rerun is itself non-deterministic, investigate/compare metrics
  // and visuals before a release; do not silently loosen these gates.
  const repeat=results.find(r=>r.id===n+'-cpu2-repeat'),rr=repeat?.report
  const comparable=!!(a?.ok&&b?.ok&&ra.inputSha===rb.inputSha&&ra.depthFingerprint.planesSha256===rb.depthFingerprint.planesSha256&&rb.registered===ra.registered&&
   rb.depthStats.nMaps===ra.depthStats.nMaps&&rb.depthStats.medianCoveragePct===ra.depthStats.medianCoveragePct&&
   rb.depthStats.medianCostMedian===ra.depthStats.medianCostMedian&&rb.triangles===ra.triangles&&
   rb.glb.meshes===ra.glb.meshes&&rb.glb.geometrySha256===ra.glb.geometrySha256&&
   rb.glb.binarySha256===ra.glb.binarySha256)
  return {n,baselineWorkers:2,candidateWorkers:candidate,comparable,depthSpeedup,totalSpeedup,
   rssDeltaMb:[ra?.rssDeltaMb,rb?.rssDeltaMb],exactGLB:ra?.glb?.sha256===rb?.glb?.sha256,
   exactBinary:ra?.glb?.binarySha256===rb?.glb?.binarySha256,exactGeometry:ra?.glb?.geometrySha256===rb?.glb?.geometrySha256,
   depthPlanesEqual:ra?.depthFingerprint?.planesSha256===rb?.depthFingerprint?.planesSha256,
   cameraEqual:ra?.depthFingerprint?.cameraSha256===rb?.depthFingerprint?.cameraSha256,
   baselineRepeat:{ok:repeat?.ok,exactBinary:ra?.glb?.binarySha256===rr?.glb?.binarySha256,exactGeometry:ra?.glb?.geometrySha256===rr?.glb?.geometrySha256,depthPlanesEqual:ra?.depthFingerprint?.planesSha256===rr?.depthFingerprint?.planesSha256,cameraEqual:ra?.depthFingerprint?.cameraSha256===rr?.depthFingerprint?.cameraSha256,processingSeconds:rr?.processingSeconds,depthSeconds:rr?.stages?.depth},
   registered:[ra?.registered,rb?.registered],maps:[ra?.depthStats?.nMaps,rb?.depthStats?.nMaps],
   triangles:[ra?.triangles,rb?.triangles],coveragePct:[ra?.depthStats?.medianCoveragePct,rb?.depthStats?.medianCoveragePct],
   medianCost:[ra?.depthStats?.medianCostMedian,rb?.depthStats?.medianCostMedian]}
 })
 console.log('PERF A/B',JSON.stringify(pairs));await writeFile(join(out,'performance-comparison.json'),JSON.stringify(pairs,null,2))
 if(!pairs.every(p=>p.comparable&&p.totalSpeedup>=1.1&&p.depthSpeedup>=1.1))process.exitCode=1
}finally{await browser?.close();server.close()}
