import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {registerHooks} from 'node:module';
import path from 'node:path';import {pathToFileURL,fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),base=process.env.GARAGE_BASE||root;
const file=p=>pathToFileURL(path.join(base,p)).href;
registerHooks({resolve(specifier,ctx,next){if(specifier==='three')return {url:file('assets/three/three.module.js'),shortCircuit:true};return next(specifier,ctx);}});
import {diverseVehicles} from '../../vehicles-diverse.js';
import {prepareDiverseTrackMotion,prepareDiverseWorkVehicle} from '../../diverse-work-vehicles.js';
import {makeDiverseExtra} from '../../diverse-extras.js';
import {makeDiverseWheel,diverseWheelLabels} from '../../diverse-wheels.js';
const T=await import(file('assets/three/three.module.js')), {GLTFLoader}=await import(file('assets/three/GLTFLoader.js'));globalThis.self=globalThis;
const loader=new GLTFLoader(),reports=[];
let variants=0;
for(const[id,spec]of Object.entries(diverseVehicles)){
 const bytes=await fs.readFile(path.join(base,'assets/models',id+'.glb'));const car=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;car.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(car),paint=[];car.traverse(o=>{if(o.isMesh&&/^garage_paint/.test(o.material?.name||''))paint.push(o);});assert(paint.length>=3,id);
 for(const k of Object.keys(spec.doors))assert(car.getObjectByName(k),k);
 assert(car.getObjectByName('Service_Hood'));assert(car.getObjectByName('Service_Battery'));assert(car.getObjectByName('Service_CoolantCap'));assert(car.getObjectByName('Service_WasherCap'));
 for(const k of spec.suspensionKeys){const spring=car.getObjectByName('Service_Spring_'+k);assert(spring?.userData.garageReinforcedCoil===true,k);assert(car.getObjectByName('Service_Shock_'+k),k);}
 const wheels=[];car.traverse(o=>{if(/^Wheel_(F|FL|FR|RL|RR)$/.test(o.name))wheels.push(o)});
 if(id==='formula-electric')for(const w of wheels){const d=new T.Box3().setFromObject(w).getSize(new T.Vector3()),r=Math.max(d.y,d.z)/2;for(const type of spec.wheelChoices.slice(1)){const obj=makeDiverseWheel(T,id,r,d.x,type),bb=new T.Box3().setFromObject(obj);const s=bb.getSize(new T.Vector3());assert(Math.abs(s.x-d.x)<1e-5);assert(Math.abs(s.y-r*2)<1e-5);assert(Math.abs(s.z-r*2)<1e-5);variants++;assert(diverseWheelLabels[id][type]);}}
 const ctrl=prepareDiverseWorkVehicle(T,car,id);assert(ctrl);const rest=[...ctrl.joints.values()].map(o=>[o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]);let moved=false,minY=Infinity;
 for(let i=0;i<=48;i++){ctrl.pose(i/48);const bounds=ctrl.bounds();minY=Math.min(minY,bounds.min.y);moved ||= rest.some(([o,p,q,s])=>o.position.distanceTo(p)>.01||o.quaternion.angleTo(q)>.05||o.scale.distanceTo(s)>.03);}
 assert(moved,id);assert(minY>=-.011,id+' below-floor '+minY);ctrl.restore();assert(rest.every(([o,p,q,s])=>o.position.distanceTo(p)<1e-5&&o.quaternion.angleTo(q)<1e-5&&o.scale.distanceTo(s)<1e-5),id);
 for(const [t,pos] of Object.entries(spec.extraMounts||{})){const x=makeDiverseExtra(T,id,t);assert(x&&x.children.length&&x.position.distanceTo(new T.Vector3(...pos))<1e-6&&x.userData.extra===t);}
 if(id==='alpine-snowcat'){const m=prepareDiverseTrackMotion(T,car,id);assert(m);let a=car.getObjectByName('TrackShoe_R_00'),c=car.getObjectByName('TrackShoe_L_00'),rp=a.position.clone(),lp=c.position.clone();m.move([.4,.15]);assert(a.position.distanceTo(rp)>.1&&c.position.distanceTo(lp)>.1);assert(Math.abs(a.position.z-c.position.z)>.1);m.dispose();assert(a.position.distanceTo(rp)<1e-6&&c.position.distanceTo(lp)<1e-6);let batches=0;car.traverse(o=>{if(o.isInstancedMesh&&o.userData.trackSide!==undefined)batches++;});assert(batches>=4);}
 reports.push({id,bytes:bytes.length,size:b.getSize(new T.Vector3()).toArray(),paint:paint.length,wheels:wheels.length,work:ctrl.label,minY});console.log('PASS',id,JSON.stringify(reports.at(-1)));
}
assert.equal(variants,12);console.log('PASS all 4; 12 exact-envelope tyre variants; 49 work poses per model');
