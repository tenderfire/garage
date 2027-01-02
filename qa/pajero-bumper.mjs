import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import * as T from '../assets/three/three.module.js';
import {prepareBase} from '../pajero/base.js';
import makeBumper from '../pajero/bumper.js';

registerHooks({resolve(specifier, context, next) {
 return specifier === 'three' ? {
  url: new URL('../assets/three/three.module.js', import.meta.url).href, shortCircuit: true
 } : next(specifier, context);
}});
const {GLTFLoader} = await import('../assets/three/GLTFLoader.js');
const {MeshoptDecoder} = await import('../assets/three/meshopt_decoder.module.js');
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width: 1, height: 1, close() {}});
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function parse(path) {
 const file = readFileSync(new URL('../' + path, import.meta.url));
 return (await loader.parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '')).scene;
}

const [car, steel, dolly] = await Promise.all([
 parse('assets/models/pajero-iv-adapted.glb'),
 parse('assets/pajero-workshop/B00.glb'),
 parse('assets/pajero-workshop/N00.glb')
]);
const root = new T.Group();
root.add(car);
const base = prepareBase(T, car);
const stock = base.bumper.position.clone();
const state = {extra: []};
const wheelGroups = {front: ['Wheel_FL', 'Wheel_FR'].map(n => car.getObjectByName(n))};
assert(wheelGroups.front.every(Boolean));
let commits = 0, lights = false, sample, abortAt;
const stations = makeBumper({
 T, car, root, base, state, wheelGroups,
 ready: () => true,
 model: id => {
  const instance = (id === 'B00' ? steel : dolly).clone(true);
  instance.traverse(o => { if (o.isMesh) o.material = o.material.clone(); });
  return instance;
 },
 focus() {}, draw() {}, hit() {}, ride: () => car.position.y,
 lights(value) { lights = value; }, sound() {},
 dispose: o => o.removeFromParent(),
 commit({add, remove}) {
  state.extra = [...state.extra.filter(id => !remove.includes(id)), ...add];
  commits++;
 },
 async anim(_, fn) {
  for (const p of [0, .25, .5, .75, 1]) {
   if (abortAt === p) throw Error('Cancelled motion');
   fn(p);
   root.updateMatrixWorld(true);
   const shell=root.getObjectByName('Pajero steel shell and fog lamps');
   if(shell?.visible && base.bumper.visible){
    const stockBox=new T.Box3().setFromObject(base.bumper);
    const shellBox=new T.Box3().setFromObject(shell);
    assert(!stockBox.intersectsBox(shellBox),'stock and steel bumper carts must pass each other');
   }
   sample?.(p);
  }
 },
});

const find = name => root.getObjectByName(name);
const act = id => {
 const step = stations.actions().find(a => a.id === id);
 assert(step, id + ' is missing from ' + stations.actions().map(a => a.id).join(', '));
 return step.run();
};
const isVisible = o => !!o && o.visible && (!o.parent || isVisible(o.parent));
const model = id => find(id);
const pos = o => o.getWorldPosition(new T.Vector3());
const near = (a, b, d = .001) => assert(a.distanceTo(b) < d, a.toArray() + ' vs ' + b.toArray());
const dollyName = 'Pajero N00 front bumper dolly';

stations.sync();
assert(stations.contains(base.fogs.children[0]));
await stations.enter({item: 'steelbumper'});
assert.deepEqual(stations.actions().map(a => a.id), ['approach-stock']);
await act('approach-stock');
assert(Math.abs(pos(find(dollyName).getObjectByName('N05')).y - .048) < .001);
// Both stock pads reach the actual plastic underside and remain below it.
for (const name of ['N02', 'N03']) {
 const pad = new T.Box3().setFromObject(find(dollyName).getObjectByName(name));
 const ray = new T.Raycaster();
 let gap = Infinity;
 for (let i = 0; i <= 8; i++) for (let j = 0; j <= 12; j++) {
  const x = T.MathUtils.lerp(pad.min.x, pad.max.x, i / 8);
  const z = T.MathUtils.lerp(pad.min.z, pad.max.z, j / 12);
  ray.set(new T.Vector3(x, .1, z), new T.Vector3(0, 1, 0));
  const contact = ray.intersectObject(base.bumper, true)[0];
  if (contact) gap = Math.min(gap, contact.point.y - pad.max.y);
 }
 assert(gap >= -.002 && gap < .005, name + ' stock pad gap ' + gap);
}
const clips = stations.actions()[0];
assert.equal(clips.target.length, 4);
await clips.individual(clips.target[1]);
assert.equal(stations.actions()[0].target.length, 3);
await act('stock-clips-off');
await act('stock-unplug');
assert(!base.bumper.position.equals(stock));
assert.equal(commits, 0);
abortAt = .5;
await assert.rejects(() => act('stock-off'), /Cancelled motion/);
abortAt = undefined;
stations.exit();
near(base.bumper.position, stock);
assert(isVisible(base.fogs));
assert(!find(dollyName));
assert.equal(commits, 0);

