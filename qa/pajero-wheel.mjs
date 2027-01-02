import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import * as T from '../assets/three/three.module.js';

registerHooks({resolve(s,c,next){return s==='three'?{url:new URL('../assets/three/three.module.js',import.meta.url).href,shortCircuit:true}:next(s,c);}});
const {GLTFLoader}=await import('../assets/three/GLTFLoader.js');
const {MeshoptDecoder}=await import('../assets/three/meshopt_decoder.module.js');
const {prepareService}=await import('../service.js');
const {prepareBase}=await import('../pajero/base.js');
const {makeWheel,wheelParts}=await import('../pajero/tyre.js?v=57');
const {default:createWheelWorkshop}=await import('../pajero/wheel.js');
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function scene(path) {
 const b=await readFile(new URL('../assets/'+path,import.meta.url));
 return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
}
const assets=new Map(await Promise.all(['F00','W20','W40','W00','W10','D00','J00','T00'].map(async id=>[id,await scene(`pajero-workshop/${id}.glb`)])));
const shared=new WeakSet();
function remember(o) { o.traverse(child=>{if(child.isMesh)shared.add(child.geometry);}); }
for(const o of assets.values()) remember(o);
const car=await scene('models/pajero-iv-adapted.glb');
remember(car);
const root=new T.Group(); root.add(car); root.updateMatrixWorld(true);
const rubber = ['FL','FR','RL','RR'].map(key=>car.getObjectByName('Wheel_'+key+'_Tire_Rubber'));
const originalBounds = rubber.map(o=>new T.Box3().setFromObject(o,true));
const base = prepareBase(T,car);
const tread=rubber[0].geometry;
for(const [i,w] of rubber.entries()){
 assert.equal(w.geometry,tread,'one shared tread across the two axles');
 const box=new T.Box3().setFromObject(w,true);
 for(const end of ['min','max'])assert.ok(box[end].distanceTo(originalBounds[i][end])<.0001,'stock tyre bounds');
}
const v=tread.attributes.position;
const crown=[];
for(let i=0;i<v.count;i++){
 const radius=Math.hypot(v.getY(i),v.getZ(i));
 assert.ok(radius<=.36601&&radius>.2479);
 if(Math.abs(v.getX(i))<.001)crown.push(radius);
}
assert.ok(Math.max(...crown)-Math.min(...crown)>.008,'actual tread relief');
remember(car);
const wheelGroups={front:[],rear:[]},wheelMeta={front:[],rear:[]};
for(const axle of ['front','rear'])for(const side of ['L','R']) {
 const original=car.getObjectByName(`Wheel_${axle[0].toUpperCase()+side}`);
 const pos=car.worldToLocal(original.getWorldPosition(new T.Vector3()));
 wheelGroups[axle].push(original);
 wheelMeta[axle].push({original,pos,r:.366,stockOffset:pos.y,currentOffset:.366,currentX:pos.x});
}
const state={wheels:{front:'original',rear:'original'},service:{},extra:[]};
const history=[],hit=[];
let lift=0,ride=0,raises=0,closed=false;
const radius=type=>type==='pajero-mt'?.4014:type==='pajero-road'?.38815:.366;
const ctx={T,root,car,wheelGroups,wheelMeta,state,base,rig:prepareService(T,car,undefined,'pajero-iv-adapted'),
 ready:id=>assets.has(id),model(id) {
  const o=assets.get(id).clone(true);
  o.traverse(c=>{if(c.isMesh)c.material=Array.isArray(c.material)?c.material.map(m=>m.clone()):c.material.clone();});
  return o;
 },dispose(o){
  if(!o)return;
  o.removeFromParent();
  o.traverse(c=>{if(c.isMesh){if(!shared.has(c.geometry))c.geometry.dispose();for(const m of [c.material].flat())m.dispose();}});
 },
 lift:()=>lift,ride:()=>ride,draw(){},sound(){},focus:async()=>{},hit:o=>hit.push(o.name),
 raise:async()=>{raises++;await ctx.adjustLift(.84);},
 adjustLift:async y=>{lift=y;car.position.y=lift+ride;root.updateMatrixWorld(true);},
 lower:async()=>{await ctx.adjustLift(0);},close(){closed=true;},
 axleY(axle,type){const r=radius(type),other=radius(state.wheels[axle==='front'?'rear':'front']);return r-Math.max(r,other)+.366;},
 commit(patch){
  history.push(structuredClone(patch));
  for(const [k,v] of Object.entries(patch.service)) { if(v===null)delete state.service[k];else state.service[k]=v; }
  Object.assign(state.wheels,patch.wheels);
  ride=Math.max(...Object.values(state.wheels).map(radius))-.366;
  for(const axle of ['front','rear'])for(const [i,m] of wheelMeta[axle].entries()) {
   const type=state.wheels[axle],prev=wheelGroups[axle][i];
   if(prev!==m.original)ctx.dispose(prev);else prev.visible=false;
   const wheel=type==='original'?m.original:makeWheel(ctx,type,state.service[axle==='front'?'rimFront':'rimRear'],Math.sign(m.pos.x));
   car.add(wheel);wheel.visible=true;wheel.position.copy(m.pos);wheel.position.y=radius(type)-ride;
   wheelGroups[axle][i]=wheel;m.currentOffset=radius(type);
  }
  car.position.y=lift+ride;root.updateMatrixWorld(true);
 },
 async anim(_,callback){for(let i=0;i<=12;i++){callback(i/12);root.updateMatrixWorld(true);}},
};
const workshop=createWheelWorkshop(ctx);
const ids=()=>workshop.actions().map(a=>a.id);
function checkStand() {
 const stand=root.getObjectByName('Подставка для снятого колеса');
 const tray=stand.getObjectByName('Hardware tray'), wrench=root.getObjectByName('Трещотка с головкой');
 const wheel=root.children.find(o=>o.name==='PajeroWheel'||/^Wheel_[FR][LR]$/.test(o.name));
 const tyre=wheelParts(wheel)?.tyre??wheel.getObjectByName(wheel.name+'_Tire_Rubber');
 const box=o=>new T.Box3().setFromObject(o,true);
 const pad=box(tray),tool=box(wrench),tire=box(tyre);
 const center=wheel.getWorldPosition(new T.Vector3());
 assert(!tire.intersectsBox(tool)&&!tire.intersectsBox(pad),'tyre clears the wrench and tray');
 assert(Math.abs(tool.min.y-pad.max.y)<.0001,'wrench head rests on tray');
 assert(tool.min.x>pad.min.x&&tool.max.x<pad.max.x&&tool.min.z>pad.min.z&&tool.max.z<pad.max.z,'handle is within tray');
 assert(Math.abs(box(stand).min.y)<.0001,'stand is on the floor');
 const rollers=stand.children.filter(o=>o.name==='Tyre roller');
 assert.equal(rollers.length,2);
 for(const roller of rollers){
  const axis=roller.getWorldPosition(new T.Vector3());
  const distance=Math.hypot(center.y-axis.y,center.z-axis.z);
  const treadRadius=wheelParts(wheel)?radius(tyre.name==='W01'?'pajero-mt':'pajero-road'):.366;
  assert(Math.abs(distance-treadRadius-roller.geometry.parameters.radiusTop)<.001,'supported on both rollers');
 }
}
async function run(id,side) {
 const a=workshop.actions().find(a=>a.id===id);
 assert(a,`${id} unavailable; ${ids()} contacts ${hit.slice(-3)}`);
 if(side)await a.individual(a.target.find(w=>Math.sign(car.worldToLocal(w.getWorldPosition(new T.Vector3())).x)===side));
 else await a.run();
}
async function removeWheel(axle,side) {
 await run(`wheel-${axle}`,side);
 const old=wheelGroups[axle].find(w=>Math.sign(w.position.x)===side);
 assert.equal(old.visible,false,'actual selected side hidden');
 if(axle==='front') {
  const a=workshop.actions().find(a=>a.id==='wheel-nuts');
  assert.equal(a.target.length,6,'six individually selectable nuts');
  await a.individual(a.target[3]);
  assert.equal(workshop.actions().find(a=>a.id==='wheel-nuts').target.length,5);
 }
 await run('wheel-nuts');await run('withdraw-wheel');
 checkStand();
}
async function tryTyre(type,rim) {
 await run('tyre-station');
 for (const id of ['clamp','dismount',`rim-${rim}`,type,'fit','inflate','release']) await run(`tyre-${id}`);
 checkStand();
}
async function finishAxle(axle) {
 for(const id of ['mount-wheel','tighten-wheel','fit-pair','test-travel']) await run(id);
 if(axle==='front')await run('test-steer');
 await run('accept-axle');
}
await workshop.enter();await run('raise');await removeWheel('front',-1);
await tryTyre('pajero-mt','mt');
assert.equal(history.length,0);
assert(!ids().includes('mount-wheel'));
assert(hit.length&&car.getObjectByName('Место касания'),'mounted liners reveal a physical obstruction');
for(const id of ['clips-0','clips-1']) {
 const clips=workshop.actions().find(a=>a.id===id).target;
 assert.equal(clips.length,3,'each clip group has three separate targets');
 for(const clip of clips){
  const extent=new T.Box3().setFromObject(clip).getSize(new T.Vector3());
  assert(extent.length()<.05,'one clip contains only its own pin and head');
 }
 await run(id);
}
for(const id of ['flap','liner','both-liners']) await run(id);
assert(root.children.filter(o=>o.name==='Стеллаж подкрылка и клипс').length===2,'both removed trim sets have physical storage');
await finishAxle('front');
assert.deepEqual(state.wheels,{front:'pajero-mt',rear:'original'});
assert.equal(state.service.linerL,'removed');assert.equal(state.service.linerR,'removed');
assert.equal(raises,1);
await removeWheel('rear',1);await tryTyre('pajero-road','road');await finishAxle('rear');
assert.deepEqual(state.wheels,{front:'pajero-mt',rear:'pajero-road'});
assert.equal(raises,1);
await removeWheel('front',1);await run('return-stock');await run('restore-liner');await run('both-liners');await finishAxle('front');
assert.deepEqual(state.wheels,{front:'original',rear:'pajero-road'});
assert(!state.service.linerL && !state.service.linerR);
await removeWheel('rear',-1);
await run('return-stock');
// Add an obstruction to the actual wheel path. The pair is fitted temporarily,
// and D00 must reject it without mutating the previous settled recipe.
const blockage=new T.Mesh(new T.BoxGeometry(.035,.035,.035),new T.MeshStandardMaterial());
blockage.name='Pajero_Body_TestObstruction';
blockage.position.set(-.78,.66,-1.06);car.add(blockage);
for(const id of ['mount-wheel','tighten-wheel','fit-pair','test-travel']) await run(id);
assert(ids().includes('rework') && !ids().includes('accept-axle'),'a real obstruction blocks approval');
assert.equal(hit.at(-1),blockage.name);
await run('rework');
ctx.dispose(blockage);
workshop.exit();workshop.sync();
assert.equal(history.length,3,'cancel leaves last tested pair as the only saved assembly');
assert(wheelGroups.rear.every(w=>w.visible));
assert(root.children.every(o=>o===car),'exit removed all tools and test gear');
await workshop.enter();await run('lower');
assert.equal(lift,0);assert(closed);
for(const axle of ['front','rear'])for(const wheel of wheelGroups[axle])assert(Math.abs(new T.Box3().setFromObject(wheel,true).min.y)<.001,'actual tyres touch floor');
// Also exercise the opposite assignment and an independently chosen rim.
lift=0;closed=false;
await workshop.enter();await run('raise');
await removeWheel('rear',-1);await tryTyre('pajero-mt','road');await finishAxle('rear');
assert.equal(state.service.rimRear,'road');
await removeWheel('front',1);await tryTyre('pajero-road','mt');await finishAxle('front');
assert.equal(state.service.rimFront,'mt');
assert.deepEqual(state.wheels,{front:'pajero-road',rear:'pajero-mt'});
await run('lower');
assert.equal(lift,0);assert(closed);
console.log('Pajero wheel workshop passed both axles, D00, original return, and exit without a second raise.');
