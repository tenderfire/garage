// Real game UI: start each production controller using the actual button, capture
// intermediate frames and verify recovery. The hooks only observe current state.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {expansionVehicles} from '../catalog-expansion.js';
import {WORK_VEHICLES} from '../work-vehicles.js';
const {chromium}=createRequire(import.meta.url)('playwright'),root=process.cwd(),origin='https://garage.test';
const ids=[...Object.keys(expansionVehicles),...Object.keys(WORK_VEHICLES)];
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox','--disable-dev-shm-usage']});
fs.mkdirSync('qa-artifacts',{recursive:true});
const workHook=`
window.__workShots=[];window.__workPose=-1;
window.__workFrame=()=>{const a=workController&&animated.find(x=>x.ms===workController.duration);return {ready:!!renderer&&!!loaded&&!!car?.visible&&!loading&&!working,loaded,working,mode,label:workController?.label,p:a?Math.max(0,Math.min(1,(performance.now()-a.start)/a.ms)):-1,joints:[...(workController?.joints||[])].map(([k,o])=>[k,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()])};};`;
const missionHook=`
 window.__missionFrame=()=>{const r=rect(),coords=[];for(const t of targets){const b=new T.Box3().setFromObject(t.object);let match=null;for(const x of [.5,.25,.75])for(const y of [.5,.25,.75])for(const z of [.5,.25,.75]){if(match)continue;const v=new T.Vector3(T.MathUtils.lerp(b.min.x,b.max.x,x),T.MathUtils.lerp(b.min.y,b.max.y,y),T.MathUtils.lerp(b.min.z,b.max.z,z)),p=project(v),clientX=p.x+r.left,clientY=p.y+r.top;if(p.z>=-1&&p.z<=1&&document.elementFromPoint(clientX,clientY)===input&&targetAt(pointerFrom({clientX,clientY}))===t)match={x:clientX,y:clientY};}coords.push(match);}
 function screenBounds(o){const b=new T.Box3().setFromObject(o),corners=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])corners.push(project(new T.Vector3(x,y,z)));return {name:o.name,x0:Math.min(...corners.map(p=>p.x)),x1:Math.max(...corners.map(p=>p.x)),y0:Math.min(...corners.map(p=>p.y)),y1:Math.max(...corners.map(p=>p.y)),width:r.width,height:r.height};}
 const objects=targets.map(t=>screenBounds(t.object));
 const hubs=[];stage.traverse(o=>{if(o.name==='Exposed disc brake'&&o.visible&&o.getWorldPosition(new T.Vector3()).x<0)hubs.push(screenBounds(o));});
 return {busy:!!ctx.busy,done,loadingModel,targets:coords,objects,hubs,progress:progress.getAttribute('aria-label'),anim:animations.length};
 };`;
