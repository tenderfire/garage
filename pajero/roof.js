// Atlas A00 / R00. Three.js car-local metres, +Z towards the nose.
import {conflicts} from '../field-gear.js';

const deckY = 1.890;
const deckZ = -.750;
const railX = .512;
const barZ = [.500, -.500];
const soleY = [-.081, -.068];
const lidAngle = 31 * Math.PI / 180;
const partId = (prefix, index) => prefix + String(index).padStart(2, '0');

function editSurface(T, source, edit) {
 const positions = Array.from(source.attributes.position.array);
 const normals = Array.from(source.attributes.normal.array);
 const faces = [];
 function split(poly, axis, sign, edge) {
  const inside = [], outside = [];
  for (let j = 0; j < poly.length; j++) {
   const a = poly[j], b = poly[(j + 1) % poly.length];
   const da = sign * (positions[3 * a + axis] - edge);
   const db = sign * (positions[3 * b + axis] - edge);
   (da >= 0 ? inside : outside).push(a);
   if ((da >= 0) === (db >= 0)) continue;
   const mix = da / (da - db), vertex = positions.length / 3;
   for (let k = 0; k < 3; k++) {
    positions.push(T.MathUtils.lerp(positions[3 * a + k], positions[3 * b + k], mix));
    normals.push(T.MathUtils.lerp(normals[3 * a + k], normals[3 * b + k], mix));
   }
   inside.push(vertex);
   outside.push(vertex);
  }
  return [inside, outside];
 }
 for (let i = 0; i < source.index.count; i += 3) {
  const triangle = [source.index.getX(i), source.index.getX(i + 1), source.index.getX(i + 2)];
  for (const polygon of edit(triangle, positions, split)) {
   for (let j = 2; j < polygon.length; j++) faces.push(polygon[0], polygon[j - 1], polygon[j]);
  }
 }
 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
 geometry.setIndex(faces);
 return geometry;
}

