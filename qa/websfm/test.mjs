import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFile,readdir,mkdir,writeFile,stat} from 'node:fs/promises'
import {join,resolve,extname} from 'node:path'
import {execSync} from 'node:child_process'
const dist=resolve(process.argv[2]||'garage-scan-dist'),fixture=resolve(process.argv[3]||'fixture'),out=resolve(process.argv[4]||'reports')
await mkdir(out,{recursive:true})
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.png':'image/png','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1'),p=resolve(dist,'.'+decodeURIComponent(u.pathname));if(p!==dist&&!p.startsWith(dist+'/'))throw Error('path');const s=await stat(p);if(!s.isFile())throw Error('not file');res.writeHead(200,{'Content-Type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p))}catch{res.writeHead(404);res.end('not found')}})
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port
const all=[];const cases=(process.env.WEBSFM_CASES||'27,41').split(',').map(Number);const required=Number(process.env.WEBSFM_REQUIRED||cases.at(-1))
try{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 for(const n of cases){
  const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,acceptDownloads:true})
  const page=await context.newPage();const errors=[];const network=[]
  page.on('pageerror',e=>errors.push(String(e.message)));page.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:')&&!r.url().startsWith('data:'))network.push(r.url())})
  let maxRssKb=0,shot=0;const rss=setInterval(()=>{try{const vals=execSync('ps -eo comm,rss',{encoding:'utf8'}).split('\n').map(l=>l.trim().split(/\s+/)).filter(([c])=>c==='chrome'||c==='chromium').map(([,r])=>Number(r));maxRssKb=Math.max(maxRssKb,vals.reduce((s,v)=>s+v,0))}catch{}},1000)
  const screenshot=async suffix=>{try{await page.screenshot({path:join(out,n+'-'+suffix+'.jpg'),type:'jpeg',quality:75,timeout:10000})}catch{}}
  let poll
  try{
   await page.goto(base+'/garage-scan/index.html?cpu=1',{waitUntil:'domcontentloaded'});await screenshot('start')
   const dir=join(fixture,String(n)),files=(await readdir(dir)).filter(f=>f.endsWith('.jpg')).sort().map(f=>join(dir,f))
   const t0=Date.now();await page.locator('#files').setInputFiles(files)
   poll=setInterval(async()=>{try{console.log('scan',n,'stage:',await page.locator('#stageTitle').textContent(),'elapsed:',await page.locator('#elapsed').textContent())}catch{}if(shot++<4)void screenshot('processing-'+shot)},15000)
   await page.waitForFunction(()=>window.__scanResult!=null,{},{timeout:420000})
   const report=await page.evaluate(()=>window.__scanResult)
   report.crossOriginIsolated=await page.evaluate(()=>crossOriginIsolated);report.uiSeconds=(Date.now()-t0)/1000;report.maxBrowserRssMb=Math.round(maxRssKb/1024);report.browserErrors=errors;report.offOriginRequests=network
   if(report.bytes){await page.waitForFunction(()=>window.__scanPreview===true,{},{timeout:20000});const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#download').click()]);await download.saveAs(join(out,n+'-result.glb'));const b=await readFile(join(out,n+'-result.glb'));report.glbMagic=b.subarray(0,4).toString();const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString().trim());report.glbTextures=j.textures?.length??0;report.glbMeshes=j.meshes?.length??0;}
   await screenshot('result');all.push(report);console.log('RESULT',n,JSON.stringify(report))
  }catch(e){all.push({input:n,error:String(e),maxBrowserRssMb:Math.round(maxRssKb/1024),browserErrors:errors,offOriginRequests:network});await screenshot('failed')}
  finally{clearInterval(rss);clearInterval(poll);await context.close();await writeFile(join(out,'summary.json'),JSON.stringify(all,null,2))}
 }
 await browser.close()
}finally{server.close()}
console.log(JSON.stringify(all,null,2))
const long=all.find(r=>r.input===required)
if(!long?.bytes||long.glbMagic!=='glTF'||!long.glbTextures||long.triangles<100||long.offOriginRequests.length)process.exitCode=1
