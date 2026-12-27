import {test,expect} from '@playwright/test';
const base=process.env.SCAN_BASE_URL||'http://127.0.0.1:8080';
test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
async function mock(page){await page.addInitScript(()=>{
 const devices=[{kind:'videoinput',deviceId:'wide',label:'camera2 2, facing back'},{kind:'videoinput',deviceId:'front',label:'camera2 1, facing front'},{kind:'videoinput',deviceId:'main',label:'camera2 0, facing back'}];
 window.cameraCalls=[];window.cameraStops=[];
 Object.defineProperty(navigator,'mediaDevices',{value:{enumerateDevices:async()=>devices,getUserMedia:async c=>{
 const id=c.video.deviceId?.exact||'wide';window.cameraCalls.push(id);const cv=document.createElement('canvas');cv.width=480;cv.height=480;const ctx=cv.getContext('2d');ctx.fillStyle='#efeade';ctx.fillRect(0,0,480,480);ctx.fillStyle='#24558a';ctx.fillRect(130,160,220,140);const s=cv.captureStream(10);ctx.fillRect(141,171,8,8);const t=s.getVideoTracks()[0];const stop=t.stop.bind(t);Object.defineProperty(t,'getSettings',{value:()=>({deviceId:id})});Object.defineProperty(t,'getCapabilities',{value:()=>({zoom:{min:.5,max:3}})});Object.defineProperty(t,'applyConstraints',{value:async()=>{}});Object.defineProperty(t,'stop',{value:()=>{window.cameraStops.push(id);stop()}});return s;
 }}});
});}
async function ready(page){await expect(page.locator('#video')).toBeVisible();await expect.poll(()=>page.locator('#video').evaluate(v=>v.videoWidth)).toBeGreaterThan(0);await expect(page.locator('#lens')).toBeVisible();}
test('photo entry automatically uses standard rear, switch saves and returns native control',async({page})=>{
 await mock(page);await page.goto(base+'/lab/photo/');await page.locator('#camera').click();await ready(page);expect(await page.evaluate(()=>window.cameraCalls)).toEqual(['wide','main']);await page.locator('#lens').click();await expect.poll(()=>page.evaluate(()=>localStorage.getItem('garage-preferred-photo-lens-v2'))).toBe('wide');await ready(page);await page.locator('#lens').click();await expect.poll(()=>page.evaluate(()=>localStorage.getItem('garage-preferred-photo-lens-v2'))).toBe('main');await ready(page);const fc=page.waitForEvent('filechooser');await page.locator('#native-camera').click();await fc;await expect(page.locator('#shoot')).toBeHidden();expect(await page.evaluate(()=>cameraStops.includes('main'))).toBe(true);
});
test('toy capture independently chooses main rear, accepts frame then repeats',async({page})=>{
 await mock(page);await page.goto(base+'/lab/scan/');await page.locator('#new').click();await page.locator('#brief-skip').click();await page.locator('#camera').click();await ready(page);expect(await page.evaluate(()=>cameraCalls)).toEqual(['wide','main']);await page.locator('#lens').click();await expect.poll(()=>page.evaluate(()=>localStorage.getItem('garage-preferred-photo-lens-v2'))).toBe('wide');await ready(page);await page.locator('#lens').click();await expect.poll(()=>page.evaluate(()=>localStorage.getItem('garage-preferred-photo-lens-v2'))).toBe('main');await ready(page);await page.locator('#shot').click();await expect(page.locator('#accept')).toBeEnabled();await page.locator('#accept').click();await expect(page.locator('#step')).toHaveText('Ракурс 2 / 8');await page.locator('#camera').click();await ready(page);expect(await page.evaluate(()=>cameraCalls.at(-1))).toBe('main');
});
