const DB='garage-toy-scans-v1',STORE='meshes';
async function open(){return new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);r.onblocked=()=>no(Error('Хранилище занято другой вкладкой'));})}
async function tx(mode,fn){const db=await open();try{return await new Promise((ok,no)=>{const t=db.transaction(STORE,mode),r=fn(t.objectStore(STORE));let v;r.onsuccess=()=>v=r.result;t.oncomplete=()=>ok(v);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error||Error('Хранилище недоступно'));})}finally{db.close();}}
export const listMeshes=()=>tx('readonly',s=>s.getAll());
export async function saveMesh(mesh,name){const id=crypto.randomUUID();await tx('readwrite',s=>s.put({id,name,created:Date.now(),positions:mesh.positions,normals:mesh.normals,colors:mesh.colors,stats:mesh.stats}));return id;}
export const removeMesh=id=>tx('readwrite',s=>s.delete(id));
export function glb(mesh){
 const arrays=[mesh.positions,mesh.normals,mesh.colors],len=arrays.reduce((s,a)=>s+a.byteLength,0);
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<arrays[0].length;i++) {let k=i%3;min[k]=Math.min(min[k],arrays[0][i]);max[k]=Math.max(max[k],arrays[0][i]);}
 let offset=0;const bufferViews=arrays.map(a=>{let b={buffer:0,byteOffset:offset,byteLength:a.byteLength,target:34962};offset+=a.byteLength;return b});
 const json={asset:{version:'2.0',generator:'Garage local visual hull'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],meshes:[{primitives:[{attributes:{POSITION:0,NORMAL:1,COLOR_0:2},material:0}]}],materials:[{pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.8}}],buffers:[{byteLength:len}],bufferViews,accessors:arrays.map((a,i)=>({bufferView:i,componentType:5126,count:a.length/3,type:'VEC3',...(i===0?{min,max}:{})}))};
 const enc=new TextEncoder().encode(JSON.stringify(json)),padded=(enc.length+3)&~3,total=12+8+padded+8+len;
 const out=new Uint8Array(total),v=new DataView(out.buffer);v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,total,true);v.setUint32(12,padded,true);v.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+padded);out.set(enc,20);v.setUint32(20+padded,len,true);v.setUint32(24+padded,0x004e4942,true);offset=28+padded;
 for(const a of arrays){out.set(new Uint8Array(a.buffer,a.byteOffset,a.byteLength),offset);offset+=a.byteLength;}
 return new Blob([out],{type:'model/gltf-binary'});
}
