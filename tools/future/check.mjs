import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';import {registerHooks} from 'node:module';
import {futureVehicles} from '../../future-vehicles.js';import {prepareFutureWorkVehicle,prepareFutureTrackMotion,makeFutureExtra} from '../../future-work.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),base=process.env.GARAGE_BASE||root,file=p=>pathToFileURL(path.join(base,p)).href;
registerHooks({resolve(specifier,ctx,next){if(specifier==='three')return {url:file('assets/three/three.module.js'),shortCircuit:true};return next(specifier,ctx);}});
const T=await import(file('assets/three/three.module.js')),{GLTFLoader}=await import(file('assets/three/GLTFLoader.js'));globalThis.self=globalThis;
const loader=new GLTFLoader();
for(const[id,spec]of Object.entries(futureVehicles)){
 const bytes=await fs.readFile(path.join(root,'assets/models',id+'.glb'));const car=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;car.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(car),paint=[];car.traverse(o=>{if(o.isMesh&&/^garage_paint/.test(o.material?.name||''))paint.push(o);});assert(paint.length>=3,id);
 for(const k of Object.keys(spec.doors))assert(car.getObjectByName(k),k);
 for(const n of ['Service_Hood','Service_Battery','Service_CoolantCap','Service_WasherCap'])assert(car.getObjectByName(n),id+' '+n);
 for(const k of spec.suspensionKeys){const spring=car.getObjectByName('Service_Spring_'+k);assert(spring?.userData.garageReinforcedCoil===true,k);assert(car.getObjectByName('Service_Shock_'+k),k);assert(car.getObjectByName('Service_Jack_'+k),k);}
 const wheels=[];car.traverse(o=>{if(/^Wheel_(F|FL|FR|RL|RR)$/.test(o.name))wheels.push(o)});assert.equal(wheels.length,spec.wheel?4:0);
 const ctrl=prepareFutureWorkVehicle(T,car,id);assert(ctrl);const rest=[...ctrl.joints.values()].map(o=>[o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]);let moved=false,minY=Infinity;
 for(let i=0;i<=64;i++){ctrl.pose(i/64);minY=Math.min(minY,ctrl.bounds().min.y);moved ||= rest.some(([o,p,q,s])=>o.position.distanceTo(p)>.01||o.quaternion.angleTo(q)>.05||o.scale.distanceTo(s)>.03);}
 assert(moved,id);assert(minY>=-.025,id+' below-floor '+minY);ctrl.restore();assert(rest.every(([o,p,q,s])=>o.position.distanceTo(p)<1e-5&&o.quaternion.angleTo(q)<1e-5&&o.scale.distanceTo(s)<1e-5),id);
 for(const [t,pos] of Object.entries(spec.extraMounts||{})){const x=makeFutureExtra(T,id,t);assert(x&&x.children.length&&x.position.distanceTo(new T.Vector3(...pos))<1e-6&&x.userData.extra===t);}
 if(id==='tunnel-borer'){const m=prepareFutureTrackMotion(T,car,id);assert(m);let a=car.getObjectByName('TrackShoe_R_00'),c=car.getObjectByName('TrackShoe_L_00'),rp=a.position.clone(),lp=c.position.clone();m.move([.4,.15]);assert(a.position.distanceTo(rp)>.1&&c.position.distanceTo(lp)>.1);assert(Math.abs(a.position.z-c.position.z)>.1);m.dispose();assert(a.position.distanceTo(rp)<1e-6&&c.position.distanceTo(lp)<1e-6);let batches=0;car.traverse(o=>{if(o.isInstancedMesh&&o.userData.futureTrackSide!==undefined)batches++;});assert(batches>=4);}
 console.log('PASS',id,JSON.stringify({bytes:bytes.length,size:b.getSize(new T.Vector3()).toArray(),paint:paint.length,wheels:wheels.length,minY,work:ctrl.label}));
}
