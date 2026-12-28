// Real Garage entry point, fixed cameras and real GLB/model selection.
// No live cloud account, external assets or user saves. Test-only response hook exposes renderer counters.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.env.GARAGE_ROOT||path.join(__dirname,'..'));
const variant=process.env.VARIANT||'after',output=process.env.GARAGE_SHOTS||'visual-shots';
fs.mkdirSync(output,{recursive:true});
const hook=`\nwindow.__visualQA=()=>{if(!renderer||!camera||!car)return null;let box=new THREE.Box3().setFromObject(car),count=0,inst=0;workshop.group.traverse(o=>{if(o.isMesh){count++;if(o.isInstancedMesh)inst+=o.count;}});return {loaded,working,loading,mode,camera:camera.position.toArray(),hero:box.getSize(new THREE.Vector3()).toArray(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,workshopMeshes:count,instances:inst,scene:sceneEl.getBoundingClientRect().toJSON(),lamp:lights,environment:world.environmentIntensity};}; window.__visualOrbit=(a,e)=>{viewAngle=a;viewElevation=e;applyCamera();draw();};\n`;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox','--disable-dev-shm-usage']});
 try{
   const context=await browser.newContext({viewport:{width:1304,height:940},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:true});
   const page=await context.newPage();page.setDefaultTimeout(75000);
   const errors=[],missing=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE',e.message)});
   await context.route('**/*',async r=>{
     const u=new URL(r.request().url());if(u.origin!=='https://garage.test')return r.abort();
     const f=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
     if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){missing.push(u.pathname);return r.fulfill({status:404,body:''})}
     if(u.pathname==='/game.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(f,'utf8')+hook});
     return r.fulfill({path:f});
   });
   const idle=()=>page.waitForFunction(()=>{let s=window.__visualQA?.();return s?.loaded&&!s.working&&!s.loading},{},{timeout:75000});
   const read=()=>page.evaluate(()=>window.__visualQA());
   const tap=n=>page.getByRole('button',{name:n,exact:true}).first().tap();
   const shot=async(label)=>{await page.waitForTimeout(650);let r=await read();assert(r.calls>0);console.log('VISUAL_MEASURE '+JSON.stringify({variant,label,...r}));await page.screenshot({path:path.join(output,variant+'-'+label+'.jpg'),type:'jpeg',quality:92});};
   const orbit=(a,e)=>page.evaluate(([a,e])=>window.__visualOrbit(a,e),[a,e]);
   const select=async(label,category)=>{await page.locator('#library').tap();if(category)await tap(category);const want=page.getByRole('button',{name:label,exact:true}).first();for(let i=0;i<25&&!(await want.count());i++)await tap('Следующие машины');assert(await want.count());await want.tap();await idle();};
   await page.goto('https://garage.test/');await idle();await page.waitForTimeout(1500);
   await orbit(.67,.24);await shot('stock-desktop');
   await orbit(Math.PI+.40,.23);await shot('reverse-desktop');
   await select('Атлас — планетарная лаборатория','Будущее');
   await orbit(1.00,.23);await shot('atlas-desktop');
   await orbit(2.95,.26);await shot('atlas-compressor-wall');
   await orbit(-.85,.23);await shot('atlas-shelf-wall');
   await page.setViewportSize({width:390,height:844});await orbit(1.0,.23);await shot('atlas-portrait');
   await tap('Подъёмник и обслуживание');await idle();await tap('Открыть капот');await idle();await shot('atlas-service-portrait');
   await tap('Закрыть капот');await idle();await page.locator('#finish').tap();await idle();
   await tap('Фары');await idle();await shot('atlas-headlight-portrait');await tap('Выключить фары');await idle();
   await page.setViewportSize({width:844,height:390});await orbit(.8,.25);await shot('atlas-landscape');
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);console.log('WORKSHOP_VISUAL_PASS '+variant);
   await context.close();
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
