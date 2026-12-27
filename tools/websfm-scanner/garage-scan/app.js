import {diagnosticsLine} from './scan-diagnostics.mjs'
import {listScans,readScan,deleteScan,saveScan} from './scan-storage.mjs'
import {videoFrames} from './video-capture.mjs'
import {openMainCamera,nextRearLens,rememberLens} from './camera.mjs'
import * as THREE from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
const $=s=>document.querySelector(s),sections=['intro','capture','work','result','retry'],show=id=>sections.forEach(s=>$('#'+s).hidden=s!==id)
let photos=[],target=41,stream=null,token=0,engine=null,blob=null,started=0,timer=null,runId=0
let renderer,controls,animation=0,savedId=null,processing=false,cancelRequested=false,thumbnail=null
const titles={ingest:'Готовлю фотографии…',detect:'Ищу детали игрушки…',match:'Соединяю ракурсы…',recon:'Восстанавливаю объём…',mask:'Отделяю игрушку от фона…',depth:'Уточняю форму…',dense:'Собираю поверхность…',mesh:'Наношу цвет и детали…',export:'Сохраняю 3D-игрушку…'}
let recorder=null,recordTimer=null,recordChunks=[],recordStart=0;
let captureTimer=null,collecting=false,captureBusy=false,lastAccepted=null,lastSample=null,sharpnessRef=0;
function stopCapture(){clearInterval(recordTimer);recordTimer=null;if(recorder&&recorder.state!=='inactive'){recorder.onstop=null;recorder.stop();}recorder=null;recordChunks=[];clearInterval(captureTimer);captureTimer=null;collecting=false;captureBusy=false;lastAccepted=lastSample=null;sharpnessRef=0;}
function stopCamera(){stopCapture();token++;stream?.getTracks().forEach(t=>t.stop());stream=null;$('#video').srcObject=null;$('#lens').hidden=true}
function update(){const n=photos.length;$('#count').textContent=collecting?'Снимаю: '+n+' / '+target:n>=target?'Готово: '+n+' фото':'Готово '+n+' кадров';$('#dots').innerHTML=Array.from({length:8},(_,i)=>'<i class="'+(i<Math.floor(n/target*8)?'done':i===Math.floor(n/target*8)?'next':'')+'"></i>').join('');$('#shot').disabled=!stream||collecting||n>=target;$('#shot').textContent=n?'● Продолжить круг':'● Начать круг';$('#lens').disabled=collecting;$('#takeBack').hidden=!collecting;$('#takeBack').disabled=!collecting;$('#process').hidden=collecting||n<24;$('#hint').textContent=collecting?'Двигайся вокруг игрушки медленно.':'Игрушка целиком в рамке. Игрушку не переставляй.'}
async function camera(lens=''){show('capture');stopCamera();update();let v=token;$('#error').textContent='Открываю камеру…';try{const next=await openMainCamera(navigator.mediaDevices,lens||undefined);if(v!==token){next.getTracks().forEach(t=>t.stop());return}stream=next;$('#video').srcObject=stream;await $('#video').play();if(v!==token)return;if(lens&&next.getVideoTracks()[0].getSettings?.().deviceId===lens)rememberLens(lens);const alternate=await nextRearLens(next);if(v!==token)return;$('#lens').hidden=!alternate;$('#error').textContent='';update()}catch(e){if(v===token){$('#error').textContent='Камера недоступна. Можно выбрать готовые фотографии.';show(photos.length?'retry':'intro')}}}
async function resize(source){const im=source instanceof Blob?await createImageBitmap(source):source;try{const sw=im.videoWidth||im.width,sh=im.videoHeight||im.height,k=Math.min(1,1200/Math.max(sw,sh));const c=document.createElement('canvas');c.width=Math.round(sw*k);c.height=Math.round(sh*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(Error('image conversion')),'image/jpeg',.92))}finally{if(source instanceof Blob)im.close()}}
$('#begin').onclick=()=>camera();$('#lens').onclick=async()=>{if(!stream||collecting)return;const s=stream,id=await nextRearLens(s);if(id&&stream===s&&!collecting)void camera(id)}
const mini=document.createElement('canvas');mini.width=160;mini.height=120;const miniCtx=mini.getContext('2d',{willReadFrequently:true});
function frameQuality(video){miniCtx.drawImage(video,0,0,160,120);const rgba=miniCtx.getImageData(0,0,160,120).data,g=new Float32Array(160*120);for(let i=0;i<g.length;i++)g[i]=.299*rgba[i*4]+.587*rgba[i*4+1]+.114*rgba[i*4+2];let lap=0;for(let y=1;y<119;y++)for(let x=1;x<159;x++){const i=y*160+x,v=4*g[i]-g[i-1]-g[i+1]-g[i-160]-g[i+160];lap+=v*v}return {gray:g,sharpness:lap/(158*118)}}
function change(a,b){if(!b)return 255;let d=0;for(let i=0;i<a.length;i++)d+=Math.abs(a[i]-b[i]);return d/a.length}
async function sample(){if(!collecting||!stream||captureBusy||photos.length>=target)return;const video=$('#video');if(!video.videoWidth)return;captureBusy=true;const v=token;try{const {gray,sharpness}=frameQuality(video),delta=change(gray,lastAccepted),motion=change(gray,lastSample);lastSample=gray;sharpnessRef=Math.max(sharpness,sharpnessRef*.96);if(sharpness<Math.max(45,sharpnessRef*.28)){$('#hint').textContent='Кадр смазался. Двигайся чуть медленнее.';return}if(lastAccepted&&delta<2.8){$('#hint').textContent='Пройди немного дальше вокруг игрушки.';return}if(lastAccepted&&motion>58){$('#hint').textContent='Двигайся плавно, держи игрушку в рамке.';return}const b=await resize(video);if(v!==token||!collecting)return;lastAccepted=gray;photos.push(new File([b],'toy-'+String(photos.length+1).padStart(2,'0')+'.jpg',{type:'image/jpeg'}));update();if(photos.length>=target){stopCamera();await process()}}catch{$('#error').textContent='Кадр не получился. Съёмка продолжается.'}finally{captureBusy=false}}
async function finishOrbit(){if(!recorder)return;const r=recorder,v=token,parts=recordChunks;recorder=null;clearInterval(recordTimer);recordTimer=null;collecting=false;
 if(r.state!=='inactive')await new Promise(ok=>{r.onstop=ok;r.stop()});if(v!==token)return;
 const recording=new File(parts,'orbit.'+(r.mimeType.includes('mp4')?'mp4':'webm'),{type:r.mimeType});
 stopCamera();show('work');const id=++runId;$('#stageTitle').textContent='Выбираю резкие кадры…';$('#progress').removeAttribute('value');
 try{const selection=await videoFrames(recording,{maxFrames:Math.min(41,48-photos.length),shouldCancel:()=>id!==runId,onProgress:(stage,f)=>{if(id===runId){$('#stageTitle').textContent=stage==='analyze'?'Проверяю движение и резкость…':'Сохраняю подходящие кадры…';$('#progress').max=1;$('#progress').value=f}}});if(id!==runId)return;
 window.__scanVideoPlan=selection.plan;for(const f of selection.files.slice(0,Math.max(0,48-photos.length))){photos.push(new File([f],'toy-'+String(photos.length+1).padStart(2,'0')+'.jpg',{type:'image/jpeg'}))}
 if(photos.length>=24)await process();else{show('retry');$('#why').textContent='Камера увидела мало разных сторон. Обойди неподвижную игрушку по кругу ещё раз.'}
 }catch(e){if(id===runId){show('retry');$('#why').textContent='Не удалось извлечь кадры. Можно добавить фото вручную.';window.__scanVideoPlan={error:String(e.message||e)}}}
}
$('#shot').onclick=()=>{if(!stream||collecting)return;
 if(typeof MediaRecorder!=='undefined'){try{
  const mime=['video/webm;codecs=vp8','video/mp4','video/webm'].find(x=>MediaRecorder.isTypeSupported?.(x));recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:2500000});recordChunks=[];recorder.ondataavailable=e=>{if(e.data.size)recordChunks.push(e.data)};recordStart=performance.now();collecting=true;recorder.start(1000);update();recordTimer=setInterval(()=>{const t=(performance.now()-recordStart)/1000;$('#count').textContent='Обойди игрушку: '+Math.min(40,Math.floor(t))+' / 40 с';$('#dots').innerHTML=Array.from({length:8},(_,i)=>'<i class="'+(i<Math.floor(t/5)?'done':'next')+'"></i>').join('');if(t>=40)void finishOrbit()},300);return
 }catch{recorder=null;recordChunks=[]}}
 collecting=true;update();captureTimer=setInterval(()=>void sample(),850);void sample()
};
$('#takeBack').onclick=()=>{if(recorder){void finishOrbit();return}stopCapture();update();$('#hint').textContent='Съёмка остановлена. Продолжи круг, когда будешь готов.'}
$('#process').onclick=()=>process()
$('#load').onclick=$('#moreFiles').onclick=()=>$('#files').click()
async function importPhotos(files){if(!files.length)return;$('#error').textContent='Открываю фотографии…';try{for(const f of files.slice(0,48-photos.length)){if(f.size>35*1024*1024)continue;const b=await resize(f);photos.push(new File([b],'toy-'+String(photos.length+1).padStart(2,'0')+'.jpg',{type:'image/jpeg'}));}if(photos.length>=8){stopCamera();await process()}else{target=41;show('retry');$('#why').textContent='Мало кадров. Добавь фотографии со всех сторон игрушки.'}}catch{$('#error').textContent='Не удалось открыть фото.'}}
$('#files').onchange=async e=>{const files=[...e.target.files];e.target.value='';await importPhotos(files)}
const scanQuery=new URLSearchParams(location.search);
// Explicit, same-origin public benchmark only. No button or request in normal UI.
if(scanQuery.get('qa')==='1'&&scanQuery.get('fixture')==='pot'){
 const q=document.createElement('button');q.id='qaFixture';q.textContent='QA: public fixture (41 photos)';$('#load').after(q);
 q.onclick=async()=>{
  if(q.disabled||processing)return;
  q.disabled=true;const dir=new URL('../qa-fixture/pot/',location.href);
  try{
   const mr=await fetch(new URL('manifest.json',dir));
   if(!mr.ok)throw Error('fixture manifest fetch');
   const m=await mr.json();
   if(m.id!=='natowi-pot-41'||m.files?.length!==41)throw Error('fixture manifest count');
   const fs=[];
   for(let i=0;i<41;i++){
    const expected=String(i*2).padStart(2,'0')+'.jpg',item=m.files[i];
    if(item.name!==expected||typeof item.sha256!=='string')throw Error('fixture order');
    $('#error').textContent='QA: '+i+'/41';
    const r=await fetch(new URL(expected,dir));if(!r.ok)throw Error('fixture fetch '+expected);
    const b=await r.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
    if(hash!==item.sha256)throw Error('fixture hash '+expected);
    fs.push(new File([b],expected,{type:'image/jpeg'}))
   }
   photos=[];window.__qaFixture={count:41,id:m.id};await importPhotos(fs)
  }catch(e){$('#error').textContent='QA fixture unavailable: '+String(e.message||e)}
  finally{q.disabled=false}
 }
}

