import {tapSteps} from './mission-steps.js';

const clamp = (p, start, end) => Math.max(0, Math.min(1, (p - start) / (end - start)));
const ease = p => p * p * (3 - 2 * p);
const mix = (a, b, p) => a + (b - a) * p;

function random(seed) {
 return () => {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
 };
}

function sky(T, field) {
 const dome = new T.Mesh(new T.SphereGeometry(88, 32, 16), new T.ShaderMaterial({
  side: T.BackSide,
  depthWrite: false,
  toneMapped: false,
  uniforms: {
   horizon: {value: new T.Color(0x3d5574)},
   zenith: {value: new T.Color(0x0b1638)},
   moon: {value: new T.Vector3(.90, .083, -.42).normalize()},
  },
  vertexShader: `
   varying vec3 world;
   void main() {
    world = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
   }`,
  fragmentShader: `
   uniform vec3 horizon;
   uniform vec3 zenith;
   uniform vec3 moon;
   varying vec3 world;

   float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
   float stars(vec2 p) {
    vec2 cell = floor(p);
    float h = hash(cell);
    vec2 point = vec2(h, hash(cell + 71.4)) * 0.62 + 0.19;
    float d = length(fract(p) - point);
    float width = 0.018 + 0.035 * h * h;
    return (1.0 - smoothstep(width, width + max(0.034, length(fwidth(p))), d))
      * smoothstep(0.72, 0.98, h);
   }

   void main() {
    vec3 ray = normalize(world - cameraPosition);
    float height = max(0.0, ray.y);
    vec3 color = mix(horizon, zenith, smoothstep(0.0, 0.35, height));
    float azimuth = atan(ray.z, ray.x);
    vec2 coords = vec2(azimuth, ray.y);
    float sparkle = 0.57 * stars(coords * vec2(68.0, 62.0))
      + 0.32 * stars(coords * vec2(116.0, 103.0) + 32.7);
    float haze = exp(-abs(ray.y + sin(azimuth * 9.0) * 0.014 - 0.041) * 31.0);
    color += vec3(0.19, 0.24, 0.29) * (haze * 0.11 + sparkle * smoothstep(0.0, 0.12, height));
    vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), moon));
    vec2 lunar = vec2(dot(ray - moon, right), dot(ray - moon, cross(moon, right)));
    float radial = length(ray - moon);
    float disc = 1.0 - smoothstep(0.021, 0.023, radial);
    float shade = smoothstep(0.022, 0.024, length(lunar - vec2(0.0105, 0.0065)));
    color += vec3(0.32, 0.35, 0.34) * exp(-radial * 37.0);
    color = mix(color, vec3(0.95, 0.91, 0.75), disc * shade);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
   }`,
 }));
 dome.name = 'Crescent moon and night sky';
 dome.renderOrder = -10;
 field.add(dome);
}

