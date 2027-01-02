import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import assert from 'node:assert/strict';
import * as T from '../assets/three/three.module.js';
import createStrut from '../pajero/strut.js';

registerHooks({resolve(name, ctx, next) {
  return name === 'three' ? {url: new URL('../assets/three/three.module.js', import.meta.url).href, shortCircuit: true} : next(name, ctx);
}});
const {GLTFLoader} = await import('../assets/three/GLTFLoader.js');
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({width: 1, height: 1, close() {}});
const load = async path => {
  const b = readFileSync(new URL('../' + path, import.meta.url));
  return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '')).scene;
};
const [car, corner, press] = await Promise.all(['assets/models/pajero-iv-adapted.glb', 'assets/pajero-workshop/W20.glb', 'assets/pajero-workshop/W40.glb'].map(load));
const templates = {W20: corner, W40: press};
const root = new T.Group();
root.add(car);
car.position.y = .53;
const wheelGroups = {front: ['Wheel_FR', 'Wheel_FL'], rear: ['Wheel_RR', 'Wheel_RL']};
const wheelMeta = {};
for (const axle of ['front', 'rear']) {
  wheelGroups[axle] = wheelGroups[axle].map(name => car.getObjectByName(name));
  wheelMeta[axle] = wheelGroups[axle].map(o => ({pos: o.position.clone(), currentOffset: o.position.y}));
}
const state = {service: {FR: '#e06240'}};
let ride = 0;
const strut = createStrut({T, root, car, state, wheelGroups, wheelMeta,
  model(id) {
    const o = templates[id].clone(true);
    o.traverse(child => { if (child.isMesh) child.material = child.material.clone(); });
    return o;
  },
  ready: name => !!templates[name], dispose: o => o.removeFromParent(),
  ride: () => ride, draw() {}, sound() {}, async focus() {},
  async anim(_, fn) { for (let i = 0; i <= 8; i++) fn(i / 8); },
});
const p = (x, y, z) => new T.Vector3(x, y, z);
const close = (x, y, limit = 1e-5) => assert(Math.abs(x - y) < limit, `${x} ≈ ${y}`);
const world = o => o.getWorldPosition(p());
const set = (obj, ...points) => points.map(v => obj.localToWorld(p(...v)));
strut.sync();
let poses = 0;
for (const axle of ['front', 'rear']) for (const [index, m] of wheelMeta[axle].entries()) {
  const side = Math.sign(m.pos.x), selection = {axle, index, side};
  const hub = strut.hub(selection), front = axle === 'front';
  const body = front ? hub.parent : null;
  const mod = body?.getObjectByName('H14');
  assert(strut.pose(selection).distanceTo(m.pos) < .001, axle + ' binds to physical wheel');
  assert.equal(!!hub.getObjectByName('W21'), front);
  assert.equal(!!hub.getObjectByName('Rear brake rotor'), !front);
  if (!front) assert.equal(strut.actions(selection).length, 0, 'rear does not use front compressor');
  const fixed = front ? world(mod.getObjectByName('W44')) : null;
  const checkGauge = front ? mod.getObjectByName('W48').geometry.getAttribute('position') : null;
  const fixedBounds = front ? null : new T.Box3().setFromObject(car.getObjectByName('Service_Spring_R' + (side > 0 ? 'L' : 'R')));
  const gauge = () => p().fromBufferAttribute(checkGauge, 0).distanceTo(p().fromBufferAttribute(checkGauge, 5));
  const rodY = mod?.getObjectByName('W42').position.y;
  for (let bump = -.040; bump <= .105; bump += .005) for (const degrees of (front ? [-25, -20, -15, -10, -5, 0, 5, 10, 15, 20, 25] : [0])) {
    const steer = degrees * Math.PI / 180;
    const center = strut.pose(selection, {bump, steer, spin: .85});
    assert(Math.abs(center.y - m.pos.y - bump) < .015, axle + ' stroke follows wheel center');
    if (front) {
      assert(fixed.distanceTo(world(mod.getObjectByName('W44'))) < .001, 'upper bearing remains attached');
      const [lower, upper] = set(hub, [-side * .106, -.152, 0], [-side * .172, .215, 0]);
      const [a] = set(body.getObjectByName('W27'), [side * .393, -.035, 0]);
      const [b] = set(body.getObjectByName('W28'), [side * .233, -.002, 0]);
      assert(a.distanceTo(lower) < .001 && b.distanceTo(upper) < .001, 'ball joints remain mated with arms through steer and bump');
      const [eye] = set(body.getObjectByName('W27'), [side * .174, .059, .076]);
      assert(eye.distanceTo(world(mod)) < .001, 'strut eye remains on its lower fork');
      const [inboardShaft] = set(body.getObjectByName('W29'), [-side * .526, 0, 0]);
      const [inboardTie] = set(body.getObjectByName('W30'), [-side * .509, .015, -.051]);
      const [shaftSeat, tieSeat] = set(body, [-side * .642, 0, 0], [-side * .625, -.017, -.176]);
      assert(inboardShaft.distanceTo(shaftSeat) < .001 && inboardTie.distanceTo(tieSeat) < .001, 'inboard axle and steering attachments stay anchored');
      close(gauge(), .016, .00001);
      if (bump > .07) assert(mod.getObjectByName('W42').position.y < rodY - .03, 'piston slides into barrel');
      assert(mod.scale.distanceTo(p(1, 1, 1)) < .00001);
    } else {
      assert(strut.quaternion(selection).angleTo(new T.Quaternion()) < .00001, 'rear is not steered');
      if (bump > .07) {
        const changed = new T.Box3().setFromObject(car.getObjectByName('Service_Spring_R' + (side > 0 ? 'L' : 'R')));
        assert(changed.min.y > fixedBounds.min.y + .05 && Math.abs(changed.max.y - fixedBounds.max.y) < .006, 'stock rear springs articulate against fixed top');
      }
    }
    const rotor = front ? hub.getObjectByName('Front hub and rotor') : hub.getObjectByName('Rear hub and rotor');
    close(rotor.rotation.x, .85);
    const caliper = hub.getObjectByName(front ? 'W23' : 'Rear fixed caliper');
    const before = world(caliper);
    const brakeFace = p(0, .1, 0).applyQuaternion(rotor.quaternion);
    strut.pose(selection, {bump, steer, spin: 1.7});
    assert(world(caliper).distanceTo(before) < .00001, 'brake caliper stationary on knuckle');
    assert(p(0, .1, 0).applyQuaternion(rotor.quaternion).distanceTo(brakeFace) > .05, 'visible rotor follows the wheel');
    poses++;
  }
  strut.pose(selection);
}
for (let index = 0; index < 2; index++) {
  const selection = {axle: 'front', index, side: index ? -1 : 1};
  const key = index ? 'FR' : 'FL';
  const next = () => strut.actions(selection);
  async function run(id) {
    const item = next().find(a => a.id === id);
    assert(item, id + ' is offered');
    await item.run();
  }
  for (const id of ['strut-access', 'strut-support', 'strut-unfasten', 'strut-out']) await run(id);
  assert(next().every(a => a.id !== 'strut-top'), 'upper mount is locked until the spring is captured');
  if (!index) {
    const drag = next().find(x => x.id === 'strut-press');
    drag.drag(.5);
    const bench = root.getObjectByName('W40 spring compressor');
    const beam = bench.getObjectByName('W46');
    const screw = bench.getObjectByName('W47');
    assert(beam.position.y < .54 && screw.rotation.y > Math.PI, 'screw and jaws travel on their designed axes');
    const stock = bench.getObjectByName('W48');
    const stockPos = stock.geometry.getAttribute('position');
    const section = () => p().fromBufferAttribute(stockPos, 0).distanceTo(p().fromBufferAttribute(stockPos, 5));
    close(section(), .016);
    drag.cancelDrag();
    close(beam.position.y, .550);
    close(section(), .016);
    await run('strut-press');
    close(beam.position.y, .507);
    close(.615 - screw.position.y, .550 - beam.position.y);
    await run('strut-top');
    assert(next().every(a => a.id !== 'strut-release' && a.id !== 'strut-in'), 'captured coil cannot leave uncontained');
    await run('strut-spring-lifted');
    assert(!next().some(a => a.id === 'strut-in'), 'module still locked in press');
    await run('strut-release');
    await run('strut-in');
  } else {
    await run('strut-quick');
    await run('strut-quick-stock');
  }
  assert.equal(strut.pending()[key], undefined, 'replacement is still unsecured');
  await run('strut-fasten');
  assert.equal(strut.pending()[key], index ? 'stock' : 'lifted');
  assert.equal(root.getObjectByName('Pajero suspension service'), undefined);
  assert.equal(state.service[key], index ? '#e06240' : undefined, 'requires wheel test before saving');
}
Object.assign(state.service, strut.pending());
strut.accept();
assert.deepEqual(strut.pending(), {});
const l = {axle: 'front', index: 0, side: 1};
for (const stage of ['strut-access', 'strut-support', 'strut-unfasten', 'strut-out', 'strut-press']) {
  await strut.actions(l).find(a => a.id === stage).run();
}
strut.exit();
assert.equal(strut.busy(), false);
assert.equal(root.getObjectByName('Pajero suspension service'), undefined);
assert.equal(state.service.FL, 'lifted');
assert(strut.hub(l).parent.getObjectByName('H14').getObjectByName('W43').visible);
ride = .02;
wheelGroups.front[0].rotation.x = 1.15;
strut.rideChanged();
close(strut.hub(l).getObjectByName('Front hub and rotor').rotation.x, 1.15);
assert(world(strut.hub(l)).y < .53 + .366 - .015);
console.log(`Pajero W20 / W40 on factory GLB: ${poses} kinematic poses, both front paths, rear geometry, interlocks and rollback passed`);
