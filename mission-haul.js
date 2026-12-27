// The same harvest travels from the sorting chute to the real trailer bed
// and rolls through its tailgate onto the farm's receiving patch.
const clip = (p, start = 0, end = 1) => Math.max(0, Math.min(1, (p - start) / (end - start)));
const ease = p => p * p * (3 - 2 * p);
const mix = (a, b, p) => a + (b - a) * p;

function random(seed) {
 return () => {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
 };
}

function materials(T) {
 const colors = {
  grass: 0x9a984f, road: 0xbd956d, track: 0xad815a, dirt: 0x775038,
  wood: 0x9d633b, endgrain: 0xc68a50, darkWood: 0x654730, straw: 0xe7bd65,
  red: 0xab4944, lightRed: 0xb85147, cream: 0xffe6bc, slate: 0x474e59,
  teal: 0x38827c, stem: 0x648039,
  squash: 0xff9626, amberSquash: 0xe87114, goldSquash: 0xffb93c,
 };
 return Object.fromEntries(Object.entries(colors).map(([name, color]) => [
  name, new T.MeshStandardMaterial({color, roughness: .86})
 ]));
}

function primitives(T) {
 const cube = new T.BoxGeometry(1, 1, 1);
 const blob = new T.IcosahedronGeometry(1, 1);
 const stick = new T.CylinderGeometry(.76, 1, 1, 7);
 const dummy = new T.Object3D();
 function batch(group, geometry, material, poses, shadows = false) {
  const mesh = new T.InstancedMesh(geometry, material, poses.length);
  for (const [i, pose] of poses.entries()) {
   const [x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0] = pose;
   dummy.position.set(x, y, z);
   dummy.scale.set(sx, sy, sz);
   dummy.rotation.set(rx, ry, rz);
   dummy.updateMatrix();
   mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
 }
 function box(group, material, w, h, d, x = 0, y = 0, z = 0, rz = 0) {
  const mesh = new T.Mesh(cube, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.rotation.z = rz;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
 }
 return {box, batch, cube, blob, stick};
}

function pumpkinGeometry(T) {
 const profile = Array.from({length: 15}, (_, i) => {
  const a = i * Math.PI / 14;
  return new T.Vector2(Math.max(.001, Math.sin(a)), -.81 * Math.cos(a) + .09 * Math.cos(a) ** 9);
 });
 const fruit = new T.LatheGeometry(profile, 40);
 const position = fruit.attributes.position;
 const colors = [];
 for (let i = 0; i < position.count; i++) {
  const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
  const channel = Math.cos(10 * Math.atan2(x, z));
  const rib = .94 + .06 * channel;
  position.setXYZ(i, x * rib, y, z * rib);
  const v = .91 + .09 * channel;
  colors.push(v, v * .98, v * .96);
 }
 fruit.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 fruit.computeVertexNormals();
 return fruit;
}

function meadow(T, site, make, mat, fruit, receiveZ) {
 const {box, batch, cube, blob, stick} = make;
 const rnd = random(26451);
 const terrain = new T.PlaneGeometry(104, 100, 44, 44);
 const positions = terrain.attributes.position;
 const colors = [];
 for (let i = 0; i < positions.count; i++) {
  const x = positions.getX(i), z = positions.getY(i);
  const v = .92 + .06 * Math.sin(x * .4) * Math.cos(z * .5) + rnd() * .08;
  positions.setZ(i, Math.min(1, Math.max(0, (Math.abs(x) - 5) * .10)) * (.13 + .15 * Math.sin(z * .3) * Math.cos(x * .25)));
  colors.push(v, v, v);
 }
 terrain.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 terrain.computeVertexNormals();
 mat.grass.vertexColors = true;
 const ground = new T.Mesh(terrain, mat.grass);
 ground.rotation.x = -Math.PI / 2;
 ground.position.y = -.040;
 ground.receiveShadow = true;
 site.add(ground);

 function ribbon(material, center, width, y, begin, end, noise) {
  const vertices = [], index = [], tones = [];
  for (let i = 0; i <= 70; i++) {
   const z = mix(begin, end, i / 70);
   for (const side of [-1, 1]) {
    const x = center + Math.sin(z * .19) * .07 + side * (width * .5 + (rnd() - .5) * noise);
    const v = .91 + rnd() * .09;
    vertices.push(x, y, z);
    tones.push(v, v, v);
   }
   if (i < 70) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  material.vertexColors = true;
  const mesh = new T.Mesh(geo, material);
  mesh.receiveShadow = true;
  site.add(mesh);
 }
 ribbon(mat.road, 0, 3.36, -.020, -22, 27, .39);
 for (const x of [-.90, .90]) ribbon(mat.track, x, .48, -.016, -22, 27, .21);
 ribbon(mat.straw, 0, 2.49, -.008, receiveZ - 1.32, receiveZ + .38, .32);
 const leaves = [0xbe662e, 0xe2a037, 0xa9452b, 0xa8a160].map(color =>
  new T.MeshStandardMaterial({color, roughness: .98}));
 for (const material of leaves) {
  const poses = [];
  for (let i = 0; i < 80; i++) {
   const side = i % 2 ? 1 : -1;
   const x = side * mix(1.40, 4.7, rnd() ** 2), z = mix(-12, 17, rnd());
   const size = mix(.04, .14, rnd());
   poses.push([x, -.014, z, size, .008, size * .5, 0, rnd() * Math.PI]);
  }
  batch(site, blob, material, poses);
 }
 const chips = Array.from({length: 140}, () => {
  const x = (rnd() - .5) * 2.9, z = mix(-15, 20, rnd()), w = mix(.015, .048, rnd());
  return [x, -.013, z, w, .011, w * .72];
 });
 batch(site, blob, mat.endgrain, chips);
 const hay = Array.from({length: 80}, () => [
  (rnd() - .5) * 2.2, -.002, receiveZ + mix(-1.25, .3, rnd()), .015, .012, .12, 0, rnd() * Math.PI
 ]);
 batch(site, cube, mat.cream, hay);

 // Small split rails, broken into openings at the crop chute and receiving yard.
 const fencePosts = [], fenceRails = [];
 for (const [x, from, count] of [[2.55, -12, 4], [2.55, 11, 5], [-2.46, 1.8, 2], [-2.46, 9.6, 4]]) {
  for (let i = 0; i <= count; i++) {
   const z = from + 1.6 * i;
   fencePosts.push([x, .38, z, .13, .80, .16, 0, mix(-.16, .16, rnd())]);
   if (i < count) for (const y of [.29, .57]) fenceRails.push([x, y, z + .8, .075, .093, 1.68]);
  }
 }
 batch(site, cube, mat.darkWood, fencePosts, true);
 batch(site, cube, mat.endgrain, fenceRails, true);

 const branches = [], canopies = leaves.map(() => []);
 const trees = [
  [4.1,-8.4,4.7,0], [5.4,1.7,4.8,1], [6.8,8,4.5,2], [4.1,14.4,5.0,1],
  [-5.8,-10.7,4.6,2], [-5.6,2.1,4.4,1], [-7.3,11.8,5.2,0],
  ...Array.from({length: 19}, (_, i) => [8 + rnd() * 15, -28 + i * 3.1, 3.8 + rnd() * 2.1, i % 4]),
 ];
 for (const [x, z, h, palette] of trees) {
  const r = h * .044;
  branches.push([x, h * .31, z, r, h * .62, r, .045, rnd() * 6, -.055]);
  for (const side of [-1, 1]) branches.push([x + side * h * .12, h * .53, z, r * .55, h * .34, r * .55, 0, 0, -side * .68]);
  for (let j = 0; j < 11; j++) {
   const a = j * 2.4, size = h * mix(.12, .23, rnd());
   const offset = j ? h * mix(.09, .27, rnd()) : 0;
   canopies[(palette + (j % 4 === 0 ? 1 : 0)) % leaves.length].push([
    x + Math.cos(a) * offset, h * mix(.59, .87, rnd()), z + Math.sin(a) * offset,
    size * 1.17, size * .91, size, rnd(), rnd() * 6
   ]);
  }
 }
 batch(site, stick, mat.darkWood, branches, true);
 canopies.forEach((parts, i) => batch(site, blob, leaves[i], parts, true));

 // Furrowed pumpkin patch framed by the lane and orchard.
 const soil = [], vines = [], squash = [[], [], []], stalks = [];
 for (let row = 0; row < 4; row++) {
  const x = 3.64 + row * .68;
  soil.push([x, -.04, 2.96, .55, .077, 6.15]);
  for (let i = 0; i < 8; i++) {
   const z = .15 + i * .78 + (rnd() - .5) * .25, r = mix(.13, .24, rnd());
   squash[(row + i) % 3].push([x, r * .73, z, r, r, r, 0, rnd() * 6]);
   stalks.push([x, r * .83, z, r * .1, r * .3, r * .1, 0, 0, .22]);
   for (const side of [-1, 1]) vines.push([x + side * .24, .034, z + side * .09, .25, .035, .12, .04, rnd() * 6]);
  }
 }
 batch(site, cube, mat.dirt, soil);
 batch(site, blob, mat.stem, vines);
 [mat.squash, mat.amberSquash, mat.goldSquash].forEach((m, i) => batch(site, fruit, m, squash[i], true));
 batch(site, stick, mat.stem, stalks);
}

function farmBarn(T, site, {box, batch, cube}, mat, z) {
 const barn = new T.Group();
 barn.name = 'Orchard barn';
 barn.position.set(6.6, 0, z);
 site.add(barn);
 box(barn, mat.darkWood, 5.2, .22, 5.8, 0, .11);
 box(barn, mat.red, 4.90, 2.64, 5.52, 0, 1.48);
 const profile = new T.Shape();
 profile.moveTo(-2.45, 0);
 profile.lineTo(2.45, 0);
 profile.lineTo(0, 1.36);
 profile.closePath();
 const gable = new T.Mesh(new T.ExtrudeGeometry(profile, {depth: 5.52, bevelEnabled: false}), mat.red);
 gable.position.set(0, 2.80, -2.76);
 gable.castShadow = true;
 gable.receiveShadow = true;
 barn.add(gable);
 const planks = [], seams = [];
 for (const side of [-1, 1]) {
  box(barn, mat.slate, 3.08, .13, 6.15, side * 1.30, 3.48, 0, -side * .507);
  box(barn, mat.cream, .18, 2.68, .15, -2.48, 1.47, side * 2.71);
  for (let i = 0; i < 15; i++) {
   if (side === -1) planks.push([-2.456, .25 + i * .176, 0, .055, .028, 5.50]);
   seams.push([side * 1.30, 3.552, (i - 7) * .414, 3.03, .04, .027, 0, 0, -side * .507]);
  }
 }
 batch(barn, cube, mat.lightRed, planks);
 batch(barn, cube, mat.slate, seams);
 box(barn, mat.slate, .26, .12, 6.20, 0, 4.24);
 box(barn, mat.cream, .13, 1.94, 2.56, -2.49, 1.11);
 box(barn, mat.teal, .15, 1.74, 2.34, -2.57, 1.11);
 for (let i = 0; i < 13; i++) box(barn, mat.darkWood, .018, 1.71, .012, -2.65, 1.11, (i - 6) * .179);
 for (const side of [-1, 1]) {
  box(barn, mat.cream, .048, .095, 1.05, -2.667, .53, side * .59);
  box(barn, mat.cream, .048, .095, 1.05, -2.667, 1.65, side * .59);
  const brace = box(barn, mat.cream, .043, 1.48, .069, -2.67, 1.09, side * .59);
  brace.rotation.x = side * .74;
  box(barn, mat.cream, .14, .75, .68, -2.47, 1.77, side * 1.92);
  box(barn, mat.slate, .17, .58, .50, -2.49, 1.77, side * 1.92);
  box(barn, mat.cream, .17, .04, .60, -2.58, 1.77, side * 1.92);
 }
 box(barn, mat.darkWood, .21, .14, 2.66, -2.73, .07);
}

function loadingChute(T, site, {box}, mat, z) {
 const bank = new T.Group(), ramp = new T.Group(), gate = new T.Group();
 bank.name = 'Pumpkin sorting chute';
 bank.position.set(-.555, 1.67, z);
 site.add(bank);
 ramp.rotation.z = -.225;
 bank.add(ramp);
 for (let i = 0; i < 9; i++) box(ramp, i % 2 ? mat.wood : mat.endgrain, 2.78, .09, .184, -1.39, -.045, (i - 4) * .184);
 for (const side of [-1, 1]) {
  box(ramp, mat.darkWood, 2.78, .20, .068, -1.39, .081, side * .85);
  box(ramp, mat.teal, 2.68, .047, .092, -1.39, .192, side * .85);
  for (const run of [1.01, 2.55]) {
   const x = -Math.cos(.225) * run, h = bank.position.y + Math.sin(.225) * run - .07;
   box(bank, mat.darkWood, .115, h, .115, x, h * .5 - bank.position.y, side * .78);
   box(bank, mat.wood, .30, .075, .27, x, .035 - bank.position.y, side * .78);
  }
  box(bank, mat.wood, 1.55, .09, .13, -1.74, .94 - bank.position.y, side * .78);
 }
 box(ramp, mat.wood, .088, .24, 1.76, -2.77, .10);
 gate.name = 'Sorting chute wooden latch';
 gate.position.set(-.76, .27, 0);
 ramp.add(gate);
 box(gate, mat.teal, .075, .25, 1.71, 0, -.125);
 box(gate, mat.endgrain, .11, .069, 1.80);
 box(gate, mat.cream, .16, .22, .10, -.01, .10);
 return {ramp, gate};
}

function receivingBay(site, {box}, mat, z) {
 for (const x of [-1.77, 1.77]) {
  box(site, mat.wood, .10, .086, 2.00, x, .031, z - .84);
  // Uprights outside the wheel track mark where to leave the harvest.
  box(site, mat.darkWood, .115, .72, .12, x, .35, z - 1.55);
  box(site, mat.cream, .122, .078, .128, x, .68, z - 1.55);
 }
 for (const [x, off, color] of [[2.39, -.45, mat.teal], [2.63, -1.61, mat.wood]]) {
  box(site, mat.darkWood, .84, .075, .72, x, .045, z + off);
  for (const side of [-1, 1]) for (const y of [.14, .27, .40]) {
   box(site, color, .86, .112, .055, x, y, z + off + side * .36);
   box(site, color, .055, .112, .72, x + side * .42, y, z + off);
  }
 }
}

export async function createHaulMission(T, ctx, rig) {
 const {car, gear, m, drive} = rig;
 const bed = gear.getObjectByName('Dump body rear pivot');
 if (!bed || typeof gear.userData.pose !== 'function') throw new Error('Missing dump trailer linkage');

 const firstRear = -4.7, lastRear = 7.3;
 const rigOffset = 2.75 - m.rear[1];
 const length = rigOffset + m.front[1];
 const motion = position => drive(position + rigOffset);
 const mat = materials(T), make = primitives(T), fruit = pumpkinGeometry(T);
 for (const skin of [mat.squash, mat.amberSquash, mat.goldSquash]) skin.vertexColors = true;
 const scene = new T.Group();
 scene.name = 'Autumn harvest farm';
 ctx.stage.add(scene);
 ctx.scene.background = new T.Color(0xe4e9d8);
 ctx.scene.fog = new T.Fog(0xe4e9d8, 24, 58);

 meadow(T, scene, make, mat, fruit, lastRear - 1.28);
 farmBarn(T, scene, make, mat, firstRear + 2.8);
 receivingBay(scene, make, mat, lastRear);
 const {ramp, gate} = loadingChute(T, scene, make, mat, firstRear + .80);
 const rnd = random(719);
 const cargo = new T.Group();
 cargo.name = 'Nine pumpkins for delivery';
 ctx.stage.add(cargo);
 const stalk = new T.CylinderGeometry(.065, .116, .31, 7);
 const vector = (x, y, z) => new T.Vector3(x, y, z);
 const world = vector(0, 0, 0), local = world.clone();
 const skins = [mat.squash, mat.amberSquash, mat.goldSquash];

 motion(firstRear);
 gear.userData.pose(0);
 const pumpkins = [];
 for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) {
  const size = mix(.168, .202, rnd());
  const object = new T.Group(), skin = new T.Mesh(fruit, skins[(col + row * 2) % 3]);
  const stem = new T.Mesh(stalk, mat.stem);
  skin.castShadow = true;
  skin.receiveShadow = true;
  stem.position.set(.03, .81, .02);
  stem.rotation.z = -.27;
  object.scale.setScalar(size);
  object.add(skin, stem);
  cargo.add(object);

  const v = (row - 1) * .49 + (rnd() - .5) * .05;
  const source = vector(-1.04 - col * .58, size * .72, v);
  const bay = vector(.47 - col * .47 + (rnd() - .5) * .04, .075 + size * .72, .80 + v);
  const ground = vector(bay.x * 1.48 + (rnd() - .5) * .09, size * .72 - .008, lastRear - 2.22 + row * .54 + (rnd() - .5) * .09);
  object.rotation.y = rnd() * 6;
  object.position.copy(ramp.localToWorld(source.clone()));
  pumpkins.push({object, source, bay, ground, col, row, size});
 }

 function preview(rear, duration, onCab = false) {
  return ctx.view({
   center: [-.64, 1.36, rear + length * .47], size: [4.1 + m.width * .39, Math.max(2.8, m.roof + .3), length + .62],
   angle: -.34, elevation: .47,
   portraitCenter: [onCab ? 0 : -.78, 1.38, rear + (onCab ? length * .70 : 1.62)],
   portraitSize: [onCab ? 2.8 : 3.49, onCab ? Math.max(2.3, m.roof) : 2.51, onCab ? 4.3 : 3.78],
   portraitAngle: -.94, portraitElevation: .56, padding: 1.11, duration,
  });
 }

 function tipView(duration) {
  return ctx.view({
   center: [-.16, 1.26, lastRear + .65], size: [3.53, 2.74, 5.85],
   angle: -.59, elevation: .42,
   portraitCenter: [-.02, 1.29, lastRear + .05], portraitSize: [2.77, 2.69, 4.35],
   portraitAngle: -1.12, portraitElevation: .51, padding: 1.10, duration,
  });
 }

 function prompt(index, main, action, announcement, extras = []) {
  if (!ctx.alive) return;
  ctx.step(index, 4);
  ctx.announce(announcement);
  const onTap = async () => {
   if (ctx.busy || !ctx.alive) return;
   ctx.busy = true;
   ctx.targets([]);
   ctx.sound?.('click');
   try {
    await action();
   } catch (error) {
    if (error.name !== 'AbortError') throw error;
   } finally {
    if (ctx.alive) ctx.busy = false;
   }
  };
  ctx.targets([main, ...extras].map(object => ({object, onTap, radius: 48})));
  ctx.cue({object: main});
 }

 async function load() {
  const exit = ramp.localToWorld(vector(0, 0, 0));
  cargo.updateMatrixWorld(true);
  await ctx.anim(2380, p => {
   gate.position.y = .27 + .44 * ease(clip(p, 0, .16));
   for (const item of pumpkins) {
    const {object, source, bay, col, row, size} = item;
    // Feed the far side first so the exit stays clear for later pumpkins.
    const begin = .10 + col * .20 + row * .025, drop = begin + .24, end = drop + .20;
    const rolling = clip(p, begin, drop);
    if (p < drop) {
     local.copy(source);
     local.x *= 1 - (.58 * rolling + .42 * rolling * rolling);
     object.position.copy(ramp.localToWorld(local));
    } else {
     const fall = clip(p, drop, end);
     bed.localToWorld(world.copy(bay));
     local.set(exit.x + Math.sin(.225) * size * .72, exit.y + Math.cos(.225) * size * .72, world.z);
     object.position.copy(local).lerp(world, fall * (2 - fall));
     object.position.y = mix(local.y, world.y, fall * fall);
    }
    object.rotation.z = source.x * rolling / size - 1.15 * clip(p, drop, end);
   }
  });
  if (!ctx.alive) return;
  for (const {object, bay} of pumpkins) {
   bed.add(object);
   object.position.copy(bay);
  }
  ctx.sound?.('done');
  await preview(firstRear, 440, true);
  prompt(1, car, transport, 'Коснись машины и отвези тыквы к месту выгрузки.', [bed]);
 }

 async function transport() {
  // The tracking camera keeps the rig readable on a narrow phone while the
  // near fence, orchard and road surface show how far it travels.
  await ctx.anim(2690, p => {
   const rear = mix(firstRear, lastRear, ease(p));
   motion(rear);
   preview(rear, 0, true);
  });
  if (!ctx.alive) return;
  await tipView(450);
  prompt(2, bed, unload, 'Коснись кузова прицепа, чтобы высыпать тыквы.');
 }

 async function unload() {
  await ctx.anim(1040, p => gear.userData.pose(ease(p)));
  if (!ctx.alive) return;
  const exit = vector(0, 0, 0);
  // Cargo slides in body coordinates while it is supported by the floor.
  // After clearing the hinge it falls and bounces once onto the straw.
  await ctx.anim(1950, p => {
   for (const {object, bay, ground, col, row, size} of pumpkins) {
    const begin = row * .13 + col * .029, leave = begin + .19 + row * .04, land = leave + .23;
    const roll = clip(p, begin, leave);
    exit.set(bay.x * .91, bay.y, .02);
    if (p < leave) {
     object.position.copy(bay).lerp(exit, roll * roll);
     object.rotation.x = (bay.z - object.position.z) / size;
     continue;
    }
    bed.localToWorld(world.copy(exit));
    if (object.parent !== cargo) cargo.add(object);
    const fall = clip(p, leave, land);
    const settle = clip(p, land, land + .16);
    const contactZ = mix(world.z, ground.z, .57);
    object.position.x = mix(world.x, ground.x, ease(clip(p, leave, land + .16)));
    object.position.z = mix(world.z, contactZ, fall ** 1.48) + (ground.z - contactZ) * (1 - (1 - settle) ** 2);
    object.position.y = mix(world.y, ground.y, fall ** 1.34) + .088 * Math.sin(Math.PI * settle);
    object.rotation.x = (bay.z - exit.z + world.z - object.position.z) / size - .80;
   }
  });
  if (!ctx.alive) return;
  ctx.sound?.('done');
  prompt(3, bed, lower, 'Тыквы на месте. Коснись кузова, чтобы его опустить.');
 }

 async function lower() {
  await ctx.anim(1040, p => gear.userData.pose(1 - ease(p)));
  if (!ctx.alive) return;
  ctx.announce('Тыквы доставлены!');
  ctx.complete();
 }

 await preview(firstRear, 0);
 prompt(0, gate, load, 'Коснись заслонки или тыкв, чтобы загрузить прицеп.', [cargo, ramp]);
 return {};
}
