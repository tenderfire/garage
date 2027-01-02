import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../assets/three/three.module.js';
import roof from '../pajero/roof.js';
import {prepareService} from '../service.js';
import {prepareBase} from '../pajero/base.js';

registerHooks({resolve(name, context, next) {
 return name === 'three' ? {url: new URL('../assets/three/three.module.js', import.meta.url).href, shortCircuit: true}
  : next(name, context);
}});
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width: 1, height: 1, close() {}});
const {GLTFLoader} = await import('../assets/three/GLTFLoader.js');
const loader = new GLTFLoader();
async function load(url) {
 const file = readFileSync(new URL(url, import.meta.url));
 return (await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '')).scene;
}

const [source, bars, box] = await Promise.all([
 load('../assets/models/pajero-iv-adapted.glb'),
 load('../assets/pajero-workshop/A00.glb'),
 load('../assets/pajero-workshop/R00.glb'),
]);
const templates = {A00: bars, R00: box};
const root = new T.Group(), car = source;
const rig = prepareService(T, car, [], 'pajero-iv-adapted');
root.add(car);
car.position.y = .0354;
root.updateMatrixWorld(true);
prepareBase(T, car);
const state = {extra: ['roofbox', 'sleeper', 'trailer']};
const hidden = new Set(), commits = [], rearAccess = [];
let visitPose = () => {}, abortMotion = false, didClose = false;

const station = roof({
 T, car, root, rig, state,
 ready: id => Object.hasOwn(templates, id),
 model(id) {
  const copy = templates[id].clone(true);
  copy.traverse(mesh => { if (mesh.isMesh) mesh.material = mesh.material.clone(); });
  return copy;
 },
 dispose: node => node.removeFromParent(),
 draw() {}, sound() {}, hit() { assert.fail('Unexpected locked mechanism'); },
 async focus() {},
 async anim(ms, position) {
  assert.ok(ms > 0);
  for (const p of [0, .25, .50, .75, 1]) {
   position(p);
   root.updateMatrixWorld(true);
   visitPose();
   if (abortMotion && p === .50) throw new Error('cancelled motion');
  }
 },
 suppressExtra(id, hide) { if (hide) hidden.add(id); else hidden.delete(id); },
 commit(patch) {
  commits.push(patch);
  state.extra = [...state.extra.filter(id => !patch.remove.includes(id)), ...(patch.add || [])];
 },
 async rearAccess(flag) { rearAccess.push(flag); },
 close() { didClose = true; },
});

const find = id => car.getObjectByName(id);
const groups = name => root.getObjectsByProperty('name', name);
const has = id => station.actions().some(a => a.id === id);
const action = id => {
 const option = station.actions().find(a => a.id === id);
 assert.ok(option, id + ' is available in this pose');
 return option;
};
const run = id => action(id).run();
const hitIndividual = async (id, index = 0) => {
 const option = action(id);
 assert.ok(option.target[index]?.isObject3D, id + ' has a scene target');
 await option.individual(option.target[index]);
};
const ray = new T.Raycaster();
const bounds = object => new T.Box3().setFromObject(object, true);
const closeTo = (actual, expected, tolerance, message) =>
 assert.ok(Math.abs(actual - expected) < tolerance, message + ' (' + actual + ', ' + expected + ')');

station.sync();
assert.ok(!find('Pajero Aurora 560'));
await station.enter({item: 'aurora560', side: -1});
assert.ok(hidden.has('roofbox'));
abortMotion = true;
await assert.rejects(run('roof-fit-bars'), /cancelled motion/);
station.exit();
abortMotion = false;
assert.ok(!find('Pajero Aurora 560'));
assert.equal(groups('Roof parts workbench').length, 0);
assert.deepEqual([...hidden], []);
assert.equal(commits.length, 0);
assert.ok(state.extra.includes('roofbox'));

state.extra.splice(0, 1, 'rooftent');
await station.enter({item: 'aurora560', side: 1});
assert.ok(hidden.has('rooftent'));
await hitIndividual('roof-fit-bars');
assert.ok(!has('roof-fit-box'), 'one crossbar alone does not accept a cargo box');
await run('roof-fit-bars');
await run('roof-fit-box');
root.updateMatrixWorld(true);
const skin = find('R01_geometry');
const size = bounds(find('R01')).union(bounds(find('R02'))).getSize(new T.Vector3());
for (const [actual, expected] of [[size.x, .830], [size.z, 2.130], [size.y, .420]])
 closeTo(actual, expected, .001, 'catalogue shell dimension');

let footChecks = 0, largestShoeGap = 0;
const trim = find('Pajero_Body_Plastic_Trim');
for (const [i, stationZ] of [-.25, -1.25].entries()) for (const x of [-.512, .512]) {
 const feet = find(i === 0 ? 'A03_geometry_1' : 'A04_geometry_1');
 for (const offset of [-.045, 0, .045]) {
  const z = stationZ + offset;
  ray.set(car.localToWorld(new T.Vector3(x, 2, z)), new T.Vector3(0, -1, 0));
  const rail = ray.intersectObject(trim)[0];
  ray.set(car.localToWorld(new T.Vector3(x, 1.775, z)), new T.Vector3(0, 1, 0));
  const shoe = ray.intersectObject(feet)[0];
  assert.ok(rail && shoe, 'rail and fitted shoe are present');
  const gap = Math.abs(shoe.point.y - rail.point.y);
  largestShoeGap = Math.max(largestShoeGap, gap);
  closeTo(gap, 0, .001, 'shoe follows rail profile');
  footChecks++;
 }
}

