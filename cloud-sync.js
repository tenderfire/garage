import {CLOUD_API,TURNSTILE_REQUIRED} from './deployment.js?v=16';
import {hasPajeroExtension} from './pajero/recipe.js?v=1';
// Anonymous, opt-in garage backups. This module never sees model blobs, tokens
// from GitHub, images or unrelated browser data. Only the versioned recipe schema.
const KEY='garage-cloud-v1',API=CLOUD_API;
const MAX=1572864,MAX_RECORDS=120,tokenOK=s=>typeof s==='string'&&/^g1_[A-Za-z0-9_-]{43}$/.test(s);
const json=v=>JSON.stringify(v),bytes=v=>new TextEncoder().encode(json(v)).length;
export const newRecordId=()=>crypto.randomUUID();
const unique=(a,b)=>[...new Set([...a,...b])];
const hash=async v=>{if(!v)return null;const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(json(v)));return Array.from(new Uint8Array(h),x=>x.toString(16).padStart(2,'0')).join('')};
const draft=async(recipe,created=Date.now())=>({id:'draft-'+(await hash(recipe)).slice(0,40),created,recipe});
// Records are immutable snapshots. A concurrent draft is preserved as another
// snapshot instead of losing one device's unsaved customization.
export async function mergeCloud(local,remote,meta={},initial=false,restoreOnPull=false){
 const map=new Map();for(let x of [...remote.records,...local.records]){let previous=map.get(x.id);if(previous&&json(previous.recipe)!==json(x.recipe)){let other=await draft(x.recipe,x.created);if(!map.has(other.id))map.set(other.id,other)}else if(!previous)map.set(x.id,x)}
 const lh=await hash(local.current),rh=await hash(remote.current),same=lh===rh;
 let current=remote.current||local.current,restore=false;
 const preserve=async r=>{if(!r||[...map.values()].some(x=>json(x.recipe)===json(r)))return;let d=await draft(r);map.set(d.id,d)};
 if(initial){if(!remote.current){current=local.current}else if(local.isPristine||same||!local.current){current=remote.current;restore=lh!==rh}else{await preserve(remote.current);current=local.current}}
 else if(local.current){const localChanged=lh!==meta.localHash,remoteChanged=rh!==meta.cloudHash;
   if(same){current=local.current}else if(localChanged){if(remoteChanged)await preserve(remote.current);current=local.current||remote.current}else{current=remote.current||local.current;if(restoreOnPull&&remote.current){if(!local.isPristine)await preserve(local.current);restore=true}}}
 const snapshot={schema:1,records:[...map.values()].sort((a,b)=>a.created-b.created||a.id.localeCompare(b.id)),completed:unique(remote.completed,local.completed).sort((a,b)=>a-b),storyDone:unique(remote.storyDone,local.storyDone).sort()};if(current)snapshot.current=current;
 return {snapshot,restore,localHash:lh,cloudHash:await hash(current)};
}
function limit(s){
 if(hasPajeroExtension(s.current)||s.records.some(record=>hasPajeroExtension(record.recipe))){
  const error=Error('Новые детали Pajero пока сохраняются на устройстве и в резервной копии JSON.');
  error.code='rejected';
  throw error;
 }
 if(s.records.length>MAX_RECORDS||bytes(s)>MAX){let e=new Error('Облако заполнено. Локальные машины сохранены; ни одна машина не удалена.');e.code='full';throw e}}
