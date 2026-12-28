// Real UI regression for active interchangeable panels and generic attachments.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(),origin='https://garage.test';
const observe=`
window.__motionQA=()=>{
 const r=sceneEl.getBoundingClientRect();
 const sample=(o,predicate)=>{if(!o)return null;const b=new THREE.Box3().setFromObject(o);for(const x of [.5,.1,.3,.7,.9])for(const y of [.5,.2,.75,.9])for(const z of [.5,.15,.85]){
 const p=project(new THREE.Vector3(THREE.MathUtils.lerp(b.min.x,b.max.x,x),THREE.MathUtils.lerp(b.min.y,b.max.y,y),THREE.MathUtils.lerp(b.min.z,b.max.z,z)));
 if(p.x>=0&&p.y>=0&&p.x<r.width&&p.y<r.height&&document.elementFromPoint(p.x+r.x,p.y+r.y)===canvas&&predicate(p))return {x:p.x+r.x,y:p.y+r.y};
 }return null;};
 const candidates=doorTargets.map((o,i)=>({name:o.name,choices:doorChoices(state.name,o),point:sample(o,p=>actualHomeAction(p.x,p.y,carHitAt(p.x,p.y))==='door-target:'+i)})).filter(x=>x.choices.length>1);
 return {name:state.name,loaded,mode,working,loading,doorStage,doorRemoved,door:state.door,extra:state.extra,candidates,allowed:allowedExtras(),stand:!!doorStand,extraArea,visiblePanel:!!door?.visible,controls: [...document.querySelectorAll('button:not([disabled])')].filter(b=>b.getBoundingClientRect().width&&b.getBoundingClientRect().height).map(b=>b.getAttribute('aria-label'))};
};
window.__motionTrace=[];let lastFrame=0;
function observeFrame(t){
 if(t-lastFrame>22&&working&&car){
  const b=door&&new THREE.Box3().setFromObject(door);
  window.__motionTrace.push({t,mode,doorStage,doorRemoved,stand:!!doorStand,door:door?.visible?door.position.toArray():null,panelBounds:b&&!b.isEmpty()?{min:b.min.toArray(),max:b.max.toArray()}:null,extras:Object.fromEntries(Object.entries(accessoryObjects).filter(([,o])=>o.visible).map(([id,o])=>[id,o.position.toArray()]))});
  lastFrame=t;
 }requestAnimationFrame(observeFrame);
}
requestAnimationFrame(observeFrame);
`;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--no-sandbox','--disable-dev-shm-usage']});
fs.mkdirSync('qa-artifacts',{recursive:true});
try{
 for(const entry of [
   {id:'vip-luxury-van',action:'door',variant:'swing-solid',label:'Распашная глухая',portrait:false},
   {id:'desert-performance-pickup',action:'gate',variant:'mesh-gate',label:'Решётчатый задний борт',portrait:false},
   {id:'atlas-planet-lab',action:'extra',variant:'atlas-sample-box',label:'Контейнер образцов',portrait:true},
   {id:'boxy-off-roader',action:'extra',variant:'aurora560',label:'Большой чёрный бокс Аврора 560',portrait:true},
   {id:'boxy-off-roader',action:'tow',variant:'trailer',label:'Прицеп',portrait:false},
 ]){
  const ctx=await browser.newContext({viewport:entry.portrait?{width:390,height:844}:{width:1180,height:760},deviceScaleFactor:1,hasTouch:entry.portrait,reducedMotion:'no-preference'}),page=await ctx.newPage();
  page.setDefaultTimeout(75000);const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await ctx.addInitScript(id=>localStorage.setItem('garage-v1',JSON.stringify({current:{name:id,color:null,wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers:[],spray:[],service:{}},collection:[],hints:{}})),entry.id);
  await ctx.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin!==origin)return route.abort();const p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return route.fulfill({status:404,body:''});if(u.pathname==='/game.js')return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(p,'utf8')+observe});return route.fulfill({path:p});});
  const button=l=>page.getByRole('button',{name:l,exact:true}).first(),click=l=>button(l).click();
  const read=()=>page.evaluate(()=>window.__motionQA());
  const idle=()=>page.waitForFunction(()=>window.__motionQA?.().loaded&&!window.__motionQA().loading&&!window.__motionQA().working,{}, {timeout:75000,polling:100});
  const shot=async suffix=>page.screenshot({path:'qa-artifacts/'+entry.id+'-'+entry.action+'-'+suffix+'.jpg',quality:85,type:'jpeg'});
  await page.goto(origin+'/');await idle();assert.equal((await read()).name,entry.id);await shot('stock');
  if(entry.action==='door'){
   let candidate=(await read()).candidates.find(x=>x.choices.includes(entry.variant)&&x.point);
   if(!candidate){
    const c=await page.locator('#canvas').boundingBox();await page.mouse.move(c.x+c.width*.55,c.y+c.height*.45);await page.mouse.down();await page.waitForTimeout(330);await page.mouse.move(c.x+c.width*.85,c.y+c.height*.45,{steps:7});await page.mouse.up();
    candidate=(await read()).candidates.find(x=>x.choices.includes(entry.variant)&&x.point);
   }
   assert(candidate,'replaceable side panel not visible');await page.mouse.click(candidate.point.x,candidate.point.y);await idle();
  }else if(entry.action==='gate'){
   await click('Подъёмник и обслуживание');await idle();
   const label=(await read()).controls.find(l=>l?.startsWith('Открыть:')&&/Задняя|борт/.test(l));assert(label,'cargo gate not offered');await click(label);await idle();
  }else{
   await click('Детали');await idle();await click(entry.action==='tow'?'Зад машины':'Верх машины');await idle();
  }
  await shot('ready');await page.evaluate(()=>{window.__motionTrace.length=0;});
  const action=entry.action==='door'||entry.action==='gate'?'Установить: '+entry.label:entry.label;
  await click(action);
  // Actual intermediate frame and route trace. Wait for the object to enter the
  // relevant operation, not only the first camera animation.
  await page.waitForFunction(e=>window.__motionTrace.some(r=>e.action==='door'||e.action==='gate'?r.stand:Object.hasOwn(r.extras,e.variant)),entry,{timeout:30000,polling:70});
  await page.waitForTimeout(240);await shot('mid-a');await page.waitForTimeout(420);await shot('mid-b');await idle();await shot('installed');
  let state=await read();if(entry.action==='door'||entry.action==='gate')assert.equal(state.door,entry.variant);
  else assert(state.extra.includes(entry.variant));
  const trace=await page.evaluate(()=>window.__motionTrace);
  assert(trace.length>=3,'too few intermediate frames');
  if(entry.action==='extra'||entry.action==='tow'){
   await click(entry.label);await idle();assert(!(await read()).extra.includes(entry.variant));await shot('removed');
  }else{
   await page.locator('#finish').click();await idle();state=await read();assert.equal(state.mode,'home');assert.equal(state.door,entry.variant);assert.equal(state.stand,false);await shot('closed');
  }
  assert.deepEqual(errors,[]);fs.writeFileSync('qa-artifacts/'+entry.id+'-'+entry.action+'-trace.json',JSON.stringify(trace));console.log('PANEL_MOTION_PASS',JSON.stringify({id:entry.id,action:entry.action,frames:trace.length}));await ctx.close();
 }
}finally{await browser.close();}
