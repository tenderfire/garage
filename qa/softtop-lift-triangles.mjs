import {readFileSync} from 'node:fs';import {registerHooks} from 'node:module';import * as T from '../assets/three/three.module.js';registerHooks({resolve(s,c,n){return s==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:n(s,c)}});const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');const {MeshoptDecoder}=await import('../assets/three/meshopt_decoder.module.js');const {makeServiceLift}=await import('../service.js');globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});const b=readFileSync('assets/models/soft-top-4x4.glb'),{scene:car}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');car.updateMatrixWorld(true);const ray=new T.Raycaster(),meshes=[],wheel=[];car.traverse(o=>{if(/^wheel_(fl|fr|rl|rr)$/i.test(o.name)){const p=o.getWorldPosition(new T.Vector3()),s=new T.Box3().setFromObject(o).getSize(new T.Vector3());wheel.push({pos:p,r:Math.max(s.y,s.z)/2,width:s.x});}if(o.isMesh){for(const m of Array.isArray(o.material)?o.material:[o.material])m.side=T.DoubleSide;meshes.push([o,new T.Box3().setFromObject(o)]);}});
function hit(x,z){ray.set(new T.Vector3(x,-.2,z),new T.Vector3(0,1,0));ray.far=1.05;return ray.intersectObjects(meshes.filter(([o,b])=>b.min.x<=x&&b.max.x>=x&&b.min.z<=z&&b.max.z>=z).map(([o])=>o),false)[0]}
const good=o=>o&&/^Service_Underbody_Detail_underbody_(frame_charcoal|dark_steel|brushed_steel)$/.test(o.object.name);
const {liftContacts}=await import('../service.js');const {carveVinishWheelWells}=await import('../vinish-wheel-clearance.js');const {extractFusedVinish,addVinishLuggageTub}=await import('../fused-vinish.js');const {prepareVinishSuspension}=await import('../vinish-service.js');const g={front:[],rear:[]},meta={front:[],rear:[]};const box=new T.Box3().setFromObject(car);extractFusedVinish(T,car,'soft-top-4x4');addVinishLuggageTub(T,car,'soft-top-4x4');car.traverse(o=>{if(!/wheel_(fl|fr|rl|rr)$/i.test(o.name))return;const k=/wheel_(fl|fr)$/i.test(o.name)?'front':'rear',pos=car.worldToLocal(o.getWorldPosition(new T.Vector3())),s=new T.Box3().setFromObject(o).getSize(new T.Vector3());g[k].push(o);meta[k].push({pos,r:Math.max(s.y,s.z)/2,width:s.x});});carveVinishWheelWells(T,car,'soft-top-4x4',meta,1.04);prepareVinishSuspension(T,car,'soft-top-4x4');
const {makeDetailedOffroadWheel,detailedOffroadWidth,detailedOffroadRatio,DETAILED_OFFROAD_CHOICES}=await import('../offroad-wheels.js');
const pads=liftContacts(T,car,box,g,meta,'soft-top-4x4');const rig=makeServiceLift(T,pads,box),rm=[];rig.group.traverse(o=>{if(o.isMesh)rm.push(o)});
const meshesOf=o=>{const a=[];o.traverse(m=>{if(m.isMesh)a.push(m);});return a;};
const gap=(a,b)=>Math.max(a.min.x-b.max.x,b.min.x-a.max.x,a.min.y-b.max.y,b.min.y-a.max.y,a.min.z-b.max.z,b.min.z-a.max.z);
const rayseg=new T.Ray(),ip=new T.Vector3(),vtmp=new T.Vector3();
function triList(o,clip){const result=[],a=o.geometry.attributes.position,i=o.geometry.index;const n=i?i.count:a.count;
 let p=[new T.Vector3(),new T.Vector3(),new T.Vector3()];for(let j=0;j<n;j+=3){for(let k=0;k<3;k++)p[k].fromBufferAttribute(a,i?i.getX(j+k):j+k).applyMatrix4(o.matrixWorld);const bb=new T.Box3().setFromPoints(p);if(!clip||bb.intersectsBox(clip))result.push({p:p.map(v=>v.clone()),b:bb});}return result;}
