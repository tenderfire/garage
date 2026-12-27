import {TOW_ROAD_WHEEL} from './tow-detail.js';

// Compact rigid inflatable boat on a single-axle launching trailer. Dimensions are in metres.
export function makeBoatTow(T, m, fixed = true) {
 const g = new T.Group();
 g.name = 'Expedition RIB and trailer';
 const ground = -m.rear[0];
 const radius = .259, axleZ = -2.72;
 const hitch = [0, -.045, -.49];
 const v = (x, y, z) => new T.Vector3(x, y, z);
 const material = (color, metalness = 0, roughness = .56) =>
  new T.MeshStandardMaterial({color, metalness, roughness});
 const zinc = material(0x9ba9ad, .65);
 const dark = material(0x242d32, .12, .76);
 const rubber = material(0x1b2022, 0, .94);
 const fabric = material(0xc55129, 0, .68);
 const seam = material(0x8e361c, 0, .76);
 const ivory = material(0xe4e1d4, .11, .38);
 const graphite = material(0x404f54, .12, .71);
 const grip = material(0x958477, 0, .97);
 const webbing = material(0xedb34c, 0, .8);
 const glass = material(0x293f4b, .29, .22);
 const silver = material(0xc9d2d3, .72, .32);
 const red = material(0xa32f27, .12, .36);
 const amber = material(0xf0a036, .09, .35);

 const add = (geometry, mat, x, y, z, parent = g) => {
  const mesh = new T.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
 };
 const box = (w, h, d, mat, x, y, z, parent) =>
  add(new T.BoxGeometry(w, h, d), mat, x, y, z, parent);
 function cylinder(r, depth, mat, x, y, z, axis = 'y', parent = g, segments = 16) {
  const mesh = add(new T.CylinderGeometry(r, r, depth, segments), mat, x, y, z, parent);
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  return mesh;
 }
 function rounded(w, h, d, r, mat, x, y, z, parent = g) {
  const shape = new T.Shape();
  const a = w / 2, b = h / 2, bevel = Math.min(r / 3, d / 4);
  shape.moveTo(-a + r, -b).lineTo(a - r, -b).quadraticCurveTo(a, -b, a, -b + r)
   .lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b)
   .lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r)
   .lineTo(-a, -b + r).quadraticCurveTo(-a, -b, -a + r);
  const geometry = new T.ExtrudeGeometry(shape, {
   depth: d - 2 * bevel, bevelThickness: bevel, bevelSize: bevel,
   bevelSegments: 2, curveSegments: 4
  });
  geometry.translate(0, 0, -d / 2 + bevel);
  return add(geometry, mat, x, y, z, parent);
 }
 function beam(a, b, w, h, mat, parent = g) {
  const start = v(...a), end = v(...b);
  const mid = start.clone().lerp(end, .5);
  const mesh = box(w, h, end.distanceTo(start), mat, ...mid, parent);
  mesh.quaternion.setFromUnitVectors(v(0, 0, 1), end.sub(start).normalize());
  return mesh;
 }
 function cord(points, r, mat, parent = g, segments = 16) {
  return add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => v(...p))),
   segments, r, 6), mat, 0, 0, 0, parent);
 }
 function surface(vertices, indices, mat, parent = g) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return add(geometry, mat, 0, 0, 0, parent);
 }

 const drawbar = new T.Group();
 if (fixed) {
  drawbar.name = 'Fixed workshop drawbar';
  g.add(drawbar);
  box(.55, .082, .17, dark, 0, -.076, .025, drawbar);
  beam([0, -.076, -.01], hitch, .081, .069, dark, drawbar);
  add(new T.SphereGeometry(.057, 12, 8), silver, ...hitch, drawbar);
 }

 // Galvanised A-frame with roller supports, winch, and transom straps.
 const bed = ground + .414;
 rounded(.12, .081, .23, .024, zinc, 0, hitch[1], -.545).name = 'Drawbar coupler';
 box(.11, .03, .12, dark, 0, -.004, -.57);
 beam([0, -.016, -.615], [0, .038, -.65], .027, .023, zinc);
 const straps = [];
 for (const q of [-1, 1]) {
  beam(hitch, [q * .48, bed, -1.60], .063, .069, zinc);
  box(.062, .08, 2.08, zinc, q * .48, bed, -2.49);
  beam([q * .39, bed, -2.38], [q * .31, ground + .66, -2.38], .039, .05, zinc);
  beam([q * .46, bed, -3.35], [q * .31, ground + .68, -3.35], .039, .05, zinc);
  beam([q * .31, ground + .675, -2.35], [q * .31, ground + .698, -3.45], .10, .061, graphite);
  straps.push(beam([q * .59, bed, -3.48], [q * .55, ground + .94, -3.42], .039, .012, webbing));
  box(.059, .038, .034, zinc, q * .57, bed + .12, -3.457);
  rounded(.19, .092, .039, .014, dark, q * .56, bed + .02, -3.566);
  rounded(.116, .053, .02, .014, red, q * .532, bed + .026, -3.594);
  rounded(.052, .053, .02, .012, amber, q * .613, bed + .026, -3.594);
 }
 box(1.42, .075, .087, zinc, 0, ground + radius, axleZ);
 box(1.31, .068, .081, zinc, 0, bed, -3.509);
 box(.95, .058, .07, zinc, 0, bed, -1.80);
 rounded(.21, .08, .02, .007, ivory, 0, bed + .01, -3.56);
 beam([0, bed, -1.24], [0, ground + .80, -1.055], .06, .064, zinc);
 cylinder(.054, .16, rubber, 0, ground + .79, -1.065, 'x');
 cylinder(.052, .091, zinc, .018, ground + .68, -1.079, 'x');
 const crank = new T.Group();
 crank.name = 'Launch winch crank';
 crank.position.set(.083, ground + .68, -1.079);
 g.add(crank);
 beam([0, 0, 0], [.001, .061, .050], .014, .014, zinc, crank);
 cylinder(.019, .064, graphite, .029, .066, .055, 'x', crank);
 straps.push(cord([[0, ground + .699, -1.104], [0, ground + .724, -1.19], [0, ground + .75, -1.27]],
  .012, webbing, g, 8));
 cord([[-.049, -.073, -.51], [-.126, bed - .16, -.73], [-.178, bed - .025, -.94]],
  .009, zinc, g, 12);
 cylinder(.024, .20, zinc, -.225, bed - .05, -.935);
 cylinder(.054, .068, rubber, -.225, bed - .163, -.935, 'x');

 const tyreWidth = .16, wheelX = .716;
 const tyreSection = [[.61, -.49], [.84, -.50], [.95, -.40], [1, -.22], [1, .22],
  [.95, .40], [.84, .50], [.61, .49], [.61, -.49]]
  .map(([r, width]) => new T.Vector2(radius * r, tyreWidth * width));
 const tyre = new T.LatheGeometry(tyreSection, 40);
 const treadGeometry = new T.BoxGeometry(.061, .011, .033);
 const rimRing = new T.TorusGeometry(radius * .63, .012, 8, 32);
 for (const q of [-1, 1]) {
  const wheel = new T.Group();
  wheel.name = TOW_ROAD_WHEEL;
  wheel.position.set(q * wheelX, ground + radius, axleZ);
  g.add(wheel);
  add(tyre, rubber, 0, 0, 0, wheel).rotation.z = Math.PI / 2;
  add(rimRing, silver, q * .069, 0, 0, wheel).rotation.y = Math.PI / 2;
  cylinder(radius * .63, .111, zinc, 0, 0, 0, 'x', wheel, 32);
  cylinder(.051, .059, graphite, q * .056, 0, 0, 'x', wheel);
  const vents = new T.InstancedMesh(new T.CylinderGeometry(.018, .018, .007, 10), dark, 8);
  const tread = new T.InstancedMesh(treadGeometry, rubber, 56);
  const dummy = new T.Object3D();
  for (let i = 0; i < 8; i++) {
   const a = i * Math.PI / 4;
   dummy.position.set(q * .056, Math.cos(a) * .115, Math.sin(a) * .115);
   dummy.rotation.set(0, 0, Math.PI / 2);
   dummy.updateMatrix();
   vents.setMatrixAt(i, dummy.matrix);
  }
  for (let i = 0; i < 56; i++) {
   const side = i % 2, a = (Math.floor(i / 2) + .5 * side) * Math.PI / 14;
   dummy.position.set(side ? .039 : -.039, Math.cos(a) * (radius - .006), Math.sin(a) * (radius - .006));
   dummy.rotation.set(a, side ? .31 : -.31, 0);
   dummy.updateMatrix();
   tread.setMatrixAt(i, dummy.matrix);
  }
  wheel.add(vents, tread);

  const vertices = [], indices = [];
  for (let i = 0; i <= 28; i++) {
   const a = -.19 + i * (Math.PI + .38) / 28;
   const y = ground + radius + Math.sin(a) * (radius + .044);
   const z = axleZ + Math.cos(a) * (radius + .044);
   vertices.push(q * wheelX - .111, y, z, q * wheelX + .111, y, z);
   if (i < 28) indices.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  }
  const fender = surface(vertices, indices, graphite);
  fender.name = 'Trailer mudguard';
  box(.204, .133, .025, rubber, q * wheelX, ground + .152, axleZ - .306);
  beam([q * .47, ground + .31, axleZ - .26], [q * .69, ground + .29, axleZ - .28], .036, .035, zinc);
 }
 // The outermost tread lies on the same road plane used by the trailer animation.
 g.userData.towAxle = {y: ground + radius, z: axleZ, r: radius};

 // Keep the hull's origin at the keel so that it can float independently.
 const firstBoatPart = g.children.length;
 // Moulded deep-V hull, with a sheer rising into a rounded bow.
 const stations = [
  [-1.10, .024, .87, .912], [-1.19, .17, .761, .918], [-1.35, .32, .659, .922],
  [-1.59, .47, .582, .911], [-1.88, .554, .554, .891], [-2.27, .581, .541, .879],
  [-2.79, .58, .54, .879], [-3.23, .555, .553, .88], [-3.49, .532, .572, .884]
 ];
 const hullVertices = [], hullIndices = [], deckVertices = [], deckIndices = [];
 const sections = 12, row = sections + 1;
 stations.forEach(([z, width, keel, sheer], s) => {
  deckVertices.push(-width, ground + sheer, z, width, ground + sheer, z);
  if (s) deckIndices.push(2 * s - 2, 2 * s - 1, 2 * s, 2 * s - 1, 2 * s + 1, 2 * s);
  for (let i = 0; i <= sections; i++) {
   const t = 2 * i / sections - 1;
   hullVertices.push(t * width, ground + keel + (sheer - keel) * Math.pow(Math.abs(t), 1.13), z);
   if (s && i) {
    const k = s * row + i;
    hullIndices.push(k - row - 1, k - 1, k - row, k - row, k - 1, k);
   }
  }
 });
 surface(hullVertices, hullIndices, ivory).name = 'Moulded V hull';
 surface(deckVertices, deckIndices, grip).name = 'Non-slip deck';
 const cap = hullVertices.slice(-row * 3);
 cap.push(0, ground + .884, -3.49);
 const capIndices = [];
 for (let i = 0; i < sections; i++) capIndices.push(row, i + 1, i);
 surface(cap, capIndices, ivory).name = 'Reinforced transom';

 // One continuous swept collar, with tapered aft cones and independent rub rail.
 const collar = new T.CatmullRomCurve3([
  [-.57, .905, -3.59], [-.618, .959, -3.42], [-.642, .97, -3.10],
  [-.658, .965, -2.43], [-.628, .966, -1.93], [-.504, .994, -1.56],
  [-.297, 1.026, -1.30], [0, 1.053, -1.205], [.297, 1.026, -1.30],
  [.504, .994, -1.56], [.628, .966, -1.93], [.658, .965, -2.43],
  [.642, .97, -3.10], [.618, .959, -3.42], [.57, .905, -3.59]
 ].map(([x, y, z]) => v(x, ground + y, z)));
 function collarAt(t, a, extra = 0) {
  const p = collar.getPointAt(t), tangent = collar.getTangentAt(t);
  const r = .167 * Math.sin(Math.min(1, Math.min(t, 1 - t) / .057) * Math.PI / 2) + .002 + extra;
  return p.addScaledVector(v(tangent.z, 0, -tangent.x).normalize(), r * Math.cos(a))
   .addScaledVector(v(0, 1, 0), r * Math.sin(a));
 }
 const tubeVertices = [], tubeIndices = [], rings = 68, sides = 18;
 for (let i = 0; i <= rings; i++) {
  for (let j = 0; j < sides; j++) {
   tubeVertices.push(...collarAt(i / rings, 2 * Math.PI * j / sides));
   if (i < rings) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides;
    tubeIndices.push(a, b, a + sides, b, b + sides, a + sides);
   }
  }
 }
 surface(tubeVertices, tubeIndices, fabric).name = 'Tapered inflatable pontoons';
 for (const t of [.06, .22, .37, .5, .63, .78, .94]) {
  const path = Array.from({length: 19}, (_, i) =>
   collarAt(t, 2 * Math.PI * i / 18 + .09, .003).toArray());
  cord(path, .005, seam, g, 18);
 }
 const rubRail = Array.from({length: 49}, (_, i) =>
  collarAt(.035 + .93 * i / 48, Math.PI - .04, .002).toArray());
 cord(rubRail, .02, dark, g, 72).name = 'Continuous pontoon rub rail';
 for (const [from, to] of [[.095, .345], [.655, .905]]) {
  for (let i = 0; i < 3; i++) {
   const start = from + (to - from) * i / 3, end = start + (to - from) / 3;
   const anchor = collarAt(start, 2.03);
   const far = collarAt(end, 2.03);
   const droop = collarAt((start + end) / 2, 2.33, .045);
   cord([anchor.toArray(), droop.toArray(), far.toArray()], .009, dark, g, 9);
   const mount = add(new T.SphereGeometry(.027, 9, 6), seam, ...anchor);
   mount.scale.set(.9, .55, 1.38);
  }
 }

 // Floor slats, forward locker, raised steering console and aft bench.
 const slats = new T.InstancedMesh(new T.BoxGeometry(.022, .006, 1.65), graphite, 11);
 const slat = new T.Object3D();
 for (let i = 0; i < 11; i++) {
  slat.position.set((i - 5) * .078, ground + .907, -2.64);
  slat.updateMatrix();
  slats.setMatrixAt(i, slat.matrix);
 }
 g.add(slats);
 rounded(.44, .105, .29, .042, ivory, 0, ground + .971, -1.62);
 rounded(.33, .028, .21, .012, graphite, 0, ground + 1.038, -1.62);
 box(.071, .016, .025, zinc, 0, ground + 1.062, -1.67);
 rounded(.353, .311, .34, .05, ivory, .105, ground + 1.058, -2.15);
 const screen = rounded(.303, .179, .019, .03, glass, .105, ground + 1.304, -2.084);
 screen.rotation.x = -.35;
 for (const q of [-1, 1]) {
  const x = .105 + q * .146;
  beam([x, ground + 1.20, -2.049], [x, ground + 1.386, -2.114], .012, .012, silver);
 }
 const helm = add(new T.TorusGeometry(.074, .008, 8, 24), dark, .083, ground + 1.186, -2.341);
 helm.rotation.x = -.13;
 cylinder(.027, .04, graphite, .083, ground + 1.186, -2.339, 'z');
 for (let i = 0; i < 3; i++) {
  const a = i * 2 * Math.PI / 3;
  const center = [.083, ground + 1.186, -2.341];
  beam(center, [center[0] + Math.sin(a) * .072, center[1] + Math.cos(a) * .072, -2.341], .012, .012, zinc);
 }
 rounded(.77, .163, .287, .045, ivory, 0, ground + .971, -2.85);
 rounded(.77, .085, .30, .036, graphite, 0, ground + 1.095, -2.85);
 rounded(.62, .159, .075, .041, graphite, 0, ground + 1.241, -2.974);
 for (const q of [-1, 1]) {
  beam([q * .279, ground + 1.0, -2.981], [q * .279, ground + 1.25, -2.969], .025, .025, zinc);
  cylinder(.027, .02, zinc, q * .60, ground + 1.137, -3.145);
 }

 // The entire lower unit and cowl tilt about the fixed transom bracket.
 rounded(.28, .15, .076, .023, zinc, 0, ground + .819, -3.5);
 cylinder(.039, .252, graphite, 0, ground + .844, -3.564, 'x');
 const motor = new T.Group();
 motor.name = 'Pivoting outboard';
 motor.position.set(0, ground + .844, -3.564);
 g.add(motor);
 rounded(.255, .232, .282, .064, dark, 0, .153, -.091, motor);
 rounded(.229, .035, .249, .014, graphite, 0, .064, -.092, motor);
 for (const q of [-1, 1]) {
  box(.012, .028, .162, fabric, q * .116, .171, -.103, motor);
  box(.012, .011, .105, silver, q * .116, .198, -.096, motor);
 }
 rounded(.106, .396, .112, .033, graphite, 0, -.184, -.091, motor).rotation.x = .085;
 box(.19, .018, .209, graphite, 0, -.335, -.116, motor);
 rounded(.112, .099, .164, .034, graphite, 0, -.398, -.112, motor);
 surface([-.012, -.408, -.056, -.012, -.504, -.123, -.012, -.411, -.145,
  .012, -.408, -.056, .012, -.504, -.123, .012, -.411, -.145],
  [0, 1, 2, 3, 5, 4, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2], graphite, motor);
 const propeller = new T.Group();
 propeller.name = 'Three-blade propeller';
 propeller.position.set(0, -.402, -.204);
 motor.add(propeller);
 cylinder(.028, .059, silver, 0, 0, 0, 'z', propeller);
 const bladeGeometry = new T.SphereGeometry(1, 12, 8);
 for (let i = 0; i < 3; i++) {
  const angle = 2 * Math.PI * i / 3;
  const blade = add(bladeGeometry, silver, -.055 * Math.sin(angle), .055 * Math.cos(angle), -.006, propeller);
  blade.scale.set(.026, .046, .007);
  blade.rotation.set(.34, .25, angle - .30, 'ZXY');
 }
 const boat = new T.Group();
 boat.name = 'Detachable rigid inflatable boat';
 boat.position.set(0, ground + .54, -2.36);
 for (const part of g.children.slice(firstBoatPart)) {
  boat.add(part);
  part.position.sub(boat.position);
 }
 g.add(boat);
 g.userData.launchParts = () => ({boat, crank, drawbar, helm, motor, propeller, straps});
 g.userData.pose = progress => {
  motor.rotation.x = .055 + .99 * progress;
  propeller.rotation.z = .3 + 2.6 * progress;
 };
 g.userData.pose(0);
 return g;
}
