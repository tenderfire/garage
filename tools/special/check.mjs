import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import {registerHooks} from 'node:module';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const base=process.env.GARAGE_BASE||root;const file=p=>pathToFileURL(path.resolve(base,p)).href;
registerHooks({resolve(specifier,ctx,next){if(specifier==='three')return {url:file('assets/three/three.module.js'),shortCircuit:true};return next(specifier,ctx);}});
import {specialVehicles} from '../../vehicles-special.js';import {prepareSpecialWorkVehicle} from '../../special-work-vehicles.js';
const T=await import(file('assets/three/three.module.js')),{GLTFLoader}=await import(file('assets/three/GLTFLoader.js'));
const loader=new GLTFLoader(),corner=['FL','FR','RL','RR'];const box=o=>new T.Box3().setFromObject(o);
for(const [id,spec] of Object.entries(specialVehicles)){
 const b=await fs.readFile(path.join(base,'assets/models',id+'.glb'));const car=(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;car.updateMatrixWorld(true);
 const wheels=corner.map(k=>car.getObjectByName('Wheel_'+k)),bb=wheels.map(box);
 assert(wheels.every(Boolean));for(const b of bb)assert(Math.abs(b.min.y)<.003,'wheel floor');
 for(const k of corner){assert(car.getObjectByName('Service_Spring_'+k).userData.garageReinforcedCoil===true);assert(car.getObjectByName('Service_Jack_'+k));}
 for(const k of ['Hood','Battery','CoolantCap','WasherCap','OilCap','Door_FL','Door_FR','Door_REAR'])assert(car.getObjectByName('Service_'+k),k);
 const ctrl=prepareSpecialWorkVehicle(T,car,id);assert(ctrl);
 const rest=new Map([...ctrl.joints.entries()].map(([n,o])=>[n,[o.position.clone(),o.quaternion.clone(),o.scale.clone()]]));
 let minGround=Infinity,minWheelGap=Infinity,maxReach=0;
 for(let i=0;i<=100;i++){ctrl.pose(i/100);
  if(id==='city-midibus'){
   const a=box(ctrl.joints.get('Work_BusDoorFront')),b=box(ctrl.joints.get('Work_BusDoorRear'));assert(!a.intersectsBox(b),'bus leaves overlap @'+i);
  }else if(id==='municipal-sweeper'){
   for(const k of ['L','R']){const a=box(ctrl.joints.get('Work_Brush_'+k));minGround=Math.min(minGround,a.min.y);assert(a.min.y>=-.002,'brush penetrates floor @'+i);
    for(const w of bb){assert(!a.intersectsBox(w),'brush intersects wheel @'+i);minWheelGap=Math.min(minWheelGap,Math.hypot(Math.max(0,a.min.x-w.max.x,w.min.x-a.max.x),Math.max(0,a.min.y-w.max.y,w.min.y-a.max.y),Math.max(0,a.min.z-w.max.z,w.min.z-a.max.z)));}}
   assert(box(ctrl.joints.get('Work_Suction')).min.y>=-.002,'intake below road');
  }else{
   const basket=ctrl.joints.get('Work_Basket'),boom=ctrl.joints.get('Work_Boom'),rod=ctrl.joints.get('Work_RamRod');
   const up=new T.Vector3(0,1,0).applyQuaternion(basket.getWorldQuaternion(new T.Quaternion()));assert(up.y>.999999,'basket level');
   rod.children[0].geometry.computeBoundingBox();const end=rod.localToWorld(new T.Vector3(0,rod.children[0].geometry.boundingBox.max.y,0)),clevis=boom.localToWorld(new T.Vector3(0,-.12,-.76));
   assert(end.distanceTo(clevis)<.004,'boom pin at '+i+' err='+end.distanceTo(clevis));
   for(const k of corner){const foot=box(ctrl.joints.get('Work_Foot_'+k));minGround=Math.min(minGround,foot.min.y);assert(foot.min.y>=-.008,'stabilizer below floor');for(const w of bb)assert(!foot.intersectsBox(w),'stabilizer intersects wheel @'+i);}
   maxReach=Math.max(maxReach,box(basket).max.y);
  }
 }
 ctrl.restore();for(const[n,o]of ctrl.joints){const [p,q,s]=rest.get(n);assert(o.position.distanceTo(p)<1e-6&&o.quaternion.angleTo(q)<1e-6&&o.scale.distanceTo(s)<1e-6,'restore '+n);}
 if(id==='municipal-sweeper')assert(minGround<.065,'deployed brush gap');
 if(id==='utility-cherry-picker')assert(minGround<.016&&maxReach>3.7,'stabilizers touch road, basket raises');
 console.log('PASS',id,JSON.stringify({bytes:b.length,wheels:4,poses:101,minGround:Number.isFinite(minGround)?minGround:null,minWheelGap:Number.isFinite(minWheelGap)?minWheelGap:null,maxReach}));
}
