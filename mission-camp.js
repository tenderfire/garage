import {tapSteps} from './mission-steps.js';

const parkZ = .3;
const arrivalZ = -6.8;
const mix = (a, b, p) => a + (b - a) * p;
const ease = p => p * p * (3 - 2 * p);
const clip = (p, start, end) => Math.min(1, Math.max(0, (p - start) / (end - start)));

function shoreline(z) {
 return 5.1 + .83 * Math.sin(z * .17 + .65) + .18 * Math.cos(z * .43);
}

function makeScenery(T, stage) {
 const cube = new T.BoxGeometry();
 const rock = new T.IcosahedronGeometry(1, 0);
 const round = new T.CylinderGeometry(1, 1, 1, 12);
 const pine = new T.ConeGeometry(1, 1, 7);
 const dummy = new T.Object3D();
 const solid = (color, properties = {}) => new T.MeshStandardMaterial({color, roughness: .88, ...properties});
 const flat = properties => new T.MeshBasicMaterial(properties);
 const color = value => new T.Color(value);
 function piece(parent, geometry, material, position, scale, rotation = [0, 0, 0]) {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
 }
 function batch(geometry, material, poses) {
  const mesh = new T.InstancedMesh(geometry, material, poses.length);
  for (const [i, [x, y, z, w, h, d, ry = 0, rz = 0]] of poses.entries()) {
   dummy.position.set(x, y, z);
   dummy.scale.set(w, h, d);
   dummy.rotation.set(0, ry, rz);
   dummy.updateMatrix();
   mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.receiveShadow = true;
  stage.add(mesh);
 }
 function surface(vertices, indices, colors, material) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  if (colors) geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  if (indices) geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, material);
  mesh.receiveShadow = true;
  stage.add(mesh);
 }
 return {cube, rock, round, pine, solid, flat, color, piece, batch, surface};
}