let stayChecks = 0;
function checkStays() {
 const arms = groups('Stay arm'), pins = groups('Stay pin');
 assert.equal(arms.length, 4);
 for (const [i, arm] of arms.entries()) {
  const start = arm.localToWorld(new T.Vector3(0, -arm.geometry.parameters.height / 2, 0));
  const end = arm.localToWorld(new T.Vector3(0, arm.geometry.parameters.height / 2, 0));
  const pin = i + Math.floor(i / 2);
  assert.ok(start.distanceTo(pins[pin].getWorldPosition(new T.Vector3())) < .001);
  assert.ok(end.distanceTo(pins[pin + 1].getWorldPosition(new T.Vector3())) < .001);
  stayChecks++;
 }
}

visitPose = checkStays;
await run('roof-open-left');
assert.ok(find('Roof lid pivot').rotation.z > 0);
closeTo(find('Roof lid pivot').position.x, -.402, .001, 'opposite hinge axis');
assert.ok(!has('roof-open-right') && !has('roof-lock'));
await hitIndividual('roof-fit-clamps');
assert(!has('roof-close'));
assert.equal(station.title(),'Затяни скобы · 3');
const bracketNames = ['A05', 'A06', 'A07', 'A08'];
assert.equal(bracketNames.filter(id => find(id).visible).length, 1);
await run('roof-fit-clamps');
assert.equal(bracketNames.filter(id => find(id).visible).length, 4);
root.updateMatrixWorld(true);
for (const [index, id] of bracketNames.entries()) {
 const bracket = find(id);
 const bar = find(index < 2 ? 'A01' : 'A02').children.find(mesh => mesh.material?.name === 'silver');
 closeTo(bounds(bracket.children.find(mesh => mesh.material?.name === 'rubber')).max.y, bounds(bar).min.y, .001,
  id + ' rubber cap seats against crossbar');
 for (const offset of [-.046, .046]) {
  const {x, z} = bracket.position;
  ray.set(bracket.parent.localToWorld(new T.Vector3(x, .12, z + offset)), new T.Vector3(0, -1, 0));
  assert.equal(ray.intersectObject(skin).length, 0, id + ' leg passes through tray');
 }
}
await run('roof-close');
assert.equal(commits.length, 0);
await run('roof-lock');
assert.deepEqual(state.extra.sort(), ['aurora560', 'sleeper', 'trailer']);
assert.ok(station.contains(skin));
assert.equal(station.actions()[0].id,'roof-done');
assert.equal(groups('Roof parts workbench').length,0);
assert.ok(!station.contains(find('R08_geometry')));

await run('roof-open-right');
assert.ok(find('Roof lid pivot').rotation.z < 0);
closeTo(find('Roof lid pivot').position.x, .402, .001, 'mirrored hinge axis');
assert.ok(!has('roof-open-left'));
await run('roof-close');
await run('roof-lock');
assert.equal(commits.length, 1);

let tailChecks = 0;
visitPose = () => {
 const tail = bounds(rig.parts.tail);
 for (const object of [find('R01'), find('A01'), find('A02'), find('A03'), find('A04')])
  assert.ok(!tail.intersectsBox(bounds(object)), 'door and spare clear ' + object.name);
 tailChecks++;
};
await run('roof-check-tail');
assert.deepEqual(rearAccess, [true, false]);
assert.equal(rig.amount('tail'), 0);
station.exit();
assert.equal(groups('Pajero Aurora 560').length, 1);
assert.deepEqual([...hidden], []);

visitPose = () => {};
await station.enter({});
await run('roof-open-right');
await run('roof-start-removal');
await hitIndividual('roof-release-clamps');
assert(!has('roof-close'));
station.exit();
assert.ok(bracketNames.every(id => find(id).visible), 'cancel restores the installed fasteners');
assert.equal(commits.length, 1);

await station.enter({});
await run('roof-open-right');
await run('roof-start-removal');
await run('roof-release-clamps');
await run('roof-close');
await run('roof-remove-box');
await hitIndividual('roof-remove-bars', 1);
assert.equal(commits.length, 1, 'save waits for removing both crossbars');
await run('roof-remove-bars');
assert.deepEqual(state.extra.sort(), ['sleeper', 'trailer']);
await run('roof-done');
assert.ok(didClose);
station.exit();
assert.equal(groups('Pajero Aurora 560').length, 0);
assert.equal(groups('Roof parts workbench').length, 0);
assert.ok(!station.contains(skin));
console.log('PASS V08 roof', {footChecks, largestShoeGap, clampContacts: 4, stayChecks, tailChecks});