function segHit(a,b,t){vtmp.copy(b).sub(a);const len=vtmp.length();if(len<1e-10)return false;rayseg.set(a,vtmp.multiplyScalar(1/len));return !!rayseg.intersectTriangle(t[0],t[1],t[2],false,ip)&&ip.distanceTo(a)<=len+1e-8;}
function intersect(a,b,boxA,boxB){const aa=triList(a,boxB),bb=triList(b,boxA);for(const x of aa)for(const y of bb){if(!x.b.intersectsBox(y.b))continue;for(let k=0;k<3;k++)if(segHit(x.p[k],x.p[(k+1)%3],y.p)||segHit(y.p[k],y.p[(k+1)%3],x.p))return true;}return false;}
let total=0,nonSeparated=0,collisions=[];
for(const type of DETAILED_OFFROAD_CHOICES){
 const ws=[];let ride=0;
 for(const key of ['front','rear'])for(let i=0;i<meta[key].length;i++){
  const m=meta[key][i],orig=g[key][i];let o=orig;
  if(type!=='original'){o=makeDetailedOffroadWheel(T,m.r*detailedOffroadRatio('soft-top-4x4',type),detailedOffroadWidth('soft-top-4x4',m.width),type,'soft-top-4x4');const q=new T.Box3().setFromObject(o),s=q.getSize(new T.Vector3()),stockY=new T.Box3().setFromObject(orig).max.y;if(s.y-stockY>.008)ride=Math.max(ride,s.y-stockY+.018);o.position.set(m.pos.x+Math.sign(m.pos.x)*Math.max(0,(s.x-m.width)/2),-q.min.y,m.pos.z);}
  else{o.position.y=m.pos.y-new T.Box3().setFromObject(o).min.y;}ws.push({o,meshes:meshesOf(o),base:o.position.y,parented:type==='original'});
 }
 ride=Math.max(0,ride);let minPad=Infinity,actual=0,over=0,first=null;
 for(const [swing,contact,lift] of [...Array.from({length:41},(_,i)=>[i/40,0,0]),...Array.from({length:21},(_,i)=>[1,i/20,0]),...Array.from({length:21},(_,i)=>[1,1,.86*i/20])]){
  // The in-game wheel world height is lift + its grounded radius. Ride raises body only.
  car.position.y=0;car.updateMatrixWorld(true);for(const w of ws){w.o.position.y=w.base+lift;w.o.updateWorldMatrix(true,true);}
  rig.pose(swing,lift,ride,contact);const rb=rm.map(o=>[o,new T.Box3().setFromObject(o,true)]);
  for(const w of ws){const wb=new T.Box3().setFromObject(w.o,true);let wm;
   for(const [o,b] of rb){total++;const d=gap(b,wb);if(o.geometry.type==='CylinderGeometry'&&Math.abs(o.geometry.parameters.radiusTop-.096)<1e-6&&swing===1&&contact===1)minPad=Math.min(minPad,d);
    if(!b.intersectsBox(wb))continue;nonSeparated++;over++;wm??=w.meshes.map(m=>[m,new T.Box3().setFromObject(m,true)]);for(const [m,mb] of wm){if(!b.intersectsBox(mb))continue;if(intersect(o,m,b,mb)){actual++;first??={swing,contact,lift,rig:o.geometry.type,mat:o.material.color.getHexString(),wheel:m.name};break;}}
   }
  }
 }
 if(actual)collisions.push({type,actual,first});console.log(type,{ride,minPad,over,actual,first});
 for(const w of ws)if(w.parented){w.o.position.y=w.base;w.o.updateMatrixWorld(true);}
}
console.log({total,nonSeparated,collisions});if(collisions.length)process.exitCode=1;