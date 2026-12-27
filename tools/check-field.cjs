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
 assert.deepEqual(first.extra.sort(),['lighttower','rooftent']);
 await menu();
 for(const [width,height] of [[320,568],[844,390],[390,844]]){
  await page.setViewportSize({width,height});
  const cards=await page.locator('.storycard').evaluateAll(nodes=>nodes.map(el=>{
   const r=el.getBoundingClientRect();
   return r.width>=44&&r.height>=44&&r.bottom<=innerHeight&&r.right<=innerWidth&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  }));
  assert.deepEqual(cards,Array(7).fill(true));
 }
 const stories={'Расчистить дорогу':'snow','Спустить лодку на воду':'boat','Доставить тыквы':'haul'};
 await card('Расчистить дорогу').tap();
 await tapHint();await page.locator('#mission-exit').tap();await ready();
 assert(!(await data()).storyDone?.includes('snow'));
 await menu();
 for(const [label,id] of Object.entries(stories)){
  await card(label).tap();
  for(let i=0;i<4;i++)await tapHint();
  await page.locator('#mission-finish').tap();
  await card(label).locator('.story-done').waitFor();
  assert((await data()).storyDone.includes(id));
  assert.deepEqual((await data()).current,first);
  console.log('Passed',id);
 }
 await page.reload();await ready();await menu();
 assert.equal(await page.locator('.story-done').count(),3);
 assert.deepEqual(errors,[]);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
