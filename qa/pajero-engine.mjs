import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../assets/three/three.module.js';
import {prepareService} from '../service.js';
import {prepareBase} from '../pajero/base.js';
import engine from '../pajero/engine.js';

registerHooks({resolve(s,c,n){return s==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:n(s,c);}});
const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');
const {MeshoptDecoder}=await import('../assets/three/meshopt_decoder.module.js');
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});

const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function parse(path){
 const b=readFileSync(new URL('../'+path,import.meta.url));
 const {scene}=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 return scene;
}
const templates=new Map(await Promise.all(['E00','S00'].map(async id=>[id,await parse('assets/pajero-workshop/'+id+'.glb')])));
const root=new T.Group();
const car=await parse('assets/models/pajero-iv-adapted.glb');
root.add(car);
const base=prepareBase(T,car);
const rig=prepareService(T,car,undefined,'pajero-iv-adapted');
const stock=rig.parts.battery;
const v=()=>new T.Vector3(), box=o=>new T.Box3().setFromObject(o);
const near=(a,b)=>a.distanceTo(b)<1e-6;
const abKey=['battery','batteryB'];
const state={service:{battery:'#dca944',coolantLevel:37}};
const completion=[], light=[], requested=[], collisions=new Map();
let phase='', segment=0, stop=0, frames=0, measure=true, token=0;
const aborted=new Error('left workshop');
const notify=[];
const station=engine({
 T,car,root,base,rig,state,
 model(id){
  requested.push(id);
  const scene=templates.get(id).clone(true), mats=new Map();
  scene.traverse(o=>{
   if(!o.isMesh)return;
   if(!mats.has(o.material)) mats.set(o.material,o.material.clone());
   o.material=mats.get(o.material);
  });
  return scene;
 },
 dispose:object=>object.removeFromParent(),
 focus:async()=>{},
 draw:()=>{},
 close:()=>notify.push('close'),
 sound:()=>{},
 lights:value=>light.push(value),
 serviced:key=>completion.push(key),
 commit({service}){for(const [key,value] of Object.entries(service))if(value)state.service[key]=value;else delete state.service[key];},
 async anim(ms,fn){
  const n=Math.max(2,Math.ceil(ms/33));
  const index=++segment, generation=token;
  await Promise.resolve();
  if(generation!==token) throw aborted;
  for(let i=0;i<=n;i++){
   const p=i/n;
   fn(p*p*(3-2*p));
   if(measure) checkHood();
   frames++;
   if(stop===index&&i===Math.floor(n/2)){
    token++;
    station.exit();
    throw aborted;
   }
  }
 },
});
const find=name=>root.getObjectByName(name);
const act=id=>{
 const action=station.actions().find(a=>a.id===id);
 assert(action,phase+' lacks '+id);
 return action;
};
const run=async id=>await act(id).run();
const colour=id=>find(id).children.find(o=>o.isMesh&&o.material.name==='coal').material.color.getHexString();
const tank=key=>find('Pajero_Level_'+key).scale.y;
const recordPose=o=>[o.parent,o.position.clone(),o.quaternion.clone()];
function restored(name,pose){
 const o=find(name);
 assert(o&&o.parent===pose[0]&&near(o.position,pose[1])&&o.quaternion.angleTo(pose[2])<1e-6,phase+' restore '+name);
}

function checkHood(){
 const moved=root.children.filter(o=>/^E0[18]$|^S09$|^S1[1357]$/.test(o.name));
 const cart=find('Pajero_Service_Cart');
 if(cart&&rig.amount('hood')<1) moved.push(...['S11','S13','S15','S17'].map(find).filter(Boolean));
 if(!moved.length) return;
 root.updateMatrixWorld(true);
 const tested=moved.map(o=>[o,box(o).expandByScalar(-.005)]).filter(([,bounds])=>!bounds.isEmpty());
 const tri=new T.Triangle();
 rig.parts.hood.traverseVisible(mesh=>{
  if(!mesh.isMesh) return;
  const relevant=tested.filter(([,b])=>box(mesh).intersectsBox(b));
  if(!relevant.length)return;
  const {index,attributes:{position}}=mesh.geometry;
  for(const [object,bounds] of relevant){
   for(let i=0;i<(index?.count??position.count);i+=3){
    for(const [j,point] of [tri.a,tri.b,tri.c].entries()){
     point.fromBufferAttribute(position,index?index.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld);
    }
    if(!bounds.intersectsTriangle(tri)) continue;
    const key=phase+' '+object.name+' '+mesh.name;
    if(!collisions.has(key)) collisions.set(key,[...object.getWorldPosition(v()).toArray()]);
    break;
   }
  }
 });
}
function closed(){
 assert.equal(rig.amount('hood'),0);
 assert.equal(root.children.length,1);
 assert.equal(station.actions().length,0);
}

station.sync();
assert.deepEqual(requested,[]);
assert.equal(stock.visible,true);
phase='enter';
await station.enter();
assert.deepEqual(requested,['E00','S00']);
assert.equal(stock.visible,false);
assert.equal(base.engineStock.visible,false);
assert.equal(rig.amount('hood'),1);
for(const [key,id] of Object.entries({battery:'E01',batteryB:'E08',oil:'E17',washer:'E22',coolant:'E24',brake:'E30'}))
 assert.equal(rig.parts[key].getObjectByName(id).name,id);
