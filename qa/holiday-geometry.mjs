import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(specifier,ctx,next){if(specifier==='three')return {url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true};return next(specifier,ctx);}});
const T=await import('../assets/three/three.module.js'),{GLTFLoader}=await import('../assets/three/GLTFLoader.js'),{createHolidayMission}=await import('../mission-holiday.js');
globalThis.matchMedia=()=>({matches:false});
const b=await fs.readFile(new URL('../assets/models/city-midibus.glb',import.meta.url));
const stage=new T.Group();let targets,complete=false,check=false,samples=0,currentParcel=null;
const hits=new Map(),tmp=new T.Vector3();
function triangles(mesh){
 const g=mesh.geometry,a=g.attributes.position,index=g.index,n=index?index.count:a.count,result=[];
 for(let i=0;i<n;i+=3){
  const tri=new T.Triangle(...[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(a,index?index.getX(i+k):i+k).applyMatrix4(mesh.matrixWorld)));
  const bound=new T.Box3().setFromPoints([tri.a,tri.b,tri.c]);if(bound.max.z>=-4.4&&bound.min.z<=-2.7&&bound.min.y<1.35&&bound.max.y>.79)result.push({tri,bound});
 }
 return result;
}
let meshTriangles=[];
function checkParcel(){
 stage.updateMatrixWorld(true);const box=new T.Box3().setFromObject(currentParcel);box.min.y+=.003;box.max.x-=.001;box.min.x+=.001;box.max.z-=.001;box.min.z+=.001;
 for(const [n,ts] of meshTriangles)for(const t of ts){if(t.bound.intersectsBox(box)&&box.intersectsTriangle(t.tri)){if(!hits.has(n))console.log('FIRST',n,currentParcel.name,currentParcel.position.toArray(),'gift',box.min.toArray(),box.max.toArray(),'tri',t.tri.a.toArray(),t.tri.b.toArray(),t.tri.c.toArray());hits.set(n,(hits.get(n)||0)+1);break;}}samples++;
}
const ctx={stage,alive:true,busy:false,loadModel:()=>new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),''),useWorkshop(){},view(){return Promise.resolve()},anim:async(ms,fn)=>{for(let i=0;i<=120;i++){fn(i/120);if(check)checkParcel();}},targets(v){targets=v},step(){},announce(){},cue(){},sound(){},complete(){complete=true}};
await createHolidayMission(T,ctx);
await targets[0].onTap();
stage.updateMatrixWorld(true);
stage.getObjectByName('Holiday bus').traverse(o=>{if(o.isMesh)meshTriangles.push([o.name,triangles(o)])});
for(const name of ['Holiday red parcel','Holiday green parcel']){
 currentParcel=stage.getObjectByName(name);check=true;await targets.find(t=>t.object===currentParcel).onTap();check=false;
}
console.log('Cargo geometry samples',samples,'intersected mesh samples',Object.fromEntries(hits));
assert.equal(hits.size,0,'gift must not intersect vehicle during load');
await targets[0].onTap();assert(complete);
console.log('PASS holiday physical load');
