import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../assets/three/three.module.js';
import {wheelWithdrawal,wheelInsertion,liftedTransfer,axialTransfer,transferEase} from '../work-motion.js';
import {expansionVehicles} from '../catalog-expansion.js';
import {prepareWorkVehicle,WORK_VEHICLES} from '../work-vehicles.js';
registerHooks({resolve(specifier,context,next){return specifier==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:next(specifier,context)}});
const {WORKSHOP_CLEAR_HEIGHT}=await import('../workshop.js');
const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');
import {MeshoptDecoder} from '../assets/three/meshopt_decoder.module.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
function close(a,b){assert(a.distanceTo(b)<1e-7);}
function sweep(path,start,end){
 close(path.getPoint(0),start);close(path.getPoint(1),end);
 const points=Array.from({length:513},(_,i)=>path.getPoint(i/512));
 assert(points.every(p=>[p.x,p.y,p.z].every(Number.isFinite)));
 let angles=[];
 for(let i=1;i<points.length-1;i++){const u=points[i].clone().sub(points[i-1]),v=points[i+1].clone().sub(points[i]);if(u.length()>.00001&&v.length()>.00001)angles.push(u.angleTo(v));}
 assert(Math.max(...angles)<.25,'non-tangent join '+Math.max(...angles));
 return points;
}
for(const side of [-1,1])for(const z of [-1.7,1.47]){
 const hub=V(side*.85,.62,z),edge=hub.clone().add(V(side*.53,0,0)),rest=V(side*2.24,.39,z+Math.sign(z)*1.55);
 const r=wheelWithdrawal(T,hub,edge,rest),ps=sweep(r.path,hub,rest);
 for(let i=0;i<ps.length;i++){let p=ps[i],distance=i/512*r.path.getLength();assert(p.y>=rest.y-1e-8);if(distance<.53-1e-5)assert(Math.abs(p.z-z)<1e-7&&Math.abs(p.y-.62)<1e-7);else assert(Math.abs(p.x)>=Math.abs(edge.x)-1e-8);if(distance>=r.airborne+1e-6)assert(Math.abs(p.y-rest.y)<1e-8);}
 for(const start of [V(side*1.85,.405,z+.83),V(side*1.85,1.22,z-1.28)]){
  const outside=hub.clone().add(V(side*.56,0,0)),q=wheelInsertion(T,start,outside,hub);const pts=sweep(q,start,hub);
  for(const p of pts)if(Math.abs(p.x)<Math.abs(outside.x)-1e-4)assert(Math.abs(p.z-hub.z)<1e-5&&Math.abs(p.y-hub.y)<1e-5);
 }
}
for(const z of [-.4,.15,.45]){
 const start=V(-1.65,1.35,z),end=V(0,2.08,z+.15),safe=2.42;
 const ps=sweep(liftedTransfer(T,start,end,safe),start,end);
 for(const p of ps)if(p.x>start.x+1e-5&&p.x<end.x-1e-5)assert(p.y>=safe-1e-8,'rim crossing');
}
const socket=V(-.64,.67,1.85),edge=socket.clone().add(V(0,.035,.29)),rest=V(-1.42,.6123,1.64);
sweep(axialTransfer(T,socket,edge,rest,V(-1.08,.94,2.04)),socket,rest);
assert.equal(transferEase(0),0);assert.equal(transferEase(1),1);
console.log('MISSION_TRANSFER_PATHS_PASS');
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
let count=0;
for(const id of [...Object.keys(expansionVehicles),...Object.keys(WORK_VEHICLES)]){
 const bytes=readFileSync('assets/models/'+id+'.glb'),asset=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const rig=prepareWorkVehicle(T,asset.scene,id,asset.animations);assert(rig,id);
 rig.restore();const nodes=[...rig.joints.values()],initial=nodes.map(o=>[o.position.clone(),o.quaternion.clone(),o.scale.clone()]);
 let peakY=0,largestStep=0,maxVisibleStep=0,movement=0,previous=initial,previousVisibility=nodes.map(o=>o.visible);
 for(let i=0;i<=256;i++){
  rig.pose(i/256);asset.scene.updateMatrixWorld(true);peakY=Math.max(peakY,new T.Box3().setFromObject(asset.scene).max.y);
  for(const [j,o] of nodes.entries()){
   assert([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),...o.matrixWorld.elements].every(Number.isFinite),id+' '+o.name+' '+i);
   const delta=Math.max(o.position.distanceTo(previous[j][0]),o.quaternion.angleTo(previous[j][1]),o.scale.distanceTo(previous[j][2]));largestStep=Math.max(largestStep,delta);if(o.visible&&previousVisibility[j])maxVisibleStep=Math.max(maxVisibleStep,delta);
   movement=Math.max(movement,o.position.distanceTo(initial[j][0]),o.quaternion.angleTo(initial[j][1]),o.scale.distanceTo(initial[j][2]));
  }
  previous=nodes.map(o=>[o.position.clone(),o.quaternion.clone(),o.scale.clone()]);previousVisibility=nodes.map(o=>o.visible);
 }
 assert(peakY+.30<WORKSHOP_CLEAR_HEIGHT,id+' high-bay clearance '+peakY);assert(movement>.01,id);assert(maxVisibleStep<.40,id+' visible transform jump '+maxVisibleStep);rig.restore();
 for(const [i,o] of nodes.entries())assert(o.position.distanceTo(initial[i][0])<1e-5&&o.quaternion.angleTo(initial[i][1])<1e-5&&o.scale.distanceTo(initial[i][2])<1e-5,id+' failed restore '+o.name);
 console.log('FULL_WORK_SWEEP',JSON.stringify({id,peakY,headroom:WORKSHOP_CLEAR_HEIGHT-peakY,joints:nodes.length,frames:257,largestStep,maxVisibleStep,movement}));
 count++;
}
assert.equal(count,25);