async function setup(id,portrait){
 const context=await browser.newContext({viewport:portrait?{width:390,height:844}:{width:1180,height:760},deviceScaleFactor:1,hasTouch:portrait,reducedMotion:'reduce'});
 await context.addInitScript(id=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('garage-v1',JSON.stringify({current:{name:id,color:'#5e8391',wheels:{front:'original',rear:'original'},door:'original',extra:[],stickers:[],spray:[],service:{}},collection:[],completed:[],storyDone:[]}));sessionStorage.setItem('seeded','1');}},id);
 const missing=[],errors=[],page=await context.newPage();page.setDefaultTimeout(75000);page.on('pageerror',e=>errors.push(String(e)));page.on('console',msg=>{if(/mission action failed|mission animation/.test(msg.text()))errors.push(msg.text());});
 await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();const p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){missing.push(u.pathname);return r.fulfill({status:404,body:''});}
 if(u.pathname==='/game.js'){
 const source=fs.readFileSync(p,'utf8').replace('await anim(controller.duration,(_,p)=>controller.pose(p));','await anim(controller.duration*3,(_,p)=>controller.pose(p));').replace(process.env.EXCAVATOR?'excavator:[.34,.30,1],excavatorDump:[2.38,.35,1]':'__qa_no_view_change__','excavator:[.34,.54,1],excavatorDump:[2.38,.43,1]').replace('a.fn(p*p*(3-2*p),p);','if(workController&&a.ms===workController.duration*3)window.__workPose=p;a.fn(p*p*(3-2*p),p);').replace('renderer.render(world,camera);',`renderer.render(world,camera);if(working&&window.__workPose>.10&&window.__workPose<.97&&window.__workShots){const phase=[.18,.42,.67].filter(x=>x<=window.__workPose&&!window.__workShots.some(s=>s.phase===x)).at(-1);if(phase&&(!window.__workShots.length||window.__workPose-window.__workShots.at(-1).p>.12))window.__workShots.push({phase,p:window.__workPose,data:renderer.domElement.toDataURL('image/jpeg',.75)});}`);
 return r.fulfill({contentType:'text/javascript',body:source+workHook});
 }
 if(u.pathname==='/mission-runtime.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(p,'utf8').replace(' async function start(builder)',missionHook+'\n async function start(builder)')});
 return r.fulfill({path:p});});
 await page.goto(origin+'/');await page.waitForFunction(()=>window.__workFrame?.().ready);
 assert.equal(await page.evaluate(()=>window.__workFrame().loaded),id);
 return {context,page,missing,errors};
}
const shot=(page,key)=>page.screenshot({path:'qa-artifacts/'+key+'.jpg',type:'jpeg',quality:75});
try{
 if(process.env.EXCAVATOR){
  const {context,page,missing,errors}=await setup('tracked-excavator',false),idle=()=>page.waitForFunction(()=>window.__workFrame?.().ready);
  await page.getByRole('button',{name:'Работа экскаватора',exact:true}).click();await idle();await page.emulateMedia({reducedMotion:'no-preference'});
  for(const [index,label] of ['Набрать грунт','Поднять и повернуть ковш','Высыпать грунт'].entries()){
   await page.getByRole('button',{name:label,exact:true}).click();await page.waitForFunction(()=>window.__workFrame?.().working);await idle();await shot(page,'excavator-trench-'+index);
  }
  await page.getByRole('button',{name:'Проехать на гусеницах',exact:true}).click();await idle();await shot(page,'excavator-trench-track-return');
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);await context.close();console.log('EXCAVATOR_TRENCH_UI_PASS');
 }else if(process.env.MISSION){
  const id=process.env.MISSION==='repair'?'retro-city-car':'luxury-suv',label=process.env.MISSION==='repair'?'Спасти машину в мастерской':'Подготовить машину к экспедиции';
  const {context,page,missing,errors}=await setup(id,process.env.PORTRAIT==='1');
  await page.getByRole('button',{name:'Задания',exact:true}).click();
  await page.getByRole('button',{name:label,exact:true}).click();
  const read=()=>page.evaluate(()=>window.__missionFrame());
  const idle=()=>page.waitForFunction(()=>{const s=window.__missionFrame?.();return s&&!s.loadingModel&&!s.busy&&!s.anim&&(s.done||s.targets?.length);});
  await idle();await page.emulateMedia({reducedMotion:'no-preference'});
  for(let i=0;i<22;i++){
   const before=await read();if(before.done)break;
   const index=process.env.MISSION==='repair'&&(before.progress.startsWith('Этап 2 ')||before.progress.startsWith('Этап 5 '))?1:0;
   const pos=before.targets[index];assert(pos,JSON.stringify({label,i,before,index}));
   if(process.env.PORTRAIT==='1')await page.touchscreen.tap(pos.x,pos.y);else await page.mouse.click(pos.x,pos.y);
   await page.waitForFunction(()=>{let s=window.__missionFrame?.();return s?.busy||s?.anim||s?.done;});
   await page.waitForTimeout(240);await shot(page,process.env.MISSION+'-'+i+'-mid');
   await idle();await shot(page,process.env.MISSION+'-'+i+'-settled');
   const after=await read();if(process.env.PORTRAIT==='1'&&after.objects?.[0]?.name==='Mud terrain wheel'){
    const inside=o=>o.x0>6&&o.x1<o.width-6&&o.y0>8&&o.y1<o.height-8;
    assert(inside(after.objects[0]),'new tyre outside safe portrait frame '+JSON.stringify(after.objects[0]));
    assert(after.hubs.length===1&&inside(after.hubs[0]),'near exposed hub outside portrait frame '+JSON.stringify(after.hubs));
    console.log('PORTRAIT_AXLE_FULLY_VISIBLE',JSON.stringify({stage:after.progress,tyre:after.objects[0],hub:after.hubs[0]}));
   }
   console.log('MISSION_REAL_ACTION',JSON.stringify({i,before:before.progress,after:(await read()).progress}));
  }
  assert((await read()).done,'mission not complete');assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  await context.close();console.log('MISSION_UI_COMPLETE',label);
 }else{
  const group=Number(process.env.GROUP||0);
  for(const id of ids.filter((_,i)=>i%5===group)){
   const {context,page,missing,errors}=await setup(id,expansionVehicles[id]?.category==='fantasy');
   const read=()=>page.evaluate(()=>window.__workFrame()),idle=()=>page.waitForFunction(()=>window.__workFrame?.().ready);
   await page.getByRole('button',{name:'Работа спецтехники',exact:true}).click();await idle();
   const rest=await read();assert(rest.label&&rest.joints.length);await shot(page,id+'-rest');
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.getByRole('button',{name:rest.label,exact:true}).click();
   await page.waitForFunction(()=>window.__workFrame?.().working||window.__workShots?.length);await idle();const after=await read();
   const images=await page.evaluate(()=>window.__workShots);assert(images.length>=2,id+' too few actual render frames '+images.length);
   for(const frame of images){fs.writeFileSync('qa-artifacts/'+id+'-'+frame.phase+'.jpg',Buffer.from(frame.data.split(',')[1],'base64'));console.log('WORK_RENDER_PHASE',JSON.stringify({id,phase:frame.p,playback:'3x slower test-only for actual GPU capture'}));}
   assert(after.joints.every((a,i)=>a[0]===rest.joints[i][0]&&a.slice(1).every((x,j)=>Math.abs(x-rest.joints[i][j+1])<1e-5)),id+' did not restore');
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   await context.close();console.log('WORK_UI_PASS',id);
  }
 }
}finally{await browser.close();}
