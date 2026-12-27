import {rollTrailer, TOW_ROAD_WHEEL} from './tow-detail.js';

const waterY = -1.02;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
const rampY = z => {
 const d = 2.45 - z;
 if (d <= 0) return 0;
 return -.205 * (d < 1 ? d * d * .5 : d - .5);
};

function lakeside(T, ctx, lane) {
 const g = new T.Group();
 g.name = 'Summer lake and launching ramp';
 ctx.stage.add(g);
 ctx.scene.background = new T.Color(0xc8e3ee);
 ctx.scene.fog = new T.Fog(0xc8e3ee, 25, 65);
 const mat = (color, roughness = .9) => new T.MeshStandardMaterial({color, roughness});
 const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
  const o = new T.Mesh(geometry, material);
  o.position.set(x, y, z);
  g.add(o);
  return o;
 };
 let seed = 2279;
 const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
 const shore = (x, z) => {
  const b = Math.max(0, Math.abs(x) - lane);
  return rampY(z + (1 - Math.exp(-b * .38)) * (2.1 + .68 * Math.sin(x * .54)))
   + Math.min(.38, b * .08) * (.65 + .35 * Math.cos(z * .31 + x * .49));
 };
 const grass = new T.Color(0x779950), sand = new T.Color(0xceba81), clay = new T.Color(0xa58f63);
 const concrete = new T.Color(0xa9a59a), c = new T.Color();
 function surface(w, d, z, nx, nz, height, paint) {
  const geo = new T.PlaneGeometry(w, d, nx, nz);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, z);
  const pts = geo.attributes.position, colors = [];
  for (let i = 0; i < pts.count; i++) {
   const x = pts.getX(i), zz = pts.getZ(i), y = height(x, zz);
   pts.setY(i, y);
   paint(x, zz, y, c);
   colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const o = mesh(geo, new T.MeshStandardMaterial({vertexColors:true, roughness:1}));
  o.receiveShadow = true;
 }
 surface(68, 34, 1, 68, 68, shore, (x, z, y, out) => {
  const wet = smooth((y - waterY) * 2.4);
  const greenery = smooth((y - waterY - .15) * 1.48 + Math.sin(x * .61 + z * .86) * .17);
  out.copy(clay).lerp(sand, wet).lerp(grass, greenery)
   .multiplyScalar(.89 + .09 * random() + .10 * Math.sin(x * .49 + z * .8));
 });
 surface(lane * 2, 22, 1.4, 8, 88, (x, z) => rampY(z) + .018, (x, z, y, out) => {
  out.copy(concrete).lerp(clay, .37 * smooth((2 - z) / 6))
   .multiplyScalar(.91 + .14 * random() - .28 * smooth((waterY + .24 - y) * 2.2));
 });

 const plank = mat(0xaa7950), beam = mat(0x745a41), endGrain = mat(0xc8a778);
 const blue = mat(0x44877e), trim = mat(0xe4c692), roof = mat(0x464d42);
 const pane = mat(0x42545b, .35), track = mat(0x928d7c), boulder = mat(0x9d9c84);
 const pine = [mat(0x357456), mat(0x4d875a), mat(0x6a985d)];
 const leaves = mat(0x7d9d4f), reed = mat(0x8e9b55), reedHeads = mat(0x846342);
 const lily = mat(0x6d9a51), flower = mat(0xeab4aa);
 const cube = new T.BoxGeometry(1, 1, 1), pole = new T.CylinderGeometry(.8, 1, 1, 7);
 const crown = new T.ConeGeometry(1, 1, 8), stone = new T.IcosahedronGeometry(1, 0);
 const ins = new Map(), dummy = new T.Object3D();
 function item(geo, material, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  if (!ins.has(material)) ins.set(material, new Map());
  const byGeometry = ins.get(material);
  if (!byGeometry.has(geo)) byGeometry.set(geo, []);
  dummy.position.set(x, y, z);
  dummy.scale.set(sx, sy, sz);
  dummy.rotation.set(rx, ry, rz);
  dummy.updateMatrix();
  byGeometry.get(geo).push(dummy.matrix.clone());
 }
 const box = (material, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) =>
  item(cube, material, x, y, z, w, h, d, rx, ry, rz);

 // Broomed concrete and transverse joints stay visible beneath the shallows.
 for (let i = 0; i < 29; i++) {
  const z = 2.2 - .276 * i;
  box(track, 0, rampY(z) + .024, z, lane * 1.94, .011, i % 4 === 0 ? .032 : .013, -.196);
 }
 for (const x of [-lane, lane]) {
  for (let i = 0; i < 11; i++) {
   const z = 2.76 - i * .72;
   item(stone, boulder, x * 1.07, shore(x * 1.07, z) + .075, z, .24, .20, .43, .14, i);
  }
 }
 // A cedar boathouse, gangway, cleats and tied bumpers.
 const dockX = lane + 3.2;
 for (let i = 0; i < 24; i++) {
  const z = -4.7 - i * .25;
  box(i % 4 === 0 ? endGrain : plank, dockX, -.415, z, 1.55, .10, .235);
 }
 for (const x of [dockX - .65, dockX + .65]) {
  box(beam, x, -.53, -7.58, .105, .17, 5.94);
  for (let i = 0; i < 5; i++) {
   const z = -5.04 - 1.27 * i;
   item(pole, beam, x, -.78, z, .084, 1.30, .084);
   item(pole, endGrain, x, -.113, z, .099, .054, .099);
  }
 }
 const hutZ = -2.37, hutX = dockX + .14, hutY = shore(hutX, hutZ);
 box(beam, hutX, hutY + .07, hutZ, 2.65, .21, 2.6);
 box(blue, hutX, hutY + .91, hutZ, 2.43, 1.61, 2.38);
 for (const x of [hutX - 1.23, hutX + 1.23]) {
  for (let i = 0; i < 8; i++) box(trim, x, hutY + .31 + i * .19, hutZ, .019, .025, 2.4);
 }
 box(trim, hutX - .18, hutY + .78, hutZ - 1.213, 1.02, 1.35, .036);
 box(beam, hutX - .18, hutY + .78, hutZ - 1.24, .88, 1.21, .044);
 box(trim, hutX - 1.24, hutY + 1.07, hutZ, .048, .59, .93);
 box(pane, hutX - 1.274, hutY + 1.07, hutZ, .025, .48, .82);
 box(trim, hutX - 1.294, hutY + 1.07, hutZ, .015, .048, .82);
 box(trim, hutX - 1.294, hutY + 1.07, hutZ, .015, .48, .042);
 for (const q of [-1, 1]) {
  box(roof, hutX + .72 * q, hutY + 1.88, hutZ, 1.59, .12, 2.84, 0, 0, -.33 * q);
  box(trim, hutX + 1.47 * q, hutY + 1.62, hutZ, .078, .14, 2.83);
 }
 function tree(x, y, z, h) {
  item(pole, beam, x, y + h * .30, z, .075 + h * .019, h * .60, .075 + h * .019);
  for (let i = 0; i < 3; i++) {
   const width = h * (.29 - i * .064);
   item(crown, pine[i], x, y + h * (.43 + i * .17), z, width, h * .54, width, 0, random());
  }
 }
 for (let i = 0; i < 68; i++) {
  const side = i % 2 ? 1 : -1;
  const x = side * (lane + 3.3 + random() * 25), z = -5.7 + 20 * random();
  if (side > 0 && Math.abs(x - dockX) < 3.2 && z < .5) continue;
  if (side < 0 && x > -11 && z < 5.5) continue;
  const y = shore(x, z);
  if (y > waterY + .31) tree(x, y, z, 1.9 + random() * 2.8);
 }
 for (let i = 0; i < 33; i++) {
  const x = (i % 2 ? -1 : 1) * (lane + .65 + random() * 17);
  const z = -6.6 + random() * 15, y = shore(x, z);
  if (Math.abs(x - dockX) < 1.9 && z < .5 && z > -11.2) continue;
  if (y > waterY + .08) item(stone, i % 3 === 0 ? boulder : leaves,
   x, y + .14, z, .28 + random() * .75, .24 + random() * .35, .36 + random() * .60, .24, random() * 6);
 }
 for (let i = 0; i < 28; i++) {
  const x = (i % 2 ? -1 : 1) * (lane + .72 + random() * 14);
  if (Math.abs(x - dockX) < 1.3) continue;
  let z = -10;
  while (shore(x, z) < waterY + .03) z += .13;
  for (let j = 0; j < 5; j++) {
   const xx = x + (random() - .5) * .56, zz = z + (random() - .5) * .49;
   const h = .32 + random() * .46;
   item(pole, reed, xx, waterY + h * .46, zz, .013, h, .013, -.13, 0, (random() - .5) * .36);
   if (j % 2 === 0) item(pole, reedHeads, xx, waterY + h * .91, zz - .045, .023, .11, .023, -.13);
  }
  if (i % 3 === 0) {
   for (let j = 0; j < 3; j++) item(stone, lily, x + random() * .82, waterY + .012,
    z - .43 - random() * .83, .11 + random() * .16, .014, .12 + random() * .16);
   item(stone, flower, x + .24, waterY + .045, z - .69, .084, .046, .075);
  }
 }
 // Distant wooded islets give the low camera a rolling horizon.
 for (const [x, z, w, d, h] of [[-17,-30,10,5,1.3], [12,-30,11,5,1.6], [3,-40,15,4,1.2], [25,-24,8,7,2.1]]) {
  item(new T.SphereGeometry(1, 20, 10), leaves, x, waterY - .4, z, w, h, d);
  for (let i = 0; i < 16; i++) {
   const a = random() * 2 * Math.PI, r = Math.sqrt(random()) * .89;
   tree(x + Math.cos(a) * r * w, waterY - .4 + Math.sqrt(1 - r * r) * h,
    z + Math.sin(a) * r * d, 1 + random() * 1.95);
  }
 }
 for (const [material, byGeometry] of ins) {
  for (const [geometry, matrices] of byGeometry) {
   const batch = new T.InstancedMesh(geometry, material, matrices.length);
   for (let i = 0; i < matrices.length; i++) batch.setMatrixAt(i, matrices[i]);
   batch.receiveShadow = true;
   batch.castShadow = material === blue || material === roof || pine.includes(material);
   g.add(batch);
  }
 }

 const time = {value:0};
 const water = mesh(new T.PlaneGeometry(112, 93), new T.ShaderMaterial({
  uniforms:{time, lane:{value:lane}}, transparent:true, depthWrite:false,
  vertexShader:`
   varying vec2 lake;
   void main() {
    vec4 p = modelMatrix * vec4(position, 1.);
    lake = p.xz;
    gl_Position = projectionMatrix * viewMatrix * p;
   }
  `,
  fragmentShader:`
   uniform float time;
   uniform float lane;
   varying vec2 lake;
   void main() {
    float offset = (1. - exp(-max(0., abs(lake.x) - lane) * .38))
       * (2.1 + .68 * sin(lake.x * .54));
    float depth = smoothstep(0., 12., -lake.y - 3. + offset);
    vec3 shallow = vec3(.103, .445, .386);
    vec3 deep = vec3(.037, .260, .333);
    float wave = sin(20. * lake.y + 2.5 * sin(lake.x * 2.1) - 2.1 * time)
       * sin(1.7 * lake.x + 5.2 * lake.y + .5 * time);
    float glint = pow(max(0., wave), 7.);
    float sweep = sin(7.5 * lake.y + 1.2 * sin(lake.x * 1.4) + time);
    float distanceHaze = smoothstep(24., 65., distance(lake, cameraPosition.xz));
    vec3 color = mix(shallow, deep, depth);
    color += .023 * sweep + .123 * glint;
    color = mix(color, vec3(.49, .665, .713), distanceHaze);
    gl_FragColor = vec4(color, mix(.53, .98, depth));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `
 }), 0, waterY, -27);
 water.rotation.x = -Math.PI / 2;
 water.renderOrder = 1;
 return time;
}

