// Fleet transfer regression: actual vehicle triangles against the moving
// battery/jug's conservative inset AABB, at every fourth 60Hz sample.
// Excludes the 0.30m mount/cap vicinity (intentional seating/contact). It is
// not a substitute for exact moving mesh overlap or visual review.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../assets/three/three.module.js';
registerHooks({resolve(specifier,context,next){return specifier==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:next(specifier,context)}});
const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');
import {MeshoptDecoder} from '../assets/three/meshopt_decoder.module.js';
import {newVehicles} from '../vehicles-v12.js';
import {extractFusedVinish,addVinishLuggageTub} from '../fused-vinish.js';
import {prepareVinishSuspension,prepareVinishCargo} from '../vinish-service.js';
import {prepareService,exchangeServicePart,fillServiceLiquid,serviceLiquid} from '../service.js';
import {servicePath,serviceCarryWaypoints} from '../service-motion.js';
import {makeServiceCart,cargoProp,transferCabinCargo} from '../service-cart.js';
import {prepareBed,bedCargoRoute} from '../bed-cargo.js';
import {suspensionSample,suspensionChoices} from '../service-lift-rack.js';
import {uazCartPose,uazBatteryPath,uazPourOptions} from '../uaz-cab-service.js';
import {bayLayout,baySideCartPose,bayPourOptions,bayFluidScale} from '../service-bay-layout.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const vec=(x,y,z)=>new T.Vector3(x,y,z),near=(a,b)=>a.distanceTo(b)<1e-6;
const pts=[vec(0,0,0),vec(0,1,0),vec(1,1,0),vec(1,0,0)];
const fillet=servicePath(T,pts),hard=servicePath(T,pts,{round:()=>false});
assert(fillet.length<hard.length&&fillet.segments.length>hard.segments.length);
assert(near(fillet.point(0),pts[0])&&near(fillet.point(1),pts.at(-1)));
for(let i=1;i<fillet.segments.length;i++)assert(fillet.segments[i-1].curve.getTangent(1).dot(fillet.segments[i].curve.getTangent(0))>.999);
let lockReached=false;await serviceCarryWaypoints(T,{points:pts.map(p=>({p})),anim:async(ms,fn)=>{for(let i=0;i<=32;i++)fn(i/32)},round:(_,i)=>i!==1,pose:p=>{lockReached||=near(p,pts[1])}});assert(lockReached);
const ids=[...new Set([...readFileSync('game.js','utf8').match(/const names=\[([^;]+)\];/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]).concat(Object.keys(newVehicles)))];
let frames=0,batteries=0,fluids=0,suspensions=0,beds=0,cargo=0,poseCount=0;
const box=o=>new T.Box3().setFromObject(o);
const targetIds=ids;
for(const id of targetIds){
 const b=readFileSync('assets/models/'+id+'.glb'),asset=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 const root=new T.Group(),car=asset.scene;root.add(car);root.updateMatrixWorld(true);
 extractFusedVinish(T,car,id);addVinishLuggageTub(T,car,id);prepareVinishSuspension(T,car,id);
 const cfg=newVehicles[id]||{},vinishBed=prepareVinishCargo(T,car,id),rig=prepareService(T,car,cfg.suspensionKeys,id);
 const cb=box(car);const moving=[];
 let checkPart=null,checkTool=null, checkHits=new Map();
 function trackBattery(){
   const live=checkTool?(checkTool.parent===root?[checkTool]:[]):root.children.filter(o=>o.userData.serviceMoving==='battery'||o.userData.serviceRemoved==='battery');
   if(!live.length)return;
   for(const part of live){
    if(part.getWorldPosition(new T.Vector3()).distanceTo(checkPart.getWorldPosition(new T.Vector3()))<.30)continue;
    const bb=box(part).expandByScalar(-.006);
    if(bb.isEmpty())continue;
    car.traverseVisible(o=>{
     if(!o.isMesh)return;
     for(let p=o;p;p=p.parent)if(p===checkPart)return;
     if(!box(o).intersectsBox(bb))return;
     const ga=o.geometry, ps=ga.attributes.position, idx=ga.index;
     const triangle=new T.Triangle(), m=o.matrixWorld;
     for(let i=0;i<(idx?.count||ps.count);i+=3){
      triangle.a.fromBufferAttribute(ps,idx?idx.getX(i):i).applyMatrix4(m);
      triangle.b.fromBufferAttribute(ps,idx?idx.getX(i+1):i+1).applyMatrix4(m);
      triangle.c.fromBufferAttribute(ps,idx?idx.getX(i+2):i+2).applyMatrix4(m);
      if(bb.intersectsTriangle(triangle)){checkHits.set(o.name,[...(checkHits.get(o.name)||[]),[part.userData.serviceMoving?'next':'old',...part.position.toArray().map(x=>Math.round(x*100)/100)]]);break;}
     }
    });
   }
 }

 const anim=async(ms,fn)=>{const n=Math.max(1,Math.ceil(ms/16));for(let i=0;i<=n;i++){let p=i/n;fn(p*p*(3-2*p));for(const o of root.children){assert(o.position.toArray().every(Number.isFinite),id+' finite position');assert(o.quaternion.toArray().every(Number.isFinite),id+' finite orientation')}frames++;if(checkPart&&i%4===0){root.updateMatrixWorld(true);trackBattery();}}};
 for(const [k,p] of rig.poses){const pos=p.node.position.clone(),q=p.node.quaternion.clone();await anim(400,t=>rig.pose(k,t));await anim(400,t=>rig.pose(k,1-t));assert(near(pos,p.node.position)&&q.angleTo(p.node.quaternion)<1e-5,id+' pose restore '+k);poseCount++;}
 rig.pose('hood',1);if(rig.cabInside){rig.pose('fl',1);rig.pose('seat',1)}
 const keys=['battery',...Object.keys(serviceLiquid)].filter(k=>rig.parts[k]);
 if(keys.length){
  const c=makeServiceCart(T,'bay',keys,null,{compactBay:rig.cabInside,fluidScale:k=>bayFluidScale(id,k)});root.add(c.group);
  const setCart=(side)=>{if(rig.cabInside){const p=uazCartPose(T,side);c.group.position.copy(p.position);c.group.rotation.y=p.rotation;}else if(bayLayout(id)?.side){const p=baySideCartPose(T,car,rig,c.group,bayLayout(id).side);c.group.position.copy(p.position);c.group.rotation.y=p.rotation;}else {c.group.rotation.y=cfg.frontHingedHood?Math.PI/2:0;c.group.position.set(0,0,0);root.updateMatrixWorld(true);c.group.position.set(-.08,0,cfg.frontHingedHood?cb.max.z-box(c.group).min.z+.16:cb.max.z+.68);}root.updateMatrixWorld(true);c.roll(0);};
  setCart('fl');
  if(rig.parts.battery){const node=rig.parts.battery;checkPart=node;const pos=node.position.clone(),q=node.quaternion.clone(),rest=c.point('battery');await exchangeServicePart(T,{car,node,root,anim,replacementKey:'battery',showAt:rest,incomingAt:rest,discardAt:c.group.localToWorld(vec(c.tools.get('battery').userData.restPosition[0],.266,0)),discardApproach:c.group.localToWorld(vec(0,0,(c.group.worldToLocal(car.getWorldPosition(new T.Vector3())).z>0?-1:1)*.57)).sub(c.group.getWorldPosition(new T.Vector3())),discardParent:c.group,finishColour:'#dba53e',frontHingedHood:!!cfg.frontHingedHood,baySide:bayLayout(id)?.side||0,withdrawPath:rig.cabInside?uazBatteryPath(T,node.getWorldPosition(new T.Vector3())):null});assert(node.visible&&near(node.position,pos)&&node.quaternion.angleTo(q)<1e-5,id+' battery restore');batteries++;checkPart=null;if(id==='uaz-390995-combi-original') {assert([...checkHits.keys()].every(k=>k==='UAZ_Gasket_fixed_near_glass_L_garage_glass_gasket'));console.log('CONSERVATIVE_CAB_GASKET_CONTACT',id,checkHits.get('UAZ_Gasket_fixed_near_glass_L_garage_glass_gasket')?.length||0);}else assert.equal(checkHits.size,0,id+' battery transit '+JSON.stringify([...checkHits]));}
  for(const k of Object.keys(serviceLiquid).filter(k=>rig.parts[k])){let side=k==='washer'?'fr':'fl';if(rig.cabInside){rig.pose('fl',+(side==='fl'));rig.pose('fr',+(side==='fr'));rig.pose('seat',+(k==='coolant'));rig.pose('hood',+(k==='oil'));}setCart(side);
   const o=rig.parts[k],tool=c.tools.get(k);const from=c.point(k),p=o.position.clone(),q=o.quaternion.clone(),rest=tool.position.clone();checkPart=o;checkTool=tool;checkHits.clear();await fillServiceLiquid(T,{cap:o,kind:k,root,anim,tool,from,returnTo:from,...(rig.cabInside?uazPourOptions(T,side,k):bayPourOptions(T,id,k,o))});assert(near(o.position,p)&&o.quaternion.angleTo(q)<1e-5&&tool.parent===c.group&&near(tool.position,rest),id+' fluid restore '+k);fluids++;if(id==='uaz-390995-combi-original'&&k==='washer'){assert([...checkHits.keys()].every(k=>k==='UAZ_Interior_interior_dash_charcoal'));console.log('CONSERVATIVE_CAB_DASH_CONTACT',id,k,checkHits.get('UAZ_Interior_interior_dash_charcoal')?.length||0);}else assert.equal(checkHits.size,0,id+' '+k+' transit '+JSON.stringify([...checkHits]));checkPart=checkTool=null;checkHits.clear();
  }
  c.dispose();
 }
 rig.restore();
 car.position.y=.75;root.updateMatrixWorld(true);
 for(const part of rig.suspension){const node=part.node,rest=node.position.clone(),q=node.quaternion.clone(),h=node.getWorldPosition(new T.Vector3()),side=Math.sign(h.x)||1,at=h.clone();at.x=side<0?cb.min.x-.9:cb.max.x+.9;at.y=.9;
  const choices=suspensionChoices(part),replacement=suspensionSample(T,part,choices.at(-1));await exchangeServicePart(T,{car,node,root,anim,replacementKey:part.key,sideways:true,showAt:at,incomingAt:at,replacementMesh:replacement});assert(node.visible&&near(node.position,rest)&&node.quaternion.angleTo(q)<1e-5,id+' suspension restore '+part.key);suspensions++;
 }
 car.position.y=0;root.updateMatrixWorld(true);rig.pose('tail',1);
 const bed=prepareBed(T,car,vinishBed||cfg.cargoBay);
 if(bed)for(const [slot,target] of Object.entries(bed.slots)){const start=vec(cb.max.x+1.4,.92,bed.rear-.3),route=bedCargoRoute(T,car,bed,slot,start);assert(route.length>2&&near(route.at(-1),target));let end;await serviceCarryWaypoints(T,{points:route.map(p=>({p})),anim,round:p=>p.x>cb.max.x+.52||p.z<cb.min.z-.52,pose:p=>{end=p;}});assert(near(end,target));beds++;}
 if(rig.parts.tail&&!bed){const prop=cargoProp(T,'crate');root.add(prop);const start=vec(cb.max.x+1.1,.93,cb.min.z-.65),opening=vec(0,.85,cb.min.z+.10),end=opening.clone().add(vec(0,0,.45)),quat=new T.Quaternion(),turned=new T.Quaternion().setFromAxisAngle(vec(0,1,0),Math.PI/2);
 await transferCabinCargo(T,{object:prop,start,end,opening,outerZ:cb.min.z-.48,loadedQuaternion:quat,cartQuaternion:turned,isLoading:true,anim});assert(near(prop.position,end));
 await transferCabinCargo(T,{object:prop,start:end,end:start,opening,outerZ:cb.min.z-.48,loadedQuaternion:quat,cartQuaternion:turned,isLoading:false,anim});assert(near(prop.position,start));cargo++;}
 console.log('SERVICE_PASS',id,rig.suspension.length,keys.join(','),bed?Object.keys(bed.slots).length:0);
}
const cart=makeServiceCart(T,'bay',['battery','oil','washer','coolant']);cart.roll(0);for(let i=1;i<=12;i++){cart.group.position.x=i*.03;cart.roll()}assert(cart.wheels.every(w=>Math.abs(w.rotation.z+(.36/.075))<1e-6));for(let i=11;i>=0;i--){cart.group.position.x=i*.03;cart.roll()}assert(cart.wheels.every(w=>Math.abs(w.rotation.z)<1e-6));
console.log(JSON.stringify({models:targetIds.length,batteries,fluids,suspensions,beds,cargo,poseCount,frames},null,2));