function panorama(T, stage, art) {
 const {flat, color, surface} = art;
 const sun = new T.Vector3(1, .123, -.29).normalize();
 const sky = new T.Mesh(new T.SphereGeometry(130, 32, 16), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, toneMapped: false,
  uniforms: {
   sun: {value: sun}, horizon: {value: color(0xffbf87)}, zenith: {value: color(0x6776a7)},
   sunColor: {value: color(0xfff0b6)}, pink: {value: color(0xf28c90)},
  },
  vertexShader: `
   varying vec3 direction;
   void main(){
    direction=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
   }`,
  fragmentShader: `
   uniform vec3 sun, horizon, zenith, sunColor, pink;
   varying vec3 direction;
   void main(){
    vec3 ray=normalize(direction);
    float h=max(0.0,ray.y);
    float light=max(0.0,dot(ray,sun));
    vec3 sky=mix(horizon,zenith,smoothstep(0.0,0.64,h));
    sky=mix(sky,pink,smoothstep(0.02,0.24,h)*(1.0-smoothstep(0.24,0.53,h))*0.61);
    sky=mix(sky,sunColor,pow(light,34.0)*0.43);
    float cloud=sin(ray.z*28.0+sin(ray.x*12.0)*2.1+h*59.0)
         *sin(ray.z*13.0-ray.x*12.0-h*7.0);
    float strands=sin(h*165.0+ray.z*8.0+sin(ray.z*5.0)*1.25);
    float veil=smoothstep(0.32,0.88,cloud)*smoothstep(0.15,0.9,strands);
    sky=mix(sky,mix(pink,sunColor,pow(light,3.0)),veil*smoothstep(0.13,0.21,h)*(1.0-smoothstep(0.28,0.49,h))*0.6);
    sky=mix(sky,sunColor,smoothstep(0.99961,0.99972,light));
    gl_FragColor=vec4(sky,1.0);
    #include <colorspace_fragment>
   }`,
 }));
 sky.renderOrder = -10;
 stage.add(sky);

 // Connected, individually shaded facets preserve the contours of each range at phone size.
 const bands = [
  {x: 66, seed: 3.3, height: 11.4, colors: [0x9a8d9f, 0xc3a3a6, 0xe9c9b9]},
  {x: 49, seed: 1.1, height: 8.4, colors: [0x7d7e97, 0xa296ab, 0xd5bac0]},
  {x: 36, seed: 6.5, height: 3.6, colors: [0x505e72, 0x7f7d8d, 0xa59aa2]},
 ];
 function ridge(z, seed, height) {
  const teeth = Math.abs(Math.sin(z * .236 + seed)) * .24;
  const summits = Math.max(0, Math.sin(z * .135 + seed) * .75 + Math.sin(z * .299 + seed) * .25);
  return height * (.20 + .19 * Math.sin(z * .055 + seed) ** 2 + teeth + summits);
 }
 for (const {x, seed, height, colors} of bands) {
  const vertices = [], tones = [];
  const [base, face, crest] = colors.map(color);
  function vertex(dx, y, z, c) {
   vertices.push(x + dx, y, z);
   tones.push(c.r, c.g, c.b);
  }
  for (let z = -96; z < 94; z += 2.2) {
   const nextZ = z + 2.2;
   const h1 = ridge(z, seed, height), h2 = ridge(nextZ, seed, height);
   const upper = z => x + Math.sin(z * .51 + seed) * 2.7;
   const slant = z => Math.sin(z * .95 + seed) * 2.3;
   const dx1 = upper(z) - x, dx2 = upper(nextZ) - x;
   const snow1 = clip(h1, height * .6, height * .89);
   const snow2 = clip(h2, height * .6, height * .89);
   const top1 = face.clone().lerp(crest, snow1 * .88), top2 = face.clone().lerp(crest, snow2 * .88);
   const slope = base.clone().lerp(face, .28 + .24 * Math.sin(z * .73 + seed));
   vertex(-2, -.24, z + slant(z), base);
   vertex(dx1, h1, z, top1);
   vertex(dx2, h2, nextZ, top2);
   vertex(-2, -.24, z + slant(z), slope);
   vertex(dx2, h2, nextZ, top2.clone().lerp(slope, .22));
   vertex(-2, -.24, nextZ + slant(nextZ), slope);
  }
  surface(vertices, null, tones, flat({vertexColors: true, side: T.DoubleSide}));
 }

 const waterVertices = [], waterIndices = [];
 for (let i = 0; i <= 144; i++) {
  const z = i * 1.25 - 90;
  waterVertices.push(shoreline(z) - .45, -.095, z, 70, -.095, z);
  if (i < 144) waterIndices.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
 }
 const water = new T.ShaderMaterial({
  toneMapped: false,
  uniforms: {
   dusk: {value: color(0x606f91)}, shore: {value: color(0x477f83)}, distant: {value: color(0xa6a0ad)},
   gleam: {value: color(0xffbc8e)}, sun: {value: sun},
  },
  vertexShader: `
   varying vec3 world;
   void main(){
    world=(modelMatrix*vec4(position,1.0)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.0);
   }`,
  fragmentShader: `
   uniform vec3 dusk,shore,distant,gleam,sun;
   varying vec3 world;
   void main(){
    vec3 ray=normalize(world-cameraPosition);
    float depth=length(world-cameraPosition);
    float coast=5.1+0.83*sin(world.z*0.17+0.65)+0.18*cos(world.z*0.43);
    vec3 water=mix(shore,dusk,smoothstep(0.5,22.0,world.x-coast));
    water=mix(water,distant,smoothstep(14.0,64.0,depth)*0.72);
    float wave=sin(world.x*10.0+sin(world.z*0.92)*1.48)+sin(world.x*19.0-world.z*2.15)*0.27;
    float seam=sin(world.z*0.87+sin(world.x*0.61)*2.03);
    float ripples=smoothstep(0.8,1.2,wave)*(0.55+0.45*seam);
    float reflection=abs(ray.z-sun.z+wave*0.017);
    float glint=(1.0-smoothstep(0.018,0.138,reflection))*smoothstep(0.2,0.94,ripples);
    water=mix(water,gleam,glint*0.74);
    water+=ripples*0.041;
    float bankFoam=smoothstep(0.01,0.12,world.x-coast)*(1.0-smoothstep(0.16,0.28,world.x-coast));
    gl_FragColor=vec4(mix(water,shore*1.6,bankFoam*0.55),1.0);
    #include <colorspace_fragment>
   }`,
 });
 surface(waterVertices, waterIndices, null, water);
}

