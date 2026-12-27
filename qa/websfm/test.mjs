import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile,readdir,mkdir,writeFile,stat} from 'node:fs/promises'
import {join,resolve,extname} from 'node:path'
import {execSync} from 'node:child_process'
import {createHash} from 'node:crypto'
const dist=resolve(process.argv[2]||'garage-scan-dist'),fixture=resolve(process.argv[3]||'fixture'),out=resolve(process.argv[4]||'reports')
await mkdir(out,{recursive:true})
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),isFixture=u.pathname.startsWith('/qa-fixtures/'),root=isFixture?fixture:dist,p0=resolve(root,'.'+decodeURIComponent(isFixture?u.pathname.slice('/qa-fixtures'.length):u.pathname));if(p0!==root&&!p0.startsWith(root+'/'))throw Error('path');const file=await stat(p0),p=file.isDirectory()?join(p0,'index.html'):p0;const s=await stat(p);if(!s.isFile())throw Error('not file');res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p))}catch{res.writeHead(404);res.end('not found')}})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,route=process.env.WEBSFM_ROUTE||'',scanUrl=base+route+'/garage-scan/index.html';
const all=[];let cameraPlanOk=false,cancelCleanupOk=false,orbitOk=false,crashOk=false,staticOk=false;const cases=(process.env.WEBSFM_CASES||'41').split(',').map(Number);const required=String(process.env.WEBSFM_REQUIRED||cases.at(-1)).split(',').map(Number)
try{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 for(const n of cases){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,acceptDownloads:true})
  const page=await context.newPage();const errors=[];const network=[]
  page.on('pageerror',e=>errors.push(String(e.message)));page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))network.push(r.url())})
  let maxRssKb=0,shot=0;const rss=setInterval(()=>{try{const vals=execSync('ps -eo comm,rss',{encoding:'utf8'}).split('\n').map(l=>l.trim().split(/\s+/)).filter(([c])=>c==='chrome'||c==='chromium').map(([,r])=>Number(r));maxRssKb=Math.max(maxRssKb,vals.reduce((s,v)=>s+v,0))}catch{}},1000)
  const screenshot=async suffix=>{try{await page.screenshot({path:join(out,n+'-'+suffix+'.jpg'),type:'jpeg',quality:75,timeout:10000})}catch{}}
  let poll
  try{
   await page.goto(scanUrl+'?cpu=1'+(n===41?'&qa=1':''),{waitUntil:'domcontentloaded'});await screenshot('start')
   const dir=join(fixture,String(n)),files=(await readdir(dir)).filter(f=>f.endsWith('.jpg')).sort().map(f=>join(dir,f))
   const t0=Date.now();await page.locator('#files').setInputFiles(files)
   poll=setInterval(async()=>{try{console.log('scan',n,'stage:',await page.locator('#stageTitle').textContent(),'elapsed:',await page.locator('#elapsed').textContent())}catch{}if(shot++<4)void screenshot('processing-'+shot)},15000)
   await page.waitForFunction(()=>window.__scanResult!=null,{},{timeout:420000})
   const report=await page.evaluate(()=>window.__scanResult)
   report.crossOriginIsolated=await page.evaluate(()=>crossOriginIsolated);report.uiSeconds=(Date.now()-t0)/1000;report.maxBrowserRssMb=Math.round(maxRssKb/1024);report.browserErrors=errors;report.offOriginRequests=network
   if(report.bytes){await page.waitForFunction(()=>window.__scanPreview===true,{},{timeout:20000});const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);await download.saveAs(join(out,n+'-result.glb'));const b=await readFile(join(out,n+'-result.glb'));report.glbMagic=b.subarray(0,4).toString();report.glbSha256=createHash('sha256').update(b).digest('hex');const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString().trim());report.glbTextures=j.textures?.length??0;report.glbMeshes=j.meshes?.length??0;const pos=j.accessors?.[j.meshes?.[0]?.primitives?.[0]?.attributes?.POSITION];report.glbPositionBounds=pos?{min:pos.min,max:pos.max}:null;}
   if(report.bytes){const d=page.locator('#scanDiagnostic');if(n===41){await d.waitFor({state:'visible'});report.diagnostic=await d.textContent();if(!report.diagnostic.startsWith('WebSfM: wasm · workers 3')||report.depthStats?.backend!=='wasm'||report.depthStats?.nMaps<1||report.gpuRequested!==false)throw Error('actual CPU diagnostic missing')}else if(!await d.isHidden())throw Error('debug line visible by default')}
   await screenshot('result');
   if(report.bytes){
    await page.locator('#save').click();await page.locator('#save').waitFor({state:'hidden',timeout:12000});
    await page.reload();await page.locator('#savedModels .save-row button').first().click();await page.waitForFunction(()=>window.__scanPreview===true,{},{timeout:20000});report.localReopen=true;
    await screenshot('reopened');await page.locator('#model').hover();const box=await page.locator('#model').boundingBox();await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.85,box.y+box.height*.5,{steps:10});await page.mouse.up();await screenshot('rotated');
    if(route){await page.locator('header a').click();await page.locator('#video-scan').waitFor({state:'visible'});await page.locator('#sfm-saved .scan-card').first().waitFor({state:'visible'});await page.locator('#sfm-saved .scan-card img').first().waitFor({state:'visible'});await page.locator('#sfm-saved .scan-card img').first().evaluate(async im=>{await im.decode();if(im.naturalWidth!==180||im.naturalHeight!==180)throw Error('missing real thumbnail')});await screenshot('common-gallery');await page.locator('#sfm-saved .scan-card').first().click();await page.waitForFunction(()=>window.__scanPreview===true,{},{timeout:20000});report.commonGallery=true;await screenshot('gallery-reopened');await page.locator('header a').click();await page.locator('#new').click();await page.locator('#brief-art svg').waitFor({state:'visible'});report.manualMode=true;await page.locator('#brief-back').click();await page.locator('#video-scan').click();await page.locator('#begin').waitFor({state:'visible'});report.separateMode=true;}
   }
   all.push(report);console.log('RESULT',n,JSON.stringify(report))
  }catch(e){all.push({input:n,error:String(e),maxBrowserRssMb:Math.round(maxRssKb/1024),browserErrors:errors,offOriginRequests:network});await screenshot('failed')}
  finally{clearInterval(rss);clearInterval(poll);await context.close();await writeFile(join(out,'summary.json'),JSON.stringify(all,null,2))}
 }
 // Browser camera pipeline with a synthetic canvas; no hardware or real user data.
 const fake=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const fakePage=await fake.newPage();
 try{
  await fakePage.addInitScript(()=>{
   Object.defineProperty(navigator,'mediaDevices',{value:{enumerateDevices:async()=>[],getUserMedia:async()=>{
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;const g=canvas.getContext('2d');let n=0;
    const paint=()=>{g.fillStyle='#eee7d5';g.fillRect(0,0,640,480);g.save();g.translate(320+110*Math.sin(n*.08),240);g.rotate(n*.05);g.fillStyle='#345d91';g.fillRect(-120,-75,240,150);for(let y=-70;y<75;y+=15)for(let x=-110;x<120;x+=15){g.fillStyle=((x+y)%30===0)?'#e0b56d':'#3c8295';g.fillRect(x,y,10,10)}g.restore();n++};paint();const stream=canvas.captureStream(20);const t=setInterval(paint,50);stream.getTracks().forEach(track=>{const stop=track.stop.bind(track);track.stop=()=>{clearInterval(t);stop();window.__scanMockStopped=true}});return stream;
   }}})
  });
  await fakePage.goto(scanUrl+'?cpu=1');await fakePage.locator('#begin').click();await fakePage.locator('#video').waitFor({state:'visible'});await fakePage.waitForFunction(()=>document.querySelector('#video').videoWidth>0);await fakePage.locator('#shot').click();await fakePage.waitForTimeout(6000);await fakePage.locator('#takeBack').click();await fakePage.waitForFunction(()=>window.__scanVideoPlan!=null,{},{timeout:90000});const plan=await fakePage.evaluate(()=>({...window.__scanVideoPlan,trackStopped:!!window.__scanMockStopped}));
  cameraPlanOk=!!plan.trackStopped&&plan.selected>=2;console.log('SYNTHETIC CAMERA',JSON.stringify(plan));await writeFile(join(out,'synthetic-camera.json'),JSON.stringify(plan,null,2));await fakePage.screenshot({path:join(out,'synthetic-camera.jpg'),type:'jpeg',quality:75});
 }catch(e){await writeFile(join(out,'synthetic-camera.json'),JSON.stringify({error:String(e)},null,2));console.log('SYNTHETIC CAMERA ERROR',String(e))}finally{await fake.close()}
 // A motion-free recording must not be padded to 24 photographs.
 const still=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const stillPage=await still.newPage();
 try{
  await stillPage.addInitScript(()=>{Object.defineProperty(navigator,'mediaDevices',{value:{enumerateDevices:async()=>[],getUserMedia:async()=>{const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;const g=canvas.getContext('2d');const paint=()=>{g.fillStyle='#eee7d5';g.fillRect(0,0,640,480);g.fillStyle='#345d91';g.fillRect(200,150,240,150);for(let y=155;y<290;y+=15)for(let x=205;x<430;x+=15){g.fillStyle=((x+y)%30===0)?'#e0b56d':'#3c8295';g.fillRect(x,y,10,10)}};paint();const stream=canvas.captureStream(20);const timer=setInterval(paint,50);stream.getTracks().forEach(track=>{const stop=track.stop.bind(track);track.stop=()=>{clearInterval(timer);stop()}});return stream}}})});
  await stillPage.goto(scanUrl+'?cpu=1');await stillPage.locator('#begin').click();await stillPage.waitForFunction(()=>document.querySelector('#video').videoWidth>0);await stillPage.locator('#shot').click();await stillPage.waitForTimeout(5000);await stillPage.locator('#takeBack').click();await stillPage.waitForFunction(()=>window.__scanVideoPlan!=null,{},{timeout:90000});const plan=await stillPage.evaluate(()=>window.__scanVideoPlan);staticOk=plan.selected<4&&!await stillPage.evaluate(()=>window.__scanResult!=null);console.log('STATIONARY CAMERA',staticOk,JSON.stringify(plan));
 }catch(e){console.log('STATIONARY CAMERA ERROR',String(e))}finally{await still.close()}
 // Simulated full 40 s orbit from the independent synthetic fixture, no
 // uploads or file input in this flow; real MediaRecorder and automatic handoff.
 const orbit=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true});
 const orbitPage=await orbit.newPage();let orbitEvidence={};const orbitNetwork=[];
 orbitPage.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))orbitNetwork.push(r.url())});
 try{
  const names=(await readdir(join(fixture,'48'))).filter(x=>x.endsWith('.jpg')).sort();
  await orbitPage.addInitScript(async({urls})=>{
   Object.defineProperty(navigator,'mediaDevices',{value:{enumerateDevices:async()=>[],getUserMedia:async()=>{
    const frames=await Promise.all(urls.map(url=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=url})));
    const canvas=document.createElement('canvas'),w=frames[0].naturalWidth,h=frames[0].naturalHeight,k=Math.min(1,1200/Math.max(w,h));canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);
    const g=canvas.getContext('2d');const start=performance.now();let i=0;
    const paint=()=>{i=Math.min(frames.length-1,Math.floor((performance.now()-start)/824));g.drawImage(frames[i],0,0,canvas.width,canvas.height)};
    paint();const stream=canvas.captureStream(20);const timer=setInterval(paint,50);stream.getTracks().forEach(track=>{const stop=track.stop.bind(track);track.stop=()=>{clearInterval(timer);stop();window.__scanMockStopped=true}});return stream;
   }}})
  },{urls:names.map(n=>base+'/qa-fixtures/48/'+encodeURIComponent(n))});
  await orbitPage.goto(scanUrl+'?cpu=1');await orbitPage.locator('#begin').click();await orbitPage.waitForFunction(()=>document.querySelector('#video').videoWidth>0,{},{timeout:30000});
  const t0=Date.now();await orbitPage.locator('#shot').click();
  await orbitPage.waitForFunction(()=>window.__scanVideoPlan!=null,{},{timeout:150000});const plan=await orbitPage.evaluate(()=>({...window.__scanVideoPlan,trackStopped:!!window.__scanMockStopped}));orbitEvidence.plan=plan;console.log('ORBIT PLAN',JSON.stringify(plan));
  if(!plan.trackStopped||plan.selected<24)throw Error('automatic camera handoff needs at least 24 usable views');
  await orbitPage.waitForFunction(()=>window.__scanResult!=null,{},{timeout:420000});const report=await orbitPage.evaluate(()=>window.__scanResult);orbitEvidence.report=report;orbitEvidence.seconds=(Date.now()-t0)/1000;
  if(!report.bytes||!report.storageCleanup||report.triangles<100)throw Error('camera reconstruction did not yield textured mesh');
  await orbitPage.waitForFunction(()=>window.__scanPreview===true,{},{timeout:20000});await orbitPage.screenshot({path:join(out,'orbit-result.jpg'),type:'jpeg',quality:75});
  const [dl]=await Promise.all([orbitPage.waitForEvent('download'),orbitPage.locator('#download').click()]);await dl.saveAs(join(out,'orbit-result.glb'));const b=await readFile(join(out,'orbit-result.glb')),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString().trim());orbitEvidence.glbTextures=j.textures?.length??0;
  await orbitPage.locator('#save').click();await orbitPage.locator('#save').waitFor({state:'hidden',timeout:12000});
  await orbitPage.locator('header a').click();await orbitPage.locator('#sfm-saved .scan-card img').first().evaluate(async im=>{await im.decode();if(im.naturalWidth!==180||im.naturalHeight!==180)throw Error('missing real thumbnail')});await orbitPage.screenshot({path:join(out,'orbit-gallery.jpg'),type:'jpeg',quality:75});await orbitPage.locator('#sfm-saved .scan-card').first().click();await orbitPage.waitForFunction(()=>window.__scanPreview===true,{},{timeout:20000});const box=await orbitPage.locator('#model').boundingBox();await orbitPage.mouse.move(box.x+box.width*.3,box.y+box.height*.5);await orbitPage.mouse.down();await orbitPage.mouse.move(box.x+box.width*.95,box.y+box.height*.5,{steps:10});await orbitPage.mouse.up();await orbitPage.screenshot({path:join(out,'orbit-rotated.jpg'),type:'jpeg',quality:75});orbitEvidence.reopened=true;orbitOk=orbitEvidence.glbTextures>0&&!orbitNetwork.length;
 }catch(e){orbitEvidence.error=String(e);try{await orbitPage.screenshot({path:join(out,'orbit-failed.jpg'),type:'jpeg',quality:75})}catch{}}finally{console.log('ORBIT RESULT',orbitOk,JSON.stringify(orbitEvidence));await writeFile(join(out,'orbit-result.json'),JSON.stringify({ok:orbitOk,...orbitEvidence,network:orbitNetwork},null,2));await orbit.close()}
 // Verify actual original-image files exist before cancelling; check exact
 // directory deletion after abort and reload, while unrelated files survive.
 const cancelled=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const cancelPage=await cancelled.newPage();let cancelEvidence={};
 try{
  await cancelPage.goto(scanUrl+'?cpu=1');
  await cancelPage.evaluate(async()=>{const root=await navigator.storage.getDirectory(),web=await root.getDirectoryHandle('websfm',{create:true}),projects=await web.getDirectoryHandle('projects',{create:true}),sentinel=await projects.getDirectoryHandle('qa-unrelated-sentinel',{create:true}),file=await sentinel.getFileHandle('keep.txt',{create:true}),w=await file.createWritable();await w.write('keep me');await w.close()});
  const dir=join(fixture,String(cases[0])),files=(await readdir(dir)).filter(f=>f.endsWith('.jpg')).sort().map(f=>join(dir,f));
  await cancelPage.locator('#files').setInputFiles(files);
  await cancelPage.waitForFunction(()=>['Ищу детали игрушки…','Соединяю ракурсы…'].includes(document.querySelector('#stageTitle')?.textContent),{},{timeout:30000});
  const before=await cancelPage.evaluate(async()=>{const root=await navigator.storage.getDirectory(),web=await root.getDirectoryHandle('websfm'),projects=await web.getDirectoryHandle('projects');const dirs=[];for await(const [id,d] of projects.entries()){if(id==='qa-unrelated-sentinel'||d.kind!=='directory')continue;let count=0,bytes=0;try{for await(const [name,h] of (await d.getDirectoryHandle('images')).entries()){if(h.kind==='file'&&/^[a-f0-9-]{36}$/i.test(name)){count++;bytes+=(await h.getFile()).size}}}catch{}dirs.push({id,count,bytes})}return dirs});
  await cancelPage.locator('#cancel').click();
  await cancelPage.waitForFunction(()=>window.__scanLastCleanup!==undefined,{},{timeout:90000});
  const detail=await cancelPage.evaluate(()=>({cleanup:window.__scanLastCleanup,report:window.__scanCleanupReport}));
  await cancelPage.reload();
  const after=await cancelPage.evaluate(async()=>{const root=await navigator.storage.getDirectory(),web=await root.getDirectoryHandle('websfm'),projects=await web.getDirectoryHandle('projects');const ids=[];for await(const id of projects.keys())ids.push(id);const sentinel=await projects.getDirectoryHandle('qa-unrelated-sentinel');const keep=await(await(await sentinel.getFileHandle('keep.txt')).getFile()).text();return {ids,keep}});
  cancelEvidence={before,after,detail};
  const owned=before.find(x=>x.id===detail.report?.projectId);
  cancelCleanupOk=detail.cleanup===true&&owned?.count===files.length&&owned?.bytes>0&&!after.ids.includes(owned.id)&&after.keep==='keep me';
  console.log('CANCEL CLEANUP',cancelCleanupOk,JSON.stringify(cancelEvidence))
 }catch(e){cancelEvidence.error=String(e);console.log('CANCEL ERROR',String(e))}finally{await cancelled.close();await writeFile(join(out,'cancel-cleanup.json'),JSON.stringify({ok:cancelCleanupOk,...cancelEvidence},null,2))}
 // Renderer hard-crash after ingest: active-tab lease must prevent early
 // recovery, then the new tab removes only the owned temporary project.
 const crashed=await browser.newContext({viewport:{width:390,height:844}},);let crashEvidence={};
 try{
  const victim=await crashed.newPage();await victim.goto(scanUrl+'?cpu=1');
  const savedBytes=[...(await readFile(join(out,cases[0]+'-result.glb')))];const savedId=await victim.evaluate(async({bytes,url})=>{const{saveScan}=await import(url);return saveScan(new Blob([new Uint8Array(bytes)],{type:'model/gltf-binary'}))},{bytes:savedBytes,url:base+'/garage/lab/scan/storage-websfm.mjs'});
  crashEvidence.savedId=savedId;
  await victim.evaluate(async()=>{const root=await navigator.storage.getDirectory(),web=await root.getDirectoryHandle('websfm',{create:true}),projects=await web.getDirectoryHandle('projects',{create:true}),sentinel=await projects.getDirectoryHandle('qa-unrelated-sentinel',{create:true}),file=await sentinel.getFileHandle('keep.txt',{create:true}),w=await file.createWritable();await w.write('keep me');await w.close()});
  const paths=(await readdir(join(fixture,String(cases[0])))).filter(f=>f.endsWith('.jpg')).sort().map(f=>join(fixture,String(cases[0]),f));await victim.locator('#files').setInputFiles(paths);
  await victim.waitForFunction(()=>['Ищу детали игрушки…','Соединяю ракурсы…'].includes(document.querySelector('#stageTitle')?.textContent),{},{timeout:30000});
  const owned=await victim.evaluate(async()=>{const key=Object.keys(localStorage).find(k=>k.startsWith('garage-websfm-temporary-v1:')),id=key?.split(':').at(-1);const root=await navigator.storage.getDirectory(),web=await root.getDirectoryHandle('websfm'),projects=await web.getDirectoryHandle('projects'),dir=await projects.getDirectoryHandle(id),images=await dir.getDirectoryHandle('images');let count=0;for await(const [n,h] of images.entries())if(h.kind==='file'&&/^[a-f0-9-]{36}$/i.test(n))count++;return {id,count,key}});
  crashEvidence.owned=owned;
  const observer=await crashed.newPage();await observer.goto(scanUrl+'?cpu=1');await observer.waitForFunction(()=>window.__scanRecovery!=null,{},{timeout:30000});crashEvidence.busy=await observer.evaluate(()=>window.__scanRecovery.busy===true);if(!crashEvidence.busy)throw Error('active tab not protected');
  const cdp=await crashed.newCDPSession(victim);const didCrash=new Promise(ok=>victim.once('crash',ok));void cdp.send('Page.crash').catch(()=>{});await didCrash;await victim.close().catch(()=>{});
  await observer.reload();await observer.waitForFunction(()=>window.__scanRecovery!=null,{},{timeout:90000});crashEvidence.recovery=await observer.evaluate(()=>window.__scanRecovery);
  crashEvidence.after=await observer.evaluate(async({key})=>{const root=await navigator.storage.getDirectory(),web=await root.getDirectoryHandle('websfm'),projects=await web.getDirectoryHandle('projects'),ids=[];for await(const id of projects.keys())ids.push(id);const sentinel=await projects.getDirectoryHandle('qa-unrelated-sentinel');return {ids,keep:await(await(await sentinel.getFileHandle('keep.txt')).getFile()).text(),marker:localStorage.getItem(key)}},owned);
  crashEvidence.savedSurvives=await observer.evaluate(async({url,id,size})=>{const{readScan}=await import(url),record=await readScan(id);return record?.blob?.size===size},{url:base+'/garage/lab/scan/storage-websfm.mjs',id:savedId,size:savedBytes.length});
  crashOk=crashEvidence.savedSurvives&&owned.count===paths.length&&crashEvidence.busy&&crashEvidence.recovery.recovered===1&&!crashEvidence.after.ids.includes(owned.id)&&!crashEvidence.after.marker&&crashEvidence.after.keep==='keep me';
 }catch(e){crashEvidence.error=String(e)}finally{console.log('CRASH CLEANUP',crashOk,JSON.stringify(crashEvidence));await writeFile(join(out,'crash-cleanup.json'),JSON.stringify({ok:crashOk,...crashEvidence},null,2));await crashed.close()}
 await browser.close()
}finally{server.close()}
console.log(JSON.stringify(all,null,2))
const knownGLB={41:'c58a1f74f5ded74d407d7705887c8b798c10acea1cf5a1d0671f8cc59c84dca4',48:'44f325ca145d90d72df64e269f1057873c6a7cbff3147a025442c71ec74007ce'};
for(const n of required){const long=all.find(r=>r.input===n);if(long?.depthStats?.workers!==3||long?.glbSha256!==knownGLB[n]){console.log('PRODUCTION QUALITY GATE mismatch',n,long?.depthStats?.workers,long?.glbSha256);process.exitCode=1}if(!long?.storageCleanup||!long?.localReopen||!long?.bytes||long.glbMagic!=='glTF'||!long.glbTextures||long.triangles<100||long.offOriginRequests.length||(route&&(!long.commonGallery||!long.manualMode||!long.separateMode)))process.exitCode=1}

if(process.env.WEBSFM_FULL_QA==='1'&&(!cameraPlanOk||!cancelCleanupOk||!orbitOk||!crashOk||!staticOk))process.exitCode=1
