// Actual browser/network test. HTTP instead of page.route: routing disables Chromium's cache.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root = path.resolve(process.env.GARAGE_ROOT || path.join(__dirname,'..'));
const baseline = process.env.BASELINE === '1';
const logs=[];
const content={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
 const stat=fs.statSync(file);
 logs.push({path:url.pathname,bytes:stat.size});
 res.writeHead(200,{'Content-Type':content[path.extname(file)]||'application/octet-stream','Content-Length':stat.size,
 'Cache-Control':url.pathname.startsWith('/assets/thumbs/')?'public, max-age=600':'no-cache'});
 fs.createReadStream(file).pipe(res);
});
const carThumbs=()=>logs.filter(x=>x.path.startsWith('/assets/thumbs/'));
const glbs=()=>logs.filter(x=>x.path.endsWith('.glb'));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 for(const size of [[390,844],[844,390],[820,1180]]){
  logs.length=0;
  const context=await browser.newContext({viewport:{width:size[0],height:size[1]},hasTouch:true});
  // No network access to production endpoints. Isolated local profile, no account.
  await context.addInitScript(()=>{const native=window.fetch;window.fetch=(input,init)=>new URL(typeof input==='string'?input:input.url,location.href).origin===location.origin?native(input,init):Promise.reject(new Error('external network disabled in test'));});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.message)});page.on('console',m=>{if(m.type()==='error')console.error('CONSOLE',m.text());});page.on('response',r=>{if(r.status()>=400)console.error('HTTP',r.status(),r.url());});page.setDefaultTimeout(75000);
  await page.goto(origin);await page.locator('#library:enabled').waitFor();
  const startupGlbs=glbs().length, initialThumbs=carThumbs().length;
  const open=()=>page.locator('#library').tap();
  const close=()=>page.locator('#close').tap();
  const loaded=async()=>{
   await page.locator('#sheet-body .carcard').first().waitFor();
   await page.waitForFunction(()=>[...document.querySelectorAll('#sheet-body img,#categories img')].every(x=>x.complete&&x.naturalWidth>0));
   await wait(400);
  };
  const rendered=()=>page.locator('#sheet-body .carcard').count();
  const visibleSources=()=>page.locator('#sheet-body img,#categories img').evaluateAll(imgs=>[...new Set(imgs.map(x=>new URL(x.src).pathname))]);
  const start=performance.now();await open();await loaded();const firstMs=Math.round(performance.now()-start);
  const first=carThumbs().slice(initialThumbs);
  const visible=await visibleSources();
  const unseen=[...new Set(first.map(x=>x.path))].filter(x=>!visible.includes(x));
  assert.equal(glbs().length,startupGlbs,'opening catalog must not fetch another model');
  if(!baseline)assert.deepEqual(unseen,[],'no offscreen thumbnail network requests');
  assert(await rendered()>0);
  const initialPage=await page.locator('#sheet-body .carcard').evaluateAll(x=>x.map(y=>y.getAttribute('aria-label')));
  const next=page.getByRole('button',{name:'Следующие машины',exact:true});assert(await next.isEnabled());
  const beforeNext=carThumbs().length;await next.tap();await loaded();const nextLoaded=carThumbs().length-beforeNext;
  const previous=page.getByRole('button',{name:'Предыдущие машины',exact:true});
  const beforeBack=carThumbs().length;await previous.tap();await loaded();assert.deepEqual(await page.locator('#sheet-body .carcard').evaluateAll(x=>x.map(y=>y.getAttribute('aria-label'))),initialPage);
  assert.equal(carThumbs().length,beforeBack,'visited page should not reload thumbnails');
  const beforeReopen=carThumbs().length;await close();await open();await loaded();assert.equal(carThumbs().length,beforeReopen,'browser must reuse cached images on reopening');
  await page.getByRole('button',{name:'Будущее',exact:true}).tap();await loaded();
  assert(await rendered()>0);assert.equal(glbs().length,startupGlbs);
  await page.setViewportSize({width:size[1],height:size[0]});await loaded();
  assert(await rendered()>0);
  const chosen=await page.locator('#sheet-body .carcard').first().getAttribute('aria-label');
  const beforeSelect=glbs().length;await page.locator('#sheet-body .carcard').first().tap();await page.locator('#library:enabled').waitFor();
  assert.equal(glbs().length,beforeSelect+1,'only explicitly selected vehicle GLB should load');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({size,baseline,stockThumbRequests:first.length,unseenThumbRequests:unseen.length,stockThumbBytes:first.reduce((a,x)=>a+x.bytes,0),firstMs,nextLoaded,backNetwork:0,reopenNetwork:0,startupGlbs,extraGlbsBeforeSelection:0,chosen}));
  if(process.env.GARAGE_SHOTS){fs.mkdirSync(process.env.GARAGE_SHOTS,{recursive:true});await open();await loaded();await page.screenshot({path:path.join(process.env.GARAGE_SHOTS,size.join('x')+'.png')});}
  await context.close();
 }
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err);server.close();process.exitCode=1;});
