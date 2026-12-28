// Verify the exact recovered GLB through Three.js and the live service module.
// Run from project root, optional GARAGE_BASE to point to a pristine checkout.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {pathToFileURL,fileURLToPath} from 'node:url';import {registerHooks} from 'node:module';
import {futureCivilVehicles} from '../../future-civil-vehicles.js';import {prepareFutureCivilWorkVehicle,makeFutureCivilExtra} from '../../future-civil-work.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),base=path.resolve(process.env.GARAGE_BASE||root);
const url=p=>pathToFileURL(path.join(base,p)).href;
registerHooks({resolve(spec,ctx,next){if(spec==='three')return{url:url('assets/three/three.module.js'),shortCircuit:true};return next(spec,ctx)}});
globalThis.self=globalThis;
const T=await import(url('assets/three/three.module.js')), {GLTFLoader}=await import(url('assets/three/GLTFLoader.js')), {prepareService}=await import(url('service.js'));
const loader=new GLTFLoader();
let doorChecks=0,cargoChecks=0,bayChecks=0;
function inside(o,target){for(;o;o=o.parent)if(o===target)return true;return false}
function box(o){return new T.Box3().setFromObject(o)}
for(const [id,s] of Object.entries(futureCivilVehicles)){
 const kinds=s.suspensionKeys; const binary=await fs.readFile(path.join(root,'assets/models',id+'.glb'));
 const {scene}=await loader.parseAsync(binary.buffer.slice(binary.byteOffset,binary.byteOffset+binary.byteLength),'');
 scene.updateWorldMatrix(true,true);
 const rig=prepareService(T,scene,kinds);assert(rig.hasBay,id);assert.equal(rig.suspension.length,kinds.length);assert.equal(rig.doors.length,3);
 const wheels=kinds.map(k=>scene.getObjectByName('Wheel_'+k));
 for(const k of kinds)assert(scene.getObjectByName('Service_Jack_'+k));
 for(const w of wheels)assert(Math.abs(box(w).min.y)<.012,'wheel floor '+box(w).min.y);
 const ray=new T.Raycaster();
 const raycast=(from,dir)=>{ray.set(from,dir);return ray.intersectObject(scene,true).find(h=>h.object.visible);};
 rig.pose('hood',1);scene.updateWorldMatrix(true,true);
 for(const k of ['battery','coolant','washer']){const part=rig.parts[k],b=box(part),c=b.getCenter(new T.Vector3());
  const hit=raycast(new T.Vector3(c.x,4,c.z),new T.Vector3(0,-1,0));assert(hit&&inside(hit.object,part),id+' bay '+k+' '+hit?.object.name);bayChecks++;
 }
 rig.pose('hood',0);
 for(const d of ['fl','fr','tail'])for(let i=0;i<16;i++){
  rig.pose(d,i/15);const b=box(rig.parts[d]);for(const w of wheels){assert(!b.intersectsBox(box(w)),id+' door-wheel '+d+' '+i);doorChecks++};
 } 
 for(const d of ['fl','fr','tail'])rig.pose(d,0);
 rig.pose('tail',1);
 const cargo=s.cargoBay;
 for(const slot of Object.values(cargo.slots))for(const x of [-.12,0,.12])for(const dy of [.06,.15,.25]){
  const p=new T.Vector3(slot[0]+x*cargo.loadScale,slot[1]+dy*cargo.loadScale,slot[2]);
  const start=p.clone();start.z=cargo.rear-.8;
  const len=p.z-start.z,hit=raycast(start,new T.Vector3(0,0,1));assert(!hit||hit.distance>=len-.008,id+' cargo lane '+hit?.object.name);cargoChecks++;
 }
 rig.restore();
 const ctrl=prepareFutureCivilWorkVehicle(T,scene,id);assert(ctrl);
 const rest=[...ctrl.joints.values()].map(o=>[o,o.position.clone(),o.quaternion.clone()]);
 let moved=false;for(let i=0;i<=40;i++){ctrl.pose(i/40);const b=ctrl.bounds();assert(b.min.y>-.012,id+' work floor');moved||=rest.some(([o,p,q])=>o.position.distanceTo(p)>.03||o.quaternion.angleTo(q)>.1);}
 assert(moved);
 if(ctrl.joints.has('Future_Load')){const load=ctrl.joints.get('Future_Load'),claw=ctrl.joints.get('Future_Claw');
  ctrl.pose(.09);const start=load.getWorldPosition(new T.Vector3());
  for(const p of [.09,.20,.43,.57,.72,.93]){ctrl.pose(p);assert(load.getWorldPosition(new T.Vector3()).distanceTo(claw.localToWorld(new T.Vector3(0,-.22,0)))<.003,id+' payload grip '+p);}
  ctrl.pose(.48);const dest=load.getWorldPosition(new T.Vector3());assert(dest.distanceTo(start)>.18,id+' payload transfer');ctrl.pose(.52);assert(dest.distanceTo(load.getWorldPosition(new T.Vector3()))<.001,id+' load remains docked');ctrl.pose(.97);assert(start.distanceTo(load.getWorldPosition(new T.Vector3()))<.001,id+' returns load to dock');
 }
 ctrl.restore();for(const [o,p,q] of rest){assert(o.position.distanceTo(p)<1e-6&&o.quaternion.angleTo(q)<1e-6,id+' work restore')}
 for(const [t,pos] of Object.entries(s.extraMounts)){const ext=makeFutureCivilExtra(T,id,t);assert(ext);assert.equal(ext.userData.extra,t);assert(ext.position.distanceTo(new T.Vector3(...pos))<1e-8);const b=box(ext);assert(b.getSize(new T.Vector3()).length()>.15);}
 console.log('PASS',id,binary.length,'bytes',rig.doors.length,'doors',rig.suspension.length,'struts','work joints',ctrl.joints.size);
}
console.log('PASS',doorChecks,'door-wheel poses',cargoChecks,'cargo lanes',bayChecks,'hood targets');