function fitFeet(T, car, supports) {
 const trim = car.getObjectByName('Pajero_Body_Plastic_Trim');
 const ray = new T.Raycaster();
 const down = new T.Vector3(0, -1, 0).transformDirection(car.matrixWorld);
 const profiles = barZ.map(z => [-1, 1].map(side =>
  [-.066, -.033, 0, .033, .066].map(offset => {
   ray.set(car.localToWorld(new T.Vector3(side * railX, deckY + .15, deckZ + z + offset)), down);
   const hit = trim && ray.intersectObject(trim, false)[0];
   const height = hit && car.worldToLocal(hit.point).y;
   return height > 1.79 ? height : null;
  })));
 if (profiles.flat(2).includes(null)) return false;

 supports.forEach((support, index) => support.traverse(mesh => {
  if (!mesh.isMesh) return;
  const geometry = mesh.material.name === 'rubber' ? editSurface(T, mesh.geometry, (triangle, _positions, split) => {
   let pieces = [triangle];
   for (const station of [-.033, 0, .033]) {
    pieces = pieces.flatMap(piece => split(piece, 2, 1, station)).filter(piece => piece.length >= 3);
   }
   return pieces;
  }) : mesh.geometry.clone();
  const positions = geometry.attributes.position;
  const point = new T.Vector3();
  for (let vertex = 0; vertex < positions.count; vertex++) {
   point.fromBufferAttribute(positions, vertex).add(mesh.position).add(support.position);
   const side = Math.sign(point.x);
   const profile = profiles[index][side < 0 ? 0 : 1];
   const sample = T.MathUtils.clamp((point.z - barZ[index]) / .033 + 2, 0, 4);
   const lower = Math.min(3, Math.floor(sample));
   const contact = T.MathUtils.lerp(profile[lower], profile[lower + 1], sample - lower);
   const blend = T.MathUtils.clamp((point.y + .027) / (soleY[index] + .027), 0, 1);
   const shift = (contact - deckY - soleY[index]) * blend;
   positions.setXYZ(vertex, positions.getX(vertex) + (railX - .520) * side,
    positions.getY(vertex) + shift, positions.getZ(vertex));
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  mesh.geometry = geometry;
 }));
 return true;
}

// The atlas tray has a continuous 5 mm skin. Clip its triangles on both skins
// around each leg, keeping the authored contour and normals outside the slots.
function cutClampSlots(T, tray, locations) {
 const skin = tray.getObjectByName('R01_geometry');
 const holes = locations.flatMap(({x, z}) => [-.046, .046].map(offset => ({
  x, z: z + offset, half: .0065,
 })));
 skin.geometry = editSurface(T, skin.geometry, (triangle, positions, split) => {
  const xs = triangle.map(j => positions[j * 3]);
  const zs = triangle.map(j => positions[j * 3 + 2]);
  const [minX, maxX, minZ, maxZ] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const overlaps = holes.filter(({x, z, half}) => minX <= x + half && maxX >= x - half &&
   minZ <= z + half && maxZ >= z - half);
  if (!overlaps.length) return [triangle];
  let pieces = [triangle];
  for (const {x, z, half} of overlaps) {
   pieces = pieces.flatMap(piece => {
    let remaining = piece;
    const kept = [];
    for (const [axis, sign, edge] of [[0, 1, x - half], [0, -1, x + half], [2, 1, z - half], [2, -1, z + half]]) {
     if (remaining.length < 3) break;
     const [inside, outside] = split(remaining, axis, sign, edge);
     remaining = inside;
     if (outside.length >= 3) kept.push(outside);
    }
    return kept;
   });
  }
  return pieces;
 });
 // Dark slot walls bridge the inner and outer skins at the flat fixing area.
 const wall = skin.material.clone();
 const targets = locations.map(({x, z}) => {
  const target = new T.Group();
  target.name = 'Clamp slot pair';
  target.position.set(x - tray.position.x, .0065 - tray.position.y, z - tray.position.z);
  tray.add(target);
  return target;
 });
 for (const [index, {z, half}] of holes.entries()) {
  const station = Math.floor(index / 2);
  const target = targets[station];
  for (const [dx, dz, w, l] of [[-half, 0, .001, 2 * half], [half, 0, .001, 2 * half],
   [0, -half, 2 * half, .001], [0, half, 2 * half, .001]]) {
   const edge = new T.Mesh(new T.BoxGeometry(w, .0052, l), wall.clone());
   edge.name = 'Clamp slot edge';
   edge.position.set(dx, -.0028, z + dz - locations[station].z);
   target.add(edge);
  }
 }
 wall.dispose();
 return targets;
}

function splitWingnuts(T, plate) {
 const authored = plate.children.filter(mesh => ['black', 'dark'].includes(mesh.material?.name));
 return [-.046, .046].map(offset => {
  const pivot = new T.Group();
  pivot.name = 'Wingnut';
  pivot.position.z = offset;
  plate.add(pivot);
  for (const mesh of authored) {
   mesh.visible = false;
   const geometry = mesh.geometry.clone();
   const positions = geometry.attributes.position;
   const index = geometry.index;
   const selected = [];
   for (let i = 0; i < index.count; i += 3) {
    if (positions.getZ(index.getX(i)) * offset > 0) selected.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
   }
   for (let i = 0; i < positions.count; i++) positions.setZ(i, positions.getZ(i) - offset);
   geometry.setIndex(selected);
   const wing = new T.Mesh(geometry, mesh.material.clone());
   wing.castShadow = true;
   pivot.add(wing);
  }
  return pivot;
 });
}

function makeStays(T, shell) {
 return [8, 9].map(index => {
  const authored = shell.getObjectByName(partId('R', index));
  const z = authored.position.z;
  const base = new T.Vector3(.125, .076, z);
  const top = new T.Vector3(.109, .203, z);
  const folded = new T.Vector3(-.091, .108, z);
  const lengths = [base.distanceTo(folded), top.distanceTo(folded)];
  const arms = authored.children.find(mesh => mesh.material?.name === 'dark').material;
  const metal = authored.children.find(mesh => mesh.material?.name === 'silver').material;
  for (const mesh of authored.children) mesh.visible = false;
  const rods = lengths.map(length => {
   const rod = new T.Mesh(new T.CylinderGeometry(.010, .010, length, 12), arms.clone());
   rod.name = 'Stay arm';
   rod.castShadow = true;
   shell.add(rod);
   return rod;
  });
  const pins = [base, folded, top].map(point => {
   const pin = new T.Mesh(new T.CylinderGeometry(.010, .010, .028, 12), metal.clone());
   pin.name = 'Stay pin';
   pin.rotation.x = Math.PI / 2;
   pin.position.copy(point);
   shell.add(pin);
   return pin;
  });
  return {base, top, lengths, rods, pins};
 });
}

function poseStays(T, stays, anchor, angle) {
 const longitudinal = new T.Vector3(0, 0, 1), vertical = new T.Vector3(0, 1, 0);
 for (const {base, top, lengths: [lower, upper], rods, pins} of stays) {
  const end = top.clone().sub(anchor).applyAxisAngle(longitudinal, angle).add(anchor);
  const chord = end.clone().sub(base);
  const distance = chord.length();
  chord.divideScalar(distance);
  const along = (lower * lower - upper * upper + distance * distance) / (2 * distance);
  const rise = Math.sqrt(Math.max(0, lower * lower - along * along));
  const knee = base.clone().addScaledVector(chord, along)
   .addScaledVector(new T.Vector3(-chord.y, chord.x, 0), rise);
  pins[1].position.copy(knee);
  pins[2].position.copy(end);
  for (const [index, a, b] of [[0, base, knee], [1, knee, end]]) {
   rods[index].position.copy(a).lerp(b, .5);
   rods[index].quaternion.setFromUnitVectors(vertical, b.clone().sub(a).normalize());
  }
 }
}

function makeStand(T, parent) {
 const stand = new T.Group();
 stand.name = 'Roof parts workbench';
 const box = (w, h, l, y, x, z, color) => {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, l), new T.MeshStandardMaterial({color, roughness: .72}));
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  stand.add(mesh);
 };
 box(.92, .075, 2.24, .7225, 0, 0, 0x567985);
 for (const x of [-.39, .39]) for (const z of [-.99, .99]) box(.07, .685, .07, .3425, x, z, 0x405e69);
 for (const x of [-.40, .40]) box(.07, .065, 2.09, .27, x, 0, 0x405e69);
 for (const z of [-.51, .51]) box(.75, .040, .12, .780, 0, z, 0x363f41);
 for (const sign of [-1, 1]) {
  box(1.16, .08, .20, .74, 0, sign * 1.21, 0x405e69);
  for (const x of [-.40, .40]) box(.075, .085, .34, .655, x, sign * 1.13, 0x405e69);
 }
 parent.add(stand);
 return stand;
}

