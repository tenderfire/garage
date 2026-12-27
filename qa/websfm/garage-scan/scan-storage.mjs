// Shared local-only static scanned-GLB catalog. Main garage can use this module
// without touching LOCAL_SPECS/private Pajeros or ordinary cloud publications.
async function dbAction(mode,fn){const db=await new Promise((ok,no)=>{const r=indexedDB.open('garage-websfm-toys-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('toys',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('storage busy'))});try{return await new Promise((ok,no)=>{const t=db.transaction('toys',mode),r=fn(t.objectStore('toys'));let out;r.onsuccess=()=>out=r.result;t.oncomplete=()=>ok(out);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||Error('storage unavailable'))})}finally{db.close()}}
export const listScans=()=>dbAction('readonly',s=>s.getAll())
export const readScan=id=>dbAction('readonly',s=>s.get(id))
export const deleteScan=id=>dbAction('readwrite',s=>s.delete(id))
export async function saveScan(blob){if(!(blob instanceof Blob)||blob.size<20||blob.size>35*1024*1024)throw Error('invalid size');const v=new DataView(await blob.slice(0,12).arrayBuffer());if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==blob.size)throw Error('invalid GLB');const id=crypto.randomUUID();await dbAction('readwrite',s=>s.put({id,created:Date.now(),blob,kind:'static-scan',public:false,editable:false}));return id}
