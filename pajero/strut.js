// Pajero atlas W20 (front corner) and W40 (bench), all coordinates in car metres.
const lowerPivot = [-.499, -.117, 0];
const upperPivot = [-.405, .217, 0];
const lowerBall = [-.106, -.152, 0];
const upperBall = [-.172, .215, 0];
const lowerEye = [-.325, -.058, .076];
const cup = .153;
const nominalLength = .423;
const pressStroke = .043;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// A fresh indexed copy keeps winding, outward normals and a positive object scale.
function reflectPart(part) {
  part.position.x *= -1;
  part.traverse(mesh => {
    if (!mesh.isMesh) return;
    if (mesh !== part) mesh.position.x *= -1;
    const geometry = mesh.geometry.clone();
    geometry.scale(-1, 1, 1);
    const index = geometry.getIndex();
    for (let i = 0; i < index.count; i += 3) {
      const b = index.getX(i + 1);
      index.setX(i + 1, index.getX(i + 2));
      index.setX(i + 2, b);
    }
    mesh.geometry = geometry;
  });
}

// Use the measured atlas centreline and build each ring in its normal plane.
// A different seat separation changes pitch only, never the radial wire gauge.
function spring(T, source, reinforced) {
  const turns = reinforced ? 5.75 : 6.25;
  const wire = reinforced ? .009 : .008;
  const length = Math.ceil(turns * 36), sides = 10;
  const geometry = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array((length + 1) * sides * 3), 3);
  const normals = pos.clone();
  const index = [];
  for (let i = 0; i < length; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides;
    index.push(a, b, a + sides, b, b + sides, a + sides);
  }
  for (let i = 1; i < sides - 1; i++) {
    index.push(0, i, i + 1, length * sides, length * sides + i + 1, length * sides + i);
  }
  geometry.setAttribute('position', pos.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('normal', normals.setUsage(T.DynamicDrawUsage));
  geometry.setIndex(index);
  const mesh = new T.Mesh(geometry, source.material.clone());
  mesh.name = source.name;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.wire = wire;
  const section = new T.Vector3(), tangent = new T.Vector3(), binormal = new T.Vector3();
  const rings = Array.from({length: length + 1}, (_, i) => {
    const u = i / length, angle = 2 * Math.PI * u * turns;
    return [u, Math.cos(angle), -Math.sin(angle)];
  });
  const circle = Array.from({length: sides}, (_, j) => [Math.cos(j / sides * 2 * Math.PI), Math.sin(j / sides * 2 * Math.PI)]);
  let lastLow, lastHigh;
  function shape(low, high) {
    if (Math.abs(low - lastLow) < .00002 && Math.abs(high - lastHigh) < .00002) return;
    lastLow = low;
    lastHigh = high;
    const middle = high - low, radius = .062;
    for (let i = 0; i <= length; i++) {
      const [u, x, z] = rings[i];
      // Closely spaced end turns seat flat. Keep the minimum pitch over one wire diameter.
      const bias = Math.min(.38, 1 - turns * (wire * 2 + .001) / middle);
      const y = low + middle * (u - bias * Math.sin(u * 2 * Math.PI) / (2 * Math.PI));
      tangent.set(z * radius * 2 * Math.PI * turns, middle * (1 - bias * Math.cos(u * 2 * Math.PI)), -x * radius * 2 * Math.PI * turns).normalize();
      binormal.crossVectors(tangent, section.set(x, 0, z));
      for (let j = 0; j < sides; j++) {
        const [c, s] = circle[j], k = i * sides + j;
        const nx = x * c + binormal.x * s, ny = binormal.y * s, nz = z * c + binormal.z * s;
        pos.setXYZ(k, radius * x + wire * nx, y + wire * ny, radius * z + wire * nz);
        normals.setXYZ(k, nx, ny, nz);
      }
    }
    pos.needsUpdate = normals.needsUpdate = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }
  return {mesh, shape};
}

function mountParts(T, model, pivot) {
  const group = new T.Group();
  group.name = 'H14';
  const barrel = model.getObjectByName('W41');
  const piston = model.getObjectByName('W42');
  const top = model.getObjectByName('W44');
  group.add(barrel, piston, top);
  barrel.position.y = 0;
  const coils = ['W48', 'W43'].map((name, i) => spring(T, model.getObjectByName(name), !!i));
  for (const coil of coils) group.add(coil.mesh);
  group.position.copy(pivot);
  const stockColor = model.getObjectByName('W48').material.color.clone();
  let length = nominalLength, variant = 'stock';
  function resize(next) {
    length = next;
    piston.position.y = length - .152;
    top.position.y = length;
    for (const coil of coils) coil.shape(cup, length - .039);
  }
  function choose(value) {
    variant = value || 'stock';
    const lifted = variant === 'lifted';
    coils[0].mesh.visible = !lifted;
    coils[1].mesh.visible = lifted;
    coils[0].mesh.material.color.set(variant.startsWith('#') ? variant : stockColor);
  }
  resize(length);
  choose(variant);
  return {group, barrel, piston, top, coils, resize, choose, length: () => length, variant: () => variant};
}