function lakeshore(art) {
 const {solid, color, surface, batch, rock, round, pine} = art;
 let seed = 9751;
 function rnd() {
  seed = (1664525 * seed + 1013904223) >>> 0;
  return seed / 4294967296;
 }
 const ground = color(0x7d8257), grass = color(0x96905b), sand = color(0xad8c69);
 function terrainY(x, z) {
  const hills = clip(-x, 5, 11) * .5 * Math.sin(z * .21 + x * .26) ** 2;
  const bank = clip(x, 3.2, shoreline(z)) * .11;
  return -.035 + hills - bank;
 }
 const vertices = [], indices = [], tones = [];
 const rows = 132, columns = 42;
 for (let i = 0; i <= rows; i++) {
  const z = i * 1.25 - 82.5, edge = shoreline(z);
  for (let j = 0; j <= columns; j++) {
   const x = mix(edge, -74, (j / columns) ** 1.7);
   const m = ground.clone().lerp(grass, .44 + .34 * Math.sin(z * .31 + x * .83) + rnd() * .15);
   m.lerp(sand, clip(x, 2.5, edge) * .85);
   vertices.push(x, terrainY(x, z), z);
   tones.push(m.r, m.g, m.b);
   if (i === rows || j === columns) continue;
   const start = i * (columns + 1) + j, next = start + columns + 1;
   indices.push(start, start + 1, next, next, start + 1, next + 1);
  }
 }
 surface(vertices, indices, tones, solid(0xffffff, {vertexColors: true}));

 function trail(center, width, end, y, a, b) {
  const vertices = [], indices = [], tones = [];
  const start = -25, count = 54;
  const earth = color(a), accents = color(b);
  for (let i = 0; i <= count; i++) {
   const z = mix(start, end, i / count);
   const bend = clip(-z, 6, 23) * -2.8;
   const taper = .3 + .7 * clip(end - z, 0, 1.1);
   for (const side of [-1, 1]) {
    const x = center + bend + side * width * taper * (.96 + rnd() * .14) * .5;
    const c = earth.clone().lerp(accents, rnd() * .52);
    vertices.push(x, y, z);
    tones.push(c.r, c.g, c.b);
   }
   if (i < count) indices.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  surface(vertices, indices, tones, solid(0xffffff, {vertexColors: true}));
 }
 trail(0, 3.75, 4.65, -.025, 0xb38e61, 0xba9e73);
 for (const x of [-.69, .69]) trail(x, .41, 3.4, -.018, 0x9c7d52, 0xac8c63);

 const rocks = [], darkGrass = [], reeds = [], blooms = [], logs = [], crown = [], tips = [];
 for (let i = 0; i < 215; i++) {
  const z = mix(-22, 23, rnd());
  const edge = shoreline(z);
  const x = i % 3 === 0 ? mix(-6.3, -1.82, rnd()) : mix(1.86, edge, rnd());
  const y = terrainY(x, z), size = mix(.04, .20, rnd() ** 2);
  if (i % 3 === 0 || x > edge - .6) rocks.push([x, y+.034, z, size*1.3, size*.67, size, rnd()*6]);
  if (x > edge - .95) {
   for (let k = 0; k < 4; k++) reeds.push([x+k*.059, y+.16, z+.07*rnd(), .042, mix(.27,.53,rnd()), .036, rnd(), (k-2)*.14]);
  } else {
   const h = size * mix(.9, 2.1, rnd());
   darkGrass.push([x, y+h*.32, z, size*.54, h, size*.55, rnd()*6, .22]);
   if (rnd() < .28) blooms.push([x, y+h*.81, z, .052, .037, .053, rnd()*6]);
  }
 }
 for (const [x, z, scale] of [
  [-4.3, -10.6, 1.04], [-5.2, -13.1, .92], [2.83, -11.2, .70], [3.58, -13.6, 1],
  [3.72, 7.9, .88], [4.4, 9.1, .66], [3.24, 10.1, .78], [4.05, 11.7, .93],
  [-4.6, 8.6, 1.02], [-6.6, 9.1, .91], [-5.3, 11.8, .83], [-4.68, 13.5, 1.14],
  [-6.3, -16.8, 1.12], [2.69, -17.5, .82], [3.9, -19.3, 1.04], [3.6, 15.43, .73],
  [4.08, -6.9, .56], [4.68, -8.13, .59],
 ]) {
  const y = terrainY(x, z);
  logs.push([x, y+.82*scale, z, .115*scale, 1.64*scale, .115*scale]);
  for (let i = 0; i < 4; i++) {
   const r = (1.0 - i*.187) * scale, h = (1.52 - i*.065) * scale;
   const entry = [x, y+(1.46+i*.52)*scale, z, r, h, r*.94, rnd()*6, (rnd()-.5)*.11];
   (i % 2 ? tips : crown).push(entry);
  }
 }
 batch(rock, solid(0xa59783), rocks);
 batch(pine, solid(0x596745), darkGrass);
 batch(pine, solid(0x8e8651), reeds);
 batch(rock, solid(0xe4b65d), blooms);
 batch(round, solid(0x694e40), logs);
 batch(pine, solid(0x4b6453), crown);
 batch(pine, solid(0x61765b), tips);
}

function campProps(T, stage, art) {
 const {cube, round, rock, solid, piece, color} = art;
 const wood = solid(0x875b3e), endgrain = solid(0xbe8f62), dark = solid(0x4b5148);
 const cream = solid(0xffd697), aqua = solid(0x517f78), red = solid(0xb95e42);
 const lanternBody = solid(0x3e7162, {roughness: .39, metalness: .28});
 const box = (g, m, x, y, z, w, h, d, a = 0) => piece(g, cube, m, [x, y, z], [w, h, d], [0, 0, a]);
 const cylinder = (g, m, x, y, z, r, h) => piece(g, round, m, [x, y, z], [r, h, r]);
 const spot = new T.Group();
 spot.position.set(1.74, -.032, parkZ + 3.1);
 spot.rotation.y = -1.06;
 stage.add(spot);
 box(spot, wood, 0, .38, 0, .13, .76, .13, -.09);
 for (const y of [.72, .89, 1.06]) box(spot, endgrain, 0, y, 0, .82, .158, .078);
 for (const side of [-1, 1]) box(spot, dark, side*.096, .93, .051, .059, .38, .025, side*.57);
 box(spot, dark, 0, .774, .053, .43, .042, .027);
 for (const x of [-.35, .35]) for (const y of [.73, 1.05]) cylinder(spot, dark, x, y, .039, .017, .024).rotation.x = Math.PI / 2;

 const table = new T.Group();
 table.position.set(-2.85, -.026, parkZ + 1.49);
 stage.add(table);
 cylinder(table, wood, 0, .29, 0, .40, .59);
 cylinder(table, endgrain, 0, .595, 0, .433, .034);
 // A cut stump with shallow growth rings and a rimmed enamel mug.
 for (const r of [.16, .248, .343]) {
  const ring = piece(table, new T.TorusGeometry(r, .005, 5, 24), wood, [.018, .613, -.018], [1, 1, 1]);
  ring.rotation.x = -Math.PI / 2;
 }
 const mugRing = new T.TorusGeometry(.066, .016, 6, 16);
 cylinder(table, cream, .226, .704, -.18, .083, .17);
 cylinder(table, wood, .226, .789, -.18, .065, .007);
 piece(table, mugRing, cream, [.316, .71, -.18], [1, 1, 1]);
 const lantern = new T.Group();
 lantern.position.set(-.086, .62, .064);
 lantern.name = 'Походный фонарь';
 table.add(lantern);
 cylinder(lantern, lanternBody, 0, .058, 0, .173, .118);
 cylinder(lantern, dark, 0, .128, 0, .146, .030);
 cylinder(lantern, lanternBody, 0, .435, 0, .186, .061);
 cylinder(lantern, dark, 0, .481, 0, .124, .041);
 const handle = new T.TorusGeometry(.133, .015, 8, 20, Math.PI);
 piece(lantern, handle, dark, [0, .481, 0], [1, 1, 1], [0, .26, 0]);
 const glass = solid(0xb9c0a3, {emissive: 0xffaa44, emissiveIntensity: 0, roughness: .24});
 const glassOff = glass.color.clone(), glassOn = color(0xffe9ad);
 cylinder(lantern, glass, 0, .279, 0, .124, .273);
 for (let i = 0; i < 4; i++) {
  const angle = i * Math.PI / 2 + .38;
  cylinder(lantern, dark, Math.sin(angle)*.133, .278, Math.cos(angle)*.133, .013, .307);
 }
 cylinder(lantern, cream, -.171, .058, 0, .032, .027).rotation.z = Math.PI / 2;

 const stool = new T.Group();
 stool.position.set(-2.48, -.028, parkZ + 2.49);
 stool.rotation.y = -.36;
 stage.add(stool);
 for (const x of [-.21, .21]) for (const z of [-.165, .165]) box(stool, wood, x, .178, z, .052, .386, .053, x*.6);
 for (let i = -1; i <= 1; i++) box(stool, endgrain, 0, .37, i*.145, .54, .062, .135);
 const bedroll = piece(stool, round, aqua, [-.045, .505, 0], [.127, .45, .127], [0, 0, Math.PI/2]);
 for (const x of [-.16, .08]) cylinder(stool, cream, x, .505, 0, .129, .043).rotation.z = bedroll.rotation.z;
 const bag = new T.Group();
 bag.position.set(-3.64, .22, parkZ + 2.32);
 bag.rotation.y = .32;
 stage.add(bag);
 box(bag, red, 0, 0, 0, .37, .49, .24, -.1);
 box(bag, wood, 0, -.076, .124, .295, .225, .03);
 for (const x of [-.09, .09]) box(bag, cream, x, .023, .149, .034, .34, .028, -.1);
 piece(bag, handle, dark, [-.024,.215,0], [.55,.52,.7]);
 for (const [x, z, s] of [[-3.68, 1.29, .15], [-3.88, 1.46, .10], [-3.31, 2.8, .11]]) {
  piece(stage, rock, endgrain, [x, .018, z+parkZ], [s, .069, s*.78]);
 }

 // Real falloff on the car, ladder, table and the ground. The pool makes the
 // lantern's contribution legible even with the workshop HDR environment.
 const light = new T.PointLight(0xffae55, 0, 6, 2);
 light.position.set(-.23, .36, .12);
 lantern.add(light);
 const pool = new T.Mesh(new T.PlaneGeometry(5.15, 5.15), new T.ShaderMaterial({
  transparent: true, depthWrite: false,
  blending: T.AdditiveBlending, toneMapped: false,
  uniforms: {strength: {value: 0}, tint: {value: color(0xff923b)}},
  vertexShader: `
   varying vec2 coord;
   void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
  `,
  fragmentShader: `
   varying vec2 coord;
   uniform vec3 tint;
   uniform float strength;
   void main(){
    float d=length(coord-vec2(0.5))*2.0;
    float amount=pow(1.0-smoothstep(0.0,1.0,d),1.7)*strength;
    gl_FragColor=vec4(tint,amount);
    #include <colorspace_fragment>
   }
  `,
 }));
 pool.position.set(table.position.x, -.011, table.position.z);
 pool.rotation.x = -Math.PI / 2;
 pool.visible = false;
 stage.add(pool);
 function lightLantern(p) {
  glass.color.copy(glassOff).lerp(glassOn, p);
  glass.emissiveIntensity = p * 3.6;
  light.intensity = p * 7.5;
  pool.visible = p > 0;
  pool.material.uniforms.strength.value = p * .22;
 }
 return {spot, table, lantern, lightLantern};
}

function campLadder(T, stage, art, car, gear, m) {
 const {cube, solid, piece} = art;
 const rails = solid(0xc98b43, {roughness: .59});
 const treads = solid(0xc4c7b7, {metalness: .48, roughness: .47});
 const caps = solid(0x394147);
 const pack = new T.Group(), hooks = new T.Group(), frame = new T.Group();
 pack.name = 'Приставная лестница';
 stage.add(pack, hooks);
 pack.add(frame);
 const carBounds = new T.Box3().setFromObject(car, true);
 const topX = Math.min(-m.width * .5, carBounds.min.x) - .14;
 const height = gear.position.y + .105;
 const footX = topX - .79, footY = .018, accessZ = parkZ + gear.position.z;
 const crossbarZ = .263, treadWidth = .588;
 const length = Math.hypot(height - footY, topX - footX);
 const angle = Math.atan2(height - footY, topX - footX);
 const spacing = Math.ceil(length / .25);
 function ladderPart(parent, material, x, y, z, w, h, d) {
  return piece(parent, cube, material, [x,y,z], [w,h,d]);
 }
 for (const side of [-1, 1]) {
  ladderPart(frame, rails, side*crossbarZ, length*.5, 0, .056, length+.054, .081);
  ladderPart(frame, caps, side*crossbarZ, 0, 0, .081, .081, .098);
  ladderPart(frame, caps, side*crossbarZ, length, 0, .063, .056, .087);
 }
 for (let i = 1; i < spacing; i++) {
  const y = length * i / spacing;
  ladderPart(frame, treads, 0, y, 0, treadWidth, .043, .063);
  ladderPart(frame, caps, 0, y+.021, 0, .44, .012, .041);
 }
 // The stiles stay outside the widest part of the vehicle. Short roof hooks
 // bridge the gap at the shell's mounting height once the stiles are upright.
 const reach = -.655 - topX;
 for (const side of [-1, 1]) {
  ladderPart(hooks, rails, reach/2, 0, side*crossbarZ, reach, .042, .068);
  ladderPart(hooks, caps, reach-.014, -.013, side*crossbarZ, .047, .072, .077);
 }
 ladderPart(hooks, treads, reach * .51, .025, 0, reach * .72, .035, treadWidth);
 hooks.position.set(topX, height, accessZ);

 const right = new T.Vector3(), axis = new T.Vector3(), normal = new T.Vector3(), basis = new T.Matrix4();
 function pose(p) {
  const lift = ease(clip(p, 0, .46)), place = ease(clip(p, .40, .84));
  const yaw = lift * Math.PI/2, tilt = mix(lift*Math.PI/2, angle, place);
  const extension = mix(Math.min(.43, 1.16/length), 1, place);
  right.set(Math.cos(yaw), 0, -Math.sin(yaw));
  axis.set(Math.sin(yaw)*Math.cos(tilt), Math.sin(tilt), Math.cos(yaw)*Math.cos(tilt));
  normal.crossVectors(right, axis);
  pack.quaternion.setFromRotationMatrix(basis.makeBasis(right, axis, normal));
  pack.position.set(mix(footX-.14, footX, place), footY, accessZ-mix(.75, 0, lift));
  frame.scale.y = extension;
  const attach = ease(clip(p, .84, 1));
  hooks.visible = attach > 0;
  hooks.scale.x = Math.max(.001, attach);
 }
 pose(0);
 return {pack, pose};
}

export async function createCampMission(T, ctx, rig) {
 const {stage, scene} = ctx;
 const {car, gear, m, drive} = rig;
 const art = makeScenery(T, stage);
 const {hemi, key, fill} = ctx.lights;
 const day = {hemi: .97, key: 1.72, fill: .82, environment: .67};
 const evening = new T.Color(0xffd3aa), lastLight = new T.Color(0xffc187);
 scene.background.set(0xd0a6a4);
 hemi.color.set(0xffdace);
 hemi.groundColor.set(0x899070);
 key.color.copy(evening);
 fill.color.set(0xc8d7ff);
 key.position.set(7.5, 6.3, -6.5);
 fill.position.set(-6, 4.5, 1.5);
 function dusk(p) {
  hemi.intensity = mix(day.hemi, .70, p);
  key.intensity = mix(day.key, 1.12, p);
  key.color.copy(evening).lerp(lastLight, p);
  fill.intensity = mix(day.fill, .53, p);
  scene.environmentIntensity = mix(day.environment, .50, p);
 }
 dusk(0);
 panorama(T, stage, art);
 lakeshore(art);
 const {spot, table, lantern, lightLantern} = campProps(T, stage, art);
 drive(0);
 const ladder = campLadder(T, stage, art, car, gear, m);
 gear.userData.pose(0);
 drive(arrivalZ);

 const vehicleLength = m.front[1] - m.rear[1];
 const adjustZ = (m.front[1] + m.rear[1]) * .5;
 function view(z, progress, duration = 0) {
  const height = gear.position.y + .52 + 1.02 * progress;
  const camp = progress > .5;
  return ctx.view({
   center: [camp ? -.93 : -.18, height*.49, z+adjustZ+.19],
   size: [camp ? 4.34 : Math.max(2.4, m.width+.38), height, vehicleLength+.57],
   angle: camp ? .37 : .49,
   elevation: camp ? .18 : .23,
   portraitCenter: [camp ? -.97 : -.14, height*.50, z+adjustZ+.25],
   portraitSize: [camp ? 4.2 : Math.max(2.25,m.width+.28), height, vehicleLength+.56],
   portraitAngle: camp ? .98 : .77,
   portraitElevation: camp ? .21 : .27,
   padding: camp ? 1.14 : 1.15,
   duration,
  });
 }

 const prompt = tapSteps(ctx, 4);

 async function arrive() {
  await ctx.anim(2380, p => {
   const z = p === 1 ? parkZ : mix(arrivalZ, parkZ, ease(p));
   drive(z);
   view(z, 0);
   dusk(.22*p);
  });
  if (!ctx.alive) return;
  prompt(1, gear, openTent, 'Открой палатку на крыше машины.', [car]);
 }

 async function openTent() {
  await Promise.all([
   ctx.anim(1380, p => gear.userData.pose(ease(p))),
   view(parkZ, 1, 1130),
  ]);
  if (!ctx.alive) return;
  prompt(2, ladder.pack, putLadder, 'Коснись лестницы рядом с машиной, чтобы приставить её к палатке.', [gear]);
 }

 async function putLadder() {
  await ctx.anim(1530, p => ladder.pose(p));
  if (!ctx.alive) return;
  prompt(3, lantern, switchOn, 'Коснись походного фонаря на пне.', [table]);
 }

 async function switchOn() {
  await ctx.anim(1260, p => {
   lightLantern(ease(clip(p, 0, .56)));
   dusk(mix(.22, 1, ease(p)));
  });
  if (!ctx.alive) return;
  ctx.announce('Лагерь готов. Палатка открыта, лестница на месте, фонарь горит!');
  ctx.complete();
 }

 await view(arrivalZ, 0);
 prompt(0, car, arrive, 'Коснись машины, чтобы подъехать к стоянке у озера.', [spot]);
 return {};
}
