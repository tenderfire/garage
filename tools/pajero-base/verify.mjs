import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import * as T from '../../assets/three/three.module.js';
import { prepareBase } from '../../pajero/base.js';
import { prepareService } from '../../service.js';
import { vettedPajeroFrameContacts, makeChassisJacks, chassisJackPlan } from '../../jack-rig.js';

registerHooks({resolve(name, context, next) {
 return name === 'three' ? {
  url: new URL('../../assets/three/three.module.js', import.meta.url).href,
  shortCircuit: true,
 } : next(name, context);
}});
const { GLTFLoader } = await import('../../assets/three/GLTFLoader.js');
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width: 1, height: 1, close() {}});

const name = 'pajero-iv-adapted';
const bytes = await readFile(new URL(`../../assets/models/${name}.glb`, import.meta.url));
assert.equal(createHash('sha256').update(bytes).digest('hex'),
 '6ef6d498bc7f2d2d224778366709532c9faf97e7ba545558cbb6b3a582b61d75', 'atlas source revision');
const {scene: car} = await new GLTFLoader().parseAsync(
 bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), ''
);
const rig = prepareService(T, car, undefined, name);
function path(root, object) {
 const result = [];
 for (let o = object; o !== root; o = o.parent) result.unshift(o.parent.children.indexOf(o));
 return result;
}
const contacts = () => vettedPajeroFrameContacts(T, car, name)?.map(p => p.toArray());
const originalPads = contacts();
assert.equal(originalPads?.length, 4);
const paint = [];
car.traverse(mesh => {
 if (mesh.isMesh && /^garage_paint(?:_|$)/.test(mesh.material.name)) paint.push({
  mesh, material: mesh.material, path: path(car, mesh), index: mesh.geometry.index.array.slice(),
  position: mesh.geometry.attributes.position.clone(),
 });
});
const base = prepareBase(T, car);
assert.equal(prepareBase(T, car), base);
assert.equal(base.bumper.parent, car);
assert.equal(base.fogs.parent, base.bumper);
assert.equal(base.engineStock.parent, car);
assert.equal(base.frontSeats.parent, car);
assert.equal(base.paintSplits.length, 1);
const [fragment] = base.paintSplits;
assert.equal(fragment.parent, base.bumper);
const [a0, b0, c0, a1, b1, c1] = Array.from({length: 6}, () => new T.Vector3());
for (const {mesh, material, path: originalPath, index, position} of paint) {
 assert.deepEqual(path(car, mesh), originalPath);
 assert.equal(mesh.material, material);
 const current = mesh.geometry.index.array;
 assert.equal(current.length, index.length);
 if (fragment.userData.vinishSplitSource !== mesh.name) {
  assert.deepEqual(current, index);
  continue;
 }
 const split = fragment.geometry.index.array;
 assert.equal(fragment.material, material);
 assert.equal(split.length, index.length);
 for (let offset = 0; offset < index.length; offset += 3) {
  const prior = index.slice(offset, offset + 3);
  const a = current.slice(offset, offset + 3), b = split.slice(offset, offset + 3);
  const collapsed = face => face[0] === face[1] && face[1] === face[2];
  assert.notEqual(collapsed(a), collapsed(b), `one owner of paint triangle ${offset / 3}`);
  assert.deepEqual(collapsed(a) ? b : a, prior);
  const active = (collapsed(a) ? fragment : mesh).geometry.attributes.position;
  const [u, v, w] = prior;
  a0.fromBufferAttribute(position, u); b0.fromBufferAttribute(position, v); c0.fromBufferAttribute(position, w);
  a1.fromBufferAttribute(active, u); b1.fromBufferAttribute(active, v); c1.fromBufferAttribute(active, w);
  if (a0.equals(a1) && b0.equals(b1) && c0.equals(c1)) continue;
  const before = b0.sub(a0).cross(c0.sub(a0));
  const after = b1.sub(a1).cross(c1.sub(a1));
  assert(before.lengthSq() < 1e-16 || before.dot(after) > 0, `paint triangle ${offset / 3} still faces outward`);
 }
}

const wheelCenters = ['Wheel_FR', 'Wheel_FL', 'Wheel_RR', 'Wheel_RL'].map(id =>
 car.worldToLocal(car.getObjectByName(id).getWorldPosition(new T.Vector3())));
assert.deepEqual(wheelCenters.map(v => v.toArray().map(x => Math.round(x * 1000))),
 [[780, 366, 1576], [-780, 366, 1576], [780, 366, -1058], [-780, 366, -1058]]);
