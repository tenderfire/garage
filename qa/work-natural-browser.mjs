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
window.__workFrame=()=>{const a=workController&&animated.find(x=>x.ms===workController.duration);return {ready:!!renderer&&!!loaded&&!!car?.visible&&!loading&&!working,loaded,working,mode,label:workController?.label,p:a?Math.max(0,Math.min(1,(performance.now()-a.start)/a.ms)):-1,joints:[...(workController?.joints||[])].map(([k,o])=>[k,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()])};};`;
const missionHook=`
 window.__missionFrame=()=>{const r=rect(),coords=[];for(const t of targets){const b=new T.Box3().setFromObject(t.object);let match=null;for(const x of [.5,.25,.75])for(const y of [.5,.25,.75])for(const z of [.5,.25,.75]){if(match)continue;const v=new T.Vector3(T.MathUtils.lerp(b.min.x,b.max.x,x),T.MathUtils.lerp(b.min.y,b.max.y,y),T.MathUtils.lerp(b.min.z,b.max.z,z)),p=project(v),clientX=p.x+r.left,clientY=p.y+r.top;if(p.z>=-1&&p.z<=1&&document.elementFromPoint(clientX,clientY)===input&&targetAt(pointerFrom({clientX,clientY}))===t)match={x:clientX,y:clientY};}coords.push(match);}
 return {busy:!!ctx.busy,done,loadingModel,targets:coords,progress:progress.getAttribute('aria-label'),anim:animations.length};
 };`;
async function setup(id,portrait){
 const context=await browser.newContext({viewport:portrait?{width:390,height:844}:{width:1180,height:760},deviceScaleFactor:1,hasTouch:portrait,reducedMotion:'reduce'});
 await context.addInitScript(id=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('garage-v1',JSON.stringify({current:{name:id,color:'#5e8391',wheels:{front:'original',rear:'original'},door:'original',extra:[],stickers:[],spray:[],service:{}},collection:[],completed:[],storyDone:[]}));sessionStorage.setItem('seeded','1');}},id);
 const missing=[],errors=[],page=await context.newPage();page.setDefaultTimeout(75000);page.on('pageerror',e=>errors.push(String(e)));page.on('console',msg=>{if(/mission action failed|mission animation/.test(msg.text()))errors.push(msg.text());});
 await context.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();const p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){missing.push(u.pathname);return r.fulfill({status:404,body:''});}
 if(u.pathname==='/game.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(p,'utf8')+workHook});
 if(u.pathname==='/mission-runtime.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(p,'utf8').replace(' async function start(builder)',missionHook+'\n async function start(builder)')});
 return r.fulfill({path:p});});
 await page.goto(origin+'/');await page.waitForFunction(()=>window.__workFrame?.().ready);
 assert.equal(await page.evaluate(()=>window.__workFrame().loaded),id);
 return {context,page,missing,errors};
}
const shot=(page,key)=>page.screenshot({path:'qa-artifacts/'+key+'.jpg',type:'jpeg',quality:75});
try{
 if(process.env.MISSION){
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
   await page.mouse.click(pos.x,pos.y);
   await page.waitForFunction(()=>{let s=window.__missionFrame?.();return s?.busy||s?.anim||s?.done;});
   await page.waitForTimeout(240);await shot(page,process.env.MISSION+'-'+i+'-mid');
   await idle();await shot(page,process.env.MISSION+'-'+i+'-settled');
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
   for(const phase of [.18,.42,.67]){
    await page.waitForFunction(p=>window.__workFrame?.().p>=p,phase,{timeout:30000,polling:40});
    const frame=await read();assert(frame.p>=phase&&frame.p<1,id+' missed render phase '+phase);await shot(page,id+'-'+phase);console.log('WORK_RENDER_PHASE',JSON.stringify({id,phase:frame.p}));
   }
   await idle();const after=await read();
   assert.deepEqual(after.joints,rest.joints,id+' did not restore');
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   await context.close();console.log('WORK_UI_PASS',id);
  }
 }
}finally{await browser.close();}
