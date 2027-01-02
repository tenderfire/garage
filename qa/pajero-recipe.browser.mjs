import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const {chromium}=createRequire(import.meta.url)('playwright');
const root=fileURLToPath(new URL('../',import.meta.url));
const origin='https://garage.test';
const token='g1_'+'A'.repeat(43);
const stock={name:'pajero-iv-adapted',color:'#358bd0',wheels:{front:'original',rear:'original'},extra:[],door:'original',stickers:[],spray:[]};
const old={...stock,wheels:{front:'pajero-mt',rear:'pajero-mt'},extra:['steelbumper','winch','recovery'],service:{battery:'#dca944',FL:'lifted',FR:'stock'}};
const extended={...stock,wheels:{front:'pajero-road',rear:'pajero-mt'},extra:['sleeper','aurora560'],service:{battery:'#526c7c',batteryB:'#dca944',washerLevel:53,oilLevel:82,coolantLevel:100,linerL:'removed',rimFront:'mt',rimRear:'road',deckPose:'night',underDeck:'box75',pajeroVersion:1}};
const boxy={...stock,name:'boxy-off-roader',color:null};
const seed={current:old,collection:[{...extended,_cloudId:'synthetic-extended',_cloudCreated:1}],completed:[2],storyDone:['quarry']};
const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'GET, PUT, OPTIONS','access-control-allow-headers':'authorization, accept, content-type, x-garage-service-version'};
const angle=process.env.QA_ANGLE||'swiftshader';
const args=[`--use-angle=${angle}`,angle==='metal'?'--enable-gpu':'--enable-unsafe-swiftshader'];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args});
const errors=[],writes=[];
let remote={revision:1,snapshot:{schema:1,current:stock,records:[{id:'synthetic-extended',created:1,recipe:stock}],completed:[1],storyDone:[]}};
try{
 async function openFixture(local){
  const context=await browser.newContext({viewport:{width:840,height:680},acceptDownloads:true});
  await context.addInitScript(value=>{
   if(!sessionStorage.getItem('seeded')){
    localStorage.setItem('garage-v1',JSON.stringify(value));
    sessionStorage.setItem('seeded','1');
   }
  },local);
  await context.route('**/*',async route=>{
   const request=route.request(),url=new URL(request.url()),method=request.method();
   if(url.origin==='https://garage.tfirepp.workers.dev'){
    if(method==='OPTIONS')return route.fulfill({status:204,headers});
    if(url.pathname==='/v1/garage'){
     if(method==='PUT'){
      writes.push(request.postDataJSON());
      remote={revision:remote.revision+1,snapshot:writes.at(-1).snapshot};
     }else assert.equal(method,'GET');
     return route.fulfill({headers,json:remote});
    }
    if(url.pathname==='/v1/gallery'){
     assert.equal(method,'GET');
     return route.fulfill({headers,json:{entries:[],nextCursor:null}});
    }
    return route.abort();
   }
   if(url.origin!==origin)return route.abort();
   const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
   if(!file.startsWith(root)||!(await stat(file).catch(()=>null))?.isFile())return route.fulfill({status:404,body:''});
   return route.fulfill({path:file});
  });
  const page=await context.newPage();
  page.setDefaultTimeout(90000);
  page.on('pageerror',error=>errors.push(String(error)));
  const consoleErrors=[];
  page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
  const button=name=>page.getByRole('button',{name,exact:true});
  const cloud=async()=>{await button('Для взрослых').click();await button('Облако и резервные копии').click();};
  const read=(key='garage-v2')=>page.evaluate(name=>JSON.parse(localStorage.getItem(name)),key);
  const ready=async()=>{
   try{await page.locator('#scene[data-mode="home"]').waitFor({state:'visible'});}
   catch(error){throw new Error([...errors,...consoleErrors,error.message].join('\n'),{cause:error});}
  };
  await page.goto(origin+'/',{waitUntil:'commit'});
  await ready();
  return {context,page,button,cloud,read,ready};
 }
 const one=await openFixture(seed);
 await one.page.waitForFunction(()=>localStorage.getItem('garage-v2')!==null);
 const migrated=await one.read();
 assert.deepEqual(migrated.current.wheels,old.wheels);
 assert.deepEqual(migrated.current.extra,old.extra);
 assert.deepEqual(migrated.current.service,{...old.service,linerL:'removed',linerR:'removed',pajeroVersion:1});
 assert.deepEqual(await one.read('garage-v1'),seed);
 await one.page.evaluate(value=>localStorage.setItem('garage-v1',JSON.stringify(value)),{current:boxy});
 await one.page.reload({waitUntil:'commit'});await one.ready();
 assert.deepEqual((await one.read()).current,migrated.current);
 await one.cloud();
 await one.page.locator('#cloud-paste').fill(token);
 await one.button('Подключить по коду').click();
 await one.page.waitForFunction(()=>document.querySelector('#cloud-status')?.textContent.includes('Новые детали Pajero остались'));
 assert.equal(writes.length,1);
 assert.deepEqual(writes[0].snapshot.current,stock);
 assert.deepEqual(writes[0].snapshot.records,[{id:'synthetic-extended',created:1,recipe:stock}]);
 assert.deepEqual(writes[0].snapshot.completed,[1,2]);
 assert.deepEqual((await one.read()).current,migrated.current);
 assert.deepEqual((await one.read()).collection,seed.collection);
 await one.page.locator('#cloud-export').evaluate(button=>button.closest('details').open=true);
 const downloaded=one.page.waitForEvent('download');
 await one.button('Скачать JSON').click();
 const file=await (await downloaded).path();
 const data=await readFile(file);
 const backup=JSON.parse(data);
 assert.deepEqual(backup.records[0].recipe,extended);
 assert.deepEqual(backup.current,migrated.current);
 await one.context.close();

 const two=await openFixture({current:boxy,completed:[]});
 await two.cloud();
 await two.page.locator('#cloud-import-file').setInputFiles({name:'pajero.json',mimeType:'application/json',buffer:data});
 await two.page.waitForFunction(()=>document.querySelector('#cloud-backup-status')?.textContent.includes('Копия добавлена'));
 const restored=await two.read();
 assert.deepEqual(restored.current,migrated.current);
 assert.deepEqual(restored.collection,seed.collection);
 assert.deepEqual(restored.completed,[1,2]);
 assert.deepEqual(restored.storyDone,['quarry']);
 await two.page.locator('#cloud-import-file').setInputFiles({
  name:'invalid-pajero.json',mimeType:'application/json',
  buffer:Buffer.from(JSON.stringify({...backup,current:{...extended,extra:[]}})),
 });
 await two.page.waitForFunction(()=>document.querySelector('#cloud-backup-status')?.textContent.includes('Существующие машины не изменены'));
 assert.deepEqual(await two.read(),restored);
 await two.button('Закрыть').click();
 await two.button('Мои машины').click();
 await two.page.locator('#sheet-body[data-type="saved"] .carcard:not(.save-current)').click();
 await two.page.waitForFunction(()=>JSON.parse(localStorage.getItem('garage-v2'))?.current.service.batteryB);
 assert.deepEqual((await two.read()).current,extended);
 await two.page.reload({waitUntil:'commit'});await two.ready();
 assert.deepEqual((await two.read()).current,extended);
 await two.button('Для взрослых').click();
 await two.button('Общий гараж и публикация').click();
 await two.page.locator('.pg-add').click();
 assert.match(await two.page.locator('.pg-root').textContent(),/Нет подходящих публичных машин/);
 assert.deepEqual(errors,[]);
 console.log('Pajero V10 browser migration, reload, backup export/import and isolated legacy network PASS');
}finally{
 await browser.close();
}
