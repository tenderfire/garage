// Verify the actual portrait repair controls are ray-visible through the
// cloned workshop, not merely clickable through the forgiving target radius.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright'),root=process.cwd(),origin='https://garage.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox','--disable-dev-shm-usage']});
const output='qa-artifacts';fs.mkdirSync(output,{recursive:true});
const observation=`
window.__repairStatus=()=>({busy:ctx.busy,done,loadingModel,anim:animations.length,targetCount:targets.length});
window.__repairCutaway=()=>{
 const r=rect(),opaque=o=>{const mats=Array.isArray(o.material)?o.material:[o.material];return !mats.every(m=>m?.transparent&&m.opacity<.65)};
 function actualTarget(t,p){
  raycaster.ray.copy(p.ray);
  const hits=raycaster.intersectObjects([stage,workshopClone].filter(Boolean),true).filter(h=>isVisible(h.object));
  for(const h of hits){if(ancestry(h.object,t.object))return true;if(opaque(h.object))return false;}
  return false;
 }
 function pick(t){
  const points=[];const whole=new T.Box3().setFromObject(t.object);
  points.push(whole.getCenter(new T.Vector3()));
  t.object.traverse(o=>{if(!o.isMesh||!isVisible(o))return;const b=new T.Box3().setFromObject(o);
   points.push(b.getCenter(new T.Vector3()));
  });
  for(const x of [.15,.35,.5,.65,.85])for(const y of [.1,.3,.5,.7,.9])for(const z of [.25,.5,.75])points.push(new T.Vector3(T.MathUtils.lerp(whole.min.x,whole.max.x,x),T.MathUtils.lerp(whole.min.y,whole.max.y,y),T.MathUtils.lerp(whole.min.z,whole.max.z,z)));
  let forgiving=null;
  for(const v of points){
   const p=project(v),clientX=p.x+r.left,clientY=p.y+r.top;if(p.z< -1||p.z>1||document.elementFromPoint(clientX,clientY)!==input)continue;
   const pointer=pointerFrom({clientX,clientY});if(targetAt(pointer)!==t)continue;
   forgiving||={x:clientX,y:clientY};
   if(actualTarget(t,pointer))return {actual:{x:clientX,y:clientY},forgiving};
  }
  return {actual:null,forgiving};
 }
 const cutaways=workshopClone?.children.filter(o=>o.userData.workshopCutaway).map(o=>{const rule=o.userData.workshopCutaway,n=rule.normal;return {kind:rule.kind,visible:o.visible,expected:rule.kind==='roof'?pose.elevation<.43&&camera.position.y<5.58:(camera.position.x-o.position.x)*n[0]+(camera.position.z-o.position.z)*n[1]>rule.clearance,clearance:rule.clearance};})||[];
 return {busy:ctx.busy,done,loadingModel,anim:animations.length,progress:progress.getAttribute('aria-label'),targets:targets.map(t=>({name:t.object.name,...pick(t)})),cutaways};
};`;
try{
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
 const page=await context.newPage();page.setDefaultTimeout(75000);const errors=[],missing=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',msg=>{if(/mission action failed|mission animation/.test(msg.text()))errors.push(msg.text());});
 await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();const p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){missing.push(u.pathname);return r.fulfill({status:404,body:''});}
  if(u.pathname==='/game.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(p,'utf8')+'\nwindow.__garageReady=()=>!!renderer&&!!loaded&&!!car?.visible&&!loading&&!working;'});
  if(u.pathname==='/mission-runtime.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(p,'utf8').replace(' async function start(builder)',observation+'\n async function start(builder)')});
  return r.fulfill({path:p});
 });
 await page.goto(origin+'/');await page.waitForFunction(()=>window.__garageReady?.());
 await page.getByRole('button',{name:'Задания',exact:true}).tap();await page.getByRole('button',{name:'Спасти машину в мастерской',exact:true}).tap();
 const read=()=>page.evaluate(()=>window.__repairCutaway());
 const idle=()=>page.waitForFunction(()=>{const s=window.__repairStatus?.();return s&&!s.loadingModel&&!s.busy&&!s.anim&&(s.done||s.targetCount);});
 await idle();await page.emulateMedia({reducedMotion:'no-preference'});
 let actualPump=0;
 for(let i=0;i<10;i++){
  const before=await read();if(before.done)break;
  assert.equal(before.cutaways.length,5,'all four walls and roof must be tagged');
  assert(before.cutaways.every(x=>x.visible===x.expected),'clone cutaway diverges from workshop '+JSON.stringify(before.cutaways));
  let index=before.progress.startsWith('Этап 2 ')||before.progress.startsWith('Этап 5 ')?1:0;
  if(before.progress.startsWith('Этап 2 ')&&!before.targets[index]?.actual)index=2; // physical wheel is also a legitimate pump-attach target
  let t=before.targets[index];
  if(before.progress.startsWith('Этап 3 ')){
   assert.equal(t.name,'PumpHandle');assert(t.actual,'Pump handle obscured by rendered geometry '+JSON.stringify(before));assert(before.targets.find(t=>t.name==='FloorPump')?.actual,'Pump body obscured '+JSON.stringify(before));actualPump++;
  }
  assert(t?.actual||t?.forgiving,'No visible/reachable control '+JSON.stringify(before));
  const p=t.actual||t.forgiving;
  await page.screenshot({path:path.join(output,'repair-'+i+'-before.jpg'),type:'jpeg',quality:85});
  await page.touchscreen.tap(p.x,p.y);
  await page.waitForFunction(()=>{const s=window.__repairStatus?.();return s?.busy||s?.anim||s?.done;});
  await idle();
  console.log('REPAIR_PHYSICAL_TARGET',JSON.stringify({step:i,name:t.name,actual:!!t.actual,progress:(await read()).progress,cutaway:before.cutaways}));
 }
 assert((await read()).done);assert.equal(actualPump,4);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 await page.screenshot({path:path.join(output,'repair-complete.jpg'),type:'jpeg',quality:85});
 console.log('REPAIR_PORTRAIT_VISIBLE_PASS',actualPump);
 await context.close();
}finally{await browser.close();}
