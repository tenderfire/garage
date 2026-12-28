import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import {registerHooks} from 'node:module';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),base=process.env.GARAGE_BASE||root;
const file=p=>pathToFileURL(path.resolve(base,p)).href;
registerHooks({resolve(specifier,ctx,next){if(specifier==='three')return {url:file('assets/three/three.module.js'),shortCircuit:true};return next(specifier,ctx);}});
import {futureSpecialVehicles} from '../../future-special-vehicles.js';import {prepareFutureSpecialWork} from '../../future-special-work.js';
const T=await import(file('assets/three/three.module.js')),{GLTFLoader}=await import(file('assets/three/GLTFLoader.js'));
const loader=new GLTFLoader(),corner=['FL','FR','RL','RR'];const box=o=>new T.Box3().setFromObject(o);
for(const [id,spec] of Object.entries(futureSpecialVehicles)){
 const b=await fs.readFile(path.join(root,'assets/models',id+'.glb'));const car=(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;car.updateMatrixWorld(true);
 const wheels=corner.map(k=>car.getObjectByName('Wheel_'+k)),bb=wheels.map(box);
 assert(wheels.every(Boolean));for(const b of bb)assert(Math.abs(b.min.y)<.004,'wheel floor '+b.min.y);
 for(const k of corner){assert(car.getObjectByName('Service_Spring_'+k).userData.garageReinforcedCoil===true);assert(car.getObjectByName('Service_Jack_'+k));assert(car.getObjectByName('Service_Shock_'+k));}
 for(const k of ['Hood','Battery','CoolantCap','WasherCap','OilCap','Door_FL','Door_FR','Door_REAR'])assert(car.getObjectByName('Service_'+k),k);
 const ctrl=prepareFutureSpecialWork(T,car,id);assert(ctrl);
 const rest=new Map([...ctrl.joints.entries()].map(([n,o])=>[n,[o.position.clone(),o.quaternion.clone(),o.scale.clone()]]));
 let minGround=Infinity,minLoad=Infinity,maxReach=0,maxPinError=0,maxGrabErr=0,minTelescopicOverlap=Infinity;
 for(let i=0;i<=200;i++){const p=i/200;ctrl.pose(p);
  if(id!=='port-container-lifter'){
   for(const k of corner){const foot=box(ctrl.joints.get('Work_Foot_'+k));minGround=Math.min(minGround,foot.min.y);assert(foot.min.y>=-.008,'stabilizer below floor');for(const w of bb)assert(!foot.intersectsBox(w),'stabilizer intersects wheel @'+i);}
  }
  if(id==='atlas-crane'){
    for(const [k,s] of [['L',1],['R',-1]]){
     const boom=ctrl.joints.get('Work_Boom'),rod=ctrl.joints.get('Work_Rod_'+k);
     const pin=boom.localToWorld(new T.Vector3(s*.255,.02,.78)),end=rod.localToWorld(new T.Vector3(0,.44,0));maxPinError=Math.max(maxPinError,pin.distanceTo(end));
    }
    const boom=ctrl.joints.get('Work_Boom'),ext=ctrl.joints.get('Work_Extension');
    const localZ=(mesh,parent)=>{const a=mesh.geometry.attributes.position,arr=[];for(let i=0;i<a.count;i++){const p=new T.Vector3().fromBufferAttribute(a,i);arr.push(parent.worldToLocal(mesh.localToWorld(p)).z)}return [Math.min(...arr),Math.max(...arr)];};
    const outer=boom.children.find(o=>o.isMesh&&o.material.name==='Equipment');
    const inner=ext.children.find(o=>o.isMesh&&o.material.name==='Satin');
    const ov=localZ(outer,boom),iv=localZ(inner,boom);minTelescopicOverlap=Math.min(minTelescopicOverlap,Math.min(ov[1],iv[1])-Math.max(ov[0],iv[0]));
    const hook=ctrl.joints.get('Work_Hook'),up=new T.Vector3(0,1,0).applyQuaternion(hook.getWorldQuaternion(new T.Quaternion()));assert(up.y>.99999,'hook gravity');maxReach=Math.max(maxReach,box(hook).max.y);
  }else if(id==='port-container-lifter'){
   const load=ctrl.joints.get('Work_Container'),deck=ctrl.joints.get('Work_Spreader'),cargo=box(load);if(load.visible)minLoad=Math.min(minLoad,cargo.min.y);
   if(p>.28&&p<.75){const grip=box(deck);maxGrabErr=Math.max(maxGrabErr,Math.abs((grip.min.y+.16)-(cargo.max.y+.06)));assert(Math.abs(grip.getCenter(new T.Vector3()).z-cargo.getCenter(new T.Vector3()).z)<.08,'container alignment');}
   maxReach=Math.max(maxReach,cargo.max.y);
  }else{
   const load=ctrl.joints.get('Work_RescueLoad');if(load.visible)minLoad=Math.min(minLoad,box(load).min.y);
   if(p>=.46&&p<=.76){const point=ctrl.joints.get('Work_Claw').localToWorld(new T.Vector3(0,-.04,-.36));maxGrabErr=Math.max(maxGrabErr,point.distanceTo(load.getWorldPosition(new T.Vector3())));}
   maxReach=Math.max(maxReach,box(load).max.y);
  }
 }
 ctrl.restore();for(const[n,o]of ctrl.joints){const [p,q,s]=rest.get(n);assert(o.position.distanceTo(p)<1e-6&&o.quaternion.angleTo(q)<1e-6&&o.scale.distanceTo(s)<1e-6,'restore '+n);}
 if(id!=='port-container-lifter')assert(minGround<.03,'stabilizer ground gap');
 if(id==='atlas-crane')assert(minTelescopicOverlap>.10&&maxReach>3.7&&maxPinError<.007,'pin geometry '+maxPinError);
 else assert(minLoad>=-.004&&maxReach>1.8&&maxGrabErr<.10,'grab geometry '+JSON.stringify({minLoad,maxReach,maxGrabErr}));
 console.log('PASS',id,JSON.stringify({bytes:b.length,poses:201,minGround:Number.isFinite(minGround)?minGround:null,minLoad:Number.isFinite(minLoad)?minLoad:null,maxReach,maxPinError,maxGrabErr,minTelescopicOverlap:Number.isFinite(minTelescopicOverlap)?minTelescopicOverlap:null}));
}
