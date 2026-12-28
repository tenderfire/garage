// Browser through the normal entry point; all HTTP requests served from this
// disposable checkout, with a synthetic public gallery fixture only.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';
import {retiredIds} from '../retired-models.js';
import {sampleRecipe} from './retirement-data.mjs';
import {stories} from '../mission-catalog.js';
const root=process.cwd(),origin='https://garage.test';
const entry={id:'11111111-1111-4111-8111-111111111111',revision:1,recipe:sampleRecipe('off-road-4x4'),created:1,updated:1};
const legacy=sampleRecipe('electric-car');
const old=sampleRecipe('golf-cart');
const active=sampleRecipe('boxy-off-roader');
const output=process.env.QA_RETIRE_SHOTS;
if(output)fs.mkdirSync(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const errors=[],missing=[],oldRequests=[],galleryOps=[];
try{
 async function context(seed,quota=false) {
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1});
  await ctx.addInitScript(({seed,quota})=>{
   if(!sessionStorage.getItem('seeded')){
    localStorage.setItem('garage-v1',JSON.stringify(seed));
    // Fictional author token for an isolated, mocked gallery. No real API calls.
    localStorage.setItem('garage-gallery-author-v1','ga1_'+'A'.repeat(43));
    sessionStorage.setItem('seeded','1');
   }
   if(quota)Storage.prototype.setItem=()=>{throw new DOMException('Full','QuotaExceededError')};
  },{seed,quota});
  await ctx.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin==='https://garage.tfirepp.workers.dev'&&u.pathname.startsWith('/v1/gallery')){
    galleryOps.push([r.request().method(),u.pathname]);
    const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'GET, OPTIONS','access-control-allow-headers':'authorization, accept, content-type'};
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
    assert.equal(r.request().method(),'GET');
    if(u.pathname==='/v1/gallery/mine')return r.fulfill({headers,json:{entries:[{id:entry.id}]}});
    if(u.pathname==='/v1/gallery/'+entry.id)return r.fulfill({headers,json:{entry}});
    if(u.pathname==='/v1/gallery')return r.fulfill({headers,json:{entries:[{...entry,name:entry.recipe.name,color:entry.recipe.color}],nextCursor:null}});
    throw Error('unexpected gallery path '+u.pathname);
   }
   if(u.origin!==origin)return r.abort();
   if(retiredIds.some(n=>new RegExp('/'+n.replace(/[-]/g,'-')+'\\.(?:glb|webp|png)$').test(u.pathname)))oldRequests.push(u.pathname);
   const p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));
   if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){missing.push(u.pathname);return r.fulfill({status:404,body:''});}
   if(u.pathname==='/game.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(p,'utf8')+`
      window.__archiveQA={ids:()=>names,ready:()=>!loading&&!working&&!!loaded,read:()=>cloudLocal(),normalize:v=>cloudRecipe(v)};
    `});
   return r.fulfill({path:p});
  });
  const page=await ctx.newPage();page.setDefaultTimeout(75000);page.on('pageerror',e=>errors.push(String(e)));
  const byName=n=>page.getByRole('button',{name:n,exact:true});
  const data=()=>page.evaluate(()=>JSON.parse(localStorage['garage-v1']));
  const ready=()=>page.waitForFunction(()=>window.__archiveQA?.ready());
  const shot=async n=>{if(output)await page.screenshot({path:path.join(output,n+'.png')})};
  await page.goto(origin+'/');await ready();
  return {ctx,page,byName,data,ready,shot};
 }
 const a=await context({current:legacy,collection:[{...old,_cloudId:'old-golf-card',_cloudCreated:1},{...active,_cloudId:'active-card-id',_cloudCreated:2}],completed:[0,1,2],storyDone:['quarry','boat']});
 const {page,byName,data,ready,shot}=a;
 await page.locator('.archive-panel').waitFor();
 let d=await data();
 assert.equal(d.current.name,'boxy-off-roader');
 assert.deepEqual(d.collection.find(x=>x.name===legacy.name).spray,legacy.spray);
 assert.deepEqual(d.collection.find(x=>x.name===legacy.name).stickers,legacy.stickers);
 assert.deepEqual(d.completed,[0,1,2]);assert.deepEqual(d.storyDone,['quarry','boat']);
 const before=JSON.stringify(d.collection);
 await shot('boot-archive');
 const m=await page.evaluate(()=>window.__archiveQA.read());
 assert(m.records.some(x=>x.recipe.name===legacy.name));
 assert(m.records.some(x=>x.recipe.name===old.name));
 assert.deepEqual(m.records.find(x=>x.recipe.name===legacy.name).recipe,legacy);
 assert.deepEqual(m.records.find(x=>x.recipe.name===old.name).recipe,old);
 assert((await page.evaluate(()=>window.__archiveQA.ids())).every(n=>!retiredIds.includes(n)));
 await byName('Новая машина: Tesla Model 3 2018').tap();await ready();
 d=await data();assert.equal(d.current.name,'tesla-model3-2018-open');assert.equal(d.current.color,legacy.color);assert.deepEqual(d.current.spray,[]);assert.deepEqual(d.current.stickers,[]);assert.equal(JSON.stringify(d.collection),before);
 await shot('new-draft');
 await page.reload();await ready();assert.equal(JSON.stringify((await data()).collection),before);
 await byName('Мои машины').tap();await shot('archive-cards');
 await byName('Гольф-кар · архив').tap();await page.locator('.archive-panel').waitFor();assert.equal(await page.locator('.archive-choice').count(),0);
 await page.locator('.archive-panel').getByRole('button',{name:'Выбрать машину',exact:true}).tap();await page.locator('#sheet-body[data-type=models]').waitFor();
 await shot('active-models');
 await byName('Закрыть').tap();
 // All nine existing story entry paths must survive asset removal. This is
 // an entry/exit smoke, not a claim that every task was completed.
 for(const story of stories){
  await byName('Задания').tap();
  await byName(story.label).tap();
  await page.locator('#mission-exit').waitFor({state:'visible'});
  await page.locator('#mission-loading').waitFor({state:'hidden'});
  assert.equal(await page.locator('#game.mission-active').count(),1);
  await byName('Вернуться в гараж').tap();await ready();
 }
 // Public gallery: exact old publication remains visible to owner and is
 // locally copyable without requesting its vanished geometry.
 await byName('Для взрослых').tap();await byName('Общий гараж и публикация').tap();
 await byName('Осмотреть: Джип · архив').waitFor();
 await byName('Заменить мою публикацию').waitFor();await byName('Удалить мою публикацию').waitFor();
 await shot('archived-gallery-card');
 await byName('Осмотреть: Джип · архив').tap();await page.getByText('Архивная машина: прежняя 3D-модель', {exact:false}).waitFor();
 assert.equal(await page.locator('.pg-preview-stage iframe').count(),0);await shot('archived-gallery-preview');
 await byName('Сохранить прежние настройки').tap();await page.locator('.archive-panel').waitFor();
 const copied=(await data()).collection.find(x=>x.name===entry.recipe.name);assert.deepEqual(copied.spray,entry.recipe.spray);assert.deepEqual(copied.stickers,entry.recipe.stickers);
 await a.ctx.close();
 // Explicit JSON restore of an archived current on a pristine profile:
 // preserve the full original as a record, not replace the live active car.
 const b=await context({current:{name:'boxy-off-roader'},collection:[],completed:[],storyDone:[]});
 await b.byName('Для взрослых').tap();await b.byName('Облако и резервные копии').tap();
 const backup={schema:1,records:[{id:'archived-import',created:50,recipe:old}],completed:[2],storyDone:['boat'],current:legacy};
 await b.page.locator('.cloud-portable summary').tap();
 await b.page.locator('#cloud-import-file').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await b.page.getByText('Копия добавлена. Машины и задания объединены.').waitFor();
 const imported=await b.data();assert.equal(imported.current.name,'boxy-off-roader');
 assert.deepEqual(imported.collection.find(x=>x.name===legacy.name).spray,legacy.spray);assert.deepEqual(imported.collection.find(x=>x.name===old.name).stickers,old.stickers);
 assert.deepEqual(imported.storyDone,['boat']);assert.deepEqual(imported.completed,[2]);
 await b.shot('import-archive');
 const loaded= b.page.waitForEvent('download');
 await b.page.locator('#cloud-export').tap();
 const download=await loaded;const stream=await download.createReadStream(),chunks=[];for await(const x of stream)chunks.push(x);
 const exported=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 assert.deepEqual(exported.records.find(x=>x.recipe.name===legacy.name).recipe,legacy);assert.deepEqual(exported.records.find(x=>x.recipe.name===old.name).recipe,old);
 await b.ctx.close();
 // A full localStorage must never erase the old draft during automatic retirement.
 const c=await context({current:legacy,collection:[],completed:[],storyDone:[]},true);
 await c.page.locator('.archive-panel').waitFor();
 assert.deepEqual((await c.data()).current,legacy);assert.deepEqual((await c.data()).collection,[]);
 assert.deepEqual((await c.page.evaluate(()=>window.__archiveQA.read())).records[0].recipe,legacy);
 await c.ctx.close();
 assert.deepEqual(oldRequests,[]);assert.deepEqual(missing,[]);assert.deepEqual(errors,[]);
 console.log('RETIREMENT_BROWSER_PASS',JSON.stringify({oldRequests,missing,errors,galleryOps}));
}finally{await browser.close()}