export default function roof(ctx) {
 const {T, car, root, rig, state} = ctx;
 const vec = (x, y, z) => new T.Vector3(x, y, z);
 const seated = vec(0, deckY, deckZ);
 let assembly, stand, side = 1, openSide = 0, unlocked = 0;
 let stage = '', mode = '', tailMoving = false;
 let suppressed = [];

 function makeAssembly() {
  const group = new T.Group();
  group.name = 'Pajero Aurora 560';
  car.add(group);
  const rack = ctx.model('A00'), shell = ctx.model('R00');
  group.add(rack, shell);
  group.traverse(mesh => { if (mesh.isMesh) mesh.castShadow = true; });
  const supports = [3, 4].map(i => rack.getObjectByName(partId('A', i)));
  car.updateWorldMatrix(true, true);
  if (!fitFeet(T, car, supports)) {
   ctx.dispose(group);
   return null;
  }
  const bars = [1, 2].map((i, index) => {
   const beam = rack.getObjectByName(partId('A', i));
   const carrier = new T.Group();
   carrier.name = 'Roof crossbar ' + i;
   rack.add(carrier);
   carrier.add(beam, supports[index]);
   const fit = new T.Box3().setFromObject(carrier, true).min.y - car.getWorldPosition(vec(0, 0, 0)).y;
   carrier.position.copy(seated);
   const guides = [-1, 1].map(sign => {
    const guide = new T.Mesh(new T.BoxGeometry(.046, .005, .102),
     new T.MeshStandardMaterial({color: 0xb88240, roughness: .8}));
    guide.name = 'Crossbar placement';
    // fit is measured before the carrier is moved onto the roof.
    guide.position.copy(seated).add(vec(sign * railX, fit + .026, barZ[index]));
    guide.visible = false;
    group.add(guide);
    return guide;
   });
   return {carrier, beam, guides, mounted: true, rest: .780 - fit, index};
  });
  const clamps = [5, 6, 7, 8].map(i => {
   const bracket = rack.getObjectByName(partId('A', i));
   const plate = rack.getObjectByName(partId('A', i + 4));
   shell.add(plate, bracket);
   plate.position.y -= .0031;
   const nuts = splitWingnuts(T, plate);
   return {bracket, plate, nuts, fixed: true, home: plate.position.clone(), base: bracket.position.clone()};
  });
  const tray = shell.getObjectByName('R01');
  cutClampSlots(T, tray, clamps.map(c => c.base)).forEach((target, index) => {
   clamps[index].target = target;
  });
  const lid = shell.getObjectByName('R02');
  const hinge = new T.Group();
  hinge.name = 'Roof lid pivot';
  shell.add(hinge);
  hinge.add(lid);
  const locks = [-1, 1].map((sign, index) => {
   const body = shell.getObjectByName(partId('R', 4 + index));
   const slot = body.children.find(mesh => mesh.material?.name === 'rubber');
   const pivot = new T.Group();
   pivot.name = 'Lock cylinder';
   body.add(pivot);
   pivot.add(slot);
   slot.position.y += .0001;
   return {sign, body, pivot};
  });
  const key = shell.getObjectByName('R10');
  key.visible = false;
  shell.position.copy(seated);
  return {group, shell, tray, lid, bars, clamps, hinge, stays: makeStays(T, shell), locks, key};
 }

 function ensure() {
  if (!assembly && ctx.ready('A00') && ctx.ready('R00')) assembly = makeAssembly();
  return assembly;
 }

 function capPose(openingSide, fraction) {
  const {hinge, lid, stays} = assembly;
  const anchor = vec(-openingSide * .402, .143, 0);
  const angle = openingSide * lidAngle * fraction;
  hinge.position.copy(anchor);
  hinge.rotation.z = angle;
  lid.position.set(.402 - anchor.x, 0, 0);
  poseStays(T, stays, anchor, angle);
 }

 function lockFor(sign) {
  return assembly.locks.find(lock => lock.sign === sign);
 }

 function poseKey(sign, travel, angle) {
  const {key} = assembly;
  key.visible = true;
  const rest = 1 - travel;
  key.position.set(sign * (.484 + .086 * Math.sin(Math.PI * travel) - .074 * travel),
   .015 + .072 * travel + .11 * Math.sin(Math.PI * travel), -.5 * rest);
  key.rotation.set(sign * angle, sign > 0 ? Math.PI : 0, 0);
  lockFor(sign).pivot.rotation.x = sign * angle;
 }

 async function turnKey(sign, opening) {
  const start = opening ? 0 : Math.PI / 2, end = opening ? Math.PI / 2 : 0;
  await ctx.anim(220, p => poseKey(sign, p, start));
  await ctx.anim(180, p => poseKey(sign, 1, T.MathUtils.lerp(start, end, p)));
  ctx.sound('click');
  await ctx.anim(200, p => poseKey(sign, 1 - p, end));
  assembly.key.visible = !opening;
  unlocked = opening ? sign : 0;
 }

 function parkedX() { return side * 1.73; }

 function setupStand() {
  if (stand) ctx.dispose(stand);
  stand = makeStand(T, root);
  const ground = car.localToWorld(vec(parkedX(), 0, deckZ));
  ground.y = root.getWorldPosition(vec(0, 0, 0)).y;
  stand.position.copy(root.worldToLocal(ground));
 }

 function parked(height) {
  return car.worldToLocal(stand.localToWorld(vec(0, height, 0)));
 }

 function restBar(bar) {
  return parked(bar.rest).add(vec(0, 0, Math.sign(barZ[bar.index]) * .710));
 }

 function fastenerRest(clamp) {
  return clamp.home.clone().setZ(Math.sign(clamp.home.z) * .265).setY(.085);
 }

 function resetClamp(clamp, fixed) {
  clamp.plate.position.copy(clamp.home);
  clamp.bracket.position.copy(clamp.base);
  clamp.plate.visible = fixed;
  clamp.bracket.visible = fixed;
  clamp.fixed = fixed;
  for (const nut of clamp.nuts) nut.rotation.y = 0;
 }

 function travelPose() {
  const {shell, bars, clamps, key, locks} = assembly;
  shell.position.copy(seated);
  for (const bar of bars) {
   bar.carrier.position.copy(seated);
   for (const guide of bar.guides) guide.visible = false;
   bar.mounted = true;
  }
  for (const clamp of clamps) resetClamp(clamp, true);
  for (const lock of locks) lock.pivot.rotation.x = 0;
  key.visible = false;
  unlocked = 0;
  openSide = 0;
  capPose(1, 0);
 }

 function sync() {
  if (stage) return;
  if (state.extra.includes('aurora560')) {
   if (ensure()) travelPose();
  } else if (assembly) {
   ctx.dispose(assembly.group);
   assembly = null;
  }
 }

 function focusRoof(sign = side) {
  return ctx.focus(assembly.shell, [sign, .72, .12], 2.30);
 }

 function focusTransfer() {
  return ctx.focus(car.localToWorld(vec(parkedX() * .43, 1.42, deckZ)), [side, .68, .75], 3.55);
 }

 async function enter(option = {}) {
  if (!ensure()) {
   ctx.close();
   return;
  }
  side = option.side < 0 ? -1 : 1;
  mode = state.extra.includes('aurora560') ? 'browse' : 'install';
  travelPose();
  if (mode === 'browse') {
   stage = 'closed';
   poseKey(side, 0, 0);
   await focusRoof();
   return;
  }
  suppressed = state.extra.filter(id => conflicts('aurora560', id));
  for (const id of suppressed) ctx.suppressExtra(id, true);
  setupStand();
  assembly.shell.position.copy(parked(.800));
  for (const bar of assembly.bars) {
   bar.carrier.position.copy(restBar(bar));
   for (const guide of bar.guides) guide.visible = true;
   bar.mounted = false;
  }
  for (const clamp of assembly.clamps) resetClamp(clamp, false);
  stage = 'bars-on';
  await focusTransfer();
 }

 async function carry(object, destination, peak) {
  const start = object.position.clone();
  const aboveStart = start.clone().setY(peak), aboveEnd = destination.clone().setY(peak);
  await ctx.anim(240, p => object.position.copy(start).lerp(aboveStart, p));
  await ctx.anim(430, p => object.position.copy(aboveStart).lerp(aboveEnd, p));
  await ctx.anim(320, p => object.position.copy(aboveEnd).lerp(destination, p));
  ctx.sound('click');
 }

 async function moveBar(bar, mounting) {
  if (bar.mounted === mounting) return;
  for (const guide of bar.guides) guide.visible = false;
  await carry(bar.carrier, mounting ? seated : restBar(bar), deckY + .22);
  bar.mounted = mounting;
  if (assembly.bars.every(item => item.mounted === mounting)) {
   if (mounting) stage = 'box-on';
   else {
    ctx.commit({remove: ['aurora560']});
    stage = 'removed';
    ctx.sound('done');
   }
  }
 }

 async function moveBars(mounting) {
  for (const bar of assembly.bars) await moveBar(bar, mounting);
 }

 async function moveBox(mounting) {
  await carry(assembly.shell, mounting ? seated : parked(.800), deckY + .26);
  if (mounting) {
   stage = 'closed';
   poseKey(side, 0, 0);
   await focusRoof();
  } else stage = 'bars-off';
 }

 async function openLid(sign) {
  if (openSide || (unlocked && unlocked !== sign)) {
   ctx.hit(lockFor(sign).body);
   return;
  }
  if (side !== sign) {
   side = sign;
   await focusRoof(sign);
  }
  if (!unlocked) await turnKey(sign, true);
  openSide = sign;
  await ctx.anim(480, p => capPose(sign, p));
  stage = 'open';
  await focusClamps();
 }

 async function closeLid() {
  const sign = openSide;
  await focusRoof(sign);
  await ctx.anim(400, p => capPose(sign, 1 - p));
  openSide = 0;
  ctx.sound('click');
  stage = mode === 'remove' && assembly.clamps.every(c => !c.fixed) ? 'box-off' : 'closed';
  if (stage === 'closed') poseKey(sign, 0, Math.PI / 2);
 }

 async function lockLid() {
  if (openSide || !assembly.clamps.every(c => c.fixed)) return;
  await turnKey(unlocked, false);
  if (mode === 'install') {
   ctx.commit({add: ['aurora560'], remove: suppressed});
   ctx.dispose(stand);stand=null;
   mode = 'browse';
  }
  ctx.sound('done');
 }

 function focusClamps() {
  // Look through the open side before the first clamp is selected.
  return ctx.focus(car.localToWorld(vec(0, deckY + .10, deckZ)), [openSide, .65, .04],
   ctx.camera?.aspect > 1.5 ? 1.09 : 1.58);
 }

 async function fitClamp(clamp, mounting) {
  if (!openSide || clamp.fixed === mounting) return;
  await focusClamps();
  const {bracket, plate, nuts, base, home} = clamp;
  const low = base.clone().add(vec(0, -.044, 0));
  const outside = low.clone().setX(Math.sign(base.x) * .450);
  const plateAbove = home.clone().add(vec(0, .061, 0));
  const plateRest = fastenerRest(clamp);
  const turn = async forward => {
   for (const nut of nuts) {
    await ctx.anim(140, p => { nut.rotation.y = (forward ? p : 1 - p) * Math.PI * 2; });
   }
   ctx.sound('click');
  };
  if (mounting) {
   bracket.visible = true;
   bracket.position.copy(outside);
   await ctx.anim(210, p => bracket.position.copy(outside).lerp(low, p));
   await ctx.anim(210, p => bracket.position.copy(low).lerp(base, p));
   plate.visible = true;
   await ctx.anim(210, p => plate.position.copy(plateRest).lerp(plateAbove, p));
   await ctx.anim(180, p => plate.position.copy(plateAbove).lerp(home, p));
   await turn(true);
  } else {
   await turn(false);
   await ctx.anim(170, p => plate.position.copy(home).lerp(plateAbove, p));
   await ctx.anim(170, p => plate.position.copy(plateAbove).lerp(plateRest, p));
   plate.visible = false;
   await ctx.anim(200, p => bracket.position.copy(base).lerp(low, p));
   await ctx.anim(200, p => bracket.position.copy(low).lerp(outside, p));
   bracket.visible = false;
  }
  clamp.fixed = mounting;
 }

 async function checkTail() {
  tailMoving = true;
  await ctx.rearAccess?.(true);
  await ctx.focus(car.localToWorld(vec(0, 1.38, -1.61)), [-1, .53, -.83], 3.25);
  await ctx.anim(720, p => rig.pose('tail', p));
  ctx.sound('click');
  await ctx.anim(720, p => rig.pose('tail', 1 - p));
  await ctx.rearAccess?.(false);
  tailMoving = false;
  await focusRoof();
  ctx.sound('done');
 }

 async function fitAll(mounting) {
  for (const clamp of assembly.clamps) await fitClamp(clamp, mounting);
 }

 function barsAction(mounting) {
  const candidates = assembly.bars.filter(bar => bar.mounted !== mounting);
  const destinations = mounting ? candidates.flatMap(bar => bar.guides) : [stand];
  const carriers = candidates.map(bar => bar.carrier);
  return {id: mounting ? 'roof-fit-bars' : 'roof-remove-bars',
   label: mounting ? 'Поставить поперечины' : 'Снять поперечины',
   icon: candidates[0].beam, source: carriers,
   mark: mounting ? candidates.map(bar => bar.guides.find(g => Math.sign(g.position.x) === side)) : carriers,
   target: [...destinations, ...carriers],
   run: () => moveBars(mounting), individual: target => {
    const bar = candidates.find(item => item.carrier === target || item.guides.includes(target));
    return bar ? moveBar(bar, mounting) : moveBars(mounting);
   }};

 }

 function lockAction(sign) {
  const {body} = lockFor(sign);
  return {id: sign > 0 ? 'roof-open-left' : 'roof-open-right',
   label: sign > 0 ? 'Открыть слева' : 'Открыть справа', icon: body,
   target: sign === side ? [body, assembly.lid] : body,
   source: sign === side ? assembly.key : undefined, selected: sign === side, run: () => openLid(sign)};
 }

 function clampAction(mounting) {
  const candidates = assembly.clamps.filter(c => c.fixed !== mounting);
  return {id: mounting ? 'roof-fit-clamps' : 'roof-release-clamps',
   label: mounting ? 'Затянуть скобы' : 'Освободить скобы', icon: candidates[0].plate,
   target: candidates.map(c => mounting ? c.target : c.plate),
   markPoint: (part, box) => {
    // At the near edge the box lip covers the slot. Point at the
    // top of the fixing, directly above its pair of holes.
    const point = box.getCenter(vec());
    if (car.worldToLocal(point.clone()).x * openSide > 0) point.y += .075;
    return point;
   },
   run: () => fitAll(mounting),
   individual: target => fitClamp(candidates.find(c => (mounting ? c.target : c.plate) === target), mounting)};
 }

 function actions() {
  if (!assembly || !stage) return [];
  const {shell, lid, key, clamps} = assembly;
  if (stage === 'bars-on' || stage === 'bars-off') return [barsAction(stage === 'bars-on')];
  if (stage === 'box-on') return [{id: 'roof-fit-box', label: 'Опустить бокс', icon: shell,
   target: assembly.bars.map(bar => bar.beam), source: shell, run: () => moveBox(true)}];
  if (stage === 'box-off') return [{id: 'roof-remove-box', label: 'Перенести бокс на стол', icon: shell,
   target: stand, source: shell, run: async () => { await focusTransfer(); await moveBox(false); }}];
  const done = {id: 'roof-done', label: 'Готово', icon: '✓', run: () => ctx.close()};
  if (stage === 'removed') return [done];
  if (stage === 'closed') {
   if (unlocked && clamps.every(c => c.fixed)) return [
    {id: 'roof-lock', label: 'Запереть ключом', icon: key, source: key, target: lockFor(unlocked).body, run: lockLid},
    {id: 'roof-reopen', label: 'Поднять крышку', icon: lid, target: lid, mark: false, run: () => openLid(unlocked)},
   ];
   if (unlocked) return [{id: 'roof-reopen', label: 'Поднять крышку', icon: lid, target: lid, run: () => openLid(unlocked)}];
   const options = [lockAction(side), lockAction(-side)];
   if (mode === 'browse' && rig.parts.tail) options.push({id: 'roof-check-tail', label: 'Проверить заднюю дверь',
    icon: rig.parts.tail, target: rig.parts.tail, installed: true, run: checkTail});
   if (mode === 'browse') {
    for (const option of options) option.mark = false;
    options.unshift(done);
   }
   return options;
  }
  const close = {id: 'roof-close', label: 'Опустить крышку', icon: lid, target: lid, run: closeLid};
  if (mode === 'install' && clamps.some(c => !c.fixed)) return [clampAction(true)];
  if (mode === 'remove' && clamps.some(c => c.fixed)) return [clampAction(false)];
  if (mode === 'browse') return [close, {id: 'roof-start-removal', label: 'Подготовить снятие', icon: clamps[0].plate, mark: clamps.map(clamp=>clamp.plate),
   run: () => { mode = 'remove'; setupStand(); }}];
  return [close];
 }

 function contains(object) {
  for (let node = object; node; node = node.parent) {
   if (!node.visible) return false;
   if (assembly && node === assembly.group) return assembly.group.visible;
  }
  return false;
 }

 function exit() {
  if (tailMoving) rig.pose('tail', 0);
  tailMoving = false;
  if (stand) ctx.dispose(stand);
  stand = null;
  for (const id of suppressed) ctx.suppressExtra(id, false);
  suppressed = [];
  stage = '';
  sync();
 }

 function destroy() {
  if (assembly) ctx.dispose(assembly.group);
  assembly = null;
 }

 function title() {
  if(stage==='bars-on') return 'Поставь поперечины';
  if(stage==='box-on') return 'Поставь бокс на крышу';
  if(stage==='bars-off') return 'Сними поперечины';
  if(stage==='box-off') return 'Перенеси бокс на стол';
  if(stage==='removed') return 'Бокс снят';
  if(stage==='closed' && unlocked) return 'Запри бокс ключом';
  if(stage==='closed') return mode==='install' ? 'Открой бокс для скоб' : 'Бокс установлен';
  if(stage==='open' && mode!=='browse'){
   const install=mode==='install';
   const count=assembly.clamps.filter(c=>c.fixed!==install).length;
   if(!count)return 'Закрой крышку';
   return (install?'Затяни скобы':'Ослабь скобы')+' · '+count;
  }
  return 'Аврора 560';
 }
 return {sync, enter, actions, contains, exit, destroy, title};
}
