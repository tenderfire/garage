import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile,mkdir,writeFile,stat} from 'node:fs/promises'
import {join,resolve,extname} from 'node:path'
import assert from 'node:assert/strict'
const dist=resolve(process.argv[2]),out=resolve(process.argv[3])
await mkdir(out,{recursive:true})
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),p0=resolve(dist,'.'+decodeURIComponent(u.pathname));if(p0!==dist&&!p0.startsWith(dist+'/'))throw Error('path');const s=await stat(p0),p=s.isDirectory()?join(p0,'index.html'):p0;res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p))}catch{res.writeHead(404);res.end('not found')}})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,scanUrl=base+'/garage/lab/scan-sfm/garage-scan/index.html'
const report={};let browser
try{
 browser=await chromium.launch({channel:'chrome',headless:true})
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,acceptDownloads:true})
 const page=await ctx.newPage(),errors=[],off=[],fixtureRequests=[]
 page.on('pageerror',e=>errors.push(String(e.message)));page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))off.push(r.url());if(r.url().includes('/qa-fixture/pot/'))fixtureRequests.push(r.url())})
 const shot=async n=>page.screenshot({path:join(out,n+'.jpg'),type:'jpeg',quality:75})
 for(const query of ['','?qa=1','?fixture=pot']){
  await page.goto(scanUrl+query,{waitUntil:'domcontentloaded'});await page.locator('#load').waitFor({state:'visible'})
  assert.equal(await page.locator('#qaFixture').count(),0,'fixture button leaked into default UI')
  assert.ok(await page.locator('#begin').isVisible());assert.ok(await page.locator('#files').isHidden())
  assert.ok(await page.locator('#scanDiagnostic').isHidden());assert.equal(fixtureRequests.length,0,'default route fetched fixture')
 }
 report.defaultUi=true;await shot('qa12-default')
 await page.goto(base+'/garage/lab/scan/',{waitUntil:'domcontentloaded'})
 assert.ok(await page.locator('#new').isVisible());assert.ok(await page.locator('#video-scan').isVisible());report.galleryModes=true
 await page.goto(scanUrl+'?qa=1&fixture=pot&cpu=1',{waitUntil:'domcontentloaded'})
 const t0=Date.now();await page.locator('#qaFixture').click()
 await page.waitForFunction(()=>window.__qaFixture?.count===41,{},{timeout:120000})
 await page.waitForFunction(()=>window.__scanResult!=null,{},{timeout:420000})
 Object.assign(report,await page.evaluate(()=>window.__scanResult));report.uiSeconds=(Date.now()-t0)/1000;report.fixtureRequests=fixtureRequests.length
 assert.equal(report.input,41);assert.ok(report.registered>=39,'registered views regression');assert.ok(report.storageCleanup)
 assert.ok(report.bytes>0&&report.triangles>=100);assert.equal(report.depthStats?.backend,'wasm');assert.equal(report.gpuRequested,false)
 await page.waitForFunction(()=>window.__scanPreview===true,{},{timeout:20000})
 const diagnostic=page.locator('#scanDiagnostic');await diagnostic.waitFor({state:'visible'});report.diagnostic=await diagnostic.textContent();assert.ok(report.diagnostic.startsWith('WebSfM: wasm'))
 assert.equal(fixtureRequests.filter(u=>u.endsWith('.jpg')).length,41);assert.equal(new Set(fixtureRequests.filter(u=>u.endsWith('.jpg'))).size,41)
 const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);await dl.saveAs(join(out,'qa12-result.glb'))
 const b=await readFile(join(out,'qa12-result.glb'));assert.equal(b.subarray(0,4).toString(),'glTF');const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString().trim());report.glbTextures=j.textures?.length??0;assert.ok(report.glbTextures>0)
 await shot('qa12-result');await page.locator('#save').click();await page.locator('#save').waitFor({state:'hidden',timeout:12000});
 await page.locator('header a').click();await page.locator('#sfm-saved .scan-card img').first().evaluate(async im=>{await im.decode();assertImage(im);function assertImage(x){if(x.naturalWidth!==180||x.naturalHeight!==180)throw Error('missing real thumbnail')}})
 await page.locator('#sfm-saved .scan-card').first().click();await page.waitForFunction(()=>window.__scanPreview===true,{},{timeout:20000});report.localReopen=true
 await shot('qa12-reopened');const box=await page.locator('#model').boundingBox();await page.mouse.move(box.x+box.width*.3,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.85,box.y+box.height*.5,{steps:10});await page.mouse.up();await shot('qa12-rotated')
 report.offOriginRequests=off;report.browserErrors=errors;assert.equal(off.length,0);assert.equal(errors.length,0)
 console.log('QA12 RESULT',JSON.stringify(report));await ctx.close()
}catch(e){report.error=String(e);console.log('QA12 FAILURE',JSON.stringify(report));process.exitCode=1}
finally{await writeFile(join(out,'summary.json'),JSON.stringify(report,null,2));await browser?.close();server.close()}
