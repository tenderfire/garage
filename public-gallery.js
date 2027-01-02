import {beginCreationChallenge} from './turnstile-create.js?v=17';

import {hasPajeroExtension} from './pajero/recipe.js?v=1';

// Local author authority is separate from the private cloud-backup key. It is
// never part of a URL, recipe, public gallery tile, or portable backup.
const AUTHOR_KEY='garage-gallery-author-v1';
// Only a rendered thumbnail and validated recipe are cached, in memory only.
// Revision prevents reusing stale previews after an owner edits the publication.
const previewCache=new Map(),CACHE_LIMIT=24;
const cacheKey=e=>e.id+':'+e.revision;
function remember(key,value){previewCache.delete(key);previewCache.set(key,value);while(previewCache.size>CACHE_LIMIT)previewCache.delete(previewCache.keys().next().value)}
function safeThumbnail(s){return typeof s==='string'&&s.length<150000&&/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(s)?s:null}

const authorPattern=/^ga1_[A-Za-z0-9_-]{43}$/;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const icons={
 view:'<circle cx="27" cy="27" r="17" fill="none" stroke="#41645f" stroke-width="6"/><path d="m40 40 14 14" stroke="#41645f" stroke-width="7" stroke-linecap="round"/>',
 back:'<path d="M37 15 18 32l19 17m-18-17h39" stroke="#41645f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
 add:'<path d="M18 45h28l9-10-4-10h-8l-6-9H21l-7 9H8l-4 10 5 10h9" fill="#739e9a" stroke="#41645f" stroke-width="3"/><circle cx="18" cy="43" r="6" fill="#344b4d"/><circle cx="42" cy="43" r="6" fill="#344b4d"/><circle cx="49" cy="14" r="12" fill="#f3cc6d" stroke="#9e8036" stroke-width="2"/><path d="M43 14h12m-6-6v12" stroke="#5d593e" stroke-width="3" stroke-linecap="round"/>',
 copy:'<path d="M8 32V15h27v17M28 31h28v18H40" fill="none" stroke="#41645f" stroke-width="3.5" stroke-linejoin="round"/><path d="M22 37h15l-6-6m6 6-6 6" fill="none" stroke="#41645f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
 edit:'<path d="M14 47 20 34l24-24 10 10-24 25z" fill="#efc677" stroke="#826c42" stroke-width="3"/><path d="m38 16 10 10M14 47l8-2-6-6" fill="#626d66" stroke="#826c42" stroke-width="3"/>',
 remove:'<path d="M21 21h22l-2 29H23z" fill="#e1a09a" stroke="#965452" stroke-width="3"/><path d="M15 20h34M27 20v-6h10v6m-9 9v12m8-12v12" stroke="#965452" stroke-width="3" stroke-linecap="round"/>',
 refresh:'<path d="M51 25A20 20 0 1 0 52 43M51 25V10m0 15H36" fill="none" stroke="#41645f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
 more:'<path d="m17 25 15 14 15-14" fill="none" stroke="#41645f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
 check:'<path d="m15 33 12 12 23-25" fill="none" stroke="#477c58" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
};
function el(tag,cls='',text=''){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
function button(text,action,cls='',i=null){
 const b=el('button',cls);b.type='button';b.setAttribute('aria-label',text);
 if(i)b.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+icons[i]+'</svg>';
 if(!i||cls.includes('pg-labeled'))b.append(el('span','',text));
 b.onclick=action;return b;
}
function tokenRead(){try{const t=localStorage.getItem(AUTHOR_KEY);return authorPattern.test(t||'')?t:null}catch{return null}}
function tokenSave(t){if(!authorPattern.test(t||''))return false;try{localStorage.setItem(AUTHOR_KEY,t);return localStorage.getItem(AUTHOR_KEY)===t}catch{return false}}
function tokenStorageReady(){try{const k=AUTHOR_KEY+'-probe';localStorage.setItem(k,'1');const ok=localStorage.getItem(k)==='1';localStorage.removeItem(k);return ok}catch{return false}}
function publicError(code,status){
 if(['challenge_required','challenge_invalid','challenge_unavailable'].includes(code))return 'Проверка Cloudflare не принята или недоступна. Начните публикацию заново. Машина останется в вашем гараже.';
 if(status===428)return 'Обновите игру: эта версия не поддерживает новые данные гаража.';
 if(status===429)return 'Слишком много запросов. Попробуйте чуть позже.';
 if(status===401||status===403)return 'Нет доступа к этой публикации.';
 if(code==='spray_required')return 'В этой публикации есть рисунок краской. Обновите игру, чтобы сохранить его.';
 if(status===409)return 'Публикация уже изменилась. Обновите выставку и повторите.';
 if(status===413||status===422||code==='invalid_recipe')return 'Эту конфигурацию нельзя опубликовать. Выберите другую машину.';
 if(status===404)return 'Публикация больше недоступна.';
 if(status>=500)return 'Общий гараж временно недоступен. Попробуйте позже. Ваши машины остаются в личном гараже.';
 return 'Не удалось связаться с выставкой. Попробуйте ещё раз.';
}
export function normalizeGalleryEntry(item,isPublic){
 if(!item||!uuid.test(item.id||'')||!Number.isSafeInteger(item.revision)||item.revision<1||!isPublic(item.recipe))return null;
 return {id:item.id,recipe:item.recipe,revision:item.revision,created:item.created,updated:item.updated};
}
export function normalizeGallerySummary(item,isPublic){
 if(!item||!uuid.test(item.id||'')||!Number.isSafeInteger(item.revision)||item.revision<1)return null;
 const recipe={name:item.name,color:item.color??null,wheels:{front:'original',rear:'original'},door:'original',extra:[],stickers:[]};
 if(!isPublic(recipe))return null;
 return {id:item.id,recipe,revision:item.revision,created:item.created,updated:item.updated};
}
function cloneRecipe(x){return JSON.parse(JSON.stringify(x))}
function defaultPublic(r){return !!r&&typeof r.name==='string'&&!r.name.includes('local')&&/^[a-z0-9][a-z0-9_-]{0,80}$/.test(r.name)}
function defaultThumb(target,recipe){const im=el('img');im.alt='';im.draggable=false;im.loading='lazy';im.src='assets/thumbs/'+encodeURIComponent(recipe.name)+'.webp';target.append(im)}
function asURL(base,path,cursor,method){
 const u=new URL(String(base).replace(/\/$/,'')+path,location.origin);
 if(cursor!==undefined&&cursor!==null)u.searchParams.set('cursor',cursor);
 if(method==='GET'&&(path===''||path==='/mine'))u.searchParams.set('limit','12');
 return u;
}

// Container is the existing sheet body. The caller owns stock/custom thumbnail
// production and the integration with the live garage; this module handles only
// explicitly selected copies, public publication and author operations.
export function renderPublicGallery(container,opts={}){
 const {apiBase,turnstileSiteKey,onBack,getCurrentRecipe=()=>null,getSavedRecipes=()=>[],renderThumbnail=defaultThumb,onCopy=()=>{},labelForRecipe=r=>r.name,isPublicRecipe=defaultPublic,isArchived=()=>false}=opts;
 const root=el('section','pg-root');container.replaceChildren(root);let disposed=false,view='gallery',busy=false,requestGeneration=0,controller=null,cancelChallenge=null,token=tokenRead(),entries=[],owners=new Set(),cursor=null,more=false,lastError='',mutating=false,cleanupThumbnails=[],previewDispose=null,thumbQueueDispose=null;
 const cleanThumbs=()=>{for(const f of cleanupThumbnails.splice(0))try{f()}catch{}};
 const hideChallenge=()=>{if(cancelChallenge){let f=cancelChallenge;cancelChallenge=null;f()}};
 const clear=()=>{hideChallenge();if(thumbQueueDispose){thumbQueueDispose();thumbQueueDispose=null}if(previewDispose){previewDispose();previewDispose=null}cleanThumbs();root.replaceChildren();};
 const isPublic=r=>{try{return defaultPublic(r)&&isPublicRecipe(r)===true}catch{return false}};
 const getLabel=r=>{try{return String(labelForRecipe(r)||'Машина')}catch{return 'Машина'}};
 const entryThumb=(target,recipe,source=null)=>{
  const fallback=()=>{if(target.isConnected&&!target.firstChild)defaultThumb(target,recipe)};
  try{const x=renderThumbnail(target,recipe,source);if(typeof x==='function')cleanupThumbnails.push(x);else if(x&&typeof x.then==='function')x.then(f=>{if(typeof f==='function'){if(!target.isConnected)f();else cleanupThumbnails.push(f)}fallback()}).catch(fallback);else fallback()}catch{fallback()}
  if(/^#[a-fA-F0-9]{6}$/.test(recipe.color||'')){const sw=el('span','pg-color');sw.style.backgroundColor=recipe.color;sw.setAttribute('aria-label','Цвет кузова');target.append(sw)}
 };
 const makeVisual=(r,source=null)=>{const v=el('div','pg-visual');entryThumb(v,r,source);return v};
 const announce=(parent,text,error=false)=>{const p=el('p',error?'pg-message pg-error':'pg-message',text);p.setAttribute('role','status');p.setAttribute('aria-live','polite');parent.append(p);return p};
 const alive=()=>!disposed&&root.isConnected;
 async function call(path,method='GET',data=null,author=null,challenge=null,signal=null,cur=null){
  if(hasPajeroExtension(data?.recipe))throw Error('Эта сборка Pajero доступна в личном гараже и резервной копии JSON.');
  if(!apiBase)throw new Error('Выставка пока не настроена.');
  const headers={'Accept':'application/json'};if(data!==null)headers['Content-Type']='application/json';if(author)headers.Authorization='Bearer '+author;if(challenge)headers['X-Garage-Turnstile']=challenge;if(method==='PUT')headers['X-Garage-Service-Version']='15';
  let r;try{r=await fetch(asURL(apiBase,path,cur,method),{method,headers,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal,...(data!==null?{body:JSON.stringify(data)}:{})});}catch(e){if(signal?.aborted)throw e;throw Error(method==='GET'?'Нет связи с общим гаражом. Сервис недоступен; возможно, проблема с сетью или доступом к серверу. Ваши машины остаются на устройстве.':'Нет связи с общим гаражом. Не удалось подтвердить результат операции. Обновите выставку перед повтором; ваши личные машины остаются на устройстве.');}
  if(r.headers.get('cf-mitigated')==='challenge'){const e=Error('Cloudflare требует дополнительную проверку. Общий гараж пока недоступен. Попробуйте позже; личный гараж работает.');e.status=r.status;throw e}
  if(r.status===204)return null;
  let d;try{d=await r.json()}catch{const e=Error(publicError('',r.status));e.status=r.status;throw e}
  if(!r.ok){const e=Error(publicError(d?.error,r.status));e.status=r.status;e.details=d;throw e}
  return d;
 }
 function toolbar(title,back,action=null){const bar=el('div','pg-toolbar');bar.append(button('Назад',back,'pg-icon','back'),el('h2','pg-title',title));if(action)bar.append(action);root.append(bar)}
 function gallery(){
  if(!alive())return;view='gallery';clear();toolbar('Выставка машин',()=>{if(!mutating)onBack?.()},button('Выставить свою машину',()=>sources(null),'pg-icon pg-add','add'));
  const grid=el('div','pg-grid');grid.setAttribute('aria-label','Опубликованные машины. Коснитесь машины, чтобы осмотреть весь тюнинг.');
  if(!entries.length&&!busy&&!lastError){
   const empty=el('div','pg-empty');empty.append(el('p','','Пока здесь нет машин'),button('Выставить свою машину',()=>sources(null),'pg-primary pg-labeled','add'));root.append(empty);
  }
  const thumbCards=[];
  for(const entry of entries){
   const card=el('article','pg-card'),cached=previewCache.get(cacheKey(entry));
   const inspect=button('Осмотреть: '+getLabel(entry.recipe),()=>{if(!mutating)showPreview(entry)},'pg-tile');
   inspect.replaceChildren(makeVisual(cached?.recipe||entry.recipe,cached?.thumbnail?{thumbnail:cached.thumbnail}:null),el('span','pg-view-glyph'));
   inspect.lastChild.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+icons.view+'</svg>';card.append(inspect);if(!cached?.thumbnail&&!isArchived(entry.recipe.name))thumbCards.push({entry,inspect});
   if(owners.has(entry.id)){
    const row=el('div','pg-owner');row.append(button('Заменить мою публикацию',async()=>{if(mutating)return;try{const d=await call('/'+entry.id),full=normalizeGalleryEntry(d?.entry,isPublic);if(!full)throw Error('Машина больше недоступна.');if(alive()&&view==='gallery')sources(full)}catch(e){if(alive())announce(card,e.message||'Не удалось открыть публикацию.',true)}},'pg-icon','edit'),button('Удалить мою публикацию',()=>removeConfirm(entry),'pg-icon','remove'));card.append(row);
   }
   grid.append(card);
  }
  root.append(grid);if(thumbCards.length)beginCardThumbnails(thumbCards);
  if(lastError){announce(root,lastError,true);root.append(button('Повторить',()=>load(false),'pg-secondary pg-labeled','refresh'),button('Вернуться в меню для взрослых',()=>onBack?.(),'pg-secondary pg-labeled','back'))}
  else if(busy)announce(root,'Загрузка…');
  else if(more)root.append(button('Ещё машины',()=>load(true),'pg-more pg-labeled','more'));
  else if(entries.length)root.append(button('Обновить',()=>load(false),'pg-secondary pg-labeled','refresh'));
 }
 // Render only currently exposed cards, one at a time, via one tiny viewer.
 // No persistent WebGL context pool, no eager download of hidden pages, no
 // user-uploaded images. Fallback stock card remains if a model cannot render.
 function beginCardThumbnails(cards){
  const done=new Set(),pending=new Map(),queue=[],aborter=new AbortController();let disposed=false,frame=null,listener=null,observer=null,processing=false,readyPromise=null,readyResolve=null,jobResolve=null,job=0,jobTimer=null;
  const releaseFrame=()=>{clearTimeout(jobTimer);if(listener)window.removeEventListener('message',listener);listener=null;frame?.remove();frame=null;readyPromise=null;readyResolve=null;};
  const close=()=>{disposed=true;aborter.abort();observer?.disconnect();readyResolve?.(false);jobResolve?.(null);jobResolve=null;releaseFrame();queue.length=0;};
  thumbQueueDispose=close;
  function ensureViewer(){
   if(readyPromise)return readyPromise;
   readyPromise=new Promise(resolve=>{
    readyResolve=resolve;
    frame=el('iframe','pg-thumb-renderer');frame.title='Подготовка миниатюр';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.referrerPolicy='no-referrer';
    const u=new URL('index.html',location.href);u.searchParams.set('galleryPreview','1');
    listener=event=>{if(disposed||!frame||event.source!==frame.contentWindow||event.origin!==location.origin)return;const d=event.data;
     if(d?.type==='garage-preview-ready'){clearTimeout(jobTimer);resolve(true);return}
     if(d?.job!==job||!jobResolve)return;
     if(d?.type==='garage-preview-rendered'||d?.type==='garage-preview-failed'){clearTimeout(jobTimer);const f=jobResolve;jobResolve=null;f(safeThumbnail(d.thumbnail));}
    };
    window.addEventListener('message',listener);jobTimer=setTimeout(()=>{releaseFrame();resolve(false)},25000);frame.src=u.href;root.append(frame);
   });return readyPromise;
  }
  async function render(full){if(!await ensureViewer()||disposed)return null;
   return new Promise(resolve=>{jobResolve=resolve;let n=++job;jobTimer=setTimeout(()=>{if(job===n&&jobResolve){jobResolve=null;releaseFrame();resolve(null)}},30000);frame.contentWindow.postMessage({type:'garage-preview-load',recipe:cloneRecipe(full.recipe),job:n},location.origin);});
  }
  async function run(){
   if(processing||disposed)return;processing=true;
   while(queue.length&&!disposed){const item=queue.shift(),{entry,inspect}=item;
    if(!inspect.isConnected||!pending.has(inspect)||done.has(inspect))continue;done.add(inspect);
    try{const key=cacheKey(entry),cached=previewCache.get(key);
     let full=cached?.recipe?{id:entry.id,revision:entry.revision,recipe:cloneRecipe(cached.recipe)}:normalizeGalleryEntry((await call('/'+entry.id,'GET',null,null,null,aborter.signal))?.entry,isPublic);
     if(!full||disposed)continue;
     const newKey=cacheKey(full);
     if(full.revision!==entry.revision){entry.revision=full.revision;entry.recipe={name:full.recipe.name,color:full.recipe.color,wheels:{front:'original',rear:'original'},door:'original',extra:[],stickers:[]}}
     let thumbnail=previewCache.get(newKey)?.thumbnail;
     if(!thumbnail){remember(newKey,{recipe:cloneRecipe(full.recipe),thumbnail:null});thumbnail=await render(full)}
     if(disposed)break;
     if(thumbnail){remember(newKey,{recipe:cloneRecipe(full.recipe),thumbnail});if(inspect.isConnected){const old=inspect.querySelector('.pg-visual');old?.replaceWith(makeVisual(full.recipe,{thumbnail}));}}
    }catch{if(disposed)break;}
   }
   processing=false;
   // Release the viewer when the current visible batch settles. A later scroll
   // gets a fresh bounded renderer, while cached results remain in memory.
   if(!disposed&&frame)releaseFrame();
  }
  if('IntersectionObserver' in window){
   observer=new IntersectionObserver(list=>{for(const r of list){const item=cards.find(x=>x.inspect===r.target);if(!item)continue;if(r.isIntersecting&&r.intersectionRatio>=.2){pending.set(r.target,item);if(!done.has(r.target)&&!queue.some(x=>x.inspect===r.target))queue.push(item);}else pending.delete(r.target);}void run();},{threshold:[.2]});
   cards.forEach(x=>observer.observe(x.inspect));
  }else{for(const item of cards.slice(0,4)){pending.set(item.inspect,item);queue.push(item)}void run();}
 }
 // Fetch one detail on demand, never a request per tile. The read-only viewer
 // creates no persistent records. Explicit copy below is the only write path.
 async function showPreview(entry){
  if(!alive()||mutating)return;
  view='preview';clear();toolbar(getLabel(entry.recipe),()=>gallery());
  const section=el('div','pg-preview-section'),stage=el('div','pg-preview-stage');
  const currentKey=cacheKey(entry),cached=previewCache.get(currentKey);
  stage.append(makeVisual(cached?.recipe||entry.recipe,cached?.thumbnail?{thumbnail:cached.thumbnail}:null));
  const status=el('p','pg-loading','Загрузка машины…');status.setAttribute('role','status');stage.append(status);
  const hint=el('p','pg-preview-hint','Поверните машину пальцем');hint.hidden=true;
  const actions=el('div','pg-preview-actions');let full=null,copying=false,cancelled=false,frame=null,timer=null,listener=null;
  const copy=button(isArchived(entry.recipe.name)?'Сохранить прежние настройки':'Взять себе копию',async()=>{
   if(!full||copying||!alive()||view!=='preview')return;copying=true;copy.disabled=true;
   try{await onCopy(cloneRecipe(full.recipe),full)}
   catch(e){if(alive()&&view==='preview'){status.hidden=false;status.textContent=e.message||'Не удалось добавить машину.';copy.disabled=false}}
   finally{copying=false}
  },'pg-primary pg-labeled','copy');copy.disabled=true;
  actions.append(copy);section.append(stage,hint,actions);root.append(section);
  const aborter=new AbortController();
  const closeViewer=()=>{clearTimeout(timer);if(listener)window.removeEventListener('message',listener);listener=null;if(frame){frame.remove();frame=null}};
  previewDispose=()=>{cancelled=true;aborter.abort();closeViewer()};
  const isHere=()=>!cancelled&&alive()&&view==='preview'&&section.isConnected;
  const fallback=(message)=>{if(!isHere())return;closeViewer();status.hidden=false;status.textContent=message};
  try{
   if(cached?.recipe)full={id:entry.id,revision:entry.revision,recipe:cloneRecipe(cached.recipe)};
   else{const d=await call('/'+entry.id,'GET',null,null,null,aborter.signal);full=normalizeGalleryEntry(d?.entry,isPublic);if(!full)throw Error('Машина больше недоступна.');}
   if(!isHere())return;
   const key=cacheKey(full);
   if(full.revision!==entry.revision){entry.revision=full.revision;entry.recipe={name:full.recipe.name,color:full.recipe.color,wheels:{front:'original',rear:'original'},door:'original',extra:[],stickers:[]}}
   remember(key,{recipe:cloneRecipe(full.recipe),thumbnail:previewCache.get(key)?.thumbnail||null});
   copy.disabled=false;
   if(isArchived(full.recipe.name)){status.textContent='Архивная машина: прежняя 3D-модель больше не входит в игру. Её конфигурацию можно сохранить в архиве своего гаража.';return;}
   status.textContent='Готовим 3D-модель…';
   frame=el('iframe');frame.title='Осмотр машины в 3D';frame.setAttribute('allow','');frame.referrerPolicy='no-referrer';
   const url=new URL('index.html',location.href);url.searchParams.set('galleryPreview','1');
   listener=event=>{
    if(!isHere()||!frame||event.source!==frame.contentWindow||event.origin!==location.origin)return;
    const d=event.data;
    if(d?.type==='garage-preview-ready'){frame.contentWindow.postMessage({type:'garage-preview-load',recipe:cloneRecipe(full.recipe)},location.origin);return}
    if(d?.type==='garage-preview-failed'){fallback('3D не открылось. Копия сохранит весь тюнинг.');return}
    if(d?.type==='garage-preview-rendered'){
     clearTimeout(timer);status.hidden=true;hint.hidden=false;
     const thumbnail=safeThumbnail(d.thumbnail);if(thumbnail)remember(key,{recipe:cloneRecipe(full.recipe),thumbnail});
    }
   };
   window.addEventListener('message',listener);timer=setTimeout(()=>fallback('3D не успело загрузиться. Копия сохранит весь тюнинг.'),45000);
   frame.src=url.href;stage.insertBefore(frame,status);
  }catch(e){if(isHere()){fallback(e.message||'Не удалось открыть машину.');copy.disabled=true;actions.append(button('Повторить',()=>showPreview(entry),'pg-secondary pg-labeled','refresh'))}}
 }
 async function ownList(signal){
  const t=tokenRead();token=t;
  if(!t)return new Set();
  const ids=new Set(),seen=new Set();let c=null;
  try{do{const d=await call('/mine','GET',null,t,null,signal,c);if(!Array.isArray(d?.entries))throw Error('response');for(const e of d.entries)if(uuid.test(e?.id||''))ids.add(e.id);c=typeof d.nextCursor==='string'&&d.nextCursor.length<=512?d.nextCursor:null;if(c&&seen.has(c))break;if(c)seen.add(c);}while(c&&seen.size<100)}catch(e){if(signal?.aborted)throw e;/* gallery remains readable */return null;}
  return ids;
 }
 async function load(append=false){
  if(disposed||busy||mutating)return;
  controller?.abort();controller=new AbortController();const signal=controller.signal,n=++requestGeneration;
  if(!append){entries=[];cursor=null;more=false;owners=new Set()}
  busy=true;lastError='';gallery();
  const currentCursor=append?cursor:null;
  try{const [d,my]=await Promise.all([call('','GET',null,null,null,signal,currentCursor),ownList(signal)]);
   if(!alive()||n!==requestGeneration)return;
   if(!Array.isArray(d?.entries))throw Error('Не удалось прочитать выставку. Попробуйте ещё раз.');
   const seen=new Set(entries.map(x=>x.id));for(const e of d.entries){const v=normalizeGallerySummary(e,isPublic);if(v&&!seen.has(v.id)){seen.add(v.id);entries.push(v)}}
   const next=typeof d.nextCursor==='string'&&d.nextCursor.length<=512?d.nextCursor:null;cursor=next===currentCursor?null:next;more=!!cursor;if(my)owners=my;
  }catch(e){if(!signal.aborted&&n===requestGeneration)lastError=e.message||'Не удалось загрузить выставку.'}
  finally{if(alive()&&n===requestGeneration){busy=false;if(view==='gallery')gallery()}}
 }
 function sources(edit){
  if(!alive()||mutating)return;view='sources';clear();toolbar(edit?'Выбрать замену':'Мои машины',()=>gallery());
  const src=[],keys=new Set();
  const add=(raw,type)=>{const r=raw?.recipe??raw;if(!isPublic(r)||hasPajeroExtension(r))return;let recipe;try{recipe=cloneRecipe({name:r.name,color:r.color??null,wheels:r.wheels,door:r.door,extra:r.extra,stickers:r.stickers,spray:r.spray||[],...(r.service?{service:r.service}:{})})}catch{return}if(!isPublic(recipe))return;let key=JSON.stringify(recipe);if(keys.has(key))return;keys.add(key);src.push({recipe,source:raw,type})};
  try{add(getCurrentRecipe(),'current');for(const x of getSavedRecipes()||[])add(x,'saved')}catch{}
  const note=announce(root,'Выберите машину, которую хотите показать всем. Личные машины и сборки с деталями, которые ещё не поддерживает сервер, остаются в вашем гараже.');note.classList.add('pg-adult');
  if(!src.length){announce(root,'Нет подходящих публичных машин. Сначала выберите обычную машину в гараже.');return}
  const grid=el('div','pg-grid pg-sources');for(const s of src){const b=button(getLabel(s.recipe)+(s.type==='current'?' — текущая машина':''),()=>confirmPublish(edit,s),'pg-source');b.replaceChildren(makeVisual(s.recipe,s.source));if(s.type==='current')b.append(el('span','pg-current','Сейчас'));grid.append(b)}root.append(grid);
 }
 function confirmPublish(edit,s){
  if(!alive()||mutating)return;view='confirm';clear();toolbar(edit?'Заменить публикацию':'Публикация',()=>sources(edit));
  const box=el('div','pg-adult-box');box.append(makeVisual(s.recipe,s.source),el('h3','','Для взрослых'));
  box.append(el('p','',edit?'Выбранная машина заменит вашу текущую публикацию. Изменение увидят все. Уже сделанные другими игроками копии не изменятся.':'Все посетители игры увидят настройки этой машины и смогут сделать себе копию. На выставку попадёт только конфигурация стандартной публичной модели — без имени, личных данных, фотографий или файлов.'));
  box.append(el('p','pg-adult-note','Публикуются цвет кузова, колёса, двери, оборудование, стандартные наклейки и свободная покраска. Если часть краски несовместима с опубликованной моделью, публикация не будет создана. Здесь показана выбранная машина. На общей выставке её можно рассмотреть в 3D перед сохранением копии.'));
  if(s.source?.omittedStickers)box.append(el('p','pg-adult-note','Часть наклеек ('+s.source.omittedStickers+') установлена на неподдерживаемые детали и останется в личной машине.'));
  if(s.source?.omittedSpray)box.append(el('p','pg-error','Не удалось подтвердить '+s.source.omittedSpray+' мазков краски на этой машине. Публикация отменена, чтобы рисунок не потерялся.'));
  if(!edit)box.append(el('p','pg-adult-note','Редактировать и удалять публикации можно только из этого браузера, пока сохранены его данные.'));
  const status=announce(box,'');const actions=el('div','pg-confirm-actions');let pending=false;
  const back=button('Отмена',()=>{if(!mutating)sources(edit)},'pg-secondary');
  const yes=button(edit?'Да, заменить':'Я взрослый, опубликовать',async()=>{
   if(pending||mutating||s.source?.omittedSpray)return;token=tokenRead();
   if(edit&&!token){status.textContent='У этого браузера нет права изменять публикацию.';return}
   if(!edit&&!token&&!tokenStorageReady()){status.textContent='Браузер блокирует сохранение ключа автора. Публикация отменена: иначе её нельзя будет удалить.';return}
   pending=true;yes.disabled=true;back.disabled=true;
   const finish=async challenge=>{
    if(!alive()||view!=='confirm')return;mutating=true;pending=false;status.textContent='Сохранение…';
    try{
     const authorAtSend=tokenRead();
     if(edit&&!authorAtSend)throw Error('Нет ключа автора в этом браузере.');
     const d=edit?await call('/'+edit.id,'PUT',{revision:edit.revision,recipe:s.recipe},authorAtSend):await call('','POST',{recipe:s.recipe},authorAtSend,challenge);
     if(!edit&&!authorAtSend){if(!authorPattern.test(d?.authorToken||'')||!tokenSave(d.authorToken)){if(alive()){status.textContent='Машина опубликована, но не удалось сохранить право автора в браузере.';yes.disabled=true;back.disabled=false;}return}token=d.authorToken}
     if(!alive())return;
     const v=normalizeGalleryEntry(d?.entry,isPublic);if(!v)throw Error('Сохранено, но не удалось прочитать ответ. Обновите выставку.');
     owners.add(v.id);remember(cacheKey(v),{recipe:cloneRecipe(v.recipe),thumbnail:null});
     entries=entries.filter(x=>x.id!==v.id);entries.unshift({...v,recipe:{name:v.recipe.name,color:v.recipe.color,wheels:{front:'original',rear:'original'},door:'original',extra:[],stickers:[]}});
     mutating=false;view='gallery';gallery();announce(root,'Машина на выставке.');
    }catch(e){if(alive()){status.textContent=e.message||'Публикация не удалась.';if(e.status===409){yes.disabled=true;back.disabled=false;}else{yes.disabled=false;back.disabled=false;}}}
    finally{mutating=false;pending=false;}
   };
   if(edit){await finish(null);return}
   status.textContent='Однократная проверка Cloudflare…';
   if(!turnstileSiteKey){pending=false;yes.disabled=back.disabled=false;status.textContent='Публикация пока не настроена.';return}
   const widget=el('div','pg-widget');box.append(widget);back.disabled=false;
   cancelChallenge=beginCreationChallenge(widget,turnstileSiteKey,{action:'garage-publish',onToken:t=>{cancelChallenge=null;widget.remove();back.disabled=true;void finish(t)},onError:msg=>{cancelChallenge=null;widget.remove();pending=false;yes.disabled=back.disabled=false;status.textContent=msg}});
  },'pg-primary');
  if(s.source?.omittedSpray)yes.disabled=true;actions.append(back,yes);box.append(actions);root.append(box);
 }
 function removeConfirm(entry){
  if(!alive()||mutating)return;view='remove';clear();toolbar('Удалить публикацию',()=>gallery());
  const box=el('div','pg-adult-box');box.append(makeVisual(entry.recipe),el('h3','','Для взрослых'),el('p','','Машина исчезнет с общей выставки. Ваша машина и уже взятые копии останутся.'));
  const status=announce(box,'');const row=el('div','pg-confirm-actions');
  const no=button('Отмена',()=>gallery(),'pg-secondary'),yes=button('Удалить',async()=>{
   if(mutating)return;token=tokenRead();if(!token){status.textContent='Нет ключа автора в этом браузере.';return}
   mutating=true;yes.disabled=no.disabled=true;status.textContent='Удаление…';
   try{await call('/'+entry.id,'DELETE',null,token);if(!alive())return;entries=entries.filter(x=>x.id!==entry.id);owners.delete(entry.id);mutating=false;gallery();void load(false)}
   catch(e){if(alive()){status.textContent=e.message||'Не удалось удалить.';yes.disabled=no.disabled=false}}
   finally{mutating=false}
  },'pg-danger');row.append(no,yes);box.append(row);root.append(box);
 }
 void load(false);return {get isMutating(){return mutating},dispose(){disposed=true;controller?.abort();clear()},refresh(){if(alive()&&!mutating){view='gallery';void load(false)}}};
}