function clearTimer(){clearInterval(timer);timer=null}
async function process(){if(photos.length<8||processing)return;processing=true;let engineStarted=false;cancelRequested=false;window.__scanLastCleanup=undefined;window.__scanResult=null;$('#scanDiagnostic').hidden=true;$('#scanDiagnostic').textContent='';$('#cancel').disabled=false;stopCamera();show('work');$('#error').textContent='';const id=++runId;started=performance.now();clearTimer();timer=setInterval(()=>$('#elapsed').textContent='Прошло '+Math.round((performance.now()-started)/1000)+' с',1000);$('#stageTitle').textContent='Запускаю сканер…';$('#progress').removeAttribute('value');
 try{engine ||= await import('./engine.js');if(id!==runId||cancelRequested)return;engineStarted=true;const result=await engine.reconstruct(photos,({id:stage,ratio})=>{if(id!==runId||cancelRequested)return;$('#stageTitle').textContent=titles[stage]||'Обрабатываю…';if(ratio===null||ratio===undefined)$('#progress').removeAttribute('value');else{$('#progress').max=1;$('#progress').value=Math.min(.99,ratio)}},{gpu:!scanQuery.has('cpu')});window.__scanLastCleanup=result.report.storageCleanup;window.__scanCleanupReport=result.report;if(id!==runId)return;if(cancelRequested){photos=[];clearTimer();show('retry');$('#why').textContent=result.report.storageCleanup?'Сборка остановлена. Можно начать новый круг.':'Сборка остановлена, но временные файлы ещё остались на устройстве.';return}
 result.report.processingSeconds=(performance.now()-started)/1000;window.__scanResult=result.report;clearTimer();if(result.report.storageCleanup===false)$('#error').textContent='Временные фотографии не удалось удалить. Они остались только на устройстве.';if(result.blob){blob=result.blob;savedId=null;$('#save').hidden=false;photos=[];show('result');await preview(blob);if(scanQuery.get('qa')==='1'||scanQuery.get('diagnostics')==='1'){const d=$('#scanDiagnostic');d.textContent=diagnosticsLine(result.report);d.hidden=false;}}
 else{show('retry');$('#why').textContent=result.report.busy?'Сканер уже работает в другой вкладке. Закрой её или дождись результата.':result.report.needsMore?(result.report.error?'Не получилось отделить игрушку от фона или собрать цельную форму. Поставь игрушку на однотонный матовый фон и обойди её медленно ещё раз.':'Не все стороны совпали. Сделаем ещё несколько фото между предыдущими ракурсами.'):'Не удалось собрать цельную форму. Попробуй добавить несколько кадров с другой стороны или при более мягком свете.'}
 }catch(e){if(id===runId){clearTimer();show('retry');$('#why').textContent='Не удалось запустить 3D-сканер в этом браузере.';window.__scanResult={error:String(e.message||e)}}}finally{processing=false;$('#cancel').disabled=false;if(cancelRequested&&window.__scanLastCleanup===undefined){photos=[];window.__scanLastCleanup=!engineStarted;clearTimer();show('retry');$('#why').textContent=engineStarted?'Сборка остановлена. Не удалось подтвердить удаление временных фотографий.':'Сборка остановлена. Можно начать новый круг.'}}}
