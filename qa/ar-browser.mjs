// Browser QA through the real compiled/static garage entry point and real GLBs.
// A test-only response hook exposes assembled clones; no QA global is shipped.
// Synthetic XR poses exercise the normal AR button, anchor and pointer route UI.
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import {readFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const port=process.env.QA_PORT||8091,url=`http://127.0.0.1:${port}`;
const server=spawn('python3',['-m','http.server',port,'--bind','127.0.0.1'],{stdio:'ignore'});let browser;
const tests=[];
const appended=`
window.__arQaReady=()=>!!renderer&&!loading&&!working&&!!loaded;
window.__arQaIds=()=>names.filter(id=>!isLocal(id));
window.__arQaExtras=id=>newVehicles[id]?.extras||[];
window.__arQaSelect=async(id,options={})=>{const s=makeState(id);Object.assign(s,options);await loadCar(id,s,true);return loaded===id;};
window.__arQaAssembly=async()=>{
 const {cloneAssembled}=await import('./ar-live/assembled.mjs?v=44-ar-catalog');
 const {drivingRig}=await import('./ar-live/ar-driving.mjs?v=44-ar-catalog');
 const a=arAssembly(),source=new Map();car.updateMatrixWorld(true);
 for(const row of Object.values(wheelGroups))for(const w of row)source.set(w,w.matrixWorld.clone());
 const snapshot=cloneAssembled(a),rig=drivingRig(snapshot.model,snapshot.wheels,a.maxSteerDegrees,{vehicleId:a.vehicleId,tow:snapshot.tow,bodyBounds:snapshot.bodyBounds});
 if(!rig){snapshot.dispose();throw Error('Missing rig '+loaded);}
 try{
  const originalCount=Object.values(wheelGroups).flat().length,count=rig.wheels.length,first={...rig.driver.state},targets=[{x:first.x,z:.18},{x:.14,z:.27},{x:.2,z:.18}],ok=rig.driver.route(targets),planned=rig.driver.path.map(x=>({ds:x.ds,k:x.k}));
  let ticks=0,turn=0;
  if(ok)while(rig.driver.path.length&&ticks++<6000){rig.apply(.04,true);for(const w of rig.wheels)turn=Math.max(turn,Math.abs(w.steer.rotation.y));}
  car.updateMatrixWorld(true);
  return {id:loaded,kind:rig.kind,count,originalCount,tow:!!rig.towPivot,ok,ticks,turn,stop:rig.driver.reason,error:Math.hypot(rig.driver.state.x-.2,rig.driver.state.z-.18),unchanged:[...source].every(([w,m])=>w.matrixWorld.elements.every((v,i)=>Math.abs(v-m.elements[i])<1e-8)),wheelChoice:state.wheels,extra:state.extra,...(rig.towPivot?{towDiagnostics:{planned,initial:first,final:rig.driver.state,reason:rig.driver.lastRejection||'',geometry:rig.zone.trailer,maxK:rig.driver.maxK}}:{})};
 }finally{rig.dispose();snapshot.dispose();}
};
window.__arQaStartXR=()=>{
 const overlay=document.querySelector('#xr-overlay'),pCam=new THREE.PerspectiveCamera(54,overlay.clientWidth/Math.max(1,overlay.clientHeight),.01,10);
 pCam.position.set(.03,.70,-.47);pCam.lookAt(0,0,.03);pCam.updateMatrixWorld(true);pCam.aspect=window.innerWidth/window.innerHeight;pCam.updateProjectionMatrix();
 const identity=new THREE.Matrix4().toArray(),pose={transform:{matrix:identity}},space={},anchorSpace={};
 const view={projectionMatrix:pCam.projectionMatrix.toArray(),transform:{matrix:pCam.matrixWorld.toArray()}};
 let tracking='valid';window.__arQaTracking=mode=>{tracking=mode};
 const frame={getViewerPose:()=>tracking==='viewer-missing'?null:{views:[view],emulatedPosition:tracking==='viewer-emulated'},getPose:()=>tracking==='anchor-missing'?null:pose,getHitTestResults:()=>[{getPose:()=>pose,createAnchor:async()=>({anchorSpace,delete(){}})}],detectedPlanes:new Set()};
 class Session extends EventTarget{domOverlayState={type:'screen'};async requestReferenceSpace(){return space}async requestHitTestSource(){return {cancel(){}}}async end(){this.dispatchEvent(new Event('end'));}}
 const xr=new Session();Object.defineProperty(navigator,'xr',{configurable:true,value:{requestSession:async()=>xr}});
 let loop=null,t=0,lastScene=null,drawCall=false;
 const realLoop=renderer.setAnimationLoop,realRender=renderer.render,realSession=renderer.xr.setSession,realRef=renderer.xr.getReferenceSpace;
 renderer.setAnimationLoop=fn=>{loop=fn};renderer.xr.setSession=async()=>{};renderer.xr.getReferenceSpace=()=>space;
 renderer.render=function(scene,camera){lastScene=scene;if(drawCall)realRender.call(renderer,scene,pCam);};
 window.__arQaPump=async(n=1,draw=false)=>{for(let i=0;i<n;i++){t+=40;drawCall=draw&&i===n-1;loop?.(t,frame);await Promise.resolve();}drawCall=false;const model=lastScene?.getObjectByName('AR_Current_Car');return {scene:lastScene?.name,model:model?.position.toArray(),yaw:model?.rotation.y,path:lastScene?.getObjectByName('AR_Route_Mark')?.visible,hint:document.querySelector('#xr-hint').textContent};};
 window.__arQaGround=(x,z)=>{const a=new THREE.Vector3(x,0,z).project(pCam),r=overlay.getBoundingClientRect();return {x:r.left+(a.x+1)*r.width/2,y:r.top+(1-a.y)*r.height/2};};
 window.__arQaEndXR=async()=>{await xr.end();renderer.setAnimationLoop=realLoop;renderer.render=realRender;renderer.xr.setSession=realSession;renderer.xr.getReferenceSpace=realRef;};
};
`;
try{
 for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage']});
 const ctx=await browser.newContext({viewport:{width:412,height:845},deviceScaleFactor:1,hasTouch:true,isMobile:true});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',async r=>{const u=r.request().url();if(!u.startsWith(url)&&!u.startsWith('data:')&&!u.startsWith('blob:'))return r.abort();if(new URL(u).pathname==='/game.js')return r.fulfill({contentType:'text/javascript',body:readFileSync('game.js','utf8')+appended});return r.continue();});
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__arQaReady?.(),{},{timeout:120000});
 const ids=await page.evaluate(()=>window.__arQaIds());
 const selected=process.env.QA_AR_UI_ONLY?[]:process.env.QA_AR_SMOKE?['boxy-off-roader','tractor','loader-tractor','fleet-tractor','tracked-excavator','forklift','tuk-tuk','tipper-dump-truck','shaman-8x8','pajero-iv-adapted',...ids.filter(id=>['tesla-model3-2018-open','classic-camper-van-vinish'].includes(id))]:ids;
 for(const id of selected){
  assert(await page.evaluate(id=>window.__arQaSelect(id),id),id+' failed to load');
  const result=await page.evaluate(()=>window.__arQaAssembly());
  console.log('AR_ASSEMBLY',JSON.stringify(result));assert(result.ok&&result.unchanged&&result.kind!=='rigid'&&result.count===result.originalCount&&result.error<.05&&result.stop!=='limit',JSON.stringify(result));tests.push(result);
 }
 const customSpecs=process.env.QA_AR_UI_ONLY?[]:[{id:'taiga-4x4',options:{extra:['caravan','roofbox'],wheels:{front:'mud',rear:'mud'}}},{id:'off-road-4x4',options:{extra:['trailer'],wheels:{front:'mud',rear:'mud'}}}];
 if(!process.env.QA_AR_UI_ONLY)for(const gear of [{id:'shaman-8x8',extra:['lighttower','snowblower']},{id:'toros-4x4',extra:['bogtipper']},{id:'taiga-4x4',extra:['boattow','rooftent']}]){
  const available=await page.evaluate(id=>window.__arQaExtras(id),gear.id);
  if(gear.extra.every(x=>available.includes(x)))customSpecs.push({id:gear.id,options:{extra:gear.extra}});
 }
 for(const spec of customSpecs){
  assert(await page.evaluate(({id,options})=>window.__arQaSelect(id,options),spec));const a=await page.evaluate(()=>window.__arQaAssembly());console.log('AR_CUSTOM',JSON.stringify(a));assert(a.tow&&a.ok&&a.unchanged&&a.wheelChoice.front===(spec.options.wheels?.front||'original')&&a.error<.07,JSON.stringify(a));tests.push(a);
 }
 // Synthetic device tracking only: actual user entrypoint and real DOM pointer path.
 if(!process.env.QA_AR_CATALOG_ONLY){
 await page.evaluate(()=>window.__arQaSelect('forklift'));
 if(!(await page.locator('.garage-ar-link').isVisible()))await page.locator('#settings').click();
 await page.evaluate(()=>window.__arQaStartXR());
 await page.locator('.garage-ar-link').click();await page.waitForFunction(()=>!document.querySelector('#xr-overlay').hidden);
 for(let i=0;i<50;i++){await page.evaluate(()=>window.__arQaPump(10));if(await page.locator('#xr-confirm').isEnabled())break;await page.waitForTimeout(100);}
 await page.locator('#xr-confirm').click();await page.evaluate(()=>window.__arQaPump(25));
 await page.locator('[data-part="drive"]').click();await page.evaluate(()=>window.__arQaPump(2));
 const points=await page.evaluate(()=>[[.04,.10],[.11,.16],[.14,.20]].map(([x,z])=>window.__arQaGround(x,z)));
 const displacement=(a,b)=>Math.hypot(a.model[0]-b.model[0],a.model[2]-b.model[2]);
 for(const mode of ['viewer-missing','viewer-emulated','anchor-missing']){
   const start=await page.evaluate(()=>window.__arQaPump(1));
   await page.mouse.move(points[0].x,points[0].y);await page.mouse.down();
   await page.mouse.move(points[1].x,points[1].y,{steps:5});await page.mouse.move(points[2].x,points[2].y,{steps:5});
   assert((await page.evaluate(()=>window.__arQaPump(1))).path,'drawn route not visible');await page.mouse.up();
   assert.match(await page.locator('#xr-hint').textContent(),/Подбираю путь/);
   await page.evaluate(async(mode)=>{window.__arQaTracking(mode);await window.__arQaPump(1);window.__arQaTracking('valid');},mode);
   const restored=await page.evaluate(()=>window.__arQaPump(12));
   console.log('AR_TRACKING_CANCEL',JSON.stringify({mode,start,restored}));
   assert(displacement(start,restored)<1e-6&&!restored.path,'cancelled route moved');
   if(process.env.QA_EXPECT_STALE_HINT==='1')assert.match(restored.hint,/Подбираю путь/,'expected baseline stale hint');
   else assert.match(restored.hint,/Путь отменён.*Нарисуй новый/,'clear redraw cue required');
 }

 await page.mouse.move(points[0].x,points[0].y);await page.mouse.down();
 await page.mouse.move(points[1].x,points[1].y,{steps:5});await page.mouse.move(points[2].x,points[2].y,{steps:5});
 const mark=await page.evaluate(()=>window.__arQaPump(1));assert(mark.path,'drawn route not visible');await page.mouse.up();
 const before=await page.evaluate(()=>window.__arQaPump(1));
 let moving=before;for(let i=0;i<75&&displacement(before,moving)<1e-5;i++)moving=await page.evaluate(()=>window.__arQaPump(1));assert(displacement(before,moving)>1e-5,JSON.stringify({error:'movement did not start',before,moving}));
 await page.evaluate(()=>window.__arQaTracking('viewer-missing'));
 const paused=await page.evaluate(()=>window.__arQaPump(8));assert(displacement(moving,paused)<1e-6,'movement while tracking lost');
 await page.evaluate(()=>window.__arQaTracking('valid'));
 const after=await page.evaluate(()=>window.__arQaPump(2000,true));
 console.log('AR_TRACKING_RESUME',JSON.stringify({moving,paused,after}));
 assert(!after.path&&Math.hypot(after.model[0]-before.model[0],after.model[2]-before.model[2])>.03,JSON.stringify({before,after}));
 mkdirSync('qa-artifacts',{recursive:true});await page.screenshot({path:'qa-artifacts/ar-forklift-synthetic.png'});
 console.log('AR_SYNTHETIC_UI',JSON.stringify({before,after}));await page.evaluate(()=>window.__arQaEndXR());
 }
 assert.deepEqual(errors,[]);console.log('AR_BROWSER_PASS',JSON.stringify({catalog:tests.length}));await ctx.close();
}finally{await browser?.close();server.kill()}
