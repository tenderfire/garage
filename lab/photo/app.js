import {openMainCamera,nextRearLens,rememberLens} from '../camera.mjs?v=2';
const $=s=>document.querySelector(s),cnv=$('#photo'),ctx=cnv.getContext('2d');
const palette=['#e54443','#e69a36','#f3ca42','#3eb66a','#368bd5','#966eca','#f1efe4','#353d49'];
let painter=null,model=null,stream=null,shotGeneration=0,version=0,selected=0,ready=false,hasFG=false,mode='wand',color=null,gesture=null,drawId=0,pendingBitmap=null,modelReady=false,modelFailed=false,selecting=false,progressValue=0,loading=false,loadAbort=null,modelImageReady=false,pendingModelTap=null,maskApplying=false,bodyTap=null,refining=false;
const status=s=>$('#status').textContent=s||'',error=s=>$('#error').textContent=s||'';
function section(name){for(const id of ['start','shoot','edit'])$('#'+id).hidden=id!==name;$('#new').hidden=name==='start';}
function progress(message='',value=null,cancellable=false){if(!message)$('#target-ring').hidden=true;const box=$('#progress');box.hidden=!message;$('#progress-label').textContent=message;const bar=$('#progress-bar');bar.classList.toggle('indeterminate',value===null);bar.style.setProperty('--value',(value??0)+'%');$('#cancel-progress').hidden=!cancellable;}
function cancelSelection(){if(refining)send('refine-cancel');refining=false;selected++;selecting=false;pendingModelTap=null;maskApplying=false;$('#target-ring').hidden=true;progress();if(modelFailed)return;if(ready&&!hasFG)status('Коснись кузова, чтобы выделить место для краски.');}
$('#cancel-progress').onclick=()=>{if(loading){newPhoto();return}cancelSelection();if(model){model.terminate();model=null;modelFailed=true;modelReady=false;}setMode('brush');status('Отметь кузов кистью, затем выбери цвет.');};
function stopCamera(){if(stream){for(const t of stream.getTracks())t.stop();stream=null}$('#video').srcObject=null;$('#lens').hidden=true;shotGeneration++}
async function startCamera(lens=''){error('');stopCamera();const g=shotGeneration;
 if(!navigator.mediaDevices?.getUserMedia){$('#cameraFile').click();return}
 try{const s=await openMainCamera(navigator.mediaDevices,typeof lens==='string'&&lens?lens:undefined);if(g!==shotGeneration){s.getTracks().forEach(t=>t.stop());return}stream=s;$('#video').srcObject=s;section('shoot');await $('#video').play();if(g===shotGeneration){if(lens&&typeof lens==='string'&&s.getVideoTracks()[0].getSettings?.().deviceId===lens)rememberLens(lens);const alternate=await nextRearLens(s);if(g===shotGeneration)$('#lens').hidden=!alternate;}}
 catch{if(g===shotGeneration){stopCamera();error('Камера недоступна. Выберите фото или попробуйте ещё раз.');section('start');}}
}
$('#camera').onclick=()=>startCamera();$('#lens').onclick=async()=>{if(!stream)return;const current=stream;const next=await nextRearLens(current);if(next&&stream===current)void startCamera(next)};$('#native-camera').onclick=()=>{stopCamera();section('start');$('#cameraFile').click()};$('#gallery').onclick=()=>$('#file').click();$('#cancelCamera').onclick=()=>{stopCamera();section('start')};
$('#take').onclick=async()=>{const v=$('#video');if(!v.videoWidth)return;try{const bitmap=await createImageBitmap(v);stopCamera();load({bitmap})}catch{error('Не удалось сделать фото. Выберите готовое фото.')}};
function disposeWorkers(){painter?.terminate();model?.terminate();painter=model=null;pendingBitmap?.close();pendingBitmap=null;}
function newPhoto(){$('#brush-ring').hidden=true;stopCamera();loadAbort?.abort();loadAbort=null;disposeWorkers();version++;selected++;maskApplying=false;refining=false;pendingModelTap=null;modelImageReady=false;delete $('#scene').dataset.maskStats;ready=hasFG=loading=selecting=false;mode='wand';color=null;gesture=null;cnv.width=cnv.height=1;section('start');error('');status('');progress();}
$('#new').onclick=newPhoto;window.addEventListener('pagehide',()=>{stopCamera();disposeWorkers()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&stream){stopCamera();section('start')}});
for(const id of ['file','cameraFile'])$('#'+id).onchange=e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;if(f.size>35*1024*1024){error('Фото слишком большое. Попробуйте другое.');return}load({blob:f})};
$('#sample').onclick=async()=>{prepareLoad();const current=version;loadAbort=new AbortController();try{const response=await fetch('sample.jpg',{signal:loadAbort.signal});if(!response.ok)throw Error('Фото недоступно');const blob=await response.blob();if(version===current)startWorkers({blob})}catch(e){if(version===current){newPhoto();error('Пример не открылся. Попробуйте ещё раз.')}}};
function fitCanvas(){if(!ready||cnv.width<2)return;const r=$('#scene').getBoundingClientRect(),k=Math.min((r.width-14)/cnv.width,(r.height-14)/cnv.height);if(k>0){cnv.style.setProperty('--cw',Math.floor(cnv.width*k)+'px');cnv.style.setProperty('--ch',Math.floor(cnv.height*k)+'px')}}
window.addEventListener('resize',fitCanvas);new ResizeObserver(fitCanvas).observe($('#scene'));
function prepareLoad(){newPhoto();section('edit');loading=true;$('#hint').hidden=true;progress('Открываю фото…',null,true);status('');error('');modelReady=modelFailed=false;progressValue=0;}
function load(source){prepareLoad();startWorkers(source)}
function send(type,extra={},transfer=[]){painter?.postMessage({type,version,...extra},transfer)}
function startWorkers(source){
 if(!('Worker'in window)||!('OffscreenCanvas'in window)){newPhoto();error('Этот браузер не поддерживает локальный фоторедактор. Попробуйте свежий Chrome или Safari.');return}
 try{painter=new Worker('paint-worker.js?v=4');startModel();}
 catch{newPhoto();error('Не удалось запустить локальный редактор.');return}
 painter.onmessage=e=>{const d=e.data;if(d.version!==version){d.bitmap?.close();d.modelBitmap?.close();return}
  if(d.type==='ready'){loading=false;ready=true;cnv.width=d.w;cnv.height=d.h;fitCanvas();setMode('wand');$('#hint').hidden=false;status('Коснись кузова');progress('Готовлю выделение…',progressValue,true);if(model)attachModelImage(d.modelBitmap);else d.modelBitmap.close();return}
  if(d.type==='model-image'){if(model)attachModelImage(d.modelBitmap);else d.modelBitmap.close();return}
  if(d.type==='refine-request'){if(d.id!==selected||!selecting)return;if(!model){send('refine-failed',{id:d.id});return}refining=true;progress('Уточняю стёкла и колёса…',null,true);model.postMessage({type:'refine',version,id:d.id,x:d.seed.x,y:d.seed.y,negative:d.negative});return}
  if(d.type==='frame'){hasFG=d.hasFG;$('#palette').classList.toggle('needs-body',!hasFG);if(maskApplying&&d.maskId===selected){maskApplying=false;refining=false;selecting=false;progress();if(d.stats)$('#scene').dataset.bodyStats=JSON.stringify(d.stats);status(d.hasFG?'Кузов выделен! Выбери цвет.':'Не удалось уверенно выделить кузов. Коснись другой детали.');}$('#undo').disabled=!d.undo;pendingBitmap?.close();pendingBitmap=d.bitmap;cancelAnimationFrame(drawId);drawId=requestAnimationFrame(()=>{if(pendingBitmap){ctx.drawImage(pendingBitmap,0,0);pendingBitmap.close();pendingBitmap=null}});return}
  if(d.type==='panel'){status(d.blocked?'Здесь краска не нужна. Крась только кузов.':d.filled?'Деталь покрашена! Можно рисовать дальше.':'Проведи пальцем по кузову.');return}
  if(d.type==='export'){void saveBlob(d.blob);return}
  if(d.type==='error'){if(loading)newPhoto();error('Не удалось обработать фото. '+d.message);return}
 };
 painter.onerror=()=>{newPhoto();error('Фоторедактор не смог открыть изображение.')};
 send('load',source,source.bitmap?[source.bitmap]:[]);
}
function attachModelImage(bitmap){model.postMessage({type:'image',version,bitmap},[bitmap]);modelImageReady=true;model.postMessage({type:'warm',version});if(pendingModelTap){model.postMessage(pendingModelTap);pendingModelTap=null}}
function startModel(){
 modelImageReady=false;pendingModelTap=null;model=new Worker('model-worker.js?v=4');modelFailed=false;modelReady=false;progressValue=0;
 const localModel=model;model.onmessage=e=>{if(model!==localModel)return;const d=e.data;if(d.version!==version||d.id!==undefined&&d.id!==selected)return;
  if(d.type==='progress'){progressValue=d.value;if(!selecting&&(mode==='paint'||mode==='brush'||mode==='erase'))return;progress(d.value<=100?'Загружаю модель · '+d.value+'%':'Запускаю локальную модель…',d.value<=100?d.value:null,true);return}
  if(d.type==='warm'){modelReady=true;if(!selecting){progress();if(mode==='wand')status('Коснись кузова');}return}
  if(d.type==='stage'){if(!selecting&&mode!=='wand')return;if(refining){progress('Уточняю стёкла и колёса…',null,true);return}progress(d.stage==='encode'?'Изучаю фото…':d.stage==='segment'?'Выделяю машинку…':'Готовлю выделение…',null,true);return}
  if(d.type==='mask'&&selecting){maskApplying=true;modelReady=true;progress('Отделяю кузов от стёкол и колёс…',null,true);send('mask',{id:d.id,width:d.width,height:d.height,buffer:d.buffer,seed:bodyTap,refine:true},[d.buffer]);$('#scene').dataset.maskStats=JSON.stringify(d.stats);return}
  if(d.type==='refined'&&refining){send('refine-mask',{id:d.id,width:d.width,height:d.height,buffer:d.buffer},[d.buffer]);return}
  if(d.type==='refine-error'&&refining){send('refine-failed',{id:d.id});return}
  if(d.type==='nomask'){selecting=false;progress();status('Коснись другой части кузова или отметь кузов кистью.');return}
  if(d.type==='unavailable'){modelFailed=true;selecting=false;progress();setMode('brush');status('Автовыделение недоступно. Отметь кузов кистью.');console.warn('Photo segmentation unavailable:',d.error);}
 };
 model.onerror=()=>{if(model!==localModel)return;modelFailed=true;if(refining){send('refine-failed',{id:selected});return}selecting=false;progress();setMode('brush');status('Автовыделение недоступно. Отметь кузов кистью.');};

}
function setMode(m){mode=m;for(const n of ['wand','brush','erase'])$('#'+n).classList.toggle('current',m===n);for(const b of $('#palette').children)b.classList.toggle('sel',m==='paint'&&b.dataset.color===color);if(ready)send('mode',{mode:m})}
for(const n of ['wand','brush','erase'])$('#'+n).onclick=()=>{if(!ready)return;cancelSelection();setMode(n);if(n==='wand'&&!model){try{startModel();send('model-image');progress('Снова готовлю выделение…',0,true)}catch{modelFailed=true}}$('#hint').hidden=true;status(n==='wand'?'Коснись кузова':n==='brush'?'Отметь только кузов пальцем':'Убери лишнюю область')};
$('#undo').onclick=()=>{if(!ready)return;cancelSelection();gesture=null;send('undo');status('')};$('#reset').onclick=()=>{if(!ready)return;cancelSelection();gesture=null;color=null;setMode('wand');send('reset');status('Коснись кузова');$('#hint').hidden=false};
for(const c of palette){const b=document.createElement('button');b.className='swatch';b.style.backgroundColor=c;b.dataset.color=c;b.setAttribute('aria-label','Цвет '+c);b.onclick=()=>{if(!ready)return;cancelSelection();if(!hasFG){setMode(!model||modelFailed?'brush':'wand');$('#hint').hidden=false;status('Сначала отметь кузов, потом выбери цвет.');return}color=c;setMode('paint');$('#hint').hidden=false;status('Крась кузов пальцем');};$('#palette').append(b)}
function brushRing(e){const r=$('#scene').getBoundingClientRect(),c=cnv.getBoundingClientRect(),b=$('#brush-ring'),d=Math.max(24,Math.min(c.width,c.height)*.136);b.style.left=(e.clientX-r.left)+'px';b.style.top=(e.clientY-r.top)+'px';b.style.width=b.style.height=d+'px';b.style.setProperty('--brush-color',mode==='paint'?color:mode==='erase'?'#d47d70':'#65bdab');b.hidden=false;}
function coords(e){const r=cnv.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y:Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))}}
cnv.addEventListener('pointerdown',e=>{if(!ready||gesture)return;e.preventDefault();$('#hint').hidden=true;const p=coords(e);
 if(mode==='wand'){
  if(!model||modelFailed){setMode('brush');status('Отметь кузов кистью, затем выбери цвет.');return}
  bodyTap=p;selected++;selecting=true;const ring=$('#target-ring'),rect=$('#scene').getBoundingClientRect();ring.style.left=(e.clientX-rect.left)+'px';ring.style.top=(e.clientY-rect.top)+'px';ring.hidden=false;progress(modelReady?'Выделяю кузов…':'Готовлю выделение…',modelReady?null:progressValue,true);const tap={type:'select',version,id:selected,x:p.x,y:p.y};if(modelImageReady)model.postMessage(tap);else pendingModelTap=tap;return;
 }
 cancelSelection();brushRing(e);gesture={id:e.pointerId,p,start:p,startX:e.clientX,startY:e.clientY,started:mode!=='paint'};cnv.setPointerCapture(e.pointerId);
 if(gesture.started)send('stroke-start',{p,mode,color});
 status(mode==='paint'?'Крась кузов пальцем':mode==='erase'?'Убирай лишнее':'Отметь кузов')
});
let queuedMove=null,moveRAF=0;
cnv.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;brushRing(e);const p=coords(e);
 if(!gesture.started){
  if(Math.hypot(e.clientX-gesture.startX,e.clientY-gesture.startY)<7)return;
  gesture.started=true;send('stroke-start',{p:gesture.start,mode,color});status('Рисуй пальцем');
 }
 queuedMove=p;if(!moveRAF)moveRAF=requestAnimationFrame(()=>{moveRAF=0;if(gesture&&queuedMove){send('stroke-move',{p:queuedMove});gesture.p=queuedMove;queuedMove=null}})});
for(const n of ['pointerup','pointercancel','lostpointercapture'])cnv.addEventListener(n,e=>{
 if(gesture?.id!==e.pointerId)return;
 if(gesture.started){if(queuedMove){send('stroke-move',{p:queuedMove});queuedMove=null}send('stroke-end')}
 else if(n==='pointerup'&&mode==='paint'){status('Крашу деталь…');send('panel',{p:gesture.start,color})}
 gesture=null;$('#brush-ring').hidden=true
});
$('#save').onclick=()=>{if(ready)send('export')};
async function saveBlob(blob){const f=new File([blob],'photo-garage.jpg',{type:'image/jpeg'});try{const mobile=/iPhone|iPad|Android/i.test(navigator.userAgent)||navigator.maxTouchPoints>1;if(mobile&&navigator.canShare?.({files:[f]})&&navigator.share){await navigator.share({files:[f]});return}}catch(e){if(e.name==='AbortError')return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='photo-garage.jpg';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);status('Фото сохранено на устройстве')}
