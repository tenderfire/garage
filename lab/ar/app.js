const nativeButton=document.querySelector('#native-ar');
const interactiveButton=document.querySelector('#interactive-car');
const PAJERO='../../assets/models/pajero-iv-2011-original.glb?rev=cac7d159';
const viewer=document.querySelector('#viewer');
const place=document.querySelector('#place');
const presetName=document.querySelector('#preset-name');
const status=document.querySelector('#ar-status');
const guide=document.querySelector('#guide');
const fallback=document.querySelector('#fallback-message');
const progress=document.querySelector('#loadline > div');
const swatches=[...document.querySelectorAll('.paint')];
const names={ember:'красным',ocean:'синим',moss:'зелёным'};
const ua=navigator.userAgent;
const apple=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const android=/Android/i.test(ua);
let interactive=false;
let paint='ember', controlsReady=false, launchInProgress=false;
let customAR, customRunning=false, customUnavailable=false;
let launchHint='';
if(android && window.isSecureContext && navigator.xr){
  navigator.xr.isSessionSupported('immersive-ar').then(supported=>{
    if(supported)return import('./ar-anchor.mjs');
  }).then(module=>{ customAR=module;refresh(); }).catch(()=>{});
}
function refresh(){
  const ready=controlsReady&&viewer.loaded;
  const anchored=!!customAR&&!customUnavailable;
  const capable=ready&&(anchored||(!interactive&&viewer.canActivateAR));
  nativeButton.hidden=!(ready&&(interactive?true:viewer.canActivateAR&&anchored));
  nativeButton.textContent=interactive?'Выбрать обычную машинку для системного AR':'Открыть системную камеру AR';
  nativeButton.disabled=launchInProgress;
  place.disabled=!capable||launchInProgress;
  if(launchInProgress)return;
  status.textContent=!ready?'Готовлю машинку…':interactive?(anchored?'Поставь Pajero на стол; затем нажимай на двери, капот и фары.':'Pajero: 3D-осмотр; для системного AR выбери обычную машинку.'):capable?(launchHint||(anchored?'Поставь на стол или пол. Масштаб 20 см, без жестов перемещения.':'Откроется системный просмотрщик.')):apple?'Камера AR недоступна здесь. Попробуй открыть страницу в Safari.':android?'Камера AR недоступна здесь. Открой в Chrome и проверь Google Play Services for AR.':'Здесь доступен 3D-осмотр. Для камеры открой на телефоне или iPad.';
  guide.hidden=!capable;
  document.documentElement.dataset.arStatus=capable?'available':ready?'orbit-only':'loading';
}
function setVariant(){
  interactive=false;interactiveButton.setAttribute('aria-pressed','false');
  viewer.setAttribute('ar','');viewer.removeAttribute('scale');
  const hasRack=paint==='moss';
  const stem=`${paint}-${hasRack?'rack':'stock'}`;
  // Explicit local USDZ freezes the same tune for iPad; Scene Viewer reads the same variant's GLB.
  viewer.setAttribute('ios-src',`models/${stem}.usdz`);
  if(viewer.getAttribute('src')!==`models/${stem}.glb`)viewer.setAttribute('src',`models/${stem}.glb`);
  viewer.setAttribute('alt',`Внедорожник с ${names[paint]} кузовом${hasRack?' и грузом на крыше':''}`);
  viewer.dataset.variant=stem;
  swatches.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===paint)));
  presetName.textContent={ember:'Красный',ocean:'Синий',moss:'Экспедиционный'}[paint];
  fallback.textContent='';
  place.disabled=true;
  requestAnimationFrame(refresh);
}
interactiveButton.addEventListener('click',()=>{
  if(launchInProgress)return;
  interactive=true;interactiveButton.setAttribute('aria-pressed','true');
  viewer.removeAttribute('ar');viewer.removeAttribute('ios-src');
  const scale=(.2/4.9066).toFixed(9);
  viewer.setAttribute('scale',`${scale} ${scale} ${scale}`);
  viewer.setAttribute('src',PAJERO);viewer.setAttribute('alt','Mitsubishi Pajero IV, открывающиеся детали в AR');
  viewer.dataset.variant='pajero-interactive';
  swatches.forEach(b=>b.setAttribute('aria-pressed','false'));
  presetName.textContent='Pajero · двери, капот, фары';
  fallback.textContent='';place.disabled=true;requestAnimationFrame(refresh);
});
swatches.forEach(button=>button.addEventListener('click',()=>{if(launchInProgress)return;paint=button.dataset.color; setVariant()}));
viewer.addEventListener('progress',e=>{
  progress.style.width=`${Math.round(e.detail.totalProgress*100)}%`;
  progress.parentElement.hidden=e.detail.totalProgress>=.999;
});
viewer.addEventListener('load',()=>{
  try{
    const d=viewer.getDimensions();
    viewer.dataset.modelMeters=Math.max(d.x,d.z).toFixed(3);
  }catch{}
  refresh();
});
viewer.addEventListener('error',()=>{
  place.disabled=true;
  status.textContent='Не загрузилась машинка. Можно выбрать другой вариант.';
  fallback.textContent='Для 3D нужен WebGL.';
  document.documentElement.dataset.arStatus='error';
});
viewer.addEventListener('ar-status',e=>{
  const state=e.detail.status;
  if(state==='session-started'){
    launchInProgress=true;
    status.textContent='Наведи на поверхность и немного подвигай устройство.';
    if(guide.hidden)guide.hidden=false;
  }else if(state==='object-placed'){
    status.textContent='Машинка стоит! Можно осмотреть её вокруг.';
  }else if(state==='failed'){
    launchInProgress=false;refresh();
    status.textContent='AR не запустилась. Разреши камеру и проверь, поддерживается ли AR.';
    document.documentElement.dataset.arStatus='failed';
  } else if(state==='not-presenting'&&!customRunning){
    launchInProgress=false;refresh();
  }
});
async function launchAnchored(){
  if(!viewer.loaded||launchInProgress)return;
  launchInProgress=true;customRunning=true;
  place.disabled=true;nativeButton.disabled=true;
  status.textContent='Открываю камеру…';
  let failed=false;
  try{
    const result=await customAR.beginAnchoredAR(new URL(viewer.getAttribute('src'),location.href).href,{interactive});
    failed=result.failed;
  }catch{failed=true;}
  launchInProgress=false;customRunning=false;
  if(failed){
    customUnavailable=true;
    launchHint='Закрепление в браузере недоступно. Нажми ещё раз, чтобы открыть системный AR.';
  }
  refresh();
  if(failed&&!viewer.canActivateAR)status.textContent='Не удалось открыть AR с закреплением. Остаётся 3D-осмотр.';
}
place.addEventListener('click',()=>{
  if(customAR&&!customUnavailable)launchAnchored();
  else launchNative();
});
nativeButton.addEventListener('click',()=>{if(interactive){setVariant();return;}launchNative();});
function launchNative(){
  if(interactive||!viewer.loaded||!viewer.canActivateAR||launchInProgress)return;
  launchInProgress=true;place.disabled=true;
  status.textContent='Открываю камеру…';
  let request;
  try { request=viewer.activateAR(); }
  catch{launchInProgress=false;refresh();status.textContent='Не удалось открыть AR.';return;}
  Promise.resolve(request).catch(()=>{
    launchInProgress=false;refresh();status.textContent='Не удалось открыть AR. Проверь доступ к камере.';
  });
  setTimeout(()=>{
    // External viewers don't expose the camera session; rearm after native handoff if still visible.
    if(!customRunning&&document.visibilityState==='visible'&&!['session-started','object-placed'].includes(viewer.getAttribute('ar-status'))){
      launchInProgress=false;
      if(document.documentElement.dataset.arStatus!=='failed')refresh();
      else place.disabled=!viewer.canActivateAR;
    }
  },1700);
}
document.addEventListener('visibilitychange',()=>{
  if(!customRunning&&document.visibilityState==='visible'){launchInProgress=false;refresh()}
});
window.addEventListener('pageshow',()=>{if(!customRunning){launchInProgress=false;refresh()}});
if(customElements.get('model-viewer'))start();
else Promise.race([customElements.whenDefined('model-viewer'),new Promise((_,reject)=>setTimeout(reject,12000))]).then(start,()=>{
  status.textContent='Не загрузился просмотрщик 3D. Можно перезагрузить страницу.';
});
function start(){
  controlsReady=true;
  if(!interactive)viewer.dataset.variant='ember-stock';
  refresh();
  // Native AR viability can resolve asynchronously; no camera is requested here.
  const ticker=setInterval(()=>{
    if(document.documentElement.dataset.arStatus!=='failed'&&viewer.loaded&&!launchInProgress)refresh();
  },900);
  window.addEventListener('pagehide',e=>{if(!e.persisted)clearInterval(ticker)});
}