for (const [i, side] of [-1, 1].entries()) {
 const liner = base.stockLiners[i], flap = base.mudFlaps[i], house = base.wheelhouses[i];
 const seat = base.seatBacks[i];
 for (const o of [liner, flap, base.runningBoards[i], seat]) {
  const box = new T.Box3().setFromObject(o);
  assert(!box.isEmpty());
  assert(box.min.x * side > 0 && box.max.x * side > 0, o.name);
 }
 const shell = house.children.find(m => m.name.startsWith('Pajero_Wheelhouse_StampedSteel_'));
 const edges = new Map(), index = shell.geometry.index;
 for (let i = 0; i < index.count; i += 3) for (let j = 0; j < 3; j++) {
  const a = index.getX(i + j), b = index.getX(i + (j + 1) % 3);
  const key = a < b ? `${a}:${b}` : `${b}:${a}`;
  edges.set(key, (edges.get(key) || 0) + 1);
 }
 assert([...edges.values()].every(count => count === 2), 'closed stamped shell');
 // Inspect the exposed seam from both sides with the plastic liner off.
 const ray = new T.Raycaster(), direction = new T.Vector3(-side, 0, 0);
 const wing = car.getObjectByName(fragment.userData.vinishSplitSource);
 ray.far = .30;
 for (let deg = 1; deg < 180; deg++) {
  const a = deg * Math.PI / 180;
  const atRadius = r => new T.Vector3(side * 1.1, .366 + r * Math.sin(a), 1.576 + r * Math.cos(a));
  ray.set(atRadius(.456), direction);
  assert(ray.intersectObject(house, true).length, 'open fender seam at ' + deg + '° on side ' + side);
  ray.set(atRadius(.452), direction);
  assert(!ray.intersectObject(wing, false).length, 'paint inside arch at ' + deg + '° on side ' + side);
 }
 const pivot = car.worldToLocal(seat.getWorldPosition(new T.Vector3()));
 assert(pivot.distanceTo(new T.Vector3(side * .425, .750, 0)) < 1e-6);
 assert.equal(liner.parent, car);
 assert.equal(flap.parent, car);
 liner.visible = flap.visible = false;
 assert(house.visible && shell.visible);
}
base.engineStock.visible = false;
assert.deepEqual(contacts(), originalPads, 'validated underside contacts survive preparation');
// Verify actual rubber pads against the prepared model, also with a raised body.
const points=vettedPajeroFrameContacts(T,car,name);
const wheels=['Wheel_FR','Wheel_FL','Wheel_RR','Wheel_RL'].map(id=>car.getObjectByName(id));
const meta=wheelCenters.map(pos=>({pos,r:.366,width:.265,currentR:.4014}));
const plan=chassisJackPlan(T,car,new T.Box3().setFromObject(car),{wheels},{meta},points,name);
const jacks=makeChassisJacks(T,plan,{professional:true});
const underside=car.getObjectByName('Pajero_Body_Plastic_Trim');
const ray=new T.Raycaster(),up=new T.Vector3(0,1,0);
const surfaces=[underside.material].flat();
const sides=surfaces.map(m=>m.side);
for(const m of surfaces)m.side=T.DoubleSide;
let maxGap=0, measured=0;
for(const ride of [0,.02215,.0354]){
 for(const fraction of [0,.25,.5,.75,1,1.25,1.5,1.75,2]){
  const contact=Math.min(1,fraction),lift=Math.max(0,fraction-1)*.86;
  car.position.y=ride+lift;car.updateMatrixWorld(true);
  jacks.pose(1,lift,ride,contact);
  for(const {pad,p} of jacks.units){
   assert(plan.clear(p.x,p.z));
   const b=new T.Box3().setFromObject(pad);
   let minimum=Infinity;
   for(const x of [b.min.x,p.x,b.max.x])for(const z of [b.min.z,p.z,b.max.z]){
    ray.set(new T.Vector3(x,-.1,z),up);
    const gap=ray.intersectObject(underside,false)[0].point.y-b.max.y;
    minimum=Math.min(minimum,gap);
    if(contact<1)assert(gap>0&&lift===0);
    else {maxGap=Math.max(maxGap,Math.abs(gap));assert(Math.abs(gap)<.001,'pad contact '+gap);}
    measured++;
   }
   if(contact===1)assert(Math.abs(minimum)<.00001,'pad must touch');
  }
 }
}
jacks.dispose();
car.position.y=0;car.updateMatrixWorld(true);
surfaces.forEach((m,i)=>m.side=sides[i]);
console.log({measured,maxGapMm:maxGap*1000});
for (const key of ['hood', 'battery', 'washer', 'oil', 'coolant'])
 assert(rig.parts[key], `factory service part ${key}`);
assert(car.getObjectByName('Service_BrakeCap'), 'stock brake reservoir cap');
console.log(`Pajero base verified for ${paint.length} paint paths, two separate wheel houses, and four unchanged lift contacts`);