$('#cancel').onclick=()=>{if(processing){cancelRequested=true;engine?.cancel();$('#cancel').disabled=true;$('#stageTitle').textContent='Удаляю временные фотографии…';$('#progress').removeAttribute('value');return}runId++;clearTimer();photos=[];show('retry');$('#why').textContent='Сборка остановлена. Можно начать новый круг.'}
$('#more').onclick=()=>{if(photos.length>=48){$('#why').textContent='Уже много фото. Лучше переснять игрушку на светлом месте.';return}target=Math.min(48,Math.max(41,photos.length+8));camera()}
function reset(){$('#scanDiagnostic').hidden=true;$('#scanDiagnostic').textContent='';stopCamera();runId++;clearTimer();photos=[];target=41;blob=null;savedId=null;thumbnail=null;cancelAnimationFrame(animation);renderer?.dispose();show('intro');void gallery()}
$('#back').onclick=$('#reset').onclick=$('#again').onclick=reset
async function preview(b){thumbnail=null;window.__scanPreview=false;$('#save').disabled=true;const canvas=$('#model');renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);const scene=new THREE.Scene();scene.background=new THREE.Color(0xdbe7db);const camera=new THREE.PerspectiveCamera(42,canvas.clientWidth/canvas.clientHeight,.01,1000);camera.position.set(2,1.3,2);controls=new OrbitControls(camera,canvas);scene.add(new THREE.HemisphereLight(0xffffff,0x829285,2));const light=new THREE.DirectionalLight(0xffffff,1.5);light.position.set(1,2,3);scene.add(light);const gltf=await new GLTFLoader().parseAsync(await b.arrayBuffer(),'');const obj=gltf.scene;const box=new THREE.Box3().setFromObject(obj),center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()),s=1.6/Math.max(size.x,size.y,size.z);obj.scale.setScalar(s);obj.position.copy(center.multiplyScalar(-s));scene.add(obj);let first=true;const loop=()=>{controls.update();renderer.render(scene,camera);if(first){first=false;const c=document.createElement('canvas');c.width=180;c.height=180;const x=c.getContext('2d');const w=canvas.width,h=canvas.height,k=Math.min(180/w,180/h);x.fillStyle='#dbe7db';x.fillRect(0,0,180,180);x.drawImage(canvas,(180-w*k)/2,(180-h*k)/2,w*k,h*k);const jpg=c.toDataURL('image/jpeg',.88).split(',')[1];const bytes=Uint8Array.from(atob(jpg),x=>x.charCodeAt(0));thumbnail=new Blob([bytes],{type:'image/jpeg'})}animation=requestAnimationFrame(loop)};loop();$('#save').disabled=false;window.__scanPreview=true}
$('#download').onclick=()=>{if(!blob)return;const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download='garage-toy.glb';a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
// Texture-preserving GLB saved locally; no upload, no account, separate from manual hull.
async function gallery(){const box=$('#savedModels');box.replaceChildren();try{const records=await listScans();for(const r of records.sort((a,b)=>b.created-a.created)){const item=document.createElement('button');item.textContent='🚙 '+new Date(r.created).toLocaleDateString('ru-RU');item.onclick=async()=>{blob=r.blob;savedId=r.id;$('#save').hidden=true;show('result');await preview(blob)};const del=document.createElement('button');del.textContent='Удалить';del.className='delete-local';del.onclick=async()=>{if(confirm('Удалить игрушку с устройства?')){await deleteScan(r.id);gallery()}};const row=document.createElement('div');row.className='save-row';row.append(item,del);box.append(row)}}catch{}}
$('#save').onclick=async()=>{if(!blob||savedId||!thumbnail)return;$('#save').disabled=true;try{savedId=await saveScan(blob,thumbnail);$('#save').hidden=true;$('#error').textContent='Игрушка сохранена на этом устройстве.'}catch{$('#error').textContent='Не хватило места. Скачай GLB.'}finally{$('#save').disabled=false}};
void (async()=>{const id=new URLSearchParams(location.search).get('scan');if(id){const record=await readScan(id).catch(()=>null);if(record){blob=record.blob;savedId=record.id;$('#save').hidden=true;show('result');await preview(blob);return}}await gallery()})();
void (async()=>{try{if(Object.keys(localStorage).some(k=>k.startsWith('garage-websfm-temporary-v1:'))){engine ||= await import('./engine.js');const recovered=await engine.recoverTemporaryScans();window.__scanRecovery=recovered;if(recovered.remaining)$('#error').textContent='Некоторые временные файлы пока остались на устройстве.'}}catch{window.__scanRecovery={error:true}}})();
window.addEventListener('pagehide',()=>{stopCamera();engine?.cancel();clearTimer();cancelAnimationFrame(animation);renderer?.dispose()})
