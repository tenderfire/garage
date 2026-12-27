import {TOW_ROAD_WHEEL} from './tow-detail.js';

const AXLE = {
 bogtipper: {x: 1.00, z: -2.03, radius: .46, width: .43},
 lighttower: {x: .97, z: -2.08, radius: .43, width: .40}
};
const sides = [-1, 1];

// Dimensions are in metres. Only the two road-wheel groups use the trailer origin
// directly. The rest of the model is easier to lay out with y=0 at ground level.
export function makeSwampTow(T, type, m) {
 const axle = AXLE[type];
 if (!axle) return null;
 const tipper = type === 'bogtipper';
 const g = new T.Group();
 g.name = tipper ? 'Low-pressure dump trailer' : 'Mobile generator and lighting tower';
 const ground = new T.Group();
 ground.position.y = -m.rear[0];
 g.add(ground);

 const material = (color, metalness = .15, roughness = .51) =>
  new T.MeshStandardMaterial({color, metalness, roughness});
 const frame = material(0x303b40, .38);
 const zinc = material(0x9ca8a7, .68, .39);
 const chrome = material(0xc3cfcc, .82, .22);
 const rubber = material(0x242729, .02, .94);
 const tread = material(0x292c2e, .02, .89);
 const skirt = material(0x333739, .02, .85);
 const accent = material(tipper ? 0xc36a31 : 0xe9bb55, .19, .45);
 const red = material(0x9d2628, .13, .32);
 const amber = material(0xf1a336, .16, .37);
 const white = material(0xe4dec7, .17, .50);
 const axisX = new T.Vector3(1, 0, 0);
 const axisY = new T.Vector3(0, 1, 0);
 const axisZ = new T.Vector3(0, 0, 1);
 const mesh = (geometry, mat, x, y, z, parent = ground, shadow = true) => {
  const part = new T.Mesh(geometry, mat);
  part.position.set(x, y, z);
  part.castShadow = shadow;
  part.receiveShadow = true;
  parent.add(part);
  return part;
 };
 const box = (w, h, d, mat, x, y, z, parent, shadow) =>
  mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, parent, shadow);
 const cylinder = (r, h, mat, x, y, z, parent, axis = 'y', segments = 16) => {
  const part = mesh(new T.CylinderGeometry(r, r, h, segments), mat, x, y, z, parent);
  if (axis === 'x') part.rotation.z = Math.PI / 2;
  if (axis === 'z') part.rotation.x = Math.PI / 2;
  return part;
 };
 const link = (a, b, w, h, mat, parent) => {
  const from = new T.Vector3(...a);
  const to = new T.Vector3(...b);
  const part = box(w, h, from.distanceTo(to), mat, ...from.clone().lerp(to, .5), parent);
  part.quaternion.setFromUnitVectors(axisZ, to.sub(from).normalize());
  return part;
 };
 const pivot = (name, x, y, z, parent = ground) => {
  const group = new T.Group();
  group.name = name;
  group.position.set(x, y, z);
  parent.add(group);
  return group;
 };
 const copies = (geometry, mat, poses, parent) => {
  const batch = new T.InstancedMesh(geometry, mat, poses.length);
  const dummy = new T.Object3D();
  poses.forEach(([x, y, z, rx = 0, ry = 0, rz = 0], i) => {
   dummy.position.set(x, y, z);
   dummy.rotation.set(rx, ry, rz);
   dummy.updateMatrix();
   batch.setMatrixAt(i, dummy.matrix);
  });
  batch.instanceMatrix.needsUpdate = true;
  batch.receiveShadow = true;
  parent.add(batch);
  return batch;
 };

 const {x: wheelX, z: axleZ, radius: r, width: tw} = axle;
 const rail = tipper ? .83 : .68;
 const front = -1.13;
 const back = tipper ? -2.95 : -2.99;
 const pinY = m.rear[0] - .045;
 const toroidal = [
  [.52, -.37], [.73, -.48], [.84, -.49], [.94, -.41],
  [.985, -.24], [1, -.11], [1, .11], [.985, .24],
  [.94, .41], [.84, .49], [.73, .48], [.52, .37], [.52, -.37]
 ].map(([radial, axial]) => new T.Vector2(radial * r * .98, axial * tw));
 const tire = new T.LatheGeometry(toroidal, 40);
 const lug = new T.BoxGeometry(tw * .34, r * .055, r * .175);
 const lugs = Array.from({length: 28}, (_, i) => sides.map(q => {
  const angle = 2 * Math.PI * (i + q * .20) / 28;
  return [q * tw * .21, Math.cos(angle) * r * .962, Math.sin(angle) * r * .962, angle, q * .43];
 })).flat();

 for (const q of sides) {
  const wheel = pivot(TOW_ROAD_WHEEL, q * wheelX, ground.position.y + r, axleZ, g);
  mesh(tire, rubber, 0, 0, 0, wheel).rotation.z = Math.PI / 2;
  copies(lug, tread, lugs, wheel);
  cylinder(r * .53, tw * .22, zinc, q * tw * .39, 0, 0, wheel, 'x');
  cylinder(r * .39, tw * .24, frame, q * tw * .40, 0, 0, wheel, 'x');
  cylinder(r * .19, tw * .31, zinc, q * tw * .40, 0, 0, wheel, 'x');
  const bolts = Array.from({length: 8}, (_, i) => [
   q * tw * .535, Math.cos(i * Math.PI / 4) * r * .28,
   Math.sin(i * Math.PI / 4) * r * .28, 0, 0, Math.PI / 2
  ]);
  copies(new T.CylinderGeometry(.013, .013, .018, 6), chrome, bolts, wheel);

  // The fender only covers the upper arc. Its ends are braced from the chassis.
  const shell = new T.Shape();
  const arc = r + .057;
  shell.absarc(0, 0, arc + .024, .20, Math.PI - .20, false);
  shell.absarc(0, 0, arc, Math.PI - .20, .20, true);
  shell.closePath();
  const fenderWidth = tw + .06;
  const fender = new T.ExtrudeGeometry(shell, {depth: fenderWidth, bevelEnabled: false, curveSegments: 12});
  fender.translate(0, 0, -fenderWidth / 2);
  fender.rotateY(Math.PI / 2);
  mesh(fender, frame, q * wheelX, r, axleZ);
  for (const z of [axleZ + arc * .91, axleZ - arc * .91]) {
   link([q * .50, rail, z], [q * wheelX, r + arc * .25, z], .041, .049, zinc);
  }
  box(tw + .02, .25, .024, skirt, q * wheelX, r + .01, axleZ - arc - .035);
  box(.10, .12, front - back, frame, q * .51, rail, (front + back) / 2);
  link([q * .51, rail, front - .16], [0, pinY, -.49], .092, .102, frame);
  link([q * .51, rail - .07, axleZ], [q * .62, r, axleZ], .09, .09, frame);
  box(.18, .092, .041, frame, q * .64, rail, back - .065);
  box(.115, .052, .017, red, q * .62, rail, back - .09, ground, false);
  box(.037, .052, .017, amber, q * .699, rail, back - .09, ground, false);
 }
 cylinder(.063, wheelX * 2, frame, 0, r, axleZ, ground, 'x');
 box(1.35, .11, .13, frame, 0, rail - .008, back);
 box(.19, .067, .015, white, 0, rail, back - .073, ground, false);
 box(.15, .057, .20, zinc, 0, pinY + .015, -.53);
 box(.035, .043, .16, frame, 0, pinY + .06, -.55);
 // A folded jockey leg clamps to one drawbar and clears the floor when travelling.
 const jack = pivot('Folded jockey leg', .24, (pinY + rail) / 2, -.93);
 jack.rotation.x = -1.02;
 cylinder(.038, .36, zinc, 0, 0, 0, jack);
 cylinder(.070, .075, rubber, 0, -.19, 0, jack, 'x');
 box(.09, .098, .075, frame, .24, (pinY + rail) / 2, -.93);

 if (tipper) {
  const bed = pivot('Dump body rear pivot', 0, 1.11, -2.75);
  const workSteel = material(0x716e63, .44, .62);
  const orangeDark = material(0x8c4c28, .23);
  const bedLength = 1.64;
  box(1.56, .075, bedLength, workSteel, 0, .0375, bedLength / 2, bed);
  box(1.58, .38, .060, accent, 0, .23, bedLength - .03, bed);
  box(1.62, .043, .075, orangeDark, 0, .435, bedLength - .03, bed);
  for (const q of sides) {
   const side = box(.052, .39, bedLength, accent, q * .78, .23, bedLength / 2, bed);
   side.rotation.z = -q * .13;
   box(.061, .041, bedLength, orangeDark, q * .808, .435, bedLength / 2, bed);
   box(.09, .08, 1.50, frame, q * .54, -.02, .8, bed);
   for (const z of [.13, .60, 1.06, 1.51]) {
    link([q * .791, .095, z - .065], [q * .823, .414, z], .042, .046, orangeDark, bed);
   }
   box(.10, .28, .14, frame, q * .54, .97, -2.75);
   cylinder(.055, .15, zinc, q * .55, 1.11, -2.75, ground, 'x');
  }
  const sill = pivot('Tailgate top hinge', 0, .422, -.025, bed);
  box(1.56, .36, .053, accent, 0, -.175, -.015, sill);
  box(1.55, .047, .035, orangeDark, 0, -.31, -.047, sill);
  for (const q of sides) {
   cylinder(.031, .15, zinc, q * .71, 0, 0, sill, 'x');
   box(.073, .16, .033, zinc, q * .68, -.255, -.054, sill);
   for (let i = 0; i < 3; i++) {
    const stripe = box(.042, .093, .007, i % 2 ? frame : white, q * (.40 + i * .058), -.14, -.046, sill, false);
    stripe.rotation.z = q * .38;
   }
  }

  const pin = new T.Vector3(0, .65, -2.46);
  const rodEnd = new T.Vector3(0, .021, 1.24);
  const target = new T.Vector3();
  const direction = new T.Vector3();
  const barrel = cylinder(.087, .86, frame, 0, 0, 0, ground);
  barrel.name = 'Hydraulic cylinder barrel';
  const gland = cylinder(.095, .065, zinc, 0, 0, 0, ground);
  const rod = cylinder(.044, .78, chrome, 0, 0, 0, ground);
  rod.name = 'Hydraulic piston rod';
  const upperClevis = cylinder(.060, .19, zinc, ...rodEnd, bed, 'x');
  upperClevis.name = 'Hydraulic cylinder upper clevis';
  cylinder(.063, .19, zinc, ...pin, ground, 'x');
  box(.32, .12, .13, frame, 0, pin.y - .04, pin.z);
  for (const q of sides) link([q * .51, rail, pin.z], [q * .14, pin.y, pin.z], .073, .073, frame);
  const hose = new T.CatmullRomCurve3([
   new T.Vector3(-.052, .67, -2.39), new T.Vector3(-.23, .62, -2.28),
   new T.Vector3(-.43, .75, -2.17), new T.Vector3(-.53, .83, -1.68)
  ]);
  mesh(new T.TubeGeometry(hose, 12, .013, 6), rubber, 0, 0, 0);
  g.userData.pose = p => {
   bed.rotation.x = -.80 * p;
   sill.rotation.x = 1.37 * T.MathUtils.smoothstep(p, .10, .78);
   target.copy(rodEnd).applyAxisAngle(axisX, bed.rotation.x).add(bed.position);
   direction.copy(target).sub(pin).normalize();
   barrel.position.copy(pin).addScaledVector(direction, .43);
   barrel.quaternion.setFromUnitVectors(axisY, direction);
   gland.position.copy(pin).addScaledVector(direction, .84);
   gland.quaternion.copy(barrel.quaternion);
   rod.position.copy(target).addScaledVector(direction, -.39);
   rod.quaternion.copy(barrel.quaternion);
  };
 } else {
  const shellPaint = material(0xb9ac88, .22, .45);
  const grille = material(0x20282a, .12, .78);
  const lampGlass = material(0xcbd6d1, .12, .28);
  lampGlass.emissive.set(0xffecc4);
  const led = material(0xe8c778, .12, .29);
  led.emissive.set(0xffe6a8);

  const shape = new T.Shape();
  shape.moveTo(-.70, .76);
  shape.lineTo(.70, .76);
  shape.lineTo(.70, 1.46);
  shape.lineTo(.60, 1.59);
  shape.lineTo(-.60, 1.59);
  shape.lineTo(-.70, 1.46);
  shape.closePath();
  const cabinet = new T.ExtrudeGeometry(shape, {depth: 1.74, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 2});
  mesh(cabinet, shellPaint, 0, 0, -2.92);
  box(1.48, .10, 1.79, frame, 0, .778, -2.05);
  box(1.11, .06, 1.60, accent, 0, 1.61, -2.05);
  const controls = pivot('Generator control panel', 0, 0, 0);
  box(.53, .40, .025, frame, .28, 1.23, -2.946, controls);
  box(.47, .34, .028, grille, .28, 1.23, -2.962, controls);
  for (const x of [.15, .30, .45]) {
   cylinder(.038, .020, zinc, x, 1.27, -2.986, controls, 'z');
   cylinder(.026, .016, grille, x, 1.27, -3.003, controls, 'z');
  }
  box(.30, .043, .018, accent, .29, 1.14, -2.981, controls);
  cylinder(.032, .027, red, -.10, 1.32, -2.979, controls, 'z');

  for (const q of sides) {
   box(.024, .50, 1.01, frame, q * .719, 1.24, -2.15);
   box(.018, .46, .97, shellPaint, q * .732, 1.24, -2.15);
   box(.018, .035, .14, frame, q * .749, 1.40, -1.81);
   for (const z of [-2.58, -1.71]) box(.033, .075, .030, zinc, q * .741, 1.48, z);
   box(.019, .218, .29, grille, q * .728, 1.21, -2.76);
   copies(new T.BoxGeometry(.034, .019, .278), shellPaint,
    Array.from({length: 5}, (_, i) => [q * .736, 1.128 + i * .041, -2.76, 0, 0, q * .20]), ground);
   box(.40, .080, .11, frame, q * .56, .66, -2.80);
   box(.085, .30, .094, zinc, q * .715, .62, -2.80);
   box(.14, .035, .17, frame, q * .715, .455, -2.80);
  }
  cylinder(.041, .09, frame, -.48, 1.638, -1.48);
  cylinder(.032, .045, zinc, -.48, 1.699, -1.48);
  box(.25, .085, .17, frame, 0, 1.66, -2.53);
  box(.15, .043, .17, rubber, 0, 1.723, -2.53);

  const turntable = pivot('Mast slewing ring', 0, 1.65, -1.39);
  cylinder(.18, .078, frame, 0, 0, 0, turntable);
  cylinder(.14, .06, zinc, 0, .055, 0, turntable);
  const tilt = pivot('Mast transport hinge', 0, .13, 0, turntable);
  for (const q of sides) box(.049, .14, .15, frame, q * .11, .089, 0, turntable);
  cylinder(.046, .31, chrome, 0, 0, 0, tilt, 'x');
  box(.145, 1.16, .142, frame, 0, .58, 0, tilt);
  box(.166, .077, .166, zinc, 0, 1.125, 0, tilt);
  const middle = pivot('Mast second stage', 0, .16, 0, tilt);
  box(.112, 1.09, .100, zinc, 0, .545, 0, middle);
  box(.121, .061, .12, frame, 0, 1.055, 0, middle);
  const inner = pivot('Mast third stage', 0, .105, 0, middle);
  box(.076, 1.06, .068, chrome, 0, .53, 0, inner);

  const head = pivot('Adjustable floodlight bank', 0, 1.10, 0, inner);
  head.scale.set(1.35, 1.35, 1);
  box(.72, .045, .052, frame, 0, 0, 0, head);
  for (const q of sides) {
   for (const x of [.12, .32]) {
    box(.048, .11, .072, zinc, q * x, .052, 0, head);
    const lamp = pivot('LED floodlight', q * x, .10, .012, head);
    lamp.rotation.y = q * .12;
    box(.177, .133, .092, frame, 0, 0, 0, lamp);
    box(.148, .104, .013, lampGlass, 0, 0, .048, lamp, false);
    copies(new T.BoxGeometry(.022, .021, .004), led,
     [-.045, -.015, .015, .045].flatMap(x => [-.026, .012].map(y => [x, y, .056])), lamp);
    for (const y of [-.04, 0, .04]) box(.155, .011, .026, frame, 0, y, -.053, lamp, false);
   }
  }
  // One broad light models the combined wash from the four LED units.
  const wash = new T.SpotLight(0xffecd4, 0, 12, .58, .60, 1.6);
  wash.position.set(0, .10, .12);
  wash.target.position.set(0, -.75, 4);
  head.add(wash, wash.target);
  function setLighting(lift, extend, yaw, pitch, power) {
   tilt.rotation.x = -(1 - lift) * Math.PI / 2;
   middle.position.y = .16 + .76 * extend;
   inner.position.y = .105 + .72 * extend;
   turntable.rotation.y = yaw;
   head.rotation.x = pitch;
   lampGlass.emissiveIntensity = 1.40 * power;
   led.emissiveIntensity = 3.2 * power;
   wash.intensity = 115 * power;
   wash.visible = power > 0;
  }
  g.userData.lighting = {setLighting};
  g.userData.pose = p => {
   const lift = T.MathUtils.smoothstep(p, 0, .52);
   const extend = T.MathUtils.smoothstep(p, .25, .88);
   const aim = T.MathUtils.smoothstep(p, .57, 1);
   const power = T.MathUtils.smoothstep(p, .85, 1);
   setLighting(lift, extend, -2.04 * aim, .54 * aim, power);
  };
 }

 g.userData.towAxle = {y: ground.position.y + r, z: axleZ, r};
 g.userData.pose(0);
 return g;
}
