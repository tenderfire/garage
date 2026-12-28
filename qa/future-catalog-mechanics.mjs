// Actual GLBs and production service, motion and recipe modules.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../assets/three/three.module.js';
registerHooks({resolve(specifier,context,next){return specifier==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:next(specifier,context)}});
const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');
import {MeshoptDecoder} from '../assets/three/meshopt_decoder.module.js';
import {expansionVehicles} from '../catalog-expansion.js';
import {prepareService,liftContacts} from '../service.js';
import {cleanServiceSpec,validServiceSpec} from '../service-recipe.js';
import {prepareBed,cargoObject} from '../bed-cargo.js';
import {prepareWorkVehicle} from '../work-vehicles.js';
import {suspensionChoices,applyPhysicalSuspension} from '../service-lift-rack.js';
import {validateBackup} from '../local-backup.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
assert.equal(Object.keys(expansionVehicles).length,20);
for(const [id,cfg] of Object.entries(expansionVehicles)){
 assert(cfg.label&&cfg.category&&cfg.cloudLocalOnly,`${id} metadata`);
 assert(existsSync(`assets/thumbs/${id}.webp`),`${id} thumbnail missing`);
 const bytes=readFileSync(`assets/models/${id}.glb`), asset=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');const car=asset.scene;car.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(car),size=bounds.getSize(new T.Vector3());assert(size.x>0&&size.y>0&&size.z>0);
 const paint=[];let triangles=0;car.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;if(/^garage_paint(?:_|$)/.test(o.material?.name||''))paint.push(o);}});assert(paint.length>=3,`${id} paint surfaces`);
 const svc=prepareService(T,car,cfg.suspensionKeys);assert(svc.hasBay,`${id} accessible bay`);
 for(const [k,p] of svc.poses){const q=p.node.quaternion.clone(),pos=p.node.position.clone();svc.pose(k,1);assert(p.node.quaternion.angleTo(q)>.08||p.node.position.distanceTo(pos)>.04,`${id} opening ${k}`);svc.pose(k,0);assert(p.node.quaternion.angleTo(q)<1e-5&&p.node.position.distanceTo(pos)<1e-5,`${id} close ${k}`);}
 const wheels={front:[],rear:[]},meta={front:[],rear:[]};car.traverse(o=>{if(!/^Wheel_(?:FL|FR|RL|RR|F|[FR][2-9][LR])$/i.test(o.name))return;const ax=/^Wheel_F/i.test(o.name)?'front':'rear',bb=new T.Box3().setFromObject(o),s=bb.getSize(new T.Vector3()),p=o.getWorldPosition(new T.Vector3());wheels[ax].push(o);meta[ax].push({pos:p,r:Math.max(s.y,s.z)/2,width:s.x});assert(s.x>0&&s.y>0&&s.z>0);});
 const count=wheels.front.length+wheels.rear.length,pads=liftContacts(T,car,bounds,wheels,meta,id);
 if(cfg.wheel!==false){assert(count>=3,`${id} wheels`);assert(cfg.wheelChoices.length>1);assert.equal(pads?.length,4,`${id} pads`);assert(svc.suspension.length>=(cfg.allowThreeWheelLift?2:3),`${id} suspension`);}
 const choice=cfg.serviceChoices;assert(choice&&Object.keys(choice).length);const service=Object.fromEntries(Object.entries(choice).map(([k,a])=>[k,a.at(-1)]));assert(validServiceSpec(id,service));assert.deepEqual(cleanServiceSpec(id,service),service);assert(!validServiceSpec(id,{alien:'x'}));
 for(const k of svc.suspension){const choices=suspensionChoices(k);assert(choices.every(v=>choice[k.key]?.includes(v)),`${id} ${k.key} spec`);applyPhysicalSuspension(T,k,choices.at(-1));applyPhysicalSuspension(T,k,choices[0]);}
 if(cfg.cargoBay){const bed=prepareBed(T,car,cfg.cargoBay);assert(bed,`${id} cargo rig`);for(const [key,p] of Object.entries(bed.slots)){const box=cargoObject(T,'crate');box.scale.setScalar(bed.loadScale);box.position.copy(p);car.add(box);const bb=new T.Box3().setFromObject(box);assert(bb.min.y>=bed.floor-1e-5,`${id} cargo ${key}`);box.removeFromParent();}}
 const w=prepareWorkVehicle(T,car,id,asset.animations);assert(w&&w.part&&w.joints.size&&w.duration>0,`${id} work controller`);
 const rest=[...w.joints.values()].map(o=>[o,o.position.clone(),o.quaternion.clone(),o.scale.clone()]);let moved=false;for(let i=0;i<=30;i++){w.pose(i/30);car.updateMatrixWorld(true);moved ||= rest.some(([o,p,q,s])=>o.position.distanceTo(p)>.01||o.quaternion.angleTo(q)>.05||o.scale.distanceTo(s)>.03);assert(!w.bounds().isEmpty());}assert(moved,`${id} motion`);w.restore();assert(rest.every(([o,p,q,s])=>o.position.distanceTo(p)<1e-5&&o.quaternion.angleTo(q)<1e-5&&o.scale.distanceTo(s)<1e-5),`${id} restore`);
 const recipe={name:id,color:'#e44b43',wheels:{front:'original',rear:'original'},door:'original',extra:[],stickers:[],spray:[],service};validateBackup({schema:1,records:[{id:'sample00001',created:1,recipe}],completed:[],storyDone:[]},v=>v);
 console.log('TRANSPORT_MECHANICS_PASS',JSON.stringify({id,triangles,bytes:bytes.length,paint:paint.length,wheels:count,doors:svc.doors.length,suspension:svc.suspension.length,lift:pads?.length||0,extra:cfg.extras,work:w.label}));
}
