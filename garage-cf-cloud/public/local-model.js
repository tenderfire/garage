// Only two specifically prepared private GLBs are accepted. No model or image
// is included in this public module, nor sent back out from the browser.
export const LOCAL_SPECS=Object.freeze({
 'pajero-mk4-local':{size:1891540,sha:'c1887d69d97e54de25efee0e5652244133188aa7a00b228237d33263d050d47e'},
 'pajero-iii-local':{size:3250052,sha:'39c85768e85baed23ebecc095fdf4c1f711e7d8aa2a99f8318db4e9e93df1456'}
});
const ids=Object.keys(LOCAL_SPECS),dbName='garage-local-models-v1';
async function db(){return new Promise((resolve,reject)=>{
 let settled=false,r;
 const fail=e=>{if(settled)return;settled=true;clearTimeout(timer);reject(e)};
 const timer=setTimeout(()=>fail(new Error('Браузер не ответил на запрос к хранилищу')),6500);
 try{r=indexedDB.open(dbName,1);}catch(e){fail(e);return;}
 r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('models'))r.result.createObjectStore('models')};
 r.onsuccess=()=>{if(settled){r.result.close();return;}settled=true;clearTimeout(timer);resolve(r.result);};
 r.onerror=()=>fail(r.error||new Error('Хранилище недоступно'));
 r.onblocked=()=>fail(new Error('Хранилище занято другой вкладкой'));
})}
async function transact(mode,act){let d=await db();try{return await new Promise((resolve,reject)=>{let tx=d.transaction('models',mode),req=act(tx.objectStore('models'));let result;req.onsuccess=()=>result=req.result;tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Сохранение прервано'));})}finally{d.close()}}
export async function readLocalModel(id){if(!LOCAL_SPECS[id])return null;return transact('readonly',s=>s.get(id))}
export async function readLocalModels(){
 // One consistent read transaction: don't publish a partially hydrated catalog.
 const d=await db();try{return await new Promise((resolve,reject)=>{
  const tx=d.transaction('models','readonly'),store=tx.objectStore('models'),records={};
  const timer=setTimeout(()=>{try{tx.abort()}catch{}reject(new Error('Не удалось дочитать хранилище'));},6500);
  for(const id of ids){const req=store.get(id);req.onsuccess=()=>{records[id]=req.result};}
  tx.oncomplete=()=>{clearTimeout(timer);resolve(records)};
  tx.onerror=()=>{clearTimeout(timer);reject(tx.error||new Error('Хранилище недоступно'))};
  tx.onabort=()=>{clearTimeout(timer);reject(tx.error||new Error('Чтение хранилища прервано'))};
 });}finally{d.close()}
}
export async function saveLocalModel(id,blob,thumbnail=null){const spec=LOCAL_SPECS[id];if(!spec)throw Error('Неизвестная модель');return transact('readwrite',s=>s.put({blob,thumbnail,sha256:spec.sha},id))}
export async function saveLocalModels(records){return transact('readwrite',s=>{let last;for(const {id,blob,thumbnail=null} of records){const spec=LOCAL_SPECS[id];if(!spec)throw Error('Неизвестная модель');last=s.put({blob,thumbnail,sha256:spec.sha},id);}return last;})}
export async function validateLocalModel(file,required=null){const id=required||ids.find(n=>LOCAL_SPECS[n].size===file?.size),spec=LOCAL_SPECS[id];if(!file||!spec||file.size!==spec.size)throw new Error('Выберите один из двух подготовленных файлов Pajero (GLB).');const b=await file.arrayBuffer(),v=new DataView(b);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==b.byteLength)throw new Error('Файл GLB повреждён.');if(!crypto?.subtle)throw new Error('Откройте игру по защищённому адресу HTTPS.');const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');if(h!==spec.sha)throw new Error('Это другой файл. Нужен именно подготовленный Pajero.');return {id,blob:new Blob([b],{type:'model/gltf-binary'})}}
export async function parseLocalBundle(buffer){const a=LOCAL_SPECS[ids[0]],b=LOCAL_SPECS[ids[1]];if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==12+a.size+b.size)throw Error('Получен неполный набор личных машин.');const v=new DataView(buffer);if(v.getUint32(0,true)!==0x324d4750||v.getUint32(4,true)!==a.size||v.getUint32(8,true)!==b.size)throw Error('Неверный формат набора личных машин.');return Promise.all([validateLocalModel(new Blob([buffer.slice(12,12+a.size)]),ids[0]),validateLocalModel(new Blob([buffer.slice(12+a.size)]),ids[1])]);}