function boatWake(T, stage) {
 const count = 30, ribbons = 3;
 const positions = new Float32Array(count * ribbons * 6);
 const colors = new Float32Array(count * ribbons * 8);
 const indices = [];
 for (let strip = 0; strip < ribbons; strip++) {
  for (let i = 0; i < count - 1; i++) {
   const a = (strip * count + i) * 2;
   indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
 }
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage));
 geo.setAttribute('color', new T.BufferAttribute(colors, 4).setUsage(T.DynamicDrawUsage));
 geo.setIndex(indices);
 const foam = new T.Mesh(geo, new T.MeshBasicMaterial({
  transparent:true, depthWrite:false, vertexColors:true, side:T.DoubleSide,
 }));
 foam.name = 'Three spreading outboard wake ribbons';
 foam.frustumCulled = false;
 foam.renderOrder = 2;
 foam.visible = false;
 stage.add(foam);
 return (path, t) => {
  foam.visible = t > .007;
  for (let i = 0; i < count; i++) {
   const a = i / (count - 1), u = Math.max(0, t - a * .72);
   const p = path(u), s = path(Math.min(1, u + .003)), n = path(Math.max(0, u - .003));
   const dx = s.x - n.x, dz = s.z - n.z, distance = Math.hypot(dx, dz) || 1;
   const alongX = dx / distance, alongZ = dz / distance;
   for (let strip = 0; strip < ribbons; strip++) {
    const sign = strip - 1;
    const spread = sign * (.17 + a * 1.65 + Math.sin(i * 1.35) * a * .07);
    const opacity = (1 - smooth(a)) * smooth(t * 18) * (sign ? .63 : .42) * (t - a * .72 >= 0 ? 1 : 0);
    for (let j = 0; j < 2; j++) {
     const k = (strip * count + i) * 2 + j;
     const lateral = spread + (j ? 1 : -1) * (sign ? .055 + a * .07 : .14 + a * .11);
     positions[k * 3] = p.x - alongX * 1.18 + alongZ * lateral;
     positions[k * 3 + 1] = waterY + .013;
     positions[k * 3 + 2] = p.z - alongZ * 1.18 - alongX * lateral;
     colors.set([.71, .91, .88, opacity * (.81 + .19 * Math.cos(i * 2.45 + strip))], k * 4);
    }
   }
  }
  geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
 };
}