function solid(T, parent, name, geometry, material, x, y, z) {
  const mesh = new T.Mesh(geometry, material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function frontCorner(ctx, meta, axle, index) {
  const {T, car} = ctx, side = Math.sign(meta.pos.x);
  const ref = (a) => new T.Vector3(side * a[0], a[1], a[2]);
  const origin = meta.pos.clone();
  const body = ctx.model('W20');
  body.name = `W20-${side > 0 ? 'L' : 'R'}`;
  body.position.copy(origin);
  if (side < 0) body.children.forEach(reflectPart);
  car.add(body);
  const hub = new T.Group(), disc = new T.Group();
  hub.name = 'Front steering knuckle';
  disc.name = 'Front hub and rotor';
  body.add(hub);
  hub.add(disc);
  for (const name of ['W21', 'W22']) disc.add(body.getObjectByName(name));
  for (const name of ['W23', 'W24', 'W25', 'W26']) hub.add(body.getObjectByName(name));
  const arm = body.getObjectByName('W27'), upper = body.getObjectByName('W28');
  const shaft = body.getObjectByName('W29'), tie = body.getObjectByName('W30');
  const restLower = ref(lowerBall), restUpper = ref(upperBall), restAxis = restUpper.clone().sub(restLower).normalize();
  const topPivot = ref(lowerEye).add(new T.Vector3(0, nominalLength * Math.cos(.13962634), -nominalLength * Math.sin(.13962634)));
  const stockModel = ctx.model('W40');
  const module = mountParts(T, stockModel, ref(lowerEye));
  ctx.dispose(stockModel);
  body.add(module.group);
  // H08's mount stops just under the moulded tower. A fixed socket spans the
  // last few millimetres and remains on the body while the assembly is out.
  const socketMat = new T.MeshStandardMaterial({color: 0x455158, metalness: .46, roughness: .49});
  const socket = new T.LatheGeometry([
    new T.Vector2(.055, -.002), new T.Vector2(.073, -.002), new T.Vector2(.063, .011),
    new T.Vector2(.042, .027), new T.Vector2(.035, .027), new T.Vector2(.055, -.002),
  ], 32);
  solid(T, body, 'Fixed front upper mount socket', socket, socketMat, topPivot.x, topPivot.y, topPivot.z);
  const up = new T.Vector3(0, 1, 0), z = new T.Vector3(0, 0, 1);
  const restShaft = shaft.position.clone(), restTie = tie.position.clone();
  const shaftInner = ref([-.642, 0, 0]), tieInner = ref([-.625, -.017, -.176]);
  const armPivot = ref(lowerPivot), upperMount = ref(upperPivot);
  const lowerLength = restLower.distanceTo(armPivot), upperLength = restUpper.distanceTo(upperMount);
  const span = restLower.distanceTo(restUpper);
  const key = side > 0 ? 'FL' : 'FR';
  const old = car.getObjectByName('Service_Suspension_' + key);
  if (old) old.visible = false;
  function link(node, anchor, rest, end) {
    const oldDirection = anchor.clone().sub(rest), direction = anchor.clone().sub(end);
    // Scale along the link's true end-to-end axis and then aim that axis. W30
    // is diagonally authored, so scaling its X axis alone loses its rack joint.
    const scale = direction.length() / oldDirection.length();
    const from = oldDirection.normalize(), to = direction.normalize();
    const nativeAxis = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), from);
    const axial = new T.Matrix4().makeRotationFromQuaternion(nativeAxis);
    const tilt = new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(from, to));
    node.matrixAutoUpdate = false;
    node.matrix.copy(tilt).multiply(axial).scale(new T.Vector3(scale, 1, 1)).multiply(axial.invert()).setPosition(end);
    node.matrixWorldNeedsUpdate = true;
  }
  function pose(bump, steer, spin, restY) {
    // Solve the upper joint as the intersection of its arm circle and the knuckle circle.
    const y = clamp(restLower.y + restY + bump - origin.y, armPivot.y - lowerLength * .98, armPivot.y + lowerLength * .98);
    const lower = new T.Vector3(armPivot.x + side * Math.sqrt(lowerLength ** 2 - (y - armPivot.y) ** 2), y, 0);
    const centers = upperMount.clone().sub(lower), distance = centers.length();
    const foot = (span ** 2 - upperLength ** 2 + distance ** 2) / (2 * distance);
    const height = Math.sqrt(Math.max(0, span ** 2 - foot ** 2));
    centers.divideScalar(distance);
    const lifted = lower.clone().addScaledVector(centers, foot).addScaledVector(new T.Vector3(centers.y * side, -centers.x * side, 0), height);
    const lowerAngle = Math.atan2(lower.y - armPivot.y, side * (lower.x - armPivot.x)) - Math.atan2(restLower.y - armPivot.y, side * (restLower.x - armPivot.x));
    const upperAngle = Math.atan2(lifted.y - upperMount.y, side * (lifted.x - upperMount.x)) - Math.atan2(restUpper.y - upperMount.y, side * (restUpper.x - upperMount.x));
    arm.rotation.z = lowerAngle * side;
    upper.rotation.z = upperAngle * side;
    const steerAxis = lifted.clone().sub(lower).normalize();
    hub.quaternion.setFromUnitVectors(restAxis, steerAxis).premultiply(new T.Quaternion().setFromAxisAngle(steerAxis, steer));
    hub.position.copy(lower).sub(restLower.clone().applyQuaternion(hub.quaternion));
    disc.rotation.x = spin;
    const eye = ref(lowerEye).sub(armPivot).applyAxisAngle(z, arm.rotation.z).add(armPivot);
    const shockAxis = topPivot.clone().sub(eye);
    module.group.position.copy(eye);
    module.group.quaternion.setFromUnitVectors(up, shockAxis.clone().normalize());
    module.resize(shockAxis.length());
    link(shaft, shaftInner, restShaft, restShaft.clone().applyQuaternion(hub.quaternion).add(hub.position));
    link(tie, tieInner, restTie, restTie.clone().applyQuaternion(hub.quaternion).add(hub.position));
    return origin.clone().add(hub.position);
  }
  return {axle, index, side, key, body, hub, arm, module, pose};
}

