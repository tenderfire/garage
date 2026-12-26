import {beginCreationChallenge} from './turnstile-create.js?v=17';

// Local author authority is separate from the private cloud-backup key. It is
// never part of a URL, recipe, public gallery tile, or portable backup.
const AUTHOR_KEY='garage-gallery-author-v1';
const authorPattern=/^ga1_[A-Za-z0-9_-]{43}$/;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const icons={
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
 if(status===429)return 'Слишком много запросов. Попробуйте чуть позже.';
 if(status===401||status===403)return 'Нет доступа к этой публикации.';
 if(status===409)return 'Публикация уже изменилась. Обновите выставку и повторите.';
 if(status===413||status===422||code==='invalid_recipe')return 'Эту конфигурацию нельзя опубликовать. Выберите другую машину.';
 if(status===404)return 'Публикация больше недоступна.';
 if(status===503)return 'Выставка временно недоступна. Ваши машины остались в гараже.';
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
 const {apiBase,turnstileSiteKey,onBack,getCurrentRecipe=()=>null,getSavedRecipes=()=>[],renderThumbnail=defaultThumb,onCopy=()=>{},labelForRecipe=r=>r.name,isPublicRecipe=defaultPublic}=opts;
 const root=el('section','pg-root');container.replaceChildren(root);let disposed=false,view='gallery',busy=false,requestGeneration=0,controller=null,cancelChallenge=null,token=tokenRead(),entries=[],owners=new Set(),cursor=null,more=false,lastError='',mutating=false,cleanupThumbnails=[];
 const cleanThumbs=()=>{for(const f of cleanupThumbnails.splice(0))try{f()}catch{}};
 const hideChallenge=()=>{if(cancelChallenge){let f=cancelChallenge;cancelChallenge=null;f()}};
 const clear=()=>{hideChallenge();cleanThumbs();root.replaceChildren();};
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
  if(!apiBase)throw new Error('Выставка пока не настроена.');
  const headers={'Accept':'application/json'};if(data!==null)headers['Content-Type']='application/json';if(author)headers.Authorization='Bearer '+author;if(challenge)headers['X-Garage-Turnstile']=challenge;
  const r=await fetch(asURL(apiBase,path,cur,method),{method,headers,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal,...(data!==null?{body:JSON.stringify(data)}:{})});
  if(r.status===204)return null;
  let d;try{d=await r.json()}catch{throw Error(publicError('',r.status))}
  if(!r.ok){const e=Error(publicError(d?.error,r.status));e.status=r.status;e.details=d;throw e}
  return d;
 }
 function toolbar(title,back,action=null){const bar=el('div','pg-toolbar');bar.append(button('Назад',back,'pg-icon','back'),el('h2','pg-title',title));if(action)bar.append(action);root.append(bar)}
 function gallery(){
  if(!alive())return;view='gallery';clear();toolbar('Выставка машин',()=>{if(!mutating)onBack?.()},button('Выставить свою машину',()=>sources(null),'pg-icon pg-add','add'));
  const grid=el('div','pg-grid');grid.setAttribute('aria-label','Опубликованные машины. Изображения показывают базовые модели и выбранный цвет.');
  if(!entries.length&&!busy&&!lastError){
   const empty=el('div','pg-empty');empty.append(el('p','','Пока здесь нет машин'),button('Выставить свою машину',()=>sources(null),'pg-primary pg-labeled','add'));root.append(empty);
  }
  for(const entry of entries){
   const card=el('article','pg-card');const copy=button('Взять копию: '+getLabel(entry.recipe),async()=>{
    if(mutating||copy.disabled)return;copy.disabled=true;card.setAttribute('aria-busy','true');
    try{const d=await call('/'+entry.id);const full=normalizeGalleryEntry(d?.entry,isPublic);if(!full)throw Error('Машина больше недоступна.');if(alive()&&view==='gallery')await onCopy({...cloneRecipe(full.recipe),spray:[]},full)}catch(e){if(alive())announce(card,e.message||'Не удалось добавить машину. Попробуйте ещё раз.',true)}finally{copy.disabled=false;card.removeAttribute('aria-busy')}
   },'pg-tile');copy.replaceChildren(makeVisual(entry.recipe),el('span','pg-copy-glyph'));copy.lastChild.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true">'+icons.copy+'</svg>';card.append(copy);
   if(owners.has(entry.id)){
    const row=el('div','pg-owner');row.append(button('Заменить мою публикацию',async()=>{if(mutating)return;try{const d=await call('/'+entry.id),full=normalizeGalleryEntry(d?.entry,isPublic);if(!full)throw Error('Машина больше недоступна.');if(alive()&&view==='gallery')sources(full)}catch(e){if(alive())announce(card,e.message||'Не удалось открыть публикацию.',true)}},'pg-icon','edit'),button('Удалить мою публикацию',()=>removeConfirm(entry),'pg-icon','remove'));card.append(row);
   }
   grid.append(card);
  }
  root.append(grid);
  if(lastError){announce(root,lastError,true);root.append(button('Повторить',()=>load(false),'pg-secondary pg-labeled','refresh'))}
  else if(busy)announce(root,'Загрузка…');
  else if(more)root.append(button('Ещё машины',()=>load(true),'pg-more pg-labeled','more'));
  else if(entries.length)root.append(button('Обновить',()=>load(false),'pg-secondary pg-labeled','refresh'));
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
  const add=(raw,type)=>{const r=raw?.recipe??raw;if(!isPublic(r))return;let recipe;try{recipe=cloneRecipe({name:r.name,color:r.color??null,wheels:r.wheels,door:r.door,extra:r.extra,stickers:r.stickers})}catch{return}if(!isPublic(recipe))return;let key=JSON.stringify(recipe);if(keys.has(key))return;keys.add(key);src.push({recipe,source:raw,type})};
  try{add(getCurrentRecipe(),'current');for(const x of getSavedRecipes()||[])add(x,'saved')}catch{}
  const note=announce(root,'Выберите машину, которую хотите показать всем. Личные модели не доступны для выставки.');note.classList.add('pg-adult');
  if(!src.length){announce(root,'Нет подходящих публичных машин. Сначала выберите обычную машину в гараже.');return}
  const grid=el('div','pg-grid pg-sources');for(const s of src){const b=button(getLabel(s.recipe)+(s.type==='current'?' — текущая машина':''),()=>confirmPublish(edit,s),'pg-source');b.replaceChildren(makeVisual(s.recipe,s.source));if(s.type==='current')b.append(el('span','pg-current','Сейчас'));grid.append(b)}root.append(grid);
 }
 function confirmPublish(edit,s){
  if(!alive()||mutating)return;view='confirm';clear();toolbar(edit?'Заменить публикацию':'Публикация',()=>sources(edit));
  const box=el('div','pg-adult-box');box.append(makeVisual(s.recipe,s.source),el('h3','','Для взрослых'));
  box.append(el('p','',edit?'Выбранная машина заменит вашу текущую публикацию. Изменение увидят все. Уже сделанные другими игроками копии не изменятся.':'Все посетители игры увидят настройки этой машины и смогут сделать себе копию. На выставку попадёт только конфигурация стандартной публичной модели — без имени, личных данных, фотографий или файлов.'));
  box.append(el('p','pg-adult-note','Публикуются общий цвет кузова, колёса, двери, оборудование и стандартные наклейки. Свободные рисунки краской останутся только в личной машине. Здесь показана выбранная машина. На общей выставке видна базовая модель и цвет; после выбора копии откроется весь опубликованный тюнинг.'));
  if(s.source?.omittedStickers)box.append(el('p','pg-adult-note','Часть наклеек ('+s.source.omittedStickers+') установлена на неподдерживаемые детали и останется в личной машине.'));
  if(s.source?.sprayCount)box.append(el('p','pg-adult-note','На личной машине есть свободная покраска. Она не будет опубликована.'));
  if(!edit)box.append(el('p','pg-adult-note','Редактировать и удалять публикации можно только из этого браузера, пока сохранены его данные.'));
  const status=announce(box,'');const actions=el('div','pg-confirm-actions');let pending=false;
  const back=button('Отмена',()=>{if(!mutating)sources(edit)},'pg-secondary');
  const yes=button(edit?'Да, заменить':'Я взрослый, опубликовать',async()=>{
   if(pending||mutating)return;token=tokenRead();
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
     owners.add(v.id);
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
  actions.append(back,yes);box.append(actions);root.append(box);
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
 void load(false);return {get isMutating(){return mutating},dispose(){disposed=true;controller?.abort();hideChallenge();cleanThumbs();root.replaceChildren()},refresh(){if(alive()&&!mutating){view='gallery';void load(false)}}};
}