export async function createBoatMission(T, ctx, rig) {
 const {root, car, gear, m, drive} = rig;
 const {boat, crank, drawbar, helm, motor, propeller, straps} = gear.userData.launchParts();
 const axle = gear.userData.towAxle, offset = gear.position.clone();
 const lane = Math.max(1.40, (m.width || 2.2) * .58 + .25);
 const waterTime = lakeside(T, ctx, lane);
 const wake = boatWake(T, ctx.stage);
 const pivot = new T.Vector3(0, -.045, -.49);
 const hitch = offset.clone().add(pivot);
 const axleFromHitch = new T.Vector3(0, axle.y, axle.z).sub(pivot);
 const parked = gear.children.filter(o => o.name === TOW_ROAD_WHEEL).map(o => o.rotation.x);
 const carBounds = new T.Box3().setFromObject(car), carSize = carBounds.getSize(new T.Vector3());
 const wheelZ = [];
 car.traverse(o => {
  if (/(?:^|_)wheel_(?:fl|fr|rl|rr|[fr][2-9][lr])$/i.test(o.name)) {
   wheelZ.push(root.worldToLocal(o.getWorldPosition(new T.Vector3())).z);
  }
 });
 const rear = wheelZ.length >= 2 ? Math.min(...wheelZ) : carBounds.min.z + carSize.z * .16;
 const front = wheelZ.length >= 2 ? Math.max(...wheelZ) : carBounds.max.z - carSize.z * .16;
 const stopZ = -5.7 - offset.z - axle.z, startZ = 3.55 - offset.z - axle.z;
 const scratch = new T.Vector3(), xAxis = new T.Vector3(1, 0, 0), worldHitch = new T.Vector3();
 let rollOrigin;
 function onRamp(z) {
  drive(z);
  const a = rampY(z + rear), b = rampY(z + front);
  root.rotation.x = -Math.atan2(b - a, Math.max(.5, front - rear));
  root.position.y = a + Math.sin(root.rotation.x) * rear;
  worldHitch.copy(hitch);
  root.localToWorld(worldHitch);
  let lo = -.75, hi = .35;
  for (let i = 0; i < 21; i++) {
   const θ = (lo + hi) / 2;
   scratch.copy(axleFromHitch).applyAxisAngle(xAxis, θ).add(worldHitch);
   if (scratch.y - axle.r < rampY(scratch.z)) lo = θ;
   else hi = θ;
  }
  const theta = (lo + hi) / 2;
  gear.rotation.x = theta - root.rotation.x;
  gear.position.copy(hitch).sub(scratch.copy(pivot).applyAxisAngle(xAxis, gear.rotation.x));
  drawbar.rotation.x = -gear.rotation.x;
  drawbar.position.copy(offset).sub(gear.position).applyAxisAngle(xAxis, -gear.rotation.x);
  scratch.copy(axleFromHitch).applyAxisAngle(xAxis, theta).add(worldHitch);
  rollOrigin ??= scratch.z;
  rollTrailer(gear, scratch.z - rollOrigin, parked);
  root.updateMatrixWorld(true);
 }
 const rings = [];
 for (let i = 0; i < 3; i++) {
  const ring = new T.Mesh(new T.RingGeometry(.96, 1, 40), new T.MeshBasicMaterial({
   color:0xd9fff3, transparent:true, depthWrite:false, opacity:0,
  }));
  ring.rotation.x = -Math.PI / 2;
  ring.renderOrder = 2;
  ring.visible = false;
  ctx.stage.add(ring);
  rings.push(ring);
 }
 function ripple(p, x, z, power) {
  rings.forEach((ring, i) => {
   const t = clamp((p - i * .12) / .76);
   ring.visible = t > 0 && t < 1;
   ring.position.set(x, waterY + .015 + .001 * i, z);
   ring.scale.setScalar(.28 + t * power);
   ring.material.opacity = .58 * (1 - t) * smooth(t * 10);
  });
 }
 let phase = 0;
 const awake = (ms, seconds, fn) => {
  const start = waterTime.value;
  return ctx.anim(ms, p => { waterTime.value = start + seconds * p; fn(p); });
 };
 const focus = (center, size, angle, elevation, duration = 630, portraitAngle = -.84, portraitElevation = .55) =>
  ctx.view({center, size, angle, elevation, duration, portraitCenter:center, portraitSize:size,
   portraitAngle, portraitElevation, padding:1.13});
 function ready(index, message, cueObject, objects, action) {
  if (!ctx.alive) return;
  ctx.step(index, 4);
  ctx.announce(message);
  const onTap = async () => {
   if (ctx.busy || !ctx.alive || index !== phase) return;
   ctx.busy = true;
   ctx.targets([]);
   try { await action(); }
   catch (error) { if (ctx.alive && error.name !== 'AbortError') throw error; }
   finally { if (ctx.alive) ctx.busy = false; }
  };
  ctx.targets(objects.map(object => ({object, onTap, radius:object === cueObject ? 47 : 29})));
  ctx.cue({object:cueObject});
 }
 const initialView = [
  [0, carSize.y * .38, (startZ + carBounds.max.z + 2.2) / 2 - .45],
  [lane * 2.15, carSize.y + .75, carSize.z + 4.5],
  -.53, .34, 0, -.90, .60,
 ];
 onRamp(startZ);
 gear.userData.pose(1);
 await focus(...initialView);

 async function backDown() {
  ctx.sound?.('start');
  await Promise.all([
   focus([0, (carSize.y - 1) * .35, stopZ + (offset.z - 1.7 + carBounds.max.z) * .5],
    [lane * 2.05, carSize.y + 1.25, carSize.z + 4.2], -.53, .43, 2300, -.97, .68),
   awake(2450, 2.45, p => {
    onRamp(mix(startZ, stopZ, smooth(p)));
    const lo = boat.getWorldPosition(scratch);
    ripple((p - .62) * 2.7, lo.x, lo.z - .64, 1.50);
   }),
  ]);
  if (!ctx.alive) return;
  phase = 1;
  const position = boat.getWorldPosition(new T.Vector3());
  await focus([0, position.y + .55, position.z + .42], [2.28, 1.86, 4.55], -.38, .44);
  ready(1, 'Коснись лебёдки или лодки, чтобы спустить лодку на воду', crank, [crank, boat], launch);
 }

 async function launch() {
  ctx.sound?.('click');
  await awake(440, .44, p => {
   crank.rotation.x = -Math.PI * 2.3 * smooth(p);
   for (const strap of straps) strap.scale.y = mix(1, .84, p);
  });
  if (!ctx.alive) return;
  for (const strap of straps) strap.visible = false;
  ctx.stage.attach(boat);
  const start = boat.position.clone(), pitch = boat.rotation.x;
  await Promise.all([
   focus([0, waterY + .48, start.z - 1.68], [2.75, 1.7, 5.25], -.28, .42, 1500),
   awake(1660, 1.66, p => {
    const t = smooth(p), buoyancy = smooth((p - .23) / .62);
    const slopeY = start.y - .59 * t;
    boat.position.set(start.x, mix(slopeY, waterY - .15, buoyancy) + Math.sin(p * Math.PI * 3) * Math.sin(p * Math.PI) * .047, start.z - 3.13 * t);
    boat.rotation.x = pitch * (1 - buoyancy) + .05 * Math.sin(p * Math.PI * 3) * Math.sin(p * Math.PI);
    ripple(p, boat.position.x, boat.position.z - .70, 2);
   }),
  ]);
  if (!ctx.alive) return;
  phase = 2;
  ready(2, 'Коснись мотора на корме, чтобы опустить и запустить его', motor, [motor, boat], startMotor);
 }

 async function startMotor() {
  ctx.sound?.('start');
  await awake(1070, 1.07, p => {
   gear.userData.pose(1 - smooth(p * 1.72));
   propeller.rotation.z += Math.PI * 2 * 5 * Math.max(0, p - .57);
   boat.position.y = waterY - .15 + Math.sin(24 * p) * Math.sin(Math.PI * p) * .025;
   ripple((p - .48) * 2, boat.position.x, boat.position.z - 1.26, 1.65);
  });
  if (!ctx.alive) return;
  phase = 3;
  ready(3, 'Коснись руля, чтобы отправиться по озеру', helm, [helm, boat], sail);
 }

 async function sail() {
  ctx.sound?.('start');
  const start = boat.position.clone();
  const path = t => ({
   x:start.x - 19.3 * t + 17.4 * t * t - 3.35 * t * t * t,
   z:start.z + 1.8 * t - 10.1 * t * t,
  });
  const end = path(1);
  await Promise.all([
   focus([(start.x + end.x) * .5 - .7, waterY + .49, (start.z + end.z) * .5 + .67],
    [7.6, 1.9, 10.7], -.35, .50, 1800, -.60, .72),
   awake(1350, 1.35, p => {
    const t = smooth(p);
    boat.rotation.y = -1.48 * t;
    propeller.rotation.z = p * Math.PI * 18;
    ripple(p, start.x + Math.sin(boat.rotation.y) * -1.15,
     start.z + Math.cos(boat.rotation.y) * -1.15, 2.05);
   }),
  ]);
  if (!ctx.alive) return;
  await awake(3680, 3.68, p => {
   const t = p * p * (2 - p);
   const point = path(t), next = path(t + .001);
   boat.position.set(point.x, waterY - .15 + .029 * Math.sin(p * 27) * Math.sin(Math.PI * p), point.z);
   boat.rotation.y = Math.atan2(next.x - point.x, next.z - point.z);
   boat.rotation.z = -.13 * Math.sin(Math.PI * p);
   propeller.rotation.z = p * Math.PI * 72;
   wake(path, t);
  });
  if (!ctx.alive) return;
  ctx.announce('Лодка на воде. Задание выполнено!');
  ctx.complete();
 }

 ready(0, 'Коснись машины, чтобы подать прицеп к воде', car, [car, gear], backDown);
 return {};
}