// Keep the factory rear castings, coil and damper. The rear lower and upper
// links have their own measured stations and do not use the front steering rig.
function rearCorner(ctx, meta, axle, index) {
  const {T, car} = ctx, side = Math.sign(meta.pos.x), origin = meta.pos.clone();
  const key = side > 0 ? 'RL' : 'RR';
  const stock = car.getObjectByName('Service_Suspension_' + key);
  const hub = new T.Group(), disc = new T.Group();
  hub.name = 'Rear knuckle';
  disc.name = 'Rear hub and rotor';
  car.add(hub);
  hub.add(disc);
  const steel = new T.MeshStandardMaterial({color: 0x7d858a, metalness: .65, roughness: .36});
  const iron = new T.MeshStandardMaterial({color: 0x42484a, metalness: .44, roughness: .50});
  const rotor = new T.LatheGeometry([
    new T.Vector2(.055, -.025), new T.Vector2(.150, -.025), new T.Vector2(.150, -.006),
    new T.Vector2(.087, -.006), new T.Vector2(.076, .034), new T.Vector2(.055, .034), new T.Vector2(.055, -.025),
  ], 48);
  rotor.rotateZ(-side * Math.PI / 2);
  solid(T, disc, 'Rear brake rotor', rotor, steel, -side * .015, 0, 0);
  const cap = new T.CylinderGeometry(.051, .059, .06, 32).rotateZ(-side * Math.PI / 2);
  solid(T, disc, 'Rear hub', cap, iron, side * .005, 0, 0);
  solid(T, hub, 'Rear bearing carrier', new T.CylinderGeometry(.052, .063, .105, 24).rotateZ(-side * Math.PI / 2), iron, -side * .081, 0, 0);
  const stud = new T.CylinderGeometry(.006, .006, .05, 12).rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 3;
    solid(T, disc, 'Rear stud', stud, steel, side * .035, .06985 * Math.cos(angle), .06985 * Math.sin(angle));
  }
  solid(T, hub, 'Rear fixed caliper', new T.BoxGeometry(.091, .124, .055), iron, -side * .03, -.012, -.134);

  const skins = [];
  if (stock) {
    for (const suffix of ['cast_aluminum', 'brushed_steel', 'dark_steel', 'cv_rubber']) {
      const mesh = stock.getObjectByName(`Service_Suspension_${key}_Detail_underbody_${suffix}`);
      if (mesh) skins.push([mesh, suffix]);
    }
    for (const suffix of ['brushed_steel', 'shock_black', 'shock_label']) {
      const mesh = stock.getObjectByName(`Service_Shock_${key}_Detail_underbody_${suffix}`);
      if (mesh) skins.push([mesh, suffix === 'brushed_steel' ? 'fixed' : 'damper']);
    }
    for (const suffix of ['dark_steel', 'spring_graphite']) {
      const mesh = stock.getObjectByName(`Service_Spring_${key}_Detail_underbody_${suffix}`);
      if (mesh) skins.push([mesh, suffix === 'dark_steel' ? 'seats' : 'coil']);
    }
  }
  car.updateWorldMatrix(true, true);
  // These eighteen factory meshes have already been drawn while the kit
  // loads. Release their immutable buffers once replaced by moving skins.
  const retired = new Set();
  const parts = skins.map(([mesh, kind]) => {
    retired.add(mesh.geometry);
    const geometry = mesh.geometry.clone();
    const source = geometry.getAttribute('position');
    const position = new T.Float32BufferAttribute(new Float32Array(source.count * 3), 3).setUsage(T.DynamicDrawUsage);
    const rest = [], carMatrix = car.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
    const toMesh = carMatrix.clone().invert();
    for (let i = 0; i < source.count; i++) rest.push(new T.Vector3().fromBufferAttribute(source, i).applyMatrix4(carMatrix));
    geometry.setAttribute('position', position);
    mesh.geometry = geometry;
    return {kind, rest, position, toMesh, geometry};
  });
  car.traverse(o => retired.delete(o.geometry));
  for (const geometry of retired) geometry.dispose();
  const hubPivot = new T.Vector3(side * .32, .32, origin.z);
  const rearEnd = new T.Vector3(side * .659, .327, origin.z);
  const damperBottom = new T.Vector3(side * .579, .314, origin.z + .095);
  const damperTop = new T.Vector3(side * .548, .687, origin.z + .095);
  const damperAxis = damperTop.clone().sub(damperBottom).normalize(), z = new T.Vector3(0, 0, 1);
  let previous = NaN;
  function pose(bump, steer, spin, restY) {
    const dy = restY - origin.y + bump;
    disc.rotation.x = spin;
    if (Math.abs(dy - previous) < .00002) return hub.position.clone();
    previous = dy;
    const d = rearEnd.clone().sub(hubPivot);
    const angle = side * (Math.asin(clamp((d.y + dy) / d.length(), -.98, .98)) - Math.atan2(d.y, side * d.x));
    const moved = d.clone().applyAxisAngle(z, angle).sub(d);
    hub.position.copy(origin).add(moved);
    const rodTravel = damperAxis.clone().multiplyScalar(moved.dot(damperAxis));
    const v = new T.Vector3();
    for (const {kind, rest, position, toMesh, geometry} of parts) {
      for (let i = 0; i < rest.length; i++) {
        const p = rest[i];
        v.copy(p);
        switch (kind) {
          case 'cast_aluminum': v.add(moved); break;
          case 'brushed_steel':
          case 'dark_steel': {
            // Damp the travel towards the inboard mounts. The trailing member
            // also has a fixed forward end; the rubber boots stay inboard.
            const outboard = clamp((Math.abs(p.x) - .30) / .34, 0, 1);
            const trailing = p.z > origin.z + .16 && p.y < .45 ? clamp((origin.z + .47 - p.z) / .31, 0, 1) : 1;
            v.addScaledVector(moved, outboard * trailing);
            break;
          }
          case 'damper': v.add(rodTravel); break;
          case 'seats': if (p.y < .49) v.add(rodTravel); break;
          case 'coil': {
            // Estimate the source helical ring's centre height from its phase.
            // Translation by ring preserves the low-poly stock wire cross section.
            const x = side * p.x - (.596 - (p.y - .35) * .14);
            const phase = Math.atan2(-(p.z - origin.z - .095), x) / (2 * Math.PI) * .050 * side;
            const base = side > 0 ? .356 : .333;
            const level = Math.round((p.y - base - phase) / .050) * .050 + phase + base;
            v.addScaledVector(rodTravel, clamp((.660 - level) / .305, 0, 1));
            break;
          }
        }
        v.applyMatrix4(toMesh);
        position.setXYZ(i, v.x, v.y, v.z);
      }
      position.needsUpdate = true;
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
    }
    return hub.position.clone();
  }
  return {axle, index, side, key, hub, pose};
}