assert(find('E01').getWorldPosition(v()).x<0&&find('E08').getWorldPosition(v()).x>0);
const names=['E01','E02','E04','E05','E06','E07','E08','E09','E11','E12','E13','E14','E17','E22','E24'];
const poses=new Map(names.map(name=>[name,recordPose(find(name))]));
const engineCover=find('E16').children.find(o=>o.isMesh).material.color.getHexString();
const a=colour('E01'), b=colour('E08');
const drawer=act('cart').target[0];
const caster=find('S03'), casterWheel=caster.children.find(child=>child.isGroup);
assert(Math.abs(caster.rotation.y-Math.PI)<1e-6);
const rolledIn=casterWheel.rotation.x;
assert(rolledIn>20);
await run('cart');
assert(Math.abs(drawer.position.z-.31)<1e-6);
await run('cart');
assert.equal(drawer.position.z,0);

phase='B detailed';
await run('batteryB');
let unplug=act('unplug');
await unplug.individual(unplug.target.find(o=>o.name==='E06'));
assert(!near(find('E06').position,poses.get('E06')[1]));
restored('E08',poses.get('E08'));
restored('E12',poses.get('E12'));
await run('unplug');
const bolts=act('unfasten').target;
assert.equal(bolts.length,2);
assert(box(bolts[0]).distanceToPoint(box(bolts[1]).getCenter(v()))>.12);
await act('unfasten').individual(bolts[0]);
assert.equal(act('unfasten').target.length,1);
await act('unfasten').individual(bolts[1]);
assert(find('E09').quaternion.angleTo(poses.get('E09')[2])>1);
await run('swap-battery');
assert.deepEqual(state.service,{battery:'#dca944',batteryB:'#526c7c',coolantLevel:37});
assert.equal(colour('E01'),a);
assert.notEqual(colour('E08'),b);
assert.deepEqual(completion,['batteryB']);
assert.deepEqual(light,[true,false]);

phase='A fast';
const installedB=colour('E08');
await run('battery');
await run('swap-battery');
assert.equal(state.service.battery,'#526c7c');
assert.notEqual(colour('E01'),a);
assert.equal(colour('E08'),installedB);
assert.equal(find('E16').children.find(o=>o.isMesh).material.color.getHexString(),engineCover);
phase='A stock';
await run('battery');
await run('stock-battery');
assert.equal(colour('E01'),b);
assert(!Object.hasOwn(state.service,'battery'));
for(const [name,pose] of poses) restored(name,pose);

for(const key of ['washer','coolant','oil']){
 phase=key;
 await run('liquids');
 await run(key);
 const before=tank(key), others=Object.fromEntries(['washer','coolant','oil'].filter(k=>k!==key).map(k=>[k,tank(k)]));
 if(key==='coolant') assert(Math.abs(before-.085*.37)<1e-8,'saved coolant level restored');
 await run('prepare-liquid');
 const pour=act('pour'), stream=find('Pajero_Liquid_Stream');
 assert.equal(pour.target.name,'S09');
 pour.drag(1,120,0,false);
 assert.equal(tank(key),before,'wrong destination cannot fill');
 assert.equal(stream.visible,false);
 pour.drag(1,120,0,true);
 assert(tank(key)>before);
 assert(stream.visible);
 pour.cancelDrag();
 assert.equal(stream.visible,false);
 assert.equal(tank(key),before,'cancelled drag leaves level unchanged');
 pour.drag(.7,84,0,true);
 await run('pour');
 assert(tank(key)>before&&stream.visible===false,'release stops flow and retains aligned fill');
 await run('pour');
 assert(!station.actions().some(a=>a.id==='pour'));
 await run('finish-liquid');
 assert(completion.includes(key));
 assert.equal(state.service[key+'Level'],100);
 for(const [other,amount] of Object.entries(others)) assert.equal(tank(other),amount);
}
phase='exit';
await act('cart').individual(rig.parts.hood);
assert.equal(caster.rotation.y,0);
assert(casterWheel.rotation.x>rolledIn*1.9);
station.exit();
closed();
assert.deepEqual(notify,['close']);

phase='reopen';
await station.enter();
assert.equal(requested.filter(id=>id==='E00').length,1);
assert.equal(colour('E08'),installedB);
assert.equal(tank('coolant'),.085);
assert.equal(requested.filter(id=>id==='S00').length,2);
station.exit();
closed();

// Interrupt each motion segment of the longest battery route and each
// phase of the fluid route before the corresponding commit.
measure=false;
for(const route of ['battery','fluid']){
 phase='cancel '+route;
 const before={...state.service};
 let reached=false;
 for(let at=1;at<90;at++){
  await station.enter(route==='fluid'?{part:'washer'}:{part:'batteryB'});
  let call='swap-battery';
  if(route==='fluid'){
   call='prepare-liquid';
  }
  segment=0;
  stop=at;
  try {
   if(route==='fluid'){
    await run(call);
    await run('pour');
    await run('finish-liquid');
   }else await run(call);
   reached=true;
  }catch(error){
   assert.equal(error,aborted);
   closed();
   for(const [name,pose] of poses) restored(name,pose);
   if(route==='battery'&&state.service.batteryB!==before.batteryB) {
    // The only motion after a battery commit is the headlight check.
    assert.deepEqual(light.slice(-2),[true,false]);
    reached=true;
   } else assert.deepEqual(state.service,before);
  }
  stop=0;
  if(reached){
   station.exit();break;
  }
 }
 assert(reached,route+' all animated phases checked');
}
assert.equal(collisions.size,0,JSON.stringify([...collisions]));
console.log('PASS Pajero motor, independent batteries, three fluids, roll, cancellation and sampled hood clearance',{frames});
