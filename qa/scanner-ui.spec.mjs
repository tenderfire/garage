// Run from a checkout with Playwright, serving the candidate as its normal static site.
// SCAN_BASE_URL=http://127.0.0.1:8080 npx playwright test qa/scanner-ui.spec.mjs
import {test,expect} from '@playwright/test';
const base=process.env.SCAN_BASE_URL||'http://127.0.0.1:8080';
test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
test('visual guide, capture, manual mask, staged optional AI and cancellation',async({page},testInfo)=>{
 await page.addInitScript(()=>{
  const original=window.Worker;
  window.Worker=function(url,options){
   if(!String(url).includes('model-worker'))return new original(url,options);
   const timers=[];let dead=false,version;
   const self=this;self.postMessage=(m)=>{
    if(m.type==='image'){m.bitmap.close();version=m.version;}
    if(m.type==='select'){const v=m.version;const push=(d,ms)=>timers.push(setTimeout(()=>{if(!dead)self.onmessage?.({data:{...d,version:v}});},ms));push({type:'progress',value:100},100);push({type:'stage',stage:'encode'},800);push({type:'stage',stage:'segment'},1500);}
   };self.terminate=()=>{dead=true;timers.forEach(clearTimeout);};
  };
  Object.defineProperty(navigator,'mediaDevices',{value:{
   enumerateDevices:async()=>[],
   getUserMedia:async()=>{const c=document.createElement('canvas');c.width=c.height=480;const x=c.getContext('2d');x.fillStyle='#f0eee3';x.fillRect(0,0,480,480);x.fillStyle='#244e85';x.fillRect(125,170,230,130);x.fillStyle='#222';for(const px of [165,315]){x.beginPath();x.arc(px,305,25,0,Math.PI*2);x.fill();}const s=c.captureStream(10);x.fillRect(145,280,15,15);return s;}
  }});
 });
 await page.goto(base+'/lab/scan/');
 await page.locator('#new').click();
 for(let i=0;i<4;i++){await expect(page.locator('#brief-art svg')).toBeVisible();await page.screenshot({path:testInfo.outputPath('brief-'+i+'.png')});await page.locator('#brief-next').click();}
 await page.locator('#camera').click();
 await expect(page.locator('#video')).toBeVisible();
 await expect.poll(()=>page.locator('#video').evaluate(v=>v.videoWidth)).toBeGreaterThan(0);
 await page.locator('#shot').click();
 await expect(page.locator('#accept')).toBeEnabled();await expect(page.locator('#edit-tools')).toBeHidden();
 await page.screenshot({path:testInfo.outputPath('mask-confirm.png')});
 await page.locator('#edit-toggle').click();await page.locator('#ai').click();await page.locator('#mask').click({position:{x:140,y:145}});
 await expect(page.locator('#frame-job')).toBeVisible();await expect(page.locator('#accept')).toBeDisabled();
 await expect(page.locator('#job-label')).toHaveText('Анализирую фотографию…',{timeout:5000});
 expect(await page.locator('#frame-progress').evaluate(el=>el.hasAttribute('value'))).toBe(false);
 await page.screenshot({path:testInfo.outputPath('mask-processing.png')});
 await page.locator('#stop-frame').click();await expect(page.locator('#frame-job')).toBeHidden();
 await expect(page.locator('#accept')).toBeEnabled();await page.locator('#accept').click();
 await expect(page.locator('#step')).toHaveText('Ракурс 2 / 8');await expect(page.locator('#build')).toBeDisabled();
 await expect(page.locator('#camera')).toBeEnabled();
});