function benchModule(ctx, parent, pivot, variant) {
  const model = ctx.model('W40');
  const module = mountParts(ctx.T, model, pivot);
  module.choose(variant);
  parent.add(module.group);
  ctx.dispose(model);
  return module;
}

export default function strut(ctx) {
  const {T, car, root, wheelMeta, wheelGroups, state} = ctx;
  const corners = [];
  const selections = {};
  const rotation = new T.Quaternion(), pivotAt = new T.Vector3();
  const up = new T.Vector3(0, 1, 0), world = (node) => node.getWorldPosition(new T.Vector3());
  const action = (id, label, icon, target, run, extra) => ({id, label, icon, target, run, ...extra});
  let work = null;
  const overrides = new Map();
  const locate = (sel) => corners.find(corner => corner.axle === sel?.axle && corner.index === sel.index);
  const saved = (corner) => selections[corner.key] ?? state.service?.[corner.key] ?? 'stock';
  const restY = (corner) => {
    const m = wheelMeta[corner.axle][corner.index];
    return (m.currentOffset ?? m.stockOffset ?? m.pos.y) - ctx.ride();
  };
  function sync() {
    if (!corners.length && ctx.ready('W20') && ctx.ready('W40')) {
      for (const axle of ['front', 'rear']) for (const [index, meta] of wheelMeta[axle].entries()) {
        corners.push(axle === 'front' ? frontCorner(ctx, meta, axle, index) : rearCorner(ctx, meta, axle, index));
      }
    }
    for (const corner of corners) corner.module?.choose(saved(corner));
    rideChanged();
  }
  function rideChanged() {
    for (const corner of corners) {
      const spin = wheelGroups[corner.axle][corner.index]?.rotation.x || 0;
      const override = overrides.get(corner);
      if (override) corner.pose(override.bump, override.steer, override.spin, restY(corner));
      else corner.pose(0, 0, spin, restY(corner));
    }
  }
  function pose(sel, {bump = 0, steer = 0, spin = 0} = {}) {
    const corner = locate(sel);
    if (!corner) return wheelMeta[sel.axle][sel.index].pos.clone();
    if (bump || steer) overrides.set(corner, {bump, steer, spin});
    else overrides.delete(corner);
    return corner.pose(bump, steer, spin, restY(corner));
  }
  function finish() {
    if (!work) return;
    work.corner.module.group.visible = true;
    ctx.dispose(work.gear);
    work = null;
  }
  function exit() {
    finish();
    overrides.clear();
    for (const key of Object.keys(selections)) delete selections[key];
    sync();
  }
  function accept() {
    for (const key of Object.keys(selections)) delete selections[key];
    overrides.clear();
    sync();
  }
  function makeTools(corner) {
    const gear = new T.Group();
    gear.name = 'Pajero suspension service';
    root.add(gear);
    const press = ctx.model('W40');
    const bench = new T.Group();
    bench.name = 'W40 spring compressor';
    const wheel = car.worldToLocal(world(corner.hub));
    pivotAt.set(corner.side * 1.92, 0, wheel.z + 1.05);
    bench.position.copy(root.worldToLocal(car.localToWorld(pivotAt.clone())));
    bench.position.y = 0;
    if (corner.side < 0) bench.rotation.y = Math.PI;
    gear.add(bench);
    bench.add(press);
    for (const name of ['W41', 'W42', 'W43', 'W44', 'W48']) ctx.dispose(press.getObjectByName(name));
    const jaws = press.getObjectByName('W46'), screw = press.getObjectByName('W47');
    const ratchet = press.getObjectByName('W49');
    const fastenerSteel = new T.MeshStandardMaterial({color: 0xb7bbb8, roughness: .36, metalness: .6});
    const yellow = new T.MeshStandardMaterial({color: 0xe9aa31, roughness: .46, metalness: .18});
    const foot = root.worldToLocal(corner.arm.localToWorld(new T.Vector3(corner.side * .174, -.053, .076)));
    const stand = new T.Group();
    stand.name = 'Lower arm support';
    stand.position.set(foot.x + corner.side * .80, 0, foot.z);
    gear.add(stand);
    solid(T, stand, 'Support foot', new T.CylinderGeometry(.123, .146, .036, 20), yellow, 0, .018, 0);
    solid(T, stand, 'Support body', new T.CylinderGeometry(.042, .061, .139, 16), yellow, 0, .091, 0);
    const rod = solid(T, stand, 'Support screw', new T.CylinderGeometry(.019, .019, 1, 18), fastenerSteel, 0, .10, 0);
    const pad = solid(T, stand, 'Arm saddle', new T.BoxGeometry(.111, .028, .129), yellow, 0, .173, 0);
    const nuts = new T.Group();
    nuts.name = 'Strut fasteners';
    gear.add(nuts);
    const eyePin = solid(T, nuts, 'Lower eye locking nut', new T.CylinderGeometry(.014, .014, .017, 6).rotateX(Math.PI / 2), fastenerSteel, 0, 0, 0);
    const topNuts = Array.from({length: 3}, (_, i) => solid(T, nuts, 'Upper mount nut', new T.CylinderGeometry(.012, .012, .015, 6), fastenerSteel, Math.cos(i * Math.PI * 2 / 3) * .065, .018, -Math.sin(i * Math.PI * 2 / 3) * .065));
    const upperNuts = new T.Group();
    nuts.add(upperNuts);
    upperNuts.add(...topNuts);
    const o = corner.module;
    upperNuts.position.copy(root.worldToLocal(world(o.top)));
    upperNuts.quaternion.copy(o.top.getWorldQuaternion(new T.Quaternion()));
    eyePin.position.copy(root.worldToLocal(o.group.localToWorld(new T.Vector3(0, 0, .041))));
    const selected = saved(corner);
    const portable = benchModule(ctx, gear, root.worldToLocal(world(o.group)), selected);
    portable.group.quaternion.copy(o.group.getWorldQuaternion(new T.Quaternion()));
    portable.resize(o.length());
    portable.group.visible = false;
    const candidates = ['stock', 'lifted'].map((value, i) => benchModule(ctx, bench, new T.Vector3(.26, .12, i === 0 ? -.075 : .079), value));
    for (const item of candidates) item.group.visible = false;
    bench.visible = false;
    const current = benchModule(ctx, bench, new T.Vector3(0, .1, 0), selected);
    current.group.visible = false;
    const fingers = [-1, 1].map(side => solid(T, jaws, 'Spring retaining jaw', new T.BoxGeometry(.026, .016, .045), yellow, side * .081, -.055, .004));
    const cassette = new T.Group();
    cassette.name = 'Retaining collar';
    bench.add(cassette);
    for (const i of [0, 1]) solid(T, cassette, 'Captive spring collar', new T.TorusGeometry(.080, .004, 6, 40).rotateX(Math.PI / 2), yellow, 0, cup + i * .125, 0);
    for (const side of [-1, 1]) solid(T, cassette, 'Retaining rail', new T.CylinderGeometry(.005, .005, .125, 8), yellow, side * .080, cup + .0625, 0);
    cassette.visible = false;
    const topRest = current.top.position.clone();
    return {corner, gear, stand, foot, rod, pad, portable, candidates, current, nuts, eyePin, upperNuts, ratchet, bench, jaws, screw, fingers, cassette, topRest, stage: 'support', travel: 0, selected};
  }
  function extendSupport(w, f) {
    const y = .173 + (w.foot.y - .173) * f;
    w.pad.position.y = y;
    w.rod.position.y = (.134 + y) * .5;
    w.rod.scale.y = Math.max(.02, y - .134);
  }
  function turnPress(w, f) {
    w.travel = f;
    w.screw.rotation.y = f * (Math.PI * 6);
    w.screw.position.y = .615 - pressStroke * f;
    w.jaws.position.y = .550 - pressStroke * f;
    w.current.resize(nominalLength - pressStroke * f);
    for (const finger of w.fingers) finger.position.x = Math.sign(finger.position.x) * (.081 - .014 * f);
  }
  function focusSupport(w) {
    const target = world(w.corner.hub).add(new T.Vector3(0, -.38, 0));
    return ctx.focus(target, [w.corner.side, .21, .12], 2.18);
  }
  async function begin(corner) {
    work = makeTools(corner);
    const w = work;
    await focusSupport(w);
    await ctx.anim(450, p => { w.stand.position.x = w.foot.x + corner.side * .80 * (1 - p); });
    w.stand.position.z = w.foot.z;
  }
  async function support(w) {
    await ctx.anim(360, p => extendSupport(w, p));
    await ctx.focus(w.corner.hub, [w.corner.side, .18, .16], 1.58);
    ctx.sound('click');
    w.stage = 'fasteners';
  }
  async function free(w) {
    const pin = w.eyePin.position.clone(), nuts = w.upperNuts.position.clone();
    await ctx.anim(380, p => {
      w.eyePin.position.z = pin.z + .052 * p;
      w.eyePin.rotation.z = Math.PI * 4 * p;
      w.upperNuts.position.y = nuts.y + .032 * p;
      for (const nut of w.upperNuts.children) nut.rotation.y = Math.PI * 4 * p;
    });
    w.nuts.visible = false;
    ctx.sound('click');
    w.stage = 'extract';
  }
  async function transfer(w, module, target, q, takingOut) {
    const source = module.group.position.clone(), orientation = module.group.quaternion.clone();
    const side = w.corner.side;
    const near = takingOut ? source : target;
    const away = near.clone().add(new T.Vector3(side * .77, -.09, 0));
    const mid = away.clone().add(new T.Vector3(0, .06, .30));
    const outside = takingOut ? target : source;
    const path = [near, near.clone().add(new T.Vector3(side * .13, -.09, 0)), away, mid, new T.Vector3(outside.x, Math.max(mid.y, outside.y + .11), outside.z), outside];
    if (!takingOut) path.reverse();
    await ctx.anim(1080, p => {
      const phase = Math.min(4, Math.floor(p * 5));
      module.group.position.lerpVectors(path[phase], path[phase + 1], p * 5 - phase);
      module.group.quaternion.slerpQuaternions(orientation, q, takingOut ? clamp((p - .38) / .62, 0, 1) : clamp(p / .61, 0, 1));
      module.resize(T.MathUtils.lerp(takingOut ? w.corner.module.length() : nominalLength, takingOut ? nominalLength : w.corner.module.length(), p));
    });
  }
  function focusTransfer(w,benchEye) {
    const center = world(w.corner.hub).lerp(benchEye, .54);
    center.y += .18;
    return ctx.focus(center, [w.corner.side, .40, .22], 2.65);
  }
  async function extract(w) {
    w.corner.module.group.visible = false;
    w.portable.group.visible = true;
    w.bench.visible = true;
    const benchEye = w.bench.localToWorld(new T.Vector3(0, .1, 0));
    const shift = w.bench.getWorldQuaternion(rotation).clone();
    // Focus before the transfer ends so both endpoints remain visible on approach.
    await focusTransfer(w,benchEye);
    await transfer(w, w.portable, root.worldToLocal(benchEye), shift, true);
    w.portable.group.visible = false;
    w.current.group.visible = true;
    ctx.sound('click');
    w.stage = 'route';
    await ctx.focus(w.bench, [w.corner.side, .44, -.22], 1.22);
  }
  async function fit(w, value, candidate) {
    await focusTransfer(w,w.bench.localToWorld(new T.Vector3(0, .1, 0)));
    const module = w.portable;
    const o = w.corner.module;
    module.choose(value);
    module.resize(nominalLength);
    if (candidate) {
      module.group.position.copy(root.worldToLocal(world(candidate.group)));
      candidate.group.visible = false;
    } else {
      module.group.position.copy(root.worldToLocal(world(w.current.group)));
      w.current.group.visible = false;
    }
    module.group.quaternion.copy(w.bench.getWorldQuaternion(rotation));
    module.group.visible = true;
    await transfer(w, module, root.worldToLocal(world(o.group)), o.group.getWorldQuaternion(rotation).clone(), false);
    o.choose(value);
    o.group.visible = true;
    module.group.visible = false;
    w.nuts.visible = true;
    ctx.sound('click');
    w.selected = value;
    w.stage = 'refasten';
    await ctx.focus(w.corner.hub, [w.corner.side, .18, .16], 1.58);
  }
  async function refasten(w) {
    const pin = w.eyePin.position.clone(), nuts = w.upperNuts.position.clone();
    await ctx.anim(380, p => {
      w.eyePin.position.z = pin.z - .052 * p;
      w.eyePin.rotation.z = Math.PI * 4 * (1 - p);
      w.upperNuts.position.y = nuts.y - .032 * p;
      for (const nut of w.upperNuts.children) nut.rotation.y = Math.PI * 4 * (1 - p);
    });
    ctx.sound('click');
    await focusSupport(w);
    await ctx.anim(390, p => extendSupport(w, 1 - p));
    selections[w.corner.key] = w.selected;
    finish();
    ctx.sound('done');
  }
  async function quick(w) {
    const from = w.current.group.position.clone(), parking = new T.Vector3(-.26, .075, .12);
    await ctx.anim(450, p => {
      w.current.group.position.lerpVectors(from, parking, p);
      w.current.group.position.y += .10 * Math.sin(Math.PI * p);
    });
    for (const [i, candidate] of w.candidates.entries()) {
      candidate.group.position.set(i === 0 ? .27 : .45, .087, i === 0 ? .07 : -.15);
      candidate.group.visible = true;
    }
    w.stage = 'quick';
    await ctx.focus(w.bench, [w.corner.side, .62, -.32], 1.5);
  }
  async function secure(w) {
    const initial = w.travel;
    await ctx.anim(550, p => turnPress(w, initial + (1 - initial) * p));
    ctx.sound('click');
    w.stage = 'captured';
  }
  function previewPress(w, f) {
    // No staged release before the safety collar is closed.
    turnPress(w, f);
    ctx.draw();
  }
  async function cap(w, opening) {
    const top = w.current.top;
    const seated = w.topRest.clone().addScaledVector(up, -pressStroke);
    const clear = seated.clone().add(new T.Vector3(0, .018, .168));
    const parked = new T.Vector3(.28, .09, .11);
    const ratchetRest = w.ratchet.position.clone();
    if (opening) {
      await ctx.anim(420, p => {
        w.ratchet.position.copy(ratchetRest).lerp(new T.Vector3(0, seated.y + .10, .016), Math.sin(Math.PI * p));
        w.ratchet.rotation.y = Math.PI * .24 * Math.sin(2 * Math.PI * p);
      });
    }
    await ctx.anim(520, p => {
      const f = opening ? p : 1 - p;
      if (f < .58) top.position.copy(seated).lerp(clear, f / .58);
      else top.position.copy(clear).lerp(parked, (f - .58) / .42);
    });
    ctx.sound('click');
    if (opening) {
      const alternate = w.current.variant() === 'lifted' ? 0 : 1;
      const holder = w.candidates[alternate];
      for (const node of [holder.barrel, holder.piston, holder.top]) node.visible = false;
      holder.group.visible = true;
      w.stage = 'springs';
    } else w.stage = 'release';
  }
  async function changeSpring(w, value) {
    const previous = w.current.variant();
    if (previous !== value) {
      const chosen = w.candidates[value === 'lifted' ? 1 : 0];
      const removed = w.candidates[previous === 'lifted' ? 1 : 0];
      const target = removed.group.position.clone().sub(w.current.group.position);
      const source = chosen.group.position.clone().sub(w.current.group.position);
      const out = w.current.coils[previous === 'lifted' ? 1 : 0].mesh;
      const incoming = w.current.coils[value === 'lifted' ? 1 : 0].mesh;
      const captive = w.cassette;
      captive.visible = true;
      const move = (mesh, a, b, p) => {
        mesh.position.copy(a).lerp(b, p);
        mesh.position.y += .14 * Math.sin(Math.PI * p);
        captive.position.copy(mesh.position).add(w.current.group.position);
      };
      await ctx.anim(450, p => move(out, new T.Vector3(), target, p));
      removed.resize(nominalLength - pressStroke);
      removed.group.visible = true;
      for (const node of [removed.barrel, removed.piston, removed.top]) node.visible = false;
      out.position.set(0, 0, 0);
      w.current.choose(value);
      chosen.group.visible = false;
      await ctx.anim(450, p => move(incoming, source, new T.Vector3(), p));
      captive.visible = false;
    }
    ctx.sound('click');
    await cap(w, false);
  }
  async function release(w) {
    await ctx.anim(500, p => turnPress(w, 1 - p));
    w.stage = 'return';
    ctx.sound('click');
  }
  function actions(selection) {
    const corner = locate(selection);
    if (!work) {
      if (!corner?.module) return [];
      return [action('strut-access', 'Подвести опору к стойке', corner.module.group, corner.arm, () => begin(corner), {mark:corner.module.group})];
    }
    const w = work;
    switch (w.stage) {
      case 'support':
        return [action('strut-support', 'Подпереть нижний рычаг', w.stand, w.corner.arm, () => support(w), {source: w.pad})];
      case 'fasteners':
        return [action('strut-unfasten', 'Освободить стойку', w.eyePin, [w.eyePin, w.upperNuts], () => free(w), {mark:[w.eyePin,w.upperNuts,w.corner.module.group]})];
      case 'extract':
        return [action('strut-out', 'Вынуть стойку', w.corner.module.group, w.corner.module.group, () => extract(w))];
      case 'route':
        return [
          action('strut-quick', 'Выбрать готовую стойку', w.current.group, w.current.group, () => quick(w)),
          action('strut-press', 'Зажать пружину', w.screw, w.screw, () => secure(w), {
            drag: f => previewPress(w, clamp(f, 0, 1)), cancelDrag: () => previewPress(w, 0),
          }),
        ];
      case 'quick':
        return w.candidates.map((candidate, i) => action(i ? 'strut-quick-lifted' : 'strut-quick-stock', i ? 'Поставить усиленную стойку' : 'Поставить штатную стойку', candidate.group, candidate.group, () => fit(w, candidate.variant(), candidate), {installed: candidate.variant() === w.selected}));
      case 'captured':
        return [action('strut-top', 'Снять верхнюю опору', w.ratchet, w.current.top, () => cap(w, true), {source: w.ratchet})];
      case 'springs':
        return w.candidates.map((candidate, i) => {
          const installed = candidate.variant() === w.current.variant();
          const spring = (installed ? w.current : candidate).coils[i].mesh;
          return action(i ? 'strut-spring-lifted' : 'strut-spring-stock', i ? 'Выбрать усиленную пружину' : 'Выбрать штатную пружину', spring, spring, () => changeSpring(w, candidate.variant()), {installed});
        });
      case 'release':
        return [action('strut-release', 'Разжать стяжку', w.screw, w.screw, () => release(w))];
      case 'return':
        return [action('strut-in', 'Вернуть стойку в арку', w.current.group, w.current.group, () => fit(w, w.current.variant()))];
      case 'refasten':
        return [action('strut-fasten', 'Закрепить стойку', w.eyePin, [w.eyePin, w.upperNuts], () => refasten(w))];
    }
    return [];
  }
  return {
    sync, rideChanged, pose, actions, exit, accept,
    busy: () => Boolean(work),
    hub: sel => locate(sel)?.hub,
    quaternion: sel => locate(sel)?.hub.quaternion,
    pending: () => ({...selections}),
  };
}
