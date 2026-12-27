import * as T from '../../assets/three/three.module.js';
import {openMainCamera,nextRearLens,rememberLens} from '../camera.mjs?v=2';
import {slides} from './brief.mjs';
import {listScans} from './storage-websfm.mjs';
import {bounds} from './hull.mjs?v=2-guide';
import {listMeshes,saveMesh,removeMesh,glb} from './storage.mjs';
const $=s=>document.querySelector(s),N=384;
const sections=['gallery','brief','capture','working','viewer'];const show=n=>{for(const s of sections)$('#'+s).hidden=s!==n;$('#new').hidden=n!=='gallery'};
const canvas=$('#mask'),ctx=canvas.getContext('2d',{willReadFrequently:true}),video=$('#video'),file=$('#file');
let frames=Array(8).fill(null),needsRetake=null,index=0,current=null,mode='add',stream=null,segmenter=null,version=0,worker=null,activeMesh=null,savedId=null;
let job=null,jobTimer=null,cameraVersion=0,briefIndex=0,briefReturn=false,editOpen=false;
let renderer=null,model=null,scene=null,camera=null,anim=0,yaw=.65,pitch=.3,drag=null;
const state=()=>$('#capture-status'),maskHelp=()=>$('#mask-help');
function stopCamera(){cameraVersion++;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;$('#shot').hidden=true;$('#frame').hidden=true;$('#camera').hidden=false;$('#lens').hidden=true;$('#native-camera').hidden=true;}
function endJob(){clearTimeout(jobTimer);jobTimer=null;job=null;$('#frame-job').hidden=true;$('#frame-progress').removeAttribute('value');}
function stopSeg(){segmenter?.terminate();segmenter=null;version++;endJob();}
function invalidateSeg(){version++;endJob();}
function startJob(label,note=''){job={type:label};$('#frame-job').hidden=false;$('#job-label').textContent=label;$('#job-note').textContent=note;$('#frame-progress').removeAttribute('value');syncBusy();}
function updateJob(label,note='',percent=null){$('#job-label').textContent=label;$('#job-note').textContent=note;const p=$('#frame-progress');if(percent===null)p.removeAttribute('value');else{p.max=100;p.value=percent;}}
function syncBusy(){const busy=!!job;for(const k of ['camera','shot','lens','native-camera','file-button','accept','retake','build','edit-toggle','ai','bg','add','erase'])$('#'+k).disabled=busy;for(const b of $('#slots').querySelectorAll('button'))b.disabled=busy;$('#build').disabled=busy||!!current||!frames.every(Boolean);}
$('#stop-frame').onclick=()=>{stopCamera();stopSeg();renderMask();state().textContent=current?'Обработка отменена. Силуэт остался прежним.':'Обработка отменена. Можно снять новый кадр.';};
function brief(i,review=false){briefIndex=i;briefReturn=review;show('brief');drawBrief();}
function drawBrief(){const slide=slides[briefIndex];$('#brief-art').innerHTML=slide.art;$('#brief-title').textContent=slide.title;$('#brief-body').textContent=slide.body;$('#brief-dots').innerHTML=slides.map((_,i)=>'<i class="'+(i===briefIndex?'on':'')+'"></i>').join('');$('#brief-back').textContent=briefIndex?'← Назад':'← Выйти';$('#brief-next').textContent=briefIndex===slides.length-1?'📷 Начать съёмку':'Дальше →';}
function finishBrief(){if(briefReturn){show('capture');return;}begin();}
$('#brief-next').onclick=()=>{if(briefIndex<slides.length-1){briefIndex++;drawBrief();}else finishBrief();};$('#brief-back').onclick=()=>{if(briefIndex){briefIndex--;drawBrief();}else show(briefReturn?'capture':'gallery');};$('#brief-skip').onclick=finishBrief;
$('#review-guide').onclick=()=>{if(job)return;stopCamera();renderMask();brief(0,true);};
$('#edit-toggle').onclick=()=>{editOpen=!editOpen;$('#edit-tools').hidden=!editOpen;$('#edit-toggle').textContent=editOpen?'Свернуть инструменты ▴':'Маска выделена не полностью? Исправить ▾';};
function disposeViewer(){cancelAnimationFrame(anim);if(model){model.geometry.dispose();model.material.dispose();model=null;}if(renderer){renderer.dispose();renderer=null;}scene=null;camera=null;}
function slots(){
 const box=$('#slots');box.replaceChildren();
 frames.forEach((f,i)=>{const b=document.createElement('button');b.textContent=f?'✓':String(i+1);b.className=(f?'done ':'')+(i===index?'current ':'')+(i===needsRetake?'needs-retake':'');if(i===needsRetake)b.textContent='!';b.setAttribute('aria-label','Ракурс '+(i+1)+(i===needsRetake?' — проверь фото':f?' готов':''));b.onclick=()=>select(i);box.append(b);});
 const complete=frames.every(Boolean)&&!current;$('#step').textContent=complete?'Готово! 8 / 8':'Ракурс '+(index+1)+' / 8';$('#instruction').textContent=needsRetake===index?'Проверь этот ракурс. Другие не трогай.':complete?'Теперь собери игрушку в 3D.':index===0?'Поставь игрушку целиком в рамку.':'Поверни игрушку на 45° по стрелке. Телефон не двигай.';$('#toy').style.transform='rotate('+index*45+'deg)';
 $('#build').disabled=!frames.every(Boolean);
}
function select(i){if(job)return;if(current&&current!==frames[index]){if(!confirm('Не сохранять текущую маску?'))return;}stopCamera();invalidateSeg();index=i;editOpen=false;current=frames[i]?{...frames[i],mask:new Uint8Array(frames[i].mask)}:null;slots();renderMask();state().textContent='';}
function begin(){needsRetake=null;worker?.terminate();worker=null;disposeViewer();frames=Array(8).fill(null);index=0;current=null;stopCamera();stopSeg();show('capture');slots();renderMask();state().textContent='';}
$('#new').onclick=()=>brief(0);$('#video-scan').onclick=()=>{location.href='../scan-sfm/garage-scan/index.html'};
function rgbaFrom(source){const c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true});const w=source.videoWidth||source.width,h=source.videoHeight||source.height,d=Math.min(w,h);x.drawImage(source,(w-d)/2,(h-d)/2,d,d,0,0,N,N);return new Uint8ClampedArray(x.getImageData(0,0,N,N).data);}
function maskColor(rgba,ref=null){
 const mask=new Uint8Array(N*N);
 if(!ref){const corners=[[6,6],[N-7,6],[6,N-7],[N-7,N-7]];ref=[0,0,0];for(const [x,y] of corners)for(let k=0;k<3;k++)ref[k]+=rgba[(y*N+x)*4+k]/4;}
 const hasAlpha=rgba.some((v,i)=>i%4===3&&v<40);
 for(let i=0;i<mask.length;i++){let p=i*4;const d=Math.hypot(rgba[p]-ref[0],rgba[p+1]-ref[1],rgba[p+2]-ref[2]);mask[i]=hasAlpha?+(rgba[p+3]>80):+(d>55);}
 return mask;
}
function loadRGBA(rgba){invalidateSeg();current={w:N,h:N,rgba,mask:maskColor(rgba)};stopCamera();editOpen=false;mode='bg';renderMask();state().textContent='';}
async function startCamera(lens=''){if(job)return;stopCamera();const g=cameraVersion;startJob('Открываю камеру…','Разреши доступ к камере, если браузер спросит.');try{const next=await openMainCamera(navigator.mediaDevices,lens||undefined);if(g!==cameraVersion){next.getTracks().forEach(t=>t.stop());return;}stream=next;video.srcObject=stream;video.hidden=false;canvas.hidden=true;$('#empty').hidden=true;$('#frame').hidden=false;$('#shot').hidden=false;$('#camera').hidden=true;$('#mask-tools').hidden=true;$('#source-row').hidden=false;await video.play();if(g===cameraVersion){if(lens&&next.getVideoTracks()[0].getSettings?.().deviceId===lens)rememberLens(lens);const alternate=await nextRearLens(next);if(g!==cameraVersion)return;$('#lens').hidden=!alternate;$('#native-camera').hidden=false;endJob();syncBusy();}}catch(e){if(g===cameraVersion){stopCamera();endJob();state().textContent='Камера недоступна. Можно выбрать фотографии из галереи.';renderMask();}}}
$('#camera').onclick=()=>startCamera();$('#lens').onclick=async()=>{if(!stream||job)return;const currentStream=stream;const next=await nextRearLens(currentStream);if(next&&stream===currentStream&&!job)void startCamera(next)};$('#native-camera').onclick=()=>{if(job)return;stopCamera();renderMask();$('#camera-file').click()};
$('#shot').onclick=()=>{if(job)return;if(video.videoWidth&&video.videoHeight){loadRGBA(rgbaFrom(video));}};
$('#file-button').onclick=()=>{if(!job)file.click();};
async function loadFile(input){const f=input.files?.[0];input.value='';if(!f||job)return;if(f.size>35*1024*1024){state().textContent='Фото слишком большое. Выбери фото до 35 МБ.';return;}const v=++version;startJob('Открываю фотографию…','Создаю первый силуэт по цвету фона.');try{const im=await createImageBitmap(f);try{if(v===version)loadRGBA(rgbaFrom(im));}finally{im.close()}}catch{if(v===version){endJob();renderMask();state().textContent='Не удалось открыть фото.';}}}
file.onchange=()=>loadFile(file);$('#camera-file').onchange=()=>loadFile($('#camera-file'));
function renderMask(){
 const complete=frames.every(Boolean)&&!current;$('#quality-note').hidden=needsRetake===null||index!==needsRetake;$('#accept').textContent=needsRetake===index?'✓ Исправлено':'✓ Следующий ракурс';$('#retake').textContent=needsRetake===index?'↺ Переснять':'↺ Заново';$('#build').disabled=!frames.every(Boolean)||!!current;$('#stage').hidden=complete;$('#source-row').hidden=complete||!!current&&!stream;
 canvas.hidden=!current;$('#empty').hidden=!!current||!!stream;$('#mask-tools').hidden=!current||!!stream;
 if(!current){syncBusy();$('#build').disabled=!!job||!frames.every(Boolean);return;}
 $('#edit-tools').hidden=!editOpen;$('#edit-toggle').textContent=editOpen?'Свернуть инструменты ▴':'Маска выделена не полностью? Исправить ▾';
 const image=new ImageData(new Uint8ClampedArray(current.rgba),N,N);
 for(let i=0;i<current.mask.length;i++)if(current.mask[i]){let p=i*4;image.data[p]=Math.round(image.data[p]*.70+20);image.data[p+1]=Math.round(image.data[p+1]*.70+75);image.data[p+2]=Math.round(image.data[p+2]*.70+27);image.data[p+3]=255;}
 ctx.putImageData(image,0,0);setMode(mode,true);
 const b=bounds(current.mask,N,N),bad=b.count<.012*N*N||b.count>.82*N*N||b.x0<2||b.y0<2||b.x1>=N-2||b.y1>=N-2;syncBusy();$('#build').disabled=true;$('#accept').disabled=!!job||bad;
 maskHelp().textContent=bad?'Силуэт не помещается или захватил фон. Исправь его или пересними.':'Вся игрушка зелёная, фон чистый? Если да — следующий ракурс.';if(bad&&!editOpen){editOpen=true;$('#edit-tools').hidden=false;$('#edit-toggle').textContent='Свернуть инструменты ▴';}
}
function setMode(m,tell=true){mode=m;for(const k of ['ai','bg','add','erase'])$('#'+k).classList.toggle('active',m===k);if(tell)$('#tool-help').textContent=({ai:'Коснись игрушки — выделим её локальной моделью.',bg:'Коснись однотонного фона, чтобы убрать его.',add:'Закрась недостающие участки зелёным.',erase:'Сотри лишнее с фона.'})[m];}
for(const k of ['ai','bg','add','erase'])$('#'+k).onclick=()=>setMode(k);
function coords(e){const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(N-1,Math.floor((e.clientX-r.left)/r.width*N))),Math.max(0,Math.min(N-1,Math.floor((e.clientY-r.top)/r.height*N)))];}
function dab(x,y,on){for(let j=Math.max(0,y-9);j<=Math.min(N-1,y+9);j++)for(let i=Math.max(0,x-9);i<=Math.min(N-1,x+9);i++)if((i-x)**2+(j-y)**2<81)current.mask[j*N+i]=+on;}
async function ai(x,y){
 if(!current||job)return;const v=++version,record=current;
 startJob('Готовлю нейросеть…','Первый запуск загружает модель. Фото остаётся на устройстве.');
 jobTimer=setTimeout(()=>{if(v!==version)return;stopSeg();renderMask();state().textContent='Нейросеть не успела. Используй быстрые инструменты или попробуй позже.';},120000);
 const finish=(message,drop=false)=>{if(v!==version)return;if(drop)stopSeg();else endJob();renderMask();$('#tool-help').textContent=message;};
 try{
  if(!segmenter)segmenter=new Worker('../photo/model-worker.js');
  const c=document.createElement('canvas');c.width=c.height=N;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(record.rgba),N,N),0,0);const bitmap=await createImageBitmap(c);
  if(version!==v){bitmap.close();return;}
  segmenter.onmessage=e=>{const d=e.data;if(d.version!==v||record!==current||!job)return;
   if(d.type==='progress'){if(d.value>100)updateJob('Запускаю нейросеть…','Проверяю и подготавливаю модель.');else updateJob('Загружаю нейросеть…','Процент относится только к загрузке модели.',d.value);}
   else if(d.type==='stage'){const stages={prepare:'Готовлю выделение…',encode:'Анализирую фотографию…',segment:'Выделяю силуэт игрушки…'};updateJob(stages[d.stage]||'Обрабатываю…','Можно отменить и продолжить с ручной маской.');}
   else if(d.type==='mask'){const m=new Uint8Array(d.buffer);for(let Y=0;Y<N;Y++)for(let X=0;X<N;X++)record.mask[Y*N+X]=+(m[Math.min(d.height-1,Math.floor(Y*d.height/N))*d.width+Math.min(d.width-1,Math.floor(X*d.width/N))]>127);setMode('add');finish('Маска готова. Проверь зелёный силуэт.');}
   else if(d.type==='nomask'||d.type==='unavailable'){setMode('bg');finish('Не удалось выделить. Коснись фона или поправь маску кистью.',d.type==='unavailable');}
  };
  segmenter.onerror=()=>{if(v===version){setMode('bg');finish('Нейросеть недоступна. Поправь силуэт вручную.',true);}};
  segmenter.postMessage({type:'image',bitmap,version:v},[bitmap]);segmenter.postMessage({type:'select',id:1,version:v,x:x/(N-1),y:y/(N-1)});
 }catch{setMode('bg');finish('Нейросеть недоступна. Поправь силуэт вручную.',true);}
}
let brushing=null;
canvas.onpointerdown=e=>{if(!current||job||!editOpen)return;const [x,y]=coords(e);if(mode==='ai'){void ai(x,y);return;}if(mode==='bg'){const p=(y*N+x)*4;current.mask=maskColor(current.rgba,[...current.rgba.slice(p,p+3)]);renderMask();return;}brushing={id:e.pointerId,x,y};canvas.setPointerCapture(e.pointerId);dab(x,y,mode==='add');renderMask();};
canvas.onpointermove=e=>{if(!brushing||brushing.id!==e.pointerId||!current)return;const [x,y]=coords(e),d=Math.hypot(x-brushing.x,y-brushing.y),n=Math.max(1,Math.ceil(d/4));for(let i=1;i<=n;i++)dab(Math.round(brushing.x+(x-brushing.x)*i/n),Math.round(brushing.y+(y-brushing.y)*i/n),mode==='add');brushing.x=x;brushing.y=y;renderMask();};
canvas.onpointerup=canvas.onpointercancel=()=>brushing=null;
$('#accept').onclick=()=>{if(!current||job||$('#accept').disabled)return;invalidateSeg();frames[index]=current;current=null;if(needsRetake===index)needsRetake=null;let next=frames.findIndex(x=>!x);if(next>=0)index=next;else index=(index+1)%8;slots();renderMask();state().textContent=frames.every(Boolean)?'Все 8 ракурсов готовы. Собери 3D!':'Поверни игрушку на следующий ракурс.';};
$('#retake').onclick=()=>{stopCamera();invalidateSeg();current=null;frames[index]=null;editOpen=false;slots();renderMask();state().textContent='Сними новый ракурс.';};
$('#cancel').onclick=()=>{if((current||job||frames.some(Boolean))&&!confirm('Вернуться? Несохранённые фотографии будут удалены.'))return;returnGallery();};
function returnGallery(){needsRetake=null;stopCamera();stopSeg();worker?.terminate();worker=null;frames=Array(8).fill(null);current=null;activeMesh=null;disposeViewer();show('gallery');void gallery();}
$('#build').onclick=()=>{if(job||current||!frames.every(Boolean))return;stopCamera();stopSeg();show('working');$('#progress').value=0;$('#work-status').textContent='Сравниваю силуэты…';worker=new Worker('./hull-worker.mjs?v=2-guide',{type:'module'});
 worker.onmessage=e=>{let d=e.data;if(d.type==='progress'){ $('#progress').value=d.value;$('#work-status').textContent=(d.value<40?'Строю объём…':'Создаю поверхность и цвет…')+' '+d.value+'%';}
 else if(d.type==='mesh'){worker.terminate();worker=null;frames=Array(8).fill(null);current=null;needsRetake=null;view(d.mesh,null);}
 else if(d.type==='error'){worker.terminate();worker=null;show('capture');
  if(Number.isInteger(d.viewIndex)&&d.viewIndex>=0&&d.viewIndex<frames.length&&frames[d.viewIndex]){
   state().textContent='';index=d.viewIndex;needsRetake=index;const rejected=frames[index];current={...rejected,mask:new Uint8Array(rejected.mask)};frames[index]=null;slots();renderMask();$('#quality-note').hidden=false;$('#quality-note').textContent=d.message;$('#quality-note').scrollIntoView({block:'nearest'});
  }else state().textContent=d.message;
 }};
 worker.onerror=()=>{worker?.terminate();worker=null;show('capture');state().textContent='Не удалось построить 3D. Попробуй снова.';};
 worker.postMessage({views:frames,resolution:50});
};
$('#stop').onclick=()=>{worker?.terminate();worker=null;show('capture');state().textContent='Построение отменено. Фото остаются только в этой вкладке.';};
function view(mesh,id){disposeViewer();activeMesh=mesh;savedId=id;show('viewer');$('#save').hidden=!!id;$('#view-status').textContent='';yaw=.65;pitch=.28;
 try{
 renderer=new T.WebGLRenderer({canvas:$('#model'),antialias:true,alpha:false});renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));scene=new T.Scene();scene.background=new T.Color(0xdce7dc);
 camera=new T.PerspectiveCamera(42,1,.01,20);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(mesh.positions,3));geo.setAttribute('normal',new T.BufferAttribute(mesh.normals,3));geo.setAttribute('color',new T.BufferAttribute(mesh.colors,3));
 model=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:0}));scene.add(model);scene.add(new T.HemisphereLight(0xfff9e8,0x829285,2.7));const light=new T.DirectionalLight(0xfff9e8,2.1);light.position.set(1,3,2);scene.add(light);
 const box=new T.Box3().setFromObject(model),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),bound=Math.hypot(size.x,size.y,size.z)/2;model.position.copy(center.negate());
 const loop=()=>{const cv=$('#model'),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;if(cv.width!==Math.round(w*renderer.getPixelRatio())||cv.height!==Math.round(h*renderer.getPixelRatio())){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}if(!drag)yaw+=.003;const halfFov=Math.atan(Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect)),radius=bound/Math.sin(halfFov)*1.13;camera.position.set(radius*Math.sin(yaw)*Math.cos(pitch),radius*Math.sin(pitch),radius*Math.cos(yaw)*Math.cos(pitch));camera.lookAt(0,0,0);renderer.render(scene,camera);anim=requestAnimationFrame(loop);};loop();
 }catch{ $('#view-status').textContent='3D-просмотр недоступен. Можно сохранить или скачать GLB.'; }
}
const modelCanvas=$('#model');modelCanvas.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY};modelCanvas.setPointerCapture(e.pointerId);};modelCanvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;yaw+=(e.clientX-drag.x)*.012;pitch=Math.max(-1.3,Math.min(1.3,pitch+(e.clientY-drag.y)*.012));drag.x=e.clientX;drag.y=e.clientY;};modelCanvas.onpointerup=modelCanvas.onpointercancel=()=>drag=null;
$('#save').onclick=async()=>{if(!activeMesh||savedId)return;$('#save').disabled=true;try{savedId=await saveMesh(activeMesh,'Игрушка '+new Date().toLocaleDateString('ru-RU'));$('#save').hidden=true;$('#view-status').textContent='3D-игрушка сохранена на этом устройстве.';}catch{$('#view-status').textContent='Не хватило места для сохранения. Скачай GLB.';}finally{$('#save').disabled=false;}};
$('#export').onclick=()=>{if(!activeMesh)return;const url=URL.createObjectURL(glb(activeMesh)),a=document.createElement('a');a.href=url;a.download='my-toy.glb';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};
$('#back').onclick=()=>{if(!savedId&&activeMesh&&!confirm('Вернуться без сохранения 3D?'))return;returnGallery();};
let sfmThumbs=[];async function sfmGallery(){const box=$('#sfm-saved');sfmThumbs.forEach(u=>URL.revokeObjectURL(u));sfmThumbs=[];box.replaceChildren();box.hidden=true;try{const records=await listScans();for(const r of records.sort((a,b)=>b.created-a.created)){const b=document.createElement('button');b.className='scan-card';b.setAttribute('aria-label','Открыть текстурированную 3D-игрушку');if(r.thumbnail instanceof Blob){const u=URL.createObjectURL(r.thumbnail);sfmThumbs.push(u);const im=document.createElement('img');im.src=u;im.alt='';b.append(im)}else{const i=document.createElement('span');i.textContent='🚙';b.append(i)}const label=document.createElement('span');label.textContent=new Date(r.created).toLocaleDateString('ru-RU');b.append(label);b.onclick=()=>{location.href='../scan-sfm/garage-scan/index.html?scan='+encodeURIComponent(r.id)};box.append(b)}box.hidden=!records.length;}catch{}}
async function gallery(){void sfmGallery();const box=$('#saved');box.replaceChildren();try{const records=await listMeshes();if(!records.length){box.textContent='';return;}for(const rec of records.sort((a,b)=>b.created-a.created)){const card=document.createElement('article');card.className='card';const b=document.createElement('button');b.className='preview';b.textContent='▧';b.setAttribute('aria-label','Посмотреть '+rec.name);b.onclick=()=>view(rec,rec.id);const title=document.createElement('span');title.textContent=rec.name;const del=document.createElement('button');del.className='remove';del.textContent='Удалить';del.onclick=async()=>{if(confirm('Удалить эту 3D-игрушку с устройства?')){await removeMesh(rec.id);void gallery();}};card.append(b,title,del);box.append(card);}}catch{box.textContent='Не удалось открыть локальное хранилище.';}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(stream){stopCamera();endJob();if(!$('#capture').hidden)renderMask();}}});window.addEventListener('pagehide',()=>{sfmThumbs.forEach(u=>URL.revokeObjectURL(u));stopCamera();stopSeg();worker?.terminate();disposeViewer();});
void gallery();
