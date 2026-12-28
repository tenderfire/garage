// Real GLB geometry regression. Run from repository directory. Node image
// decoding is stubbed only for texture surfaces; actual meshes, pivots, meshopt
// and production clone/driving code run unchanged. Not a physical AR test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../assets/three/three.module.js';
registerHooks({resolve(specifier,context,next){return specifier==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:next(specifier,context);}});
const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');
import {MeshoptDecoder} from '../assets/three/meshopt_decoder.module.js';
import {cloneAssembled,visibleBounds} from '../ar-live/assembled.mjs?v=44-ar-catalog';
import {drivingRig} from '../ar-live/ar-driving.mjs';
import {newVehicles} from '../vehicles-v12.js';
import {makeSwampTow} from '../swamp-tow.js';
import {makeBoatTow} from '../boat-tow.js';
import {makeDetailedTow} from '../tow-detail.js';
import {prepareExcavator} from '../excavator.js';
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const raw=readFileSync('game.js','utf8').match(/const names=\[([^;]+)\];/)[1];
const ids=[...new Set([...raw.matchAll(/'([^']+)'/g)].map(m=>m[1]).concat(Object.keys(newVehicles)))];
const load=async id=>{const b=readFileSync('assets/models/'+id+'.glb');return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');};
function wheelsOf(car){
 car.updateMatrixWorld(true);
 const groups={front:[],rear:[]},meta={front:[],rear:[]},nodes=[];
 const regex=/wheel_(fl|fr|rl|rr|f|[fr][2-9][lr])$/i;
 car.traverse(o=>{if(regex.test(o.name))nodes.push(o)});
 for(const o of nodes){let nested=false;for(let p=o.parent;p;p=p.parent)if(nodes.includes(p)){nested=true;break;}if(nested)continue;
  const k=/wheel_(fl|fr|f|f[2-9][lr])$/i.test(o.name)?'front':'rear';
  groups[k].push(o);const size=new T.Box3().setFromObject(o).getSize(new T.Vector3()); meta[k].push({currentR:Math.max(size.y,size.z)/2});
 }
 return {wheelGroups:groups,wheelMeta:meta};
}
function run(rig,targets,limit=.04){
 const d=rig.driver,prior={...d.state};assert(d.route(targets),'no route for '+JSON.stringify(targets));
 let maxSteer=0,ticks=0;
 let eachWheel=rig.wheels.map(w=>w.roll.rotation.x),rollTravel=0,trackMotion=rig.trackMotion?.mesh.geometry?.attributes.position?.array.slice(),shoe=rig.trackMotion?.mesh.getObjectByName?.('TrackShoe_R_00'),shoeRest=shoe?.position.clone();
 while(d.path.length&&ticks++<14000){
  rig.apply(.04,true);assert(Number.isFinite(d.state.x+d.state.z+d.state.yaw));
  assert(rig.zone.contains(d.state));
  rig.wheels.forEach((w,i)=>{maxSteer=Math.max(maxSteer,Math.abs(w.steer.rotation.y));rollTravel+=Math.abs(Math.atan2(Math.sin(w.roll.rotation.x-eachWheel[i]),Math.cos(w.roll.rotation.x-eachWheel[i])));eachWheel[i]=w.roll.rotation.x;});
 }
 assert(!d.path.length,'route timed out');
 assert.notEqual(d.reason,'limit','hit virtual edge after planner accepted');
 assert(Math.hypot(d.state.x-prior.x,d.state.z-prior.z)>.02,'model stationary');
 const last=targets.at(-1),error=Math.hypot(d.state.x-last.x,d.state.z-last.z);
 assert(error<limit,'endpoint error '+error+' at '+JSON.stringify(d.state));
 if(rig.wheels.length)assert(rollTravel>.15,'no genuine wheel rolled');
 if(trackMotion)assert(trackMotion.some((v,i)=>Math.abs(v-rig.trackMotion.mesh.geometry.attributes.position.array[i])>1e-5),'track shoes did not move');if(shoeRest)assert(shoe.position.distanceTo(shoeRest)>1e-5,'snowcat shoes did not move');
 return {error,maxSteer,rollTravel,ticks};
}
function disposeCar(car){const g=new Set(),m=new Set(),tx=new Set();car.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const a of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){m.add(a);for(const t of Object.values(a))if(t?.isTexture)tx.add(t)}});tx.forEach(t=>t.dispose());g.forEach(a=>a.dispose());m.forEach(a=>a.dispose())}
function buildRig(car,id,trailer=null,override=null){
 const assembly={car,...(override||wheelsOf(car)),trailer};
 const snapshot=cloneAssembled(assembly),before=new Map(snapshot.wheels.map(w=>[w.o,w.o.matrixWorld.clone()]));
 const rig=drivingRig(snapshot.model,snapshot.wheels,newVehicles[id]?.arSteerDegrees??(id==='forklift'?45:33),{vehicleId:id,bodyBounds:snapshot.bodyBounds,tow:snapshot.tow});
 assert(rig,`no rig ${id}`);
 rig.apply(0,true);snapshot.model.updateMatrixWorld(true);
 for(const [w,p] of before)assert(w.matrixWorld.elements.every((v,i)=>Math.abs(v-p.elements[i])<1e-5),`wheel matrix changed on creation ${w.name}`);
 return {snapshot,rig,dispose(){rig.dispose();snapshot.dispose();}};
}
const rows=[];let failures=[];
for(const id of ids){
 const asset=await load(id);if(id==='tracked-excavator')prepareExcavator(T,asset.scene,asset.animations);
 try{
  const r=buildRig(asset.scene,id),{rig,snapshot}=r;
  assert.notEqual(rig.kind,'rigid',id+' lost real wheel or track articulation');
  const count=rig.wheels.length;
  assert.equal(count,snapshot.wheels.length);
  const pos={...rig.driver.state},roll=rig.wheels.map(w=>w.roll.rotation.x);
  const a=run(rig,[{x:pos.x,z:.24}]);
  // Straight route's tyre angle equals actual traversed distance/radius,
  // modulo whole turns; the source GLB has never been altered.
  for(const [i,w] of rig.wheels.entries()){const expected=(rig.driver.state.z-pos.z)/w.radius,angle=w.roll.rotation.x-roll[i];assert(Math.abs(Math.atan2(Math.sin(angle-expected),Math.cos(angle-expected)))<.02,id+' rolling radius mismatch');}
  const b=run(rig,[{x:.18,z:.35},{x:.27,z:.20},{x:.17,z:.03}]),c=run(rig,[{x:-.20,z:-.18}]);
  if(count)assert(Math.max(b.maxSteer,c.maxSteer)>.01,id+' failed steering');
  if(id==='parcel-trike')assert.equal(count,3);
  if(id==='tundra-6x6'||id==='atlas-planet-lab')assert.equal(count,6);
  if(id==='tipper-dump-truck'||id==='shaman-8x8')assert.equal(count,8);
  rows.push({id,kind:rig.kind,count,errorMm:Math.round(Math.max(a.error,b.error,c.error)*1000),ticks:a.ticks+b.ticks+c.ticks});r.dispose();
 }catch(error){failures.push([id,error.message]);console.error('FAIL',id,error.message)}
 disposeCar(asset.scene);
}
// All camping/accessory trailer geometries from the real production module.
const id='taiga-4x4',asset=await load(id),car=asset.scene;
for(const type of ['trailer','teardrop','expedition','caravan','bogtipper','lighttower','boattow']){
 const m=newVehicles[id].mounts;
 const trailer=type==='boattow'?makeBoatTow(T,m):['bogtipper','lighttower'].includes(type)?makeSwampTow(T,type,m):makeDetailedTow(T,type,m);
 trailer.userData.extra=type;trailer.position.set(0,...m.rear);car.add(trailer);car.updateMatrixWorld(true);
 try{
  const r=buildRig(car,id,trailer),{rig,snapshot}=r;assert(snapshot.tow&&rig.towPivot&&rig.zone.trailer,'trailer missing articulation');
  const sourcePose=trailer.getWorldPosition(new T.Vector3()),base=snapshot.model.scale.x;
  const a=run(rig,[{x:0,z:.22}]),b=run(rig,[{x:.15,z:.36},{x:.21,z:.42}]),c=run(rig,[{x:.16,z:.33}],.12);
  assert(Math.abs(rig.driver.state.trailerYaw-rig.driver.state.yaw)<rig.zone.trailer.maxAngle+.001);
  assert(snapshot.tow.wheels.every(w=>Math.abs(w.o.rotation.x)>.01),'trailer wheels do not roll');
  assert(base>.025,'trailer caused car scale shrink');
  assert(trailer.getWorldPosition(new T.Vector3()).distanceTo(sourcePose)<1e-9,'source trailer changed');
  rows.push({id:id+'+'+type,kind:'tow',count:rig.wheels.length+2,errorMm:Math.round(Math.max(a.error,b.error,c.error)*1000)});r.dispose();
 }catch(error){failures.push([type,error.message]);console.error('FAIL',type,error.message)}
 trailer.removeFromParent();disposeCar(trailer);
}
const fused=buildRig(car,'local-fused',null,{wheelGroups:{front:[],rear:[]},wheelMeta:{front:[],rear:[]}});assert.equal(fused.rig.kind,'rigid');assert.equal(fused.rig.wheels.length,0);run(fused.rig,[{x:.15,z:.28}]);fused.dispose();disposeCar(car);
console.log('AR_CATALOG',JSON.stringify({rows,failures}));assert.deepEqual(failures,[]);
