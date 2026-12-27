// Run with playwright-core available to Node. No live profile or server required.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const root=path.resolve(__dirname,'..');
const output=process.env.GARAGE_SHOTS;
if(output)fs.mkdirSync(output,{recursive:true});

async function check(browser){
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 page.setDefaultTimeout(75000);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!=='https://garage.test')return route.abort();
  const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:''});
  return route.fulfill({path:file});
 });
 const byName=name=>page.getByRole('button',{name,exact:true});
 const tap=async name=>byName(name).tap();
 const shot=async label=>{
  if(output)await page.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('img')).filter(i=>i.offsetWidth).map(i=>i.decode())));
  if(output)await page.screenshot({path:path.join(output,label+'.jpg'),quality:94});
 };
 const data=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('garage-v1')));
 const ready=()=>page.locator('#library:enabled').waitFor();
 const toolReady=async()=>{
  await page.locator('#finish:enabled').waitFor();
  await page.locator('#tray[aria-busy=false]').waitFor({state:'attached'});
 };
 const home=async()=>{await tap('В гараж');await ready()};
 async function viewport(width,height){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
 }
 async function targets(selector){
  const failed=await page.locator(selector).evaluateAll(nodes=>nodes.flatMap(node=>{
   const {x,y,width:w,height:h}=node.getBoundingClientRect();
   const top=document.elementFromPoint(x+w/2,y+h/2);
   return w>=44&&h>=44&&x>=-1&&y>=-1&&x+w<=innerWidth+1&&y+h<=innerHeight+1&&node.contains(top)
    ?[]:[[node.getAttribute('aria-label'),x,y,w,h]];
  }));
  assert.deepEqual(failed,[],selector+' needs visible 44px targets');
 }
 await page.goto('https://garage.test/');
 await ready();
 const sizes=[[320,568],[568,320],[844,390],[820,1180],[1180,820],[390,844]];
 for(const size of sizes){
  await viewport(...size);
  await targets('header button:visible,.home-tool');
  await shot('home-'+size.join('x'));
 }
 await tap('Покраска');await toolReady();
 for(const size of sizes){
  await viewport(...size);
  await targets('header button:visible,.fill-car,.color');
 }
 const original=(await data()).current;
 await tap('Синий');await tap('Покрасить целиком');
 assert.equal((await data()).current.color,'#358bd0');
 await shot('blue');
 await tap('Отменить последнее действие');
 assert.deepEqual((await data()).current,original);
 await tap('Красный');
 await page.mouse.move(151,430);
 await page.mouse.down();await page.mouse.move(244,433,{steps:5});await page.mouse.up();
 assert((await data()).current.spray.length>1);
 await tap('Отменить последнее действие');
 assert.deepEqual((await data()).current,original);
 await tap('Покрасить целиком');
 // The clear floor is a shortcut. Holding and drifting must not trigger it.
 const client=await page.context().newCDPSession(page);
 const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]});
 await touch('touchStart',180,607);
 await page.waitForTimeout(300);
 await touch('touchEnd');
 assert(await byName('В гараж').isVisible());
 await touch('touchStart',180,607);
 await page.waitForTimeout(300);
 await touch('touchMove',220,607);
 await touch('touchMove',244,607);
 await touch('touchEnd');
 assert(await byName('В гараж').isVisible());
 await page.touchscreen.tap(180,607);await ready();
 assert.equal((await data()).current.color,'#e44b43');
 await tap('Наклейки');await toolReady();
 const shelf=page.locator('.work-parts');
 await shot('stickers');
 await shelf.locator('button').first().tap();
 await page.locator('#target-cue').waitFor();
 await page.touchscreen.tap(150,396); // glass in side view
 assert.equal((await data()).current.stickers.length,0);
 await page.locator('#target-cue').waitFor(); // A miss schedules the next cue on a timer.
 const cue=await page.locator('#target-cue').boundingBox();
 assert(cue,'a missed sticker should suggest a valid point');
 await shot('sticker-cue');
 await page.touchscreen.tap(cue.x+cue.width/2,cue.y+cue.height/2);
 assert.equal((await data()).current.stickers.length,1);
 await tap('Отменить последнее действие');
 assert.equal((await data()).current.stickers.length,0);
 const selection=await shelf.locator('[aria-pressed=true]').getAttribute('aria-label');
 await tap('Следующие детали');
 await page.waitForFunction(()=>document.querySelector('.work-parts').scrollLeft>0);
 assert.equal(await shelf.locator('[aria-pressed=true]').getAttribute('aria-label'),selection);
 await home();
 await tap('Мои машины');await tap('Сохранить текущую машину');
 assert.equal((await data()).collection.length,1);
 await page.reload();await ready();
 assert.equal((await data()).current.color,'#e44b43');
 await tap('Мои машины');await shot('saved');
 await page.locator('.carcard:not(.save-current)').tap();await ready();
 assert.equal((await data()).current.color,'#e44b43');
 console.log('Passed sizing, paint, undo, shelf and local collection');
 await tap('Детали');await toolReady();
 await tap('Зад машины');await toolReady();await shot('rear');
 await shelf.locator('button:enabled').first().tap();
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('garage-v1')).current.extra.length>0);
 await home();
 await tap('Колёса');await toolReady();await shot('wheels');
 await tap('Поднять домкратом');await byName('Опустить машину').waitFor();await home();
 await tap('Фары');await byName('Выключить фары').waitFor();await shot('lights');
 await tap('Выключить фары');await ready();
 await tap('Выбрать машину');await shot('catalog');
 const card=page.locator('#sheet-body .carcard').first();
 const box=await card.boundingBox();
 await page.mouse.move(box.x+box.width*.8,box.y+box.height*.5);
 await page.mouse.down();
 await page.mouse.move(box.x+box.width*.25,box.y+box.height*.5,{steps:5});
 await page.mouse.up();
 assert(await byName('Предыдущие машины').isEnabled());
 await tap('Предыдущие машины');
 await tap('Следующие машины');
 await tap('Джипы');
 await viewport(720,740);
 await tap('Тайга 4×4');await ready();
 assert.equal((await data()).current.name,'taiga-4x4');
 // The hood itself opens the cart. No second button or redundant tool shelf.
 await page.touchscreen.tap(538,329);
 await toolReady();
 assert(await page.locator('#tray').isHidden());
 await shot('direct-hood');
 await page.touchscreen.tap(358,249);
 await ready();
 await viewport(390,844);
 await tap('Подъёмник и обслуживание');await toolReady();await shot('service');
 await tap('Открыть капот');await byName('Закрыть капот').waitFor();
 await toolReady();await shot('hood');await home();
 console.log('Passed equipment, jack, lights, car picker and service');
 await tap('Детали');await toolReady();
 await tap('Верх машины');await toolReady();
 await tap('Палатка на крышу');await toolReady();
 await tap('Раскрыть палатку');await toolReady();await shot('tent');
 assert(await byName('Сложить палатку').isEnabled());
 await tap('Зад машины');await toolReady();
 await tap('Прицеп с моторной лодкой');await toolReady();
 await tap('Поднять мотор');await toolReady();
 assert(await byName('Опустить мотор').isEnabled());
 await page.reload();await ready();
 assert.deepEqual((await data()).current.extra.sort(),['boattow','rooftent','towhitch']);
 await tap('Детали');await toolReady();
 await tap('Зад машины');await toolReady();
 assert(await byName('Поднять мотор').isEnabled());
 await tap('Прицеп');await toolReady();
 assert.deepEqual((await data()).current.extra.sort(),['rooftent','towhitch','trailer']);
 await home();
 console.log('Passed tent, outboard, trailer swap and restored travel position');
 await viewport(844,390);
 await tap('Выбрать машину');await tap('Техника');await shot('machines');
 await tap('Гусеничный экскаватор');await ready();
 await tap('Работа экскаватора');await toolReady();
 await tap('Набрать грунт');
 await page.locator('#tray[aria-busy=true]').waitFor({state:'attached'});
 await home();
 await tap('Задания');await shot('stories');
 await viewport(390,844);await shot('stories-portrait');
 await tap('Забрать сломанную машину');
 await page.locator('#mission-loading').waitFor({state:'hidden'});
 await shot('story');
 await tap('Вернуться в гараж');await ready();
 await tap('Для взрослых');await shot('parents');
 await tap('Облако и резервные копии');await shot('cloud');
 await page.locator('#cloud-back').tap();
 await tap('Общий гараж и публикация');
 await tap('Вернуться в меню для взрослых');
 await page.locator('.garage-ar-link').tap();
 await page.locator('#ar-notice button').tap();
 await tap('Закрыть');await ready();
 const savedCount=(await data()).collection.length;
 await page.evaluate(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError')}});
 await tap('Мои машины');await tap('Сохранить текущую машину');
 await page.locator('#feedback.failed').waitFor();
 assert(await byName('Закрыть').isVisible());
 assert.equal((await data()).collection.length,savedCount);
 await tap('Закрыть');
 assert.deepEqual(errors,[]);
 console.log('Passed story, adult menu and unsupported AR return');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