const validResponse=v=>Number.isSafeInteger(v?.revision)&&v.revision>0&&v.snapshot?.schema===1&&Array.isArray(v.snapshot.records)&&Array.isArray(v.snapshot.completed)&&Array.isArray(v.snapshot.storyDone);
async function request(fetcher,api,method,token,body,challenge){if(!api){let e=new Error('Облако пока не настроено. Локальные машины сохранены.');e.code='rejected';throw e}let r;try{r=await fetcher(api,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{}),...(challenge?{'X-Garage-Turnstile':challenge}:{}),...(method==='PUT'?{'X-Garage-Service-Version':'15'}:{})},...(body?{body:json(body)}:{}),credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',...(typeof AbortSignal.timeout==='function'?{signal:AbortSignal.timeout(15000)}:{})})}catch(e){let x=new Error('Нет связи с облачным гаражом. Сервис недоступен; возможно, проблема с сетью или доступом к серверу. Игра и локальные сохранения работают.');x.code='offline';throw x}
 if(r.headers.get('cf-mitigated')==='challenge'){let e=new Error('Cloudflare требует дополнительную проверку. Облачный гараж пока недоступен. Локальные машины сохранены.');e.code='offline';throw e}
 if(r.status===204)return null;
 if(r.status===429){let e=new Error('Облако занято. Попробуйте чуть позже.');e.code='retry';e.retry=Math.max(2,Math.min(60,Number(r.headers.get('Retry-After'))||5))*1000;throw e}
 if(r.status===401){let e=new Error('Код не найден или больше не действует. Локальные машины сохранены.');e.code='invalid';throw e}
 if(r.status===428){let e=new Error('Обновите игру: эта версия не поддерживает новые детали сохранения. Облачные данные не изменены.');e.code='rejected';throw e}
 if(r.status===413){let e=new Error('Облако заполнено. Локальная коллекция не изменена.');e.code='full';throw e}
 if(!r.ok&&r.status!==409){let d={};try{d=await r.json()}catch{};let reason=['challenge_required','challenge_invalid','challenge_unavailable'].includes(d.error)?'Проверка Cloudflare не принята или недоступна. Начните создание гаража заново.':null;let e=new Error(reason||'Облачный гараж временно недоступен. Попробуйте позже. Локальные машины сохранены.');e.code=reason?'challenge':r.status>=500?'offline':'rejected';throw e}
 let v;try{v=await r.json()}catch{let e=new Error('Не удалось прочитать ответ облака. Локальные машины сохранены.');e.code='rejected';throw e}if(!validResponse(v)){let e=new Error('Неверный ответ облака. Локальная коллекция не изменена.');e.code='rejected';throw e}return {...v,conflict:r.status===409};
}
export function createCloudSync({getLocal,apply,storage=localStorage,fetcher=fetch,api=API,onState=()=>{},clock=Date.now}){
 let meta={};try{let x=JSON.parse(storage.getItem(KEY)||'{}');if(tokenOK(x.token))meta=x}catch{}
 let busy=false,timer=null,pending=false,started=false,timerPoll=null,status=meta.token?'Ожидает синхронизации':'Облако выключено',blocked=false,last=Number(meta.last)||0;
 function saveMeta(){try{storage.setItem(KEY,json(meta));return true}catch{return false}}
 function change(text){status=text;onState({enabled:!!meta.token,busy,status,last,code:meta.token||null})}
 function snapshot(){const l=getLocal();return {...l,schema:1}}
 function schedule(delay=2500){if(!started||!meta.token||blocked)return;pending=true;clearTimeout(timer);timer=setTimeout(()=>{timer=null;void sync()},delay)}
 async function sync({initial=false,token=meta.token,force=false}={}){if(!token||!started&&!initial)return false;if(busy){pending=true;return false}if(blocked&&!force&&!initial)return false;
   busy=true;pending=false;clearTimeout(timer);timer=null;change('Синхронизация…');let success=false;try{
     let remote=await request(fetcher,api,'GET',token);let m;for(let i=0;i<5;i++){
       let local=snapshot();m=await mergeCloud(local,remote.snapshot,initial?{}:meta,initial,force);limit(m.snapshot);
       if(json(m.snapshot)===json(remote.snapshot)){break}let result;try{result=await request(fetcher,api,'PUT',token,{revision:remote.revision,snapshot:m.snapshot})}catch(e){if(initial&&e.code==='retry'&&e.retry<=5000){await new Promise(r=>setTimeout(r,e.retry));result=await request(fetcher,api,'PUT',token,{revision:remote.revision,snapshot:m.snapshot})}else throw e}if(!result.conflict){remote=result;break}remote=result;m=null;
     }
     if(!m){let e=new Error('Другой гараж сейчас сохраняется. Повторим синхронизацию.');e.code='retry';e.retry=3500;throw e}
     if(initial){meta={token};if(!saveMeta())throw Error('Код получен, но браузер не смог сохранить его. Скопируйте код.')}
     // Do not change the live car in an automatic background pull. If an explicit
     // restore is safe, apply() loads the cloud draft; otherwise retains local.
     const applied=await apply(remote.snapshot,{restore:(initial||force)&&m.restore,expectedHash:m.localHash});if(!applied)throw Error('Облако сохранено, но браузеру не хватило места для восстановления. Локальные данные не заменены.');
     const after=snapshot(),afterHash=await hash(after.current);meta.cloudHash=await hash(remote.snapshot.current);meta.localHash=(initial||force)&&m.restore&&afterHash===meta.cloudHash?afterHash:m.localHash;if(afterHash!==meta.localHash)pending=true;meta.revision=remote.revision;last=clock();meta.last=last;saveMeta();blocked=false;success=true;change(after.pajeroLocalOnly?'Совместимые машины и задания сохранены. Новые детали Pajero остались на устройстве.':'Сохранено в облаке');
   }catch(e){if(e.code==='invalid'||e.code==='full'||e.code==='rejected')blocked=true;const retry=(e.code==='retry'||e.code==='offline')&&!!meta.token;change((e.message||'Не удалось синхронизировать. Локальные данные сохранены.')+(retry?' Синхронизация повторится автоматически.':''));if(retry)schedule(e.retry||10000)}finally{busy=false;change(status);if(pending&&!timer&&meta.token&&!blocked)schedule()}return success;
 }
 async function create(challenge){if(busy||meta.token)return false;if(TURNSTILE_REQUIRED&&(!challenge||typeof challenge!=='string'||challenge.length>2048)){change('Сначала завершите проверку Cloudflare.');return false}busy=true;change('Создаём личный гараж…');try{let l=snapshot(),s={schema:1,records:l.records,completed:l.completed,storyDone:l.storyDone,...(l.current?{current:l.current}:{})};limit(s);let v=await request(fetcher,api,'POST',null,s,challenge);if(!tokenOK(v.token))throw Error('Облако не вернуло код.');meta={token:v.token,localHash:await hash(l.current),cloudHash:await hash(v.snapshot.current),revision:v.revision,last:clock()};last=meta.last;blocked=false;const stored=saveMeta();change(stored?(l.pajeroLocalOnly?'Совместимые машины и задания сохранены. Новые детали Pajero остались на устройстве. Скопируйте секретный код.':'Сохранено в облаке. Скопируйте секретный код.'):'Код создан, но браузер не сохранил его. Скопируйте код сейчас.');return true}catch(e){change(e.message||'Не удалось создать облачное сохранение.');return false}finally{busy=false;change(status);if(meta.token)schedule()}}
 async function connect(token){token=(token||'').trim();if(busy||meta.token)return false;if(!tokenOK(token)){change('Проверьте код: он начинается с g1_ и содержит 43 символа после подчёркивания.');return false}blocked=false;return sync({initial:true,token,force:true})}
 async function remove(){if(!meta.token||busy)return false;busy=true;change('Удаляем облачную копию…');try{await request(fetcher,api,'DELETE',meta.token);disconnect();return true}catch(e){change(e.message);return false}finally{busy=false;change(status)}}
 function disconnect(){clearTimeout(timer);timer=null;pending=false;blocked=false;meta={};last=0;try{storage.removeItem(KEY)}catch{}change('Облако выключено. Локальные машины остались.')}
 function start(){if(started)return;started=true;if(meta.token)schedule(600);timerPoll=setInterval(()=>{if(!document.hidden&&meta.token&&!busy&&!blocked)schedule(100)},60000);window.addEventListener('online',()=>{if(meta.token&&!blocked)schedule(200)});window.addEventListener('focus',()=>{if(meta.token&&!blocked&&!busy)schedule(200)})}
 return {start,create,connect,remove,disconnect,notify(){if(meta.token){if(status.includes('заполнено'))blocked=false;schedule()}},syncNow(){blocked=false;return sync({force:true})},flush(){if(meta.token&&!blocked&&!busy)void sync()},get info(){return {enabled:!!meta.token,busy,status,last,code:meta.token||null}},stop(){clearInterval(timerPoll);clearTimeout(timer)}}
}
