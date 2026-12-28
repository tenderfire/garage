// Exercise the real UI with isolated storage, no actual cloud requests.
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {newVehicles as expansionVehicles} from '../vehicles-v12.js';
import {futureCivilExtraLabels} from '../future-civil-work.js';
import {futureExtraLabels} from '../future-work.js';
const root=process.cwd(),origin='https://garage.test',results=[];
const observe=`\nwindow.__expQA=()=>{const r=sceneEl.getBoundingClientRect(),toClient=p=>({x:p.x+r.x,y:p.y+r.y});const sample=(b,predicate)=>{const cs=[b.getCenter(new THREE.Vector3())];for(const x of [.15,.3,.5,.7,.85])for(const y of [.15,.35,.55,.75,.9])for(const z of [.12,.5,.88])cs.push(new THREE.Vector3(THREE.MathUtils.lerp(b.min.x,b.max.x,x),THREE.MathUtils.lerp(b.min.y,b.max.y,y),THREE.MathUtils.lerp(b.min.z,b.max.z,z)));for(const c of cs){const p=project(c),q=toClient(p);if(p.x<0||p.y<0||p.x>=r.width||p.y>=r.height||document.elementFromPoint(q.x,q.y)!==canvas)continue;if(predicate(p))return q;}return null;};const tools={};if(serviceCart)for(const [k,o] of serviceCart.tools){if(o.visible)tools[k]=sample(new THREE.Box3().setFromObject(o),p=>cartAt(p.x,p.y)===k);};const wheels=[];if(car)for(const k of ['front','rear'])for(const [index,w] of (wheelGroups[k]||[]).entries()){if(!w.visible)continue;const q=sample(new THREE.Box3().setFromObject(w),p=>{if(serviceLift){const v=visibleServiceWheelAt(p.x,p.y);return v?.k===k&&v.index===index;}return closestAxle(p.x,p.y)===k});if(q)wheels.push({k,index,q});}const panelHits={};if(mode==='home')for(const [k,p] of serviceRig?.poses||[]){const q=sample(new THREE.Box3().setFromObject(p.node),v=>actualHomeAction(v.x,v.y,carHitAt(v.x,v.y))==='service:'+k);if(q)panelHits[k]=q;}const clip=(o)=>{if(!o)return null;const b=new THREE.Box3().setFromObject(o),points=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])points.push(new THREE.Vector3(x,y,z).project(camera));const x0=Math.min(...points.map(p=>p.x)),x1=Math.max(...points.map(p=>p.x)),y0=Math.min(...points.map(p=>p.y)),y1=Math.max(...points.map(p=>p.y));return 1-Math.max(0,Math.min(1,x1)-Math.max(-1,x0))*Math.max(0,Math.min(1,y1)-Math.max(-1,y0))/Math.max(.000001,(x1-x0)*(y1-y0));};return {cabSide:uazCabSide,focus:uazServiceFocus,cartClip:clip(serviceCart?.group),toolClip:clip(serviceCart?.tools.get('washer')),capClip:clip(serviceRig?.parts.washer),cameraPose:camera.position.toArray(),movingWasher:serviceCart?.tools.get('washer')?.parent===root,panelHits,name:state.name,loaded,mode,loading,working,hasRenderer:!!renderer,carVisible:!!car?.visible,lights,paintCount:paintSurface.length,colors:paintSurface.map(o=>o.material?.color?.getHexString()),recipe:cloudRecipe(state),local:cloudLocal(),network:cloudLocal(true),publicAllowed:!!publicSource({...state,thumbnail:null}),poses:[...(serviceRig?.poses||[])].map(([k,p])=>({k,f:p.f,p:p.node.position.toArray(),q:p.node.quaternion.toArray()})),doors:serviceRig?.doors.map(d=>({key:d.key,label:d.label})),hasBay:serviceRig?.hasBay,cart:serviceCart?.kind,tools,wheels,suspension:serviceRig?.suspension.length,lift,contactCount:serviceContacts?.length,wheelCount:(wheelGroups.front?.length||0)+(wheelGroups.rear?.length||0),step,axle,extras:allowedExtras(),attached:Object.keys(accessoryObjects),moving:root.children.filter(o=>o.userData.serviceMoving||o.userData.serviceRemoved).map(o=>[o.userData.serviceMoving,o.userData.serviceRemoved,...o.position.toArray()]),workLabel:workController?.label,workJoints:[...(workController?.joints||[])].map(([k,o])=>[k,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]),bed:Object.keys(bedRig?.objects||{})};};`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox','--disable-dev-shm-usage']});
const save=async(page,id,suffix)=>{fs.mkdirSync('qa-artifacts',{recursive:true});await page.screenshot({path:`qa-artifacts/${id}-${suffix}.jpg`,type:'jpeg',quality:80});};
try{
 for(const variant of ['before','after']){const id='uaz-390995-combi-original',cfg=expansionVehicles[id];
  const portrait=true,ctx=await browser.newContext({viewport:portrait?{width:390,height:844}:{width:1180,height:760},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:portrait}),page=await ctx.newPage();page.setDefaultTimeout(75000);const errors=[],missing=[];page.on('pageerror',e=>errors.push(String(e)));await ctx.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();const p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){missing.push(u.pathname);return r.fulfill({status:404,body:''});}if(u.pathname==='/game.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(p,'utf8')+observe});if(variant==='before'&&u.pathname==='/uaz-cab-service.js'){const src=fs.readFileSync(p,'utf8'),old=src.replace(" if(side==='fr'&&portrait)return make([-2.7,2.3,.65],[-1.18,.98,2.1],focus==='washer'?94:76);","");assert.notEqual(src,old);return r.fulfill({contentType:'text/javascript',body:old});}return r.fulfill({path:p});});await page.goto(origin+'/');
  const read=()=>page.evaluate(()=>window.__expQA());const idle=()=>page.waitForFunction(()=>{const s=window.__expQA?.();return s?.hasRenderer&&s.carVisible&&s.loaded&&!s.loading&&!s.working},{},{timeout:75000,polling:150});const button=l=>page.getByRole('button',{name:l,exact:true}).first(),click=label=>button(label).click();await idle();
  const close=async()=>{if((await read()).mode!=='home'){await page.locator('#finish').click();await idle();}assert.equal((await read()).mode,'home');};
  await page.locator('#library').click();const wanted=button(cfg.label),next=button('Следующие машины');const group={fantasy:'Будущее',van:'Автобусы и фургоны',special:'Техника',road:'Легковые'}[cfg.category];await click(group||'Все');
  for(let i=0;i<30&&!(await wanted.count());i++){assert(await next.count()&&!await next.isDisabled(),`${id} missing ${group}`);await next.click();}
  assert(await wanted.count());await wanted.click();await idle();let s=await read();assert.equal(s.loaded,id);assert(s.paintCount>=3&&s.hasBay);
  await click('Подъёмник и обслуживание');await idle();s=await read();
  const door=s.doors.find(d=>d.key==='fr');assert(door);
  await click('Открыть: '+door.label);await idle();s=await read();
  assert.equal(s.cabSide,'fr');assert.equal(s.cart,'bay');assert(s.tools.washer,variant+' no washer tool target');
  await save(page,variant,'washer-entry');const initial={cartClip:s.cartClip,toolClip:s.toolClip,capClip:s.capClip,cameraPose:s.cameraPose,tool:s.tools.washer};
  if(variant==='after'){assert(initial.cartClip<.04&&initial.toolClip<.01&&initial.capClip<.01,JSON.stringify(initial));}
  else assert(initial.cartClip>.50&&initial.toolClip>.50,JSON.stringify(initial));
  await page.emulateMedia({reducedMotion:'no-preference'});await page.mouse.click(s.tools.washer.x,s.tools.washer.y);
  await page.waitForFunction(()=>window.__expQA?.()?.focus==='washer',{},{timeout:30000});
  await save(page,variant,'washer-focus');
  await page.waitForFunction(()=>window.__expQA?.()?.movingWasher===true,{},{timeout:30000});
  const moving=[];
  for(let i=0;i<6;i++){await page.waitForTimeout(220);const f=await read();moving.push({cartClip:f.cartClip,toolClip:f.toolClip,capClip:f.capClip,focus:f.focus,cameraPose:f.cameraPose});await save(page,variant,'washer-motion-'+i);}
  await idle();s=await read();await save(page,variant,'washer-return');
  assert(s.tools.washer&&s.cart==='bay'&&!s.focus,variant+' washer did not return');
  if(variant==='after'){assert(s.cartClip<.04&&s.toolClip<.01&&s.capClip<.01);assert(moving.every(f=>f.cartClip<.04&&f.capClip<.01&&f.toolClip<.04));}
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  results.push({variant,initial,moving,final:{cartClip:s.cartClip,toolClip:s.toolClip,capClip:s.capClip}});
  console.log('UAZ_WASHER_UI_PASS',JSON.stringify(results.at(-1)));await ctx.close();

 }
 console.log('CATALOG_EXPANSION_BROWSER_PASS',JSON.stringify(results));
}finally{await browser.close();}