function shapes(T) {
 const cube = new T.BoxGeometry(1, 1, 1);
 const stone = new T.IcosahedronGeometry(1, 1);
 const facet = new T.IcosahedronGeometry(1, 0);
 const branch = new T.CylinderGeometry(.59, 1, 1, 7);
 const crown = new T.ConeGeometry(1, 1, 9);
 const leaf = new T.SphereGeometry(1, 9, 6);
 const dummy = new T.Object3D();
 const vertical = new T.Vector3(0, 1, 0);
 const from = new T.Vector3(), delta = new T.Vector3();

 function transform(object, [x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0]) {
  object.position.set(x, y, z);
  object.scale.set(sx, sy, sz);
  object.rotation.set(rx, ry, rz);
 }

 function batch(parent, geometry, material, poses) {
  const mesh = new T.InstancedMesh(geometry, material, poses.length);
  for (const [i, pose] of poses.entries()) {
   transform(dummy, pose);
   dummy.updateMatrix();
   mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
 }

 function part(parent, geometry, material, pose) {
  const mesh = new T.Mesh(geometry, material);
  transform(mesh, pose);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
 }

 function link(parent, material, a, b, radius) {
  from.set(...a);
  delta.set(...b).sub(from);
  from.addScaledVector(delta, .5);
  const mesh = part(parent, branch, material, [from.x, from.y, from.z, radius, delta.length(), radius]);
  mesh.quaternion.setFromUnitVectors(vertical, delta.normalize());
  return mesh;
 }

 return {cube, stone, facet, branch, crown, leaf, batch, part, link};
}

function clearing(T, field, make, parkingZ, width) {
 const rnd = random(56122), {cube, stone, facet, crown, branch, batch, part} = make;
 const mat = (color, properties = {}) => new T.MeshStandardMaterial({color, roughness: .92, ...properties});
 const gravel = mat(0xa58c75, {vertexColors: true});
 const soil = mat(0x6d8061, {vertexColors: true});

 function trailX(z) {
  return Math.sin(Math.max(0, z - 6) * .15) * 2.8;
 }
 function terrainY(x, z) {
  const edge = clamp(Math.abs(x - trailX(z)), 8, 24);
  return -.025 + edge * (.28 + Math.sin(x * .36 + z * .15) * .45 + Math.sin(z * .48) * .21);
 }

 const ground = new T.PlaneGeometry(110, 112, 90, 92);
 ground.rotateX(-Math.PI / 2);
 const positions = ground.attributes.position, tones = [];
 for (let i = 0; i < positions.count; i++) {
  const x = positions.getX(i), z = positions.getZ(i);
  positions.setY(i, terrainY(x, z));
  const fleck = .68 + .27 * rnd() + .10 * Math.cos(x * 1.7 + z);
  tones.push(fleck, fleck, fleck * (.93 + rnd() * .13));
 }
 ground.setAttribute('color', new T.Float32BufferAttribute(tones, 3));
 ground.computeVertexNormals();
 part(field, ground, soil, [0, 0, 0, 1, 1, 1]);

 function lane(material, center, halfWidth, y) {
  const vertices = [], colors = [], indices = [];
  for (let i = 0; i <= 146; i++) {
   const z = -31 + i * .50;
   for (const side of [-1, 1]) {
    const x = trailX(z) + center + side * (halfWidth + rnd() * .15);
    const v = mix(.68, .99, rnd());
    vertices.push(x, y, z);
    colors.push(v, v, v);
   }
   if (i < 146) {
    const j = i * 2;
    indices.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
   }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  part(field, geo, material, [0, 0, 0, 1, 1, 1]);
 }

 const track = mat(0x857867, {vertexColors: true});
 lane(gravel, 0, width * .54 + .34, -.016);
 for (const side of [-1, 1]) lane(track, side * width * .40, .19, -.011);

 const needles = [0x294e4d, 0x395b50, 0x456457].map(color => mat(color, {flatShading: true}));
 const trunks = [], boughs = needles.map(() => []);
 const trees = [
  [5.4, -7, 5.2], [4.1, -3.2, 6.7], [5.5, 2.7, 4.6], [4.8, 7.7, 5.6],
  [5.0, -13.1, 4.1], [4.5, -17.8, 6.2], [4.4, -22.2, 4.8], [-3.4, 12.5, 5.5],
  ...Array.from({length: 90}, (_, i) => {
   const right = i < 64;
   return [right ? mix(7.5, 35, rnd()) : mix(-26, -4.5, rnd()), right ? mix(-37, 43, rnd()) : mix(-46, -32, rnd()), mix(3.0, 8.7, rnd())];
  }),
 ];
 for (const [i, [x, z, h]] of trees.entries()) {
  const y = terrainY(x, z);
  const twist = rnd() * 6.28, tilt = mix(-.072, .072, rnd());
  trunks.push([x, y + h * .39, z, h * .029, h * .82, h * .029, .028, twist, tilt]);
  for (let tier = 0; tier < 5; tier++) {
   const r = h * (.205 - .029 * tier) * mix(.88, 1.12, rnd());
   boughs[(i + tier) % needles.length].push([
    x + Math.sin(twist) * tier * .06, y + h * (.37 + tier * .118), z + Math.cos(twist) * tier * .04,
    r, h * (.40 - .024 * tier), r * mix(.83, 1.15, rnd()), .015, twist + tier * .87, tilt
   ]);
  }
 }
 batch(field, branch, mat(0x615145), trunks);
 for (const [i, parts] of boughs.entries()) batch(field, crown, needles[i], parts);

 const stones = [], grasses = [], ferns = [];
 const meadow = mat(0x9ca76a);
 for (let i = 0; i < 490; i++) {
  const side = i % 2 ? 1 : -1;
  const z = mix(-17, 18, rnd()), x = trailX(z) + side * (width * .53 + .40 + 10 * rnd() ** 2);
  const groundY = terrainY(x, z), size = mix(.035, .21, rnd() ** 2);
  stones.push([x, groundY + size * .26, z, size, size * .45, size * .73, rnd(), rnd() * 6]);
  for (let blade = 0; blade < 4; blade++) {
   const angle = blade * 2.4 + rnd(), h = mix(.067, .28, rnd());
   grasses.push([x + Math.sin(angle) * h * .19, groundY + h * .44, z + Math.cos(angle) * h * .19,
    .015, h, .021, .24, angle, -.25]);
  }
 }
 for (const [x, z, r] of [[-5.0,-2.62,.35],[-6.72,-.16,.65],[-7.69,-3.15,.62],[-5.58,-4.05,.41],[2.43,-1.16,.47],[-3.4,2.7,.65]]) {
  for (let i = 0; i < 9; i++) {
   const a = i * 2.4, d = rnd() * r;
   ferns.push([x + Math.cos(a) * d, .08 + d * .21, z + Math.sin(a) * d, .07, .065, r * .34, -.38, a, .4]);
  }
 }
 batch(field, stone, mat(0x878b84), stones);
 batch(field, facet, meadow, grasses);
 batch(field, stone, mat(0x64936d), ferns);

 const post = mat(0x83684f), metal = mat(0x5e6664);
 const reflector = mat(0xffcb71, {emissive: 0xff9d46, emissiveIntensity: .46});
 const marker = new T.Group();
 marker.name = 'Reflector posts at tower turnout';
 field.add(marker);
 for (const side of [-1, 1]) {
  const x = side * (width * .58 + .53), z = parkingZ - 2.95;
  part(marker, cube, post, [x, .38, z, .13, .80, .13, 0, 0, side * .06]);
  part(marker, cube, metal, [x + side * .022, .73, z, .151, .088, .158, 0, 0, side * .06]);
  for (const direction of [-1, 1]) {
   part(marker, cube, reflector, [x + side * .022, .73, z + direction * .082, .098, .051, .012]);
  }
 }
}

function contactShadow(T) {
 const geometry = new T.PlaneGeometry(1, 1);
 geometry.rotateX(-Math.PI / 2);
 const material = new T.ShaderMaterial({
  depthWrite: false,
  transparent: true,
  vertexShader: `
   varying vec2 ground;
   void main() {
    ground = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
   }`,
  fragmentShader: `
   varying vec2 ground;
   void main() {
    float falloff = 1.0 - smoothstep(0.0, 1.0, length(ground));
    gl_FragColor = vec4(0.02, 0.029, 0.023, falloff * 0.54);
    #include <colorspace_fragment>
   }`,
 });
 return {geometry, material};
}

function deer(T, field, {part, link, batch, stone, leaf}, shadow, {x, z, size, turn, antlers, fawn}) {
 const mat = color => new T.MeshStandardMaterial({color, roughness: .82});
 const coat = mat(fawn ? 0xb3683b : 0xb17a4f), pale = mat(0xe4c49b);
 const brown = mat(0x5b453b), black = mat(0x261d1e), horn = mat(0xb9a892);
 const group = new T.Group();
 group.name = fawn ? 'Spotted fawn' : antlers ? 'Stag' : 'Doe';
 group.position.set(x, -.023, z);
 group.scale.setScalar(size);
 group.rotation.y = turn;
 field.add(group);
 part(group, stone, coat, [0, 1.00, -.10, .267, .285, .59, .08]);
 part(group, stone, coat, [0, 1.02, .25, .234, .29, .33, -.08]);
 part(group, stone, pale, [0, .88, -.08, .20, .158, .45, -.13]);
 part(group, leaf, pale, [0, 1.05, -.56, .139, .149, .074]);
 part(group, leaf, coat, [0, 1.10, -.62, .076, .064, .126, -.41]);
 const shadows = [[0, .006, -.06, 1.08, 1, 1.62]];
 for (const side of [-1, 1]) {
  const leg = side * .156;
  link(group, coat, [leg, .52, .31], [leg * .91, 1.03, .31], .074);
  link(group, coat, [leg, .53, -.43], [leg * .89, 1.02, -.32], .091);
  for (const front of [true, false]) {
   const knee = front ? .31 : -.43;
   const hoofZ = knee + (front ? -.015 : .095) + side * .052;
   link(group, brown, [leg, .09, hoofZ], [leg, .55, knee], .046);
   part(group, leaf, black, [leg, .053, hoofZ, .047, .058, .073]);
   shadows.push([leg, .007, hoofZ, .24, 1, .30]);
  }
 }
 batch(group, shadow.geometry, shadow.material, shadows);
 if (fawn) {
  const spots = [];
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
   const z = (i % 5) * .155 - .43, y = 1.08 + Math.floor(i / 5) * .106;
   const x = side * (.25 - .15 * Math.abs(z + .10) - Math.floor(i / 5) * .052);
   spots.push([x, y, z, .021, .024, .031, 0, side * .12]);
  }
  batch(group, leaf, pale, spots);
 }
 const head = new T.Group();
 head.position.set(0, 1.15, .31);
 group.add(head);
 part(head, stone, coat, [0, .23, .102, .139, .31, .155, .39]);
 part(head, stone, pale, [0, .18, .18, .105, .239, .114, .45]);
 part(head, leaf, coat, [0, .46, .22, .152, .153, .212, .21]);
 part(head, leaf, pale, [0, .398, .383, .117, .096, .138, .20]);
 part(head, leaf, black, [0, .408, .481, .073, .045, .045]);
 for (const side of [-1, 1]) {
  part(head, leaf, black, [side * .124, .494, .321, .033, .035, .037]);
  part(head, leaf, pale, [side * .145, .504, .332, .011, .010, .013]);
  part(head, leaf, coat, [side * .173, .603, .155, .067, .137, .048, -.23, side * .55, -side * .73]);
  part(head, leaf, pale, [side * .182, .615, .185, .046, .105, .025, -.23, side * .55, -side * .73]);
  if (antlers) {
   const a = [side * .077, .57, .197], b = [side * .122, .76, .12];
   const c = [side * .223, .90, .055], d = [side * .271, 1.11, .047];
   link(head, horn, a, b, .033);
   link(head, horn, b, c, .029);
   link(head, horn, c, d, .020);
   link(head, horn, b, [side * .138, .88, .296], .020);
   link(head, horn, c, [side * .224, 1.065, .232], .020);
   link(head, horn, [side * .248, 1.01, .05], [side * .334, 1.17, .086], .015);
  }
 }
 return head;
}

function lightBeams(T, field, lamps) {
 const opacity = {value: 0};
 const length = 9;
 const shape = new T.CylinderGeometry(1.70, .056, length, 28, 1, true);
 shape.rotateX(Math.PI / 2);
 shape.translate(0, 0, length * .5);
 const material = new T.ShaderMaterial({
  uniforms: {opacity},
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  forceSinglePass: true,
  blending: T.AdditiveBlending,
  toneMapped: false,
  vertexShader: `
   varying vec3 world;
   varying vec3 surface;
   varying float distanceFromLamp;
   void main() {
    world = (modelMatrix * vec4(position, 1.0)).xyz;
    surface = normalize(mat3(modelMatrix) * normal);
    distanceFromLamp = position.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
   }`,
  fragmentShader: `
   uniform float opacity;
   varying vec3 world;
   varying vec3 surface;
   varying float distanceFromLamp;
   void main() {
    float edge = abs(dot(normalize(surface), normalize(cameraPosition - world)));
    float air = smoothstep(0.01, 0.39, distanceFromLamp)
      * (1.0 - smoothstep(3.3, 8.8, distanceFromLamp)) * smoothstep(0.02, 0.6, world.y);
    gl_FragColor = vec4(0.98, 0.79, 0.52, opacity * air * pow(edge, 1.35));
    #include <colorspace_fragment>
   }`,
 });
 const origin = new T.Matrix4().makeTranslation(0, 0, .063);
 const shafts = lamps.map(() => {
  const beam = new T.Mesh(shape, material);
  beam.name = 'Visible floodlight shaft';
  beam.matrixAutoUpdate = false;
  beam.visible = false;
  field.add(beam);
  return beam;
 });
 return power => {
  opacity.value = .15 * power;
  for (const [i, beam] of shafts.entries()) {
   if (power > 0 && !beam.visible) {
    const lamp = lamps[i];
    lamp.updateWorldMatrix(true, false);
    beam.matrix.multiplyMatrices(lamp.matrixWorld, origin);
    beam.matrixWorldNeedsUpdate = true;
   }
   beam.visible = power > 0;
  }
 };
}

export async function createLightsMission(T, ctx, rig) {
 const {car, gear, m, drive} = rig;
 const head = gear.getObjectByName('Adjustable floodlight bank');
 const controls = gear.getObjectByName('Generator control panel');
 const setLighting = gear.userData.lighting?.setLighting;
 const spot = head?.children.find(child => child.isSpotLight);
 const lamps = head?.children.filter(child => child.name === 'LED floodlight');
 if (!controls || !spot || lamps.length !== 4 || !setLighting) throw new Error('Missing mobile lighting tower');

 const field = new T.Group();
 field.name = 'Night clearing and deer trail';
 ctx.stage.add(field);
 ctx.scene.background = new T.Color(0x344c68);
 ctx.scene.fog = new T.Fog(0x2d4463, 15, 55);
 ctx.scene.environmentIntensity = .22;
 const {hemi, key, fill} = ctx.lights;
 hemi.color.set(0xaac7ef);
 hemi.groundColor.set(0x606963);
 hemi.intensity = .78;
 key.color.set(0xb3cffd);
 key.position.set(-5, 10, -5);
 key.intensity = 1.17;
 fill.color.set(0x799ee1);
 fill.position.set(6, 6, 5);
 fill.intensity = .75;

 const arrival = 1.5, departure = -8.65;
 const motion = pinZ => drive(pinZ - m.rear[1]);
 const make = shapes(T);
 sky(T, field);
 clearing(T, field, make, arrival, m.width);
 const shadow = contactShadow(T);
 const stag = deer(T, field, make, shadow, {x: -6.43, z: -3.62, size: 1.16, turn: .26, antlers: true});
 const doe = deer(T, field, make, shadow, {x: -5.93, z: -1.32, size: 1, turn: -.90});
 const fawn = deer(T, field, make, shadow, {x: -5.35, z: -2.66, size: .67, turn: -.52, fawn: true});
 stag.rotation.x = .18;
 doe.rotation.y = -.24;
 fawn.rotation.x = .32;

 const beams = lightBeams(T, field, lamps);
 spot.color.set(0xffddaa);
 spot.distance = 12;
 spot.angle = .40;
 spot.penumbra = .61;
 spot.decay = 1.66;
 spot.target.position.set(0, .10, 4);
 const yaw = -2.00, pitch = .485;

 function tower(lift, extend, aim, power) {
  setLighting(lift, extend, yaw * aim, pitch * aim, power);
  spot.intensity = 385 * power;
  beams(power);
 }

 const length = m.front[1] - m.rear[1] + 3;
 function roadView(pinZ) {
  return ctx.view({
   center: [0, Math.max(1.31, m.roof * .46), pinZ - 3 + length * .50],
   size: [m.width + .62, Math.max(2.48, m.roof + .32), length + .48],
   portraitCenter: [0, Math.max(1.32, m.roof * .46), pinZ - 3 + length * .48],
   portraitSize: [m.width + .35, Math.max(2.43, m.roof + .24), length + .18],
   angle: -.48, portraitAngle: -.97, elevation: .32, portraitElevation: .42,
   padding: 1.07, duration: 0,
  });
 }

 function towerView(raised, duration) {
  return ctx.view({
   center: [-.05, raised ? 2.24 : 1.52, arrival - 1.54],
   size: [3.18, raised ? 4.90 : 3.10, 4.82],
   portraitCenter: [0, raised ? 2.28 : 1.50, arrival - 1.61],
   portraitSize: [2.28, raised ? 4.77 : 2.92, 3.35],
   angle: -.63, portraitAngle: -.74, elevation: .26, portraitElevation: .29,
   padding: 1.06, duration,
  });
 }

 function clearingView() {
  const frontExtent = arrival + length - 3;
  const backExtent = -4.85;
  return ctx.view({
   center: [-2.64, 2.01, (frontExtent + backExtent) / 2],
   size: [8.52, 4.60, frontExtent - backExtent + .30],
   portraitCenter: [-2.60, 2.04, -1.26],
   portraitSize: [7.85, 4.64, 5.83],
   angle: .47, portraitAngle: .375, elevation: .177, portraitElevation: .19,
   padding: 1.06, duration: 670,
  });
 }

 const prompt = tapSteps(ctx, 4);

 async function transport() {
  await ctx.anim(2680, p => {
   const z = mix(departure, arrival, ease(p));
   motion(z);
   roadView(z);
  });
  if (!ctx.alive) return;
  await towerView(false, 470);
  prompt(1, gear, lift, 'Коснись прицепа, чтобы поднять и выдвинуть мачту.', [controls, head]);
 }

 async function lift() {
  await Promise.all([
   towerView(true, 690),
   ctx.anim(1530, p => tower(ease(clamp(p, 0, .62)), ease(clamp(p, .42, 1)), 0, 0)),
  ]);
  if (!ctx.alive) return;
  prompt(2, head, aim, 'Коснись фонарей, чтобы направить их к лесной тропе.', [gear]);
 }

 async function aim() {
  await ctx.anim(910, p => tower(1, 1, ease(p), 0));
  if (!ctx.alive) return;
  prompt(3, controls, powerOn, 'Коснись пульта прицепа, чтобы включить прожекторы.', [head, gear]);
 }

 async function powerOn() {
  await Promise.all([
   clearingView(),
   ctx.anim(1430, p => {
    tower(1, 1, 1, ease(clamp(p, 0, .28)));
    stag.rotation.x = .18 - .21 * ease(clamp(p, .25, .78));
    doe.rotation.y = -.24 + .63 * ease(clamp(p, .34, .86));
    fawn.rotation.x = .32 - .46 * ease(clamp(p, .50, .98));
   }),
  ]);
  if (!ctx.alive) return;
  ctx.announce('Поляна освещена! У тропы показалась семья оленей.');
  ctx.complete();
 }

 motion(departure);
 tower(0, 0, 0, 0);
 await roadView(departure);
 prompt(0, car, transport, 'Коснись машины или прицепа, чтобы доехать до поляны.', [gear]);
 return {};
}
