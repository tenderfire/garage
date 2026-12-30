const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const out=process.env.GARAGE_SHOTS||'.tmp/holiday';
fs.mkdirSync(out,{recursive:true});
const sizes=process.env.QA_LAYOUT==='landscape'?[[844,390],[1180,820]]:[[390,844],[320,568],[820,1180]];
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 for(const [width,height] of sizes){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'||m.text().includes('mission action failed'))errors.push(m.text())});
  p.setDefaultTimeout(90000);
  // Only a read-only reference to the active mission camera is exposed by the
  // test route. The real page, hit-testing, events and animations perform the actions.
  await p.route('**/game.js?v=54-holiday',async route=>{
   const response=await route.fetch();let body=await response.text();body=body.replace('missionRuntime=runtime;','missionRuntime=runtime;window.__holidayQA=runtime;');
   await route.fulfill({response,body});
  });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1:8766\/)/,r=>r.abort());
  await p.clock.setFixedTime(new Date('2026-12-30T10:00:00+08:00'));
  await p.goto('http://127.0.0.1:8766/');
  await p.locator('#library:enabled').waitFor();
  const shot=label=>p.screenshot({path:path.join(out,width+'x'+height+'-'+label+'.png')});
  const data=()=>p.evaluate(()=>localStorage.getItem('garage-v1'));
  const original=await data();
  const gift=p.locator('#holiday-gift');
  assert(await gift.isVisible());const b=await gift.boundingBox();assert(b.width>=44&&b.height>=44);
  await p.waitForTimeout(400);await shot('home');
  // First layout starts with the prominent seasonal button. Other layouts
  // use the ordinary missions menu, proving both paths.
  if(width===390)await gift.tap();else{await p.getByRole('button',{name:'Задания',exact:true}).tap();await p.getByRole('button',{name:'Новогодний рейс',exact:true}).last().tap();}
  await p.locator('#mission-loading').waitFor({state:'hidden'});
  await p.waitForFunction(()=>window.__holidayQA?.ctx.stage.getObjectByName('Holiday bus'));
  const progress=()=>p.locator('#mission-progress').getAttribute('aria-label');
  const coordinate=async name=>p.evaluate(async name=>{
   const T=await import('/assets/three/three.module.js');const c=window.__holidayQA.ctx,o=c.stage.getObjectByName(name),b=new T.Box3().setFromObject(o);
   const v=c.project(b.getCenter(new T.Vector3())),r=document.querySelector('#scene').getBoundingClientRect();return{x:r.x+v.x,y:r.y+v.y,valid:v.z>=-1&&v.z<=1};
  },name);
  const tapObject=async name=>{const q=await coordinate(name);assert(q.valid&&q.x>0&&q.x<width&&q.y>0&&q.y<height,name+' '+JSON.stringify(q));await p.touchscreen.tap(q.x,q.y);return q;};
  const clear=()=>p.waitForFunction(()=>!window.__holidayQA.ctx.busy);
  assert.equal(await progress(),'Этап 1 из 4');await shot('closed');
  await tapObject('Service_Door_REAR');await p.waitForFunction(()=>document.querySelector('#mission-progress').getAttribute('aria-label')==='Этап 2 из 4');await clear();await shot('opened');
  await tapObject('Holiday red parcel');await p.waitForTimeout(420);await shot('transfer');await p.waitForFunction(()=>document.querySelector('#mission-progress').getAttribute('aria-label')==='Этап 3 из 4');await clear();
  await tapObject('Holiday green parcel');await p.waitForFunction(()=>document.querySelector('#mission-progress').getAttribute('aria-label')==='Этап 4 из 4');await clear();await shot('loaded');
  const fit=await p.evaluate(async()=>{const T=await import('/assets/three/three.module.js');const c=window.__holidayQA.ctx,b=c.stage.getObjectByName('Holiday bus');return ['Holiday red parcel','Holiday green parcel'].map(n=>{const o=b.getObjectByName(n),v=o.getWorldPosition(new T.Vector3());return v.toArray();})});
  assert(Math.abs(fit[0][0]+.3)<.001&&Math.abs(fit[1][0]-.3)<.001&&fit.every(v=>Math.abs(v[1]-.971)<.001&&Math.abs(v[2]+3.11)<.001));
  await tapObject('Service_Door_REAR');await p.locator('#mission-finish').waitFor({state:'visible'});assert.equal(await progress(),'Задание выполнено');await shot('departure');
  const motion=await p.evaluate(()=>{const b=window.__holidayQA.ctx.stage.getObjectByName('Holiday bus');return {distance:b.position.z,angle:b.getObjectByName('Wheel_FL').rotation.x,hatch:b.getObjectByName('Service_Door_REAR').rotation.x};});
  assert(Math.abs(motion.distance-1.1)<.001&&Math.abs(motion.angle)>.1&&Math.abs(motion.hatch)<.001);
  await p.locator('#mission-finish').tap();await p.locator('#close').tap();await p.locator('#library:enabled').waitFor();assert.equal(await data(),original,'festive mission must not persist any changes');
  // Repeat and leave during animation; mission entry/exit must remain reversible.
  await gift.tap();await p.locator('#mission-loading').waitFor({state:'hidden'});await tapObject('Service_Door_REAR');await p.locator('#mission-exit').tap();await p.locator('#library:enabled').waitFor();assert.equal(await data(),original);
  await p.clock.setFixedTime(new Date('2027-02-01T10:00:00+08:00'));await p.reload();await p.locator('#library:enabled').waitFor();assert(!(await gift.isVisible()),'seasonal entry disappears');
  await p.getByRole('button',{name:'Задания',exact:true}).tap();assert(await p.getByRole('button',{name:'Новогодний рейс',exact:true}).last().isVisible());await p.locator('#close').tap();
  assert.deepEqual(errors,[]);console.log('PASS',width,height,fit,motion);await p.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