await stations.enter({item: 'steelbumper'});
const stages = [];
while (stations.actions().length && stages.length < 32) {
 const options = stations.actions();
 const id = options[0].id;
 if (id === 'remove-winch' || id === 'winch-payout') break;
 if (id === 'test-lights') sample = () => {
  assert(lights);
  const lens = model('B02').children.find(o => o.material.name === 'glass');
  assert(lens.material.emissiveIntensity > 2);
 };
 if (id === 'steel-on') {
  const shell = find('Pajero steel shell and fog lamps');
  assert(Math.abs(pos(shell).y - .323) < .001, 'H11 cart datum');
 }
 if (id === 'winch-bolts-on') {
  const first = options[0];
  const bolt = first.target[0];
  await first.individual(bolt);
  assert(!stations.actions()[0].target.includes(bolt));
 }
 stages.push(id);
 await act(id);
 sample = null;
}
assert.deepEqual(stages, ['approach-stock', 'stock-clips-off', 'stock-unplug', 'stock-off',
 'mounts-on', 'tray-on', 'fit-winch', 'winch-on', 'winch-bolts-on', 'steel-on',
 'fairlead-on', 'cable-thread', 'hook-on', 'fit-recovery', 'lugs-on', 'shackles-on', 'pins-on',
 'right-edge', 'left-edge', 'test-lights']);
assert.deepEqual(state.extra, ['steelbumper', 'winch', 'recovery']);
assert.equal(commits, 1);
assert(!isVisible(base.bumper));
assert(stations.contains(model('B01').children[0]));
assert(!stations.contains(base.fogs.children[0]));
assert(!find(dollyName));
assert(!lights);

const cable = find('Pajero continuous winch cable');
const drum = model('B07'), hook = model('B22');
const home = pos(hook);
const ropeLength = () => cable.geometry.parameters.path.getLength();
const homeLength = ropeLength();
const paid = stations.actions().find(a => a.id === 'winch-payout');
paid.drag(.6);
assert(pos(hook).z > home.z + .54);
paid.cancelDrag();
near(pos(hook), home);
assert(Math.abs(ropeLength() - homeLength) < 1e-8);
sample = () => {
 const path = cable.geometry.parameters.path;
 const first = path.curves[0].v1;
 const last = path.curves.at(-1).v2;
 const ferrule = pos(hook).add(new T.Vector3(0, .062, 0));
 const fairlead = pos(model('B14'));
 assert(Math.abs(path.curves[3].v2.y - fairlead.y) < .001);
 assert(path.curves.some(segment => Math.abs(segment.v2.z - (fairlead.z + .0192)) < .001));
 near(last, ferrule);
 assert(Math.abs(first.y - (pos(drum).y - .0657625)) < .001);
 assert(Math.abs((ropeLength() - homeLength) + drum.rotation.x * .0657625) < 1e-6);
};
await act('winch-payout');
assert(pos(hook).z > home.z + .90);
await act('winch-rewind');
near(pos(hook), home);
assert(Math.abs(drum.rotation.x) < 1e-6);
sample = null;

async function finish(id, first) {
 await stations.enter({item: id});
 if (first) await act(first);
 const steps = [];
 while (steps.length < 32) {
  const options = stations.actions();
  if (options.some(a => a.id === 'steelbumper' || a.id === 'winch-payout')) break;
  assert(options.length && options.length <= 4);
  steps.push(options[0].id);
  await options[0].run();
 }
 assert(steps.length < 32, steps.join(', '));
 stations.exit();
 return steps;
}
stations.exit();
const removedSteel = await finish('steelbumper');
assert(removedSteel.includes('stock-plug') && removedSteel.includes('fairlead-bracket-on'));
assert.deepEqual(state.extra, ['winch', 'recovery']);
assert(isVisible(base.bumper) && isVisible(base.fogs));
assert(!isVisible(model('B01')));
assert(isVisible(model('B07')) && isVisible(model('B16')));
assert.equal(commits, 2);
await finish('winch', 'remove-winch');
assert.deepEqual(state.extra, ['recovery']);
assert(isVisible(model('B16')) && !isVisible(model('B07')));
await finish('recovery');
assert.deepEqual(state.extra, []);

await stations.enter({item: 'steelbumper'});
while (!stations.actions().some(a => a.id === 'continue-steel')) await stations.actions()[0].run();
await act('continue-steel');
while (!stations.actions().some(a => a.id === 'continue-fit-recovery')) await stations.actions()[0].run();
await act('continue-fit-recovery');
while (stations.actions()[0].id !== 'steelbumper') await stations.actions()[0].run();
assert.deepEqual(state.extra, ['steelbumper']);
assert(!isVisible(model('B07')) && !isVisible(model('B16')));
stations.exit();
await finish('winch');
assert.deepEqual(state.extra, ['steelbumper', 'winch']);
assert(isVisible(model('B01')) && isVisible(model('B07')));
await finish('winch', 'remove-winch');
assert.deepEqual(state.extra, ['steelbumper']);
assert(!isVisible(model('B07')) && isVisible(model('B01')));

state.extra = ['recovery'];
await stations.enter({});
await act('recovery');
const hinge = stations.actions()[0];
const hub = pos(model('B20'));
sample = p => {
 near(hub, pos(model('B19')));
 assert.equal(model('B16').rotation.x, 0);
 if (p === .25) assert(model('B19').rotation.x > 0);
};
await hinge.individual(model('B19'));
sample = null;
stations.exit();

// Old independent recipes restore all eight combinations using the named parts.
for (let mask = 0; mask < 8; mask++) {
 state.extra = ['steelbumper', 'winch', 'recovery'].filter((_, bit) => mask & (1 << bit));
 stations.sync();
 assert.equal(isVisible(base.bumper), !(mask & 1));
 assert.equal(isVisible(model('B01')), !!(mask & 1));
 assert.equal(isVisible(model('B07')), !!(mask & 2));
 assert.equal(isVisible(model('B22')), !!(mask & 2));
 assert.equal(isVisible(model('B16')), !!(mask & 4));
 assert(isVisible(base.fogs) || isVisible(model('B02')));
}
console.log('PASS bumper steps, cancellation, cable payout, independent recipes and reversals');
