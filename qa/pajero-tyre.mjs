import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import * as T from '../assets/three/three.module.js';
import createTyreStation, { makeWheel, wheelParts } from '../pajero/tyre.js';

registerHooks({
  resolve(specifier, context, next) {
    return specifier === 'three'
      ? { url: new URL('../assets/three/three.module.js', import.meta.url).href, shortCircuit: true }
      : next(specifier, context);
  },
});
const { GLTFLoader } = await import('../assets/three/GLTFLoader.js');
const loader = new GLTFLoader();
const assets = new Map(await Promise.all(['W00', 'W10', 'T00'].map(async id => {
  const b = await readFile(new URL('../assets/pajero-workshop/' + id + '.glb', import.meta.url));
  const { scene } = await loader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  return [id, scene];
})));
const shared = new WeakSet();
for (const scene of assets.values()) scene.traverse(o => { if (o.isMesh) shared.add(o.geometry); });
const root = new T.Group();
let probe = () => {};
const ctx = {
  T, root, sound() {},
  model: id => {
    const scene = assets.get(id).clone(true);
    scene.traverse(o => {
      if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
    });
    return scene;
  },
  dispose: o => {
    o.removeFromParent();
    o.traverse(mesh => {
      if (!mesh.isMesh) return;
      if (!shared.has(mesh.geometry)) mesh.geometry.dispose();
      for (const m of [mesh.material].flat()) m.dispose();
    });
  },
  async anim(_, callback) {
    for (let i = 0; i <= 16; i++) {
      callback(i / 16);
      root.updateMatrixWorld(true);
      probe();
    }
  },
};
const near = (a, b, delta = .001) => assert(Math.abs(a - b) <= delta, `${a} vs ${b}`);
const size = o => new T.Box3().setFromObject(o, true).getSize(new T.Vector3());

function vertices(part, coordinates, fn) {
  const p = new T.Vector3();
  const inv = coordinates.matrixWorld.clone().invert();
  part.traverse(mesh => {
    if (!mesh.isMesh) return;
    const pos = mesh.geometry.attributes.position;
    const matrix = inv.clone().multiply(mesh.matrixWorld);
    for (let i = 0; i < pos.count; i++) fn(p.fromBufferAttribute(pos, i).applyMatrix4(matrix));
  });
}

const radii = new Map();
for (const type of ['pajero-road', 'pajero-mt']) {
  for (const rim of ['road', 'mt']) {
    for (const side of [-1, 1]) {
      const wheel = makeWheel(ctx, type, rim, side);
      const parts = wheelParts(wheel);
      assert.equal(parts.nuts.length, 6);
      assert.equal(parts.rim.name, rim === 'mt' ? 'W02' : 'W12');
      const d = type === 'pajero-mt' ? .8028 : .7763;
      assert(size(parts.tyre).distanceTo(new T.Vector3(.265, d, d)) < .001);
      let radius = 0;
      vertices(parts.tyre, parts.tyre, p => { radius = Math.max(radius, Math.hypot(p.y, p.z)); });
      radii.set(parts.tyre.name, radius);
      const polar = parts.nuts.map(nut => {
        const p = nut.getWorldPosition(new T.Vector3());
        near(p.x, side * .066);
        near(Math.hypot(p.y, p.z), .06985);
        return new T.Vector2(p.y, p.z);
      });
      for (let i = 0; i < 6; i++) near(polar[i].distanceTo(polar[(i + 1) % 6]), .06985);
      wheel.rotation.x = .65;
      assert(size(parts.tyre).x < .266, 'rotation preserves axial width');
      ctx.dispose(wheel);
    }
  }
}

