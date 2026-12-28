// Capture a real stable open-door render from the passenger side. Playback is
// stretched only in this test harness so the software GPU cannot skip it.
import {createRequire} from 'node:module';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright'),root=process.cwd(),origin='https://garage.test';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox','--disable-dev-shm-usage']});
fs.mkdirSync('qa-artifacts',{recursive:true});
const hook=`
window.__midibusPhase=-1;window.__midibusFrame=null;
window.__midibusReady=()=>({ready:!!renderer&&!!loaded&&!!car?.visible&&!loading&&!working,loaded,working});
window.__midibusCapture=()=>{
 const p=window.__midibusPhase;if(!working||p<.30||p>.70||window.__midibusFrame)return;
 const doors=['Work_BusDoorFront','Work_BusDoorRear'].map(n=>workController.joints.get(n));
 const isVisible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true;};
 const descendant=(o,a)=>{for(let n=o;n;n=n.parent)if(n===a)return true;return false;};
 const ray=new THREE.Raycaster(),r=sceneEl.getBoundingClientRect();
 function rayVisible(door){
  const pts=[];door.traverse(o=>{if(o.isMesh&&isVisible(o)){const b=new THREE.Box3().setFromObject(o);pts.push(b.getCenter(new THREE.Vector3()));}});
  const b=new THREE.Box3().setFromObject(door);for(const x of [.2,.5,.8])for(const y of [.2,.5,.8])for(const z of [.2,.5,.8])pts.push(new THREE.Vector3(THREE.MathUtils.lerp(b.min.x,b.max.x,x),THREE.MathUtils.lerp(b.min.y,b.max.y,y),THREE.MathUtils.lerp(b.min.z,b.max.z,z)));
  for(const v of pts){
    const ndc=v.clone().project(camera);if(Math.abs(ndc.x)>.95||Math.abs(ndc.y)>.95||ndc.z< -1||ndc.z>1)continue;
    ray.setFromCamera(ndc,camera);
    for(const hit of ray.intersectObjects([car,workshop.group],true)){
      if(!isVisible(hit.object))continue;
      if(descendant(hit.object,door))return true;
      const materials=Array.isArray(hit.object.material)?hit.object.material:[hit.object.material];if(materials.every(m=>m?.transparent&&m.opacity<.65))continue;
      break;
    }
  }
  return false;
 }
 window.__midibusFrame={p,cameraX:camera.position.x,doors:doors.map(d=>({name:d.name,visible:rayVisible(d),x:new THREE.Box3().setFromObject(d).min.x})),data:renderer.domElement.toDataURL('image/jpeg',.86)};
};
`;
try{
 const context=await browser.newContext({viewport:{width:1180,height:760},deviceScaleFactor:1,reducedMotion:'reduce'});
 await context.addInitScript(()=>localStorage.setItem('garage-v1',JSON.stringify({current:{name:'city-midibus',color:'#638b89',wheels:{front:'original',rear:'original'},door:'original',extra:[],stickers:[],spray:[],service:{}},collection:[],completed:[],storyDone:[]})));
 const page=await context.newPage();page.setDefaultTimeout(75000);const missing=[],errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();const p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){missing.push(u.pathname);return r.fulfill({status:404,body:''});}
  if(u.pathname==='/game.js'){
   const source=fs.readFileSync(p,'utf8').replace('await anim(controller.duration,(_,p)=>controller.pose(p));','await anim(controller.duration*3,(_,p)=>controller.pose(p));').replace('a.fn(p*p*(3-2*p),p);','if(workController&&a.ms===workController.duration*3)window.__midibusPhase=p;a.fn(p*p*(3-2*p),p);').replace('renderer.render(world,camera);','renderer.render(world,camera);window.__midibusCapture?.();');
   return r.fulfill({contentType:'text/javascript',body:source+hook});
  }
  return r.fulfill({path:p});
 });
 await page.goto(origin+'/');const idle=()=>page.waitForFunction(()=>window.__midibusReady?.().ready);await idle();assert.equal(await page.evaluate(()=>window.__midibusReady().loaded),'city-midibus');
 await page.getByRole('button',{name:'Работа спецтехники',exact:true}).click();await idle();
 await page.screenshot({path:'qa-artifacts/city-midibus-closed.jpg',type:'jpeg',quality:86});
 await page.emulateMedia({reducedMotion:'no-preference'});await page.getByRole('button',{name:'Открыть пассажирские двери',exact:true}).click();await page.waitForFunction(()=>window.__midibusReady?.().working||window.__midibusFrame);await idle();
 const frame=await page.evaluate(()=>window.__midibusFrame);assert(frame,'missed stable actual render');assert(frame.p>=.30&&frame.p<=.70);assert(frame.cameraX< -1.56,'camera wrong side');assert(frame.doors.every(d=>d.visible&&d.x< -1.3),'passenger leaf obscured '+JSON.stringify(frame.doors));
 fs.writeFileSync('qa-artifacts/city-midibus-actual-open.jpg',Buffer.from(frame.data.split(',')[1],'base64'));
 await page.screenshot({path:'qa-artifacts/city-midibus-closed-after.jpg',type:'jpeg',quality:86});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log('MIDIBUS_DOOR_SIDE_PASS',JSON.stringify({p:frame.p,cameraX:frame.cameraX,doors:frame.doors,playback:'3x slower test-only for actual stable render'}));
 await context.close();
}finally{await browser.close();}
