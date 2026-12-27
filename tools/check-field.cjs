// Run with the same Playwright setup as check-workshop.cjs.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');

async function check(browser){
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 page.setDefaultTimeout(75000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/^mission (action failed|animation|loading failed)/.test(m.text()))errors.push(m.text())});
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.origin!=='https://garage.test')return route.abort();
  const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:''});
  return route.fulfill({path:file});
 });
 const data=()=>page.evaluate(()=>JSON.parse(localStorage['garage-v1']));
 const ready=()=>page.locator('#library:enabled').waitFor();
 const menu=()=>page.locator('#missions').tap();
 const card=title=>page.getByRole('button',{name:title,exact:true});
 const tapHint=async()=>{
  const [x,y]=await page.waitForFunction(()=>{
   const hand=document.querySelector('#mission-hand');
   if(hand.hidden)return false;
   const r=document.querySelector('#mission-input').getBoundingClientRect();
   return [r.x+parseFloat(hand.style.left),r.y+parseFloat(hand.style.top)];
  }).then(v=>v.jsonValue());
  await page.touchscreen.tap(x,y);
  await page.locator('#mission-hand').waitFor({state:'hidden'});
 };
 await page.addInitScript(()=>{
  if(!localStorage['garage-v1'])localStorage['garage-v1']=JSON.stringify({current:{name:'tundra-6x6',extra:['lighttower','rooftent']}});
 });
 await page.goto('https://garage.test/');await ready();
 const first=(await data()).current;
 assert.equal(first.name,'tundra-6x6');
 assert.deepEqual([...first.extra].sort(),['lighttower','rooftent']);
 await menu();
 await page.locator('.storycard img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
 for(const [width,height] of [[320,568],[568,320],[844,390],[980,765],[390,844]]){
  await page.setViewportSize({width,height});
  const cards=await page.locator('.storycard').evaluateAll(nodes=>nodes.map(el=>{
   const r=el.getBoundingClientRect(),caption=el.lastElementChild.getBoundingClientRect();
   const image=el.querySelector('img');
   if(!image.src.includes('/mission-thumbs/')||caption.bottom>r.bottom+1||caption.top<image.getBoundingClientRect().bottom-1)return false;
   return r.width>=44&&r.height>=44&&r.bottom<=innerHeight&&r.right<=innerWidth&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }));
  assert.deepEqual(cards,Array(9).fill(true),width+'×'+height);
 }
 const stories={
  'Разбить лагерь':'camp','Осветить поляну':'lights','Расчистить дорогу':'snow',
  'Спустить лодку на воду':'boat','Доставить тыквы':'haul'
 };
 await card('Расчистить дорогу').tap();
 await tapHint();await page.locator('#mission-exit').tap();await ready();
 assert(!(await data()).storyDone?.includes('snow'));
 await menu();
 for(const [label,id] of Object.entries(stories)){
  await card(label).tap();
  if(id==='camp'||id==='lights'){
   // Leave while the mast or the tent is opening. A retry must start from scratch.
   await tapHint();await tapHint();await page.locator('#mission-exit').tap();await ready();
   assert(!(await data()).storyDone?.includes(id));
   assert.deepEqual((await data()).current,first);
   await menu();await card(label).tap();
  }
  for(let i=0;i<4;i++)await tapHint();
  await page.locator('#mission-finish').tap();
  await card(label).locator('.story-done').waitFor();
  assert((await data()).storyDone.includes(id));
  assert.deepEqual((await data()).current,first);
  console.log('Passed',id);
 }
 await page.reload();await ready();await menu();
 assert.equal(await page.locator('.story-done').count(),Object.keys(stories).length);
 // Verify the actual portable backup. Checking localStorage alone misses export filtering.
 await page.locator('#close').tap();
 await card('Для взрослых').tap();
 await card('Облако и резервные копии').tap();
 await page.locator('.cloud-portable summary').tap();
 const download=page.waitForEvent('download');
 await page.locator('#cloud-export').tap();
 const backup=JSON.parse(fs.readFileSync(await (await download).path(),'utf8'));
 assert.deepEqual(backup.storyDone.sort(),Object.values(stories).sort());
 assert.deepEqual(errors,[]);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