for (const side of [-1, 1]) {
  const station = createTyreStation(ctx);
  // Match a mirrored bay installation with a nontrivial scene transform.
  station.model.position.set(1.02, .014, -2.04);
  station.model.rotation.y = side * .81;
  const wheel = makeWheel(ctx, 'pajero-road', 'road', side);
  let attached;
  station.mount(wheel, {
    type: 'pajero-road', rim: 'road', side,
    onRelease: result => { attached = result; },
  });
  const part = id => station.model.getObjectByName(id);
  const get = id => station.actions().find(a => a.id === 'tyre-' + id);
  const run = async id => { assert(get(id), id); await get(id).run(); };
  const distanceToAxis = o => {
    const v = station.model.worldToLocal(o.getWorldPosition(new T.Vector3()));
    return Math.hypot(v.x, v.z);
  };
  assert(wheel.getWorldPosition(new T.Vector3()).distanceTo(station.mountPosition()) < 1e-8);
  assert(wheel.getWorldQuaternion(new T.Quaternion()).angleTo(station.mountQuaternion(side)) < 1e-7);
  const normal = new T.Vector3(side, 0, 0).applyQuaternion(station.mountQuaternion(side));
  assert(normal.distanceTo(new T.Vector3(0, 1, 0)) < 1e-8);
  assert(!wheelParts(wheel).cap.visible && wheelParts(wheel).nuts.every(o => !o.visible));
  const jawNames = ['T06', 'T07', 'T08', 'T09'];
  const open = jawNames.map(id => distanceToAxis(part(id)));
  const staleClamp = get('clamp');
  await run('clamp');
  for (const [i, id] of jawNames.entries()) near(distanceToAxis(part(id)) - open[i], .0395);
  const ray = new T.Raycaster();
  for (const id of jawNames) {
    const jaw = part(id);
    const radial = station.model.worldToLocal(jaw.getWorldPosition(new T.Vector3())).setY(0).normalize();
    const origin = station.model.localToWorld(new T.Vector3(0, .856, 0));
    const direction = radial.transformDirection(station.model.matrixWorld);
    ray.set(origin, direction);
    const surfaces = new Map();
    const disc = wheelParts(wheel).rim;
    for (const object of [jaw, disc]) object.traverse(mesh => {
      if (!mesh.isMesh) return;
      for (const m of [mesh.material].flat()) {
        if (!surfaces.has(m)) surfaces.set(m, m.side);
        m.side = T.DoubleSide;
      }
    });
    const grip = ray.intersectObject(jaw, true).at(-1)?.distance;
    const lip = ray.intersectObject(disc, true)[0]?.distance;
    assert(lip - grip > -.001 && lip - grip < .002, 'clamp reaches the inner flange');
    for (const [m, originalSide] of surfaces) m.side = originalSide;
  }
  await staleClamp.run();
  assert(!get('release') && !attached, 'clamped wheel cannot leave');
  let headChecks = 0;
  probe = () => {
    if (Math.abs(part('T05').rotation.y) < .001) return;
    headChecks++;
    vertices(part('T11'), station.model, p => {
      if (p.y < 1.054) assert(Math.hypot(p.x, p.z) > .234, 'head clears rim');
    });
    for (const id of jawNames) near(distanceToAxis(part(id)), .1985, .001);
    const tyre = wheelParts(wheel).tyre;
    let radius = 0;
    vertices(tyre, tyre, p => { radius = Math.max(radius, Math.hypot(p.y, p.z)); });
    near(radius, radii.get(tyre.name), .00001);
  };
  await run('dismount');
  assert.equal(wheelParts(wheel).tyre.parent, station.model);
  await run('rim-mt');
  assert.equal(wheelParts(wheel).rim.name, 'W02');
  assert.equal(wheelParts(wheel).tyre.name, 'W11', 'rim choice preserves the type');
  await run(side > 0 ? 'pajero-mt' : 'pajero-road');
  assert.equal(wheelParts(wheel).rim.name, 'W02', 'tyre choice preserves the rim');
  await run('fit');
  assert(headChecks > 20);
  assert(wheelParts(wheel).tyre.parent !== station.model);
  assert(!get('release') && !attached, 'release requires inflation');
  probe = () => {};
  const inflate = get('inflate');
  const gun = part('T12');
  const valveObject = wheelParts(wheel).valve;
  const valveCentre = valveObject.getWorldPosition(new T.Vector3());
  const camera = station.model.localToWorld(new T.Vector3(1, 2.4, 2.5));
  const occlusion = new T.Raycaster(camera, valveCentre.clone().sub(camera).normalize());
  const front = occlusion.intersectObject(station.model, true).find(hit => {
    for (let o = hit.object; o; o = o.parent) if (!o.visible) return false;
    return hit.object.isMesh;
  });
  assert(front.object === valveObject || front.distance + .018 > camera.distanceTo(valveCentre),
    'valve remains visible from the operator side');
  const gunHome = gun.position.clone();
  // The moving tube must clear the full tyre envelope, including its
  // sidewall, on the approach and the return to the holder.
  function checkHose() {
    const vertices=part('ActiveAirHose').geometry.attributes.position;
    for(let i=0;i<vertices.count;i++){
      const radius=Math.hypot(vertices.getX(i),vertices.getZ(i));
      assert(radius>.405 || vertices.getY(i)>1.09,'hose crosses tyre or rim');
    }
  }
  for(let i=0;i<=46;i++){inflate.drag(i/50);checkHose();}
  inflate.drag(.86);
  assert(gunHome.distanceTo(gun.position) > .1 && part('ActiveAirHose').visible);
  inflate.cancelDrag();
  assert(gunHome.distanceTo(gun.position) < 1e-8 && !part('ActiveAirHose').visible);
  await inflate.run();
  checkHose();
  const valve = wheelParts(wheel).valve.localToWorld(new T.Vector3(0, .003, 0));
  assert(gun.getWorldPosition(new T.Vector3()).distanceTo(valve) < .001);
  const dial=part('PressureDial');
  const rimTop=new T.Box3().setFromObject(wheelParts(wheel).rim,true).max.y;
  assert(new T.Box3().setFromObject(dial,true).min.y>rimTop,'inflator dial stays above the rim');
  near(part('PressureNeedle').rotation.z, .84);
  const hose = part('ActiveAirHose');
  assert(hose.visible, 'air hose trails the connected gun');
  const end = gun.localToWorld(new T.Vector3(.003, -.232, -.039));
  const tail = hose.geometry.attributes.position;
  const centre = new T.Vector3();
  for (let i = tail.count - 7; i < tail.count - 1; i++) {
    centre.add(new T.Vector3().fromBufferAttribute(tail, i));
  }
  assert(hose.localToWorld(centre.divideScalar(6)).distanceTo(end) < .001);
  const staleRelease = get('release');
  await staleRelease.run();
  assert.equal(attached.wheel, wheel);
  assert.equal(attached.type, side > 0 ? 'pajero-mt' : 'pajero-road');
  assert.equal(attached.rim, 'mt');
  assert.equal(wheel.parent, root);
  for (const [i, id] of jawNames.entries()) near(distanceToAxis(part(id)), open[i]);
  await staleRelease.run();
  station.dispose();
  assert.equal(root.children.length, 1);
  ctx.dispose(wheel);
}

const interrupted = createTyreStation(ctx);
const wheel = makeWheel(ctx, 'pajero-road');
interrupted.mount(wheel, { type: 'pajero-road', rim: 'road', side: 1, onRelease: assert.fail });
await interrupted.actions()[0].run();
let count = 0;
const abort = new Error('test cancellation');
probe = () => {
  if (++count === 10) {
    interrupted.dispose();
    throw abort;
  }
};
await assert.rejects(interrupted.actions()[0].run(), { message: abort.message });
assert.equal(interrupted.actions().length, 0);
assert.deepEqual(root.children, []);
console.log('PASS W00/W10, H10 and T00 operating states on both sides');
