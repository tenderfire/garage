import {detailStockTyres} from './stock-tyre.js';

// Adapt the assembled Pajero IV in car-local metres (+Z forward) after the
// normal model and service discovery. The source GLB and its paint paths stay
// in place. The factory model joins unrelated parts by material, so identify
// spatial islands across UV/normal seams before separating physical parts.
// Measured F00 radial offset for the road wheel at full jounce and lock.
export const LINER_OFFSET = .045;

// Outer edge of the painted opening, measured from the front axle in the
// adapted GLB. The nose curves in much sooner than the rear of the wing.
// Angle (degrees), half-width and outer return radius (millimetres).
const fender = [
 [-4,838,501],[1,860,497],[6,871,497],[10,874,503],[17,883,503],
 [25,892,504],[33,899,506],[41,905,503],[49,909,499],[61,912,488],
 [71,913,477],[80,914,464],[93,915,452],[106,916,448],[117,916,460],
 [128,915,451],[139,913,456],[150,911,461],[161,906,456],[168,900,455],
 [173,896,456],[180,892,469],[187,890,466]
];
export function fenderEdge(theta) {
 const angle=Math.min(187,Math.max(-4,theta*180/Math.PI));
 let i=1;
 while(fender[i][0]<angle)i++;
 const a=fender[i-1],b=fender[i],f=(angle-a[0])/(b[0]-a[0]);
 return {x:(a[1]+(b[1]-a[1])*f)*.001,r:(a[2]+(b[2]-a[2])*f)*.001};
}

function islands(T, mesh, toCar) {
 const position = mesh.geometry.attributes.position;
 const index = mesh.geometry.index;
 const welded = new Map(), vertexIds = [], points = [], links = [];
 for (let i = 0; i < position.count; i++) {
  const point = new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(toCar);
  points.push(point);
  const key = `${Math.round(point.x * 1e5)},${Math.round(point.y * 1e5)},${Math.round(point.z * 1e5)}`;
  if (!welded.has(key)) {
   welded.set(key, links.length);
   links.push(links.length);
  }
  vertexIds.push(welded.get(key));
 }
 function root(i) {
  while (links[i] !== i) {
   links[i] = links[links[i]];
   i = links[i];
  }
  return i;
 }
 for (let i = 0; i < index.count; i += 3) {
  const first = root(vertexIds[index.getX(i)]);
  links[root(vertexIds[index.getX(i + 1)])] = first;
  links[root(vertexIds[index.getX(i + 2)])] = first;
 }
 const components = new Map();
 for (let i = 0; i < index.count; i += 3) {
  const first = root(vertexIds[index.getX(i)]);
  if (!components.has(first)) components.set(first, { offsets: [], box: new T.Box3() });
  const part = components.get(first);
  part.offsets.push(i);
  for (let j = 0; j < 3; j++) part.box.expandByPoint(points[index.getX(i + j)]);
 }
 return [...components.values()];
}

const axles = [{ z: 1.576, yaw: 20 }, { z: -1.058, yaw: 0 }];
const wheelRadius = .4014, wheelHalf = .1325, clearance = .006;
const bodyTravel = { top: .042, bottom: -.035 };
const prepared = new WeakMap();

function group(T, parent, name, x = 0, y = 0, z = 0) {
 const part = new T.Group();
 part.name = name;
 part.position.set(x, y, z);
 parent.add(part);
 return part;
}

function indexedBounds(T, geometry) {
 const box = new T.Box3();
 const point = new T.Vector3(), index = geometry.index, position = geometry.attributes.position;
 for (let i = 0; i < index.count; i += 3) {
  const vertex = index.getX(i);
  if (vertex !== index.getX(i + 1) || vertex !== index.getX(i + 2))
   box.expandByPoint(point.fromBufferAttribute(position, vertex))
    .expandByPoint(point.fromBufferAttribute(position, index.getX(i + 1)))
    .expandByPoint(point.fromBufferAttribute(position, index.getX(i + 2)));
 }
 geometry.boundingBox = box;
 geometry.boundingSphere = box.getBoundingSphere(new T.Sphere());
}

function compactGeometry(T, attributes, indices) {
 const geometry = new T.BufferGeometry();
 const unique = [...new Set(indices)];
 const remap = new Map(unique.map((i, j) => [i, j]));
 for (const [name, attr] of Object.entries(attributes)) {
  const size = attr.itemSize;
  const data = new attr.array.constructor(unique.length * size);
  for (const [j, i] of unique.entries()) data.set(attr.array.subarray(i * size, (i + 1) * size), j * size);
  geometry.setAttribute(name, new T.BufferAttribute(data, size, attr.normalized));
 }
 geometry.setIndex(indices.map(i => remap.get(i)));
 return geometry;
}

// At a given outward X, bound the turning tyre in the YZ plane. Width and
// radius are those of the larger W01, including the tread, plus clearance.
function wheelSweep(axle, outwardX) {
 const lateral = outwardX - .780;
 let reach = 0;
 for (let angle = -axle.yaw; angle <= axle.yaw; angle++) {
  const yaw = angle * Math.PI / 180;
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  if (angle === 0) {
   if (Math.abs(lateral) <= wheelHalf + clearance) reach = Math.max(reach, wheelRadius + clearance);
   continue;
  }
  const axialA = (-(wheelHalf + clearance) - lateral * cos) / sin;
  const axialB = ((wheelHalf + clearance) - lateral * cos) / sin;
  const radialA = (-(wheelRadius + clearance) + lateral * sin) / cos;
  const radialB = ((wheelRadius + clearance) + lateral * sin) / cos;
  const a = Math.max(Math.min(axialA, axialB), radialA), b = Math.min(Math.max(axialA, axialB), radialB);
  if (a <= b) reach = Math.max(reach, Math.abs(a), Math.abs(b));
 }
 return reach;
}

function reprofile(T, mesh, toCar, style) {
 const g = mesh.geometry, p = g.attributes.position;
 const toMesh = toCar.clone().invert();
 const point = new T.Vector3();
 const index = g.index;
 const active = new Set();
 for (let i = 0; i < index.count; i += 3) {
  const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
  if (a === b && b === c) continue;
  active.add(a); active.add(b); active.add(c);
 }
 for (const i of active) {
  point.fromBufferAttribute(p, i).applyMatrix4(toCar);
  const x = Math.abs(point.x);
  const y = point.y, z = point.z;
  if (y > .92 || x < .33) continue;
  if (style === 'plasticArch') {
   const span = (value, a, b, c, d) => T.MathUtils.smoothstep(value, a, b) * (1 - T.MathUtils.smoothstep(value, c, d));
   const recess = span(x, .337, .391, .433, .515) * span(y, .39, .435, .693, .780) * span(z, 1.44, 1.535, 1.715, 1.80);
   point.x -= Math.sign(point.x) * .084 * recess;
   // The old rear return is a single low, flat strip across the whole bay
   // width. Move the strip back as a whole; a vertex-only radial profile
   // otherwise leaves chords across the tyre's rear shoulder on steering.
   point.z -= .072 * T.MathUtils.smoothstep(x, .49, .56) *
    span(z, 1.010, 1.171, 1.270, 1.391) * span(y, .230, .348, .689, .804);
  }
  for (const axle of x >= .51 ? axles : []) {
   const dz = point.z - axle.z;
   if (style === 'paintLip') {
    if (!axle.yaw) continue;
    const dy = y - .366;
    const radial = Math.hypot(dy, dz);
    if (radial < .26 || radial > .58) continue;
    // Keep the turned edge continuous. A smooth, shallow outward form here
    // preserves face orientation across the narrow painted fender return.
    const rear = (.026 + .031 * (1 - T.MathUtils.smoothstep(dz, -.35, -.24))) *
     (1 - T.MathUtils.smoothstep(dz, -.225, -.10));
    // At the crown the painted return otherwise sticks through the rubber.
    const crown = .014 * T.MathUtils.smoothstep(dz, -.248, -.153) *
     (1 - T.MathUtils.smoothstep(dz, -.066, .096));
    const offset = (rear + crown) * T.MathUtils.smoothstep(y, .31, .413) *
     T.MathUtils.smoothstep(x, .685, .83) * T.MathUtils.smoothstep(radial, .26, .36) *
     (1 - T.MathUtils.smoothstep(radial, .421, .58));
    point.y += dy * offset / radial;
    point.z += dz * offset / radial;
    continue;
   }
   if (style === 'step' || style === 'mudflap') {
    // Roll the end of the sill and the flap away from the back of the front
    // opening. Taper into the long straight section of the running board.
    if (axle.yaw && dz < -.31)
     point.z -= style === 'mudflap' ? .087 : .076 * T.MathUtils.smoothstep(dz, -.62, -.397);
    continue;
   }
   if (Math.abs(dz) > .54) continue;
   const nominal = wheelSweep(axle, x);
   if (!nominal) continue;
   const flank = style === 'plasticArch' && axle.yaw && dz < 0 ?
    .041 * T.MathUtils.smoothstep(y, .29, .45) * (1 - T.MathUtils.smoothstep(y, .58, .69)) *
     (1 - T.MathUtils.smoothstep(x, .84, .93)) : 0;
   const reach = nominal + flank;
   const cy = .366 + T.MathUtils.clamp(point.y - .366, bodyTravel.bottom, bodyTravel.top);
   const dy = point.y - cy;
   const radial = Math.hypot(dy, dz);
   // The wheelhouse's inward wall has its own side return. The visible
   // exterior and front/rear lips are all moved radially in the same frame.
   if (radial > .19 && radial < reach + .035) {
    const r = reach + .008 + Math.max(0, radial - reach) * .68;
    if (radial >= r) continue;
    point.y = cy + dy * r / radial;
    point.z = axle.z + dz * r / radial;
   }
  }
  if (Math.abs(point.x) !== x || point.y !== y || point.z !== z) {
   point.applyMatrix4(toMesh);
   p.setXYZ(i, point.x, point.y, point.z);
  }
 }
 p.needsUpdate = true;
 indexedBounds(T, g);
}

// Intersection of a radial ray with the swept wheel's cylinder section.
// The shoulder tapers naturally into the original inner wall where the
// steered tyre can only reach the lower corners of the house.
function houseClearance(x, theta, base) {
 const dy = Math.sin(theta), dz = Math.cos(theta), lateral = x - .780;
 const radius = wheelRadius + clearance, width = wheelHalf + clearance;
 let reach = base;
 for (let angle = -20; angle <= 20; angle += 2) {
  const yaw = angle * Math.PI / 180, sin = Math.sin(yaw), cos = Math.cos(yaw);
  const axial = -dz * sin;
  for (const shiftZ of [-.028, 0, .028]) {
   const axialStart = lateral * cos + shiftZ * sin;
   if (Math.abs(axial) < 1e-9 && Math.abs(axialStart) > width) continue;
   const edges = Math.abs(axial) < 1e-9 ? [-Infinity, Infinity] :
    [(-width - axialStart) / axial, (width - axialStart) / axial];
   const vz = dz * cos, z = lateral * sin - shiftZ * cos;
   for (const hubY of [.331, .366, .408]) {
    const y = .384 - hubY;
    const a = dy * dy + vz * vz, b = dy * y + vz * z, c = y * y + z * z - radius * radius;
    const discriminant = b * b - a * c;
    if (discriminant < 0) continue;
    const delta = Math.sqrt(discriminant);
    const near = Math.max((-b - delta) / a, Math.min(...edges));
    const far = Math.min((-b + delta) / a, Math.max(...edges));
    if (far >= Math.max(0, near)) reach = Math.max(reach, far + .015);
   }
  }
 }
 return reach;
}

// Rolled edge of the fixed wheelhouse. Its inboard flange closes the seam
// to the wing even when the removable liner and all six pins are out.
function archReturn(T,house,side) {
 const vertices=[],indices=[],steps=96;
 for(let i=0;i<=steps;i++){
  const theta=(-2+185*i/steps)*Math.PI/180;
  const {x,r}=fenderEdge(theta),top=Math.max(.467,r+.009);
  const inner=.453;
  const section=[
   [x-.024,top],[x+.001,top],[x+.005,top-.003],[x+.006,top-.008],
   [x+.006,inner+.006],[x+.003,inner+.002],[x-.002,inner],[x-.022,inner],
   [x-.030,inner+.005],[x-.030,top-.006]
  ];
  const n=section.length;
  for(const [a,b] of section)vertices.push(side*a,.366+Math.sin(theta)*b,1.576+Math.cos(theta)*b);
  if(i)for(let j=0;j<n;j++){
   const a=(i-1)*n+j,b=(i-1)*n+(j+1)%n;
   indices.push(a,b,a+n,a+n,b,b+n);
  }
  if(i===0||i===steps)for(let j=2;j<n;j++)indices.push(i*n,i*n+j-1,i*n+j);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setIndex(indices);
 if(side<0)geometry.index.array.reverse();
 geometry.computeVertexNormals();
 const lip=new T.Mesh(geometry,new T.MeshStandardMaterial({color:0x303438,roughness:.72,side:T.DoubleSide}));
 lip.name=house.name+'_Return';
 lip.castShadow=lip.receiveShadow=true;
 house.add(lip);
}

// The shallow factory wall remains inboard. Form the missing closed lip and
// sheet-metal roof from it to the reprofiled fender. This stays on the car when
// the liner is removed. Flanges and stamped clip holes face into the wheel bay.
function wheelhouse(T, car, side, material) {
 const name = side < 0 ? 'Right' : 'Left';
 const house = group(T, car, 'Pajero_Wheelhouse_' + name);
 const position = [], indices = [];
 const rows = [[.484, .331], [.486, .340], [.536, .350], [.568, .370], [.608, .401], [.654, .432], [.699, .447],
  [.739, .459], [.797, .469], [.876, .479], [.899, .474], [.914, .461]];
 const start = -.045, end = Math.PI + .035, steps = 64, layer = (steps + 1) * rows.length;
 const profile = Array.from({ length: steps + 1 }, (_, i) => {
  const theta = start + (end - start) * i / steps;
  const inset=.914-fenderEdge(theta).x+.014;
  return rows.map(([x, r]) => {
   x-=inset*T.MathUtils.smoothstep(x,.76,.914);
   const linerSeat=x>.60 ? .462-.018*Math.sin(theta) : 0;
   return [x, theta, houseClearance(x, theta, Math.max(r,linerSeat))];
  });
 });
 for (const thickness of [0, .005]) for (const section of profile)
  for (const [x, theta, r] of section) position.push(side * x, .384 + Math.sin(theta) * (r + thickness), 1.576 + Math.cos(theta) * (r + thickness));
 function face(a, b, c, d) {
  indices.push(...(side > 0 ? [a, b, c, c, b, d] : [a, c, b, c, d, b]));
 }
 for (let i = 0; i < steps; i++) for (let j = 0; j < rows.length - 1; j++) {
  const a = i * rows.length + j, b = a + rows.length;
  face(a, b, a + 1, b + 1);
  face(a + layer, a + layer + 1, b + layer, b + layer + 1);
  if (i === 0) face(a, a + 1, a + layer, a + 1 + layer);
  if (i === steps - 1) face(b, b + layer, b + 1, b + 1 + layer);
  if (j === 0) face(a, a + layer, b, b + layer);
  if (j === rows.length - 2) face(a + 1, b + 1, a + layer + 1, b + layer + 1);
 }
 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 const wall = new T.Mesh(geometry, material);
 wall.name = 'Pajero_Wheelhouse_StampedSteel_' + name;
 wall.castShadow = wall.receiveShadow = true;
 house.add(wall);
 archReturn(T,house,side);
 // The six pins on each F00 side are radial from the axle at Y=.366.
 // Extend a hollow seat from each pin into the offset sheet metal.
 for (const theta of [.14, .59, 1.16, Math.PI - .14, Math.PI - .59, Math.PI - 1.16]) {
  const normal = new T.Vector3(0, Math.sin(theta), Math.cos(theta));
  const r = .410 + LINER_OFFSET;
  const x = Math.min(.889,fenderEdge(theta).x-.040);
  const length = houseClearance(x, theta, .476) + .018 * normal.y - r + .001;
  const section = [[.0045,0],[.009,0],[.011,.002],[.011,length],[.0045,length],[.0045,0]];
  const boss = new T.Mesh(new T.LatheGeometry(section.map(([x,y])=>new T.Vector2(x,y)),16), material);
  boss.name = 'Pajero_Wheelhouse_ClipSeat_' + name;
  boss.position.set(side * x, .366 + normal.y * r, 1.576 + normal.z * r);
  boss.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), normal);
  house.add(boss);
 }
 return house;
}

// The old plastic has returns spanning more than one assembly. Clip crossing
// triangles at their actual geometric seam, leaving the exterior contour and
// the original face slots in place.
function separatePlastic(T, car, plastic, regions) {
 const geometry = plastic.geometry, original = geometry.index;
 const attrs = Object.entries(geometry.attributes);
 const values = Object.fromEntries(attrs.map(([name, attr]) => [name, Array.from(attr.array)]));
 const toCar = car.matrixWorld.clone().invert().multiply(plastic.matrixWorld);
 const pos = geometry.attributes.position;
 const vertices = Array.from({ length: pos.count }, (_, i) =>
  new T.Vector3().fromBufferAttribute(pos, i).applyMatrix4(toCar));
 const outer = Array.from(original.array), fragments = [];
 function cut(a, b, t) {
  const i = vertices.length;
  vertices.push(vertices[a].clone().lerp(vertices[b], t));
  for (const [name, attr] of attrs) {
   const dest = values[name], size = attr.itemSize;
   for (let k = 0; k < size; k++) {
    const av = dest[a * size + k], bv = dest[b * size + k];
    dest.push(T.MathUtils.lerp(av, bv, t));
   }
  }
  return i;
 }
 function triangles(polygon, output) {
  for (let i = 1; i < polygon.length - 1; i++) output.push(polygon[0], polygon[i], polygon[i + 1]);
 }
 for (const {bounds, target, name} of regions) {
  const [[x0,x1],[y0,y1],[z0,z1]] = bounds;
  const planes = [['x', 1, x0], ['x', -1, x1], ['y', 1, y0],
   ['y', -1, y1], ['z', 1, z0], ['z', -1, z1]];
  const edgeCuts = new Map(), inner = [], extras = [];
  for (let i = 0; i < outer.length; i += 3) {
   const face = [outer[i], outer[i + 1], outer[i + 2]];
   if (face[0] === face[1] && face[1] === face[2]) continue;
   const [u, v, w] = face.map(j => vertices[j]);
   if ((u.z <= z0 && v.z <= z0 && w.z <= z0) || (u.z >= z1 && v.z >= z1 && w.z >= z1) ||
       (u.x <= x0 && v.x <= x0 && w.x <= x0) || (u.x >= x1 && v.x >= x1 && w.x >= x1) ||
       (u.y <= y0 && v.y <= y0 && w.y <= y0) || (u.y >= y1 && v.y >= y1 && w.y >= y1)) continue;
   let rest = face;
   const kept = [];
   for (const [axis, sign, edge] of planes) {
    const distances = rest.map(j => (vertices[j][axis] - edge) * sign);
    if (distances.every(d => d >= 0)) continue;
    if (distances.every(d => d <= 0)) {
     triangles(rest, kept);
     rest = [];
     break;
    }
    const a = [], b = [];
    for (let k = 0; k < rest.length; k++) {
     const next = (k + 1) % rest.length;
     const u = rest[k], v = rest[next], du = distances[k], dv = distances[next];
     if (du >= 0) a.push(u);
     if (du <= 0) b.push(u);
     if (du * dv < 0) {
      const key = `${axis},${sign},${Math.min(u, v)},${Math.max(u, v)}`;
      if (!edgeCuts.has(key)) edgeCuts.set(key, cut(u, v, du / (du - dv)));
      const vertex = edgeCuts.get(key);
      a.push(vertex); b.push(vertex);
     }
    }
    triangles(b, kept);
    rest = a;
   }
   if (!rest.length) continue;
   if (target) triangles(rest, inner);
   [outer[i], outer[i + 1], outer[i + 2]] = kept.length ? kept.slice(0, 3) : [face[0], face[0], face[0]];
   for (let k = 3; k < kept.length; k++) extras.push(kept[k]);
  }
  outer.push(...extras);
  if (inner.length) fragments.push({inner, target, name});
 }
 for (const [name, attr] of attrs) {
  const buffer = new attr.array.constructor(values[name]);
  geometry.setAttribute(name, new T.BufferAttribute(buffer, attr.itemSize, attr.normalized));
 }
 geometry.setIndex(outer);
 indexedBounds(T, geometry);
 for (const {inner, target, name} of fragments) {
  const fragment = new T.Mesh(compactGeometry(T, geometry.attributes, inner), plastic.material);
  fragment.name = name;
  fragment.castShadow = plastic.castShadow;
  fragment.receiveShadow = plastic.receiveShadow;
  indexedBounds(T, fragment.geometry);
  target.add(fragment);
  const local = target.matrixWorld.clone().invert().multiply(plastic.matrixWorld);
  local.decompose(fragment.position, fragment.quaternion, fragment.scale);
 }
}

// Route the two factory rails over the half-shafts and inside the lower
// spring seats. The original rails have no sections along this length, so
// add stations before forming the bends. The forward crossmember moves
// behind the rotating parts while still meeting both rails.
function reprofileFrame(T, car) {
 const mesh = car.getObjectByName('Service_Underbody_Detail_underbody_frame_charcoal');
 if (!mesh?.geometry?.index) return;
 const geometry = mesh.geometry, attrs = Object.entries(geometry.attributes);
 const toCar = car.matrixWorld.clone().invert().multiply(mesh.matrixWorld), toMesh = toCar.clone().invert();
 const index = geometry.index, position = geometry.attributes.position;
 const source = Array.from({ length: position.count }, (_, i) => ({
  point: new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(toCar),
  attributes: attrs.map(([, attr]) => Array.from(attr.array.slice(i * attr.itemSize, (i + 1) * attr.itemSize))),
 }));
 const buffers = attrs.map(([, attr]) => Array.from(attr.array));
 const indices = [];
 const stations = [1.20, 1.28, 1.36, 1.44, 1.51, 1.58, 1.66];
 function splitZ(polygon, z) {
  const left = [], right = [];
  for (let i = 0; i < polygon.length; i++) {
   const a = polygon[i], b = polygon[(i + 1) % polygon.length];
   const da = a.point.z - z, db = b.point.z - z;
   if (da <= 0) left.push(a);
   if (da >= 0) right.push(a);
   if (da * db < 0) {
    const t = da / (da - db);
    const v = { point: a.point.clone().lerp(b.point, t), attributes: a.attributes.map((data, j) =>
     data.map((n, k) => T.MathUtils.lerp(n, b.attributes[j][k], t))) };
    left.push(v); right.push(v);
   }
  }
  return [left, right];
 }
 function addPolygon(polygon, crossmember) {
  if (polygon.length < 3) return;
  const start = buffers[0].length / attrs[0][1].itemSize;
  for (const vertex of polygon) {
   const p = vertex.point.clone();
   if (crossmember) p.z -= .325;
   else {
    const t = T.MathUtils.smoothstep(p.z, 1.20, 1.51);
    p.x -= Math.sign(p.x) * .160 * t;
    p.y += .127 * t;
   }
   p.applyMatrix4(toMesh);
   for (let i = 0; i < attrs.length; i++)
    buffers[i].push(...(attrs[i][0] === 'position' ? p.toArray() : vertex.attributes[i]));
  }
  for (let i = 1; i < polygon.length - 1; i++) indices.push(start, start + i, start + i + 1);
 }
 for (const { offsets, box } of islands(T, mesh, toCar)) {
  const rail = box.min.z < -1.6 && box.max.z > 1.68 && box.max.x - box.min.x < .13;
  const crossmember = box.min.z > 1.54 && box.max.z < 1.68 && box.min.x < -.45 && box.max.x > .45;
  for (const offset of offsets) {
   const ids = [index.getX(offset), index.getX(offset + 1), index.getX(offset + 2)];
   if (!rail && !crossmember) {
    indices.push(...ids);
    continue;
   }
   let tail = ids.map(i => source[i]);
   if (rail && tail.every(v => v.point.z <= stations[0])) {
    indices.push(...ids);
    continue;
   }
   if (rail) for (const z of stations) {
    const [head, next] = splitZ(tail, z);
    addPolygon(head, false);
    tail = next;
   }
   addPolygon(tail, crossmember);
  }
 }
 const revised = new T.BufferGeometry();
 for (const [i, [name, attr]] of attrs.entries())
  revised.setAttribute(name, new T.BufferAttribute(new attr.array.constructor(buffers[i]), attr.itemSize, attr.normalized));
 revised.setIndex(indices);
 indexedBounds(T, revised);
 mesh.geometry = revised;
 geometry.dispose();
}

export function prepareBase(T, car) {
 if (prepared.has(car)) return prepared.get(car);
 const plastic = car.getObjectByName('Pajero_Body_Plastic_Trim');
 if (!plastic?.geometry?.index) return null;
 car.updateWorldMatrix(true, true);
 const bumper = group(T, car, 'Pajero_Stock_FrontBumper');
 const fogs = group(T, bumper, 'Pajero_Stock_FogLights');
 const frontSeats = group(T, car, 'Pajero_Stock_FrontSeats');
 const engineStock = group(T, car, 'Pajero_Stock_EngineBay');
 const runningBoards = [], stockLiners = [], mudFlaps = [];
 const seats = [], seatBacks = [], paintSplits = [];
 for (const side of [-1, 1]) {
  const name = side < 0 ? 'Right' : 'Left';
  const x = side * .425;
  const seat = group(T, frontSeats, 'Pajero_FrontSeat_' + name, x);
  seats.push(seat);
  seatBacks.push(group(T, seat, seat.name + '_Back', 0, .750, 0));
  runningBoards.push(group(T, car, 'Pajero_RunningBoard_' + name));
  stockLiners.push(group(T, car, 'Pajero_Stock_Liner_' + name));
  mudFlaps.push(group(T, car, 'Pajero_Stock_MudFlap_' + name));
 }

 function split(mesh, classify, shape) {
  if (!mesh?.geometry.index) return;
  const toCar = car.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  const original = mesh.geometry;
  const sourceIndex = original.index;
  const kept = original.clone();
  const buckets = new Map();
  for (const component of islands(T, mesh, toCar)) {
   const target = classify(component.box);
   if (!target) continue;
   if (!buckets.has(target)) buckets.set(target, []);
   buckets.get(target).push(...component.offsets);
  }
  for (const [target, offsets] of buckets) {
   const paint = mesh.material.name.startsWith('garage_paint');
   const geometry = paint ? original.clone() : compactGeometry(T, original.attributes,
    offsets.flatMap(i => [sourceIndex.getX(i), sourceIndex.getX(i + 1), sourceIndex.getX(i + 2)]));
   const keptIndex = kept.index;
   const indices = geometry.index;
   if (paint) {
    // Match old decal face ordinals exactly on both sides of the split.
    const selected = new Set(offsets);
    for (let i = 0; i < indices.count; i += 3) if (!selected.has(i)) {
     const v = indices.getX(i);
     indices.setX(i + 1, v); indices.setX(i + 2, v);
    }
   }
   for (const i of offsets) {
    const v = sourceIndex.getX(i);
    keptIndex.setX(i + 1, v); keptIndex.setX(i + 2, v);
   }
   const fragment = new T.Mesh(geometry, mesh.material);
   fragment.name = target.name + '_' + mesh.name;
   fragment.castShadow = mesh.castShadow;
   fragment.receiveShadow = mesh.receiveShadow;
   target.add(fragment);
   const local = target.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
   local.decompose(fragment.position, fragment.quaternion, fragment.scale);
   if (paint) {
    fragment.userData.vinishSplitSource = mesh.name;
    paintSplits.push(fragment);
   }
   const fragmentShape = runningBoards.includes(target) ? 'step' : mudFlaps.includes(target) ? 'mudflap' : shape;
   if (fragmentShape && target !== engineStock && target !== fogs && !(target === bumper && paint))
    reprofile(T, fragment, toCar, fragmentShape);
   else indexedBounds(T, geometry);
  }
  mesh.geometry = kept;
  if (shape) reprofile(T, mesh, toCar, shape);
  else indexedBounds(T, kept);
  original.dispose();
 }

 car.updateWorldMatrix(true, true);
 const sideOf = b => b.min.x + b.max.x < 0 ? 0 : 1;
 const frontTrim = b => b.min.z > 1.90 && b.max.z > 2.25 && b.max.y < .740;
 const fogBody = b => b.min.z > 2.14 && b.min.y > .50 && b.max.y < .655 && Math.min(Math.abs(b.min.x), Math.abs(b.max.x)) > .48;
 split(plastic, b => {
  const side = sideOf(b);
  if (b.min.z > 1.165 && b.max.z < 1.215 && b.min.y < .28 && Math.abs(b.max.x - b.min.x) > .20) return mudFlaps[side];
  if (b.min.z < -.60 && b.max.z > 1.17 && b.min.y > .32 && b.max.y < .45 && b.max.x - b.min.x < .20) return runningBoards[side];
  if (fogBody(b)) return fogs;
  if (frontTrim(b) || (b.max.z > 2.28 && b.max.y < .65 && b.min.y < .46)) return bumper;
  // Air-inlet duct, old undertray and motor-bay hardware up to the radiator;
  // the taller outer aprons and the cowl at the base of the glass remain.
  if ((b.min.z > 1.285 && b.max.y < .32 && Math.abs(b.min.x) < .53 && Math.abs(b.max.x) < .53) ||
      (b.min.z > 1.75 && b.max.y < 1.007 && b.min.y > .74 && b.max.z < 2.19) ||
      (b.min.z > 1.05 && b.max.z < 2.07 && b.min.y > .77 && b.max.y > 1.08 &&
       b.min.x < -.73 && b.max.x > .73)) return engineStock;
  return null;
 }, 'plasticArch');
 const plasticRegions = [{
  target: engineStock, bounds: [[-.743, .743], [.679, .950], [1.316, 2.025]], name: 'Pajero_Stock_EngineBay_PlasticAprons',
 }];
 // Local passageways for the articulated shafts and the rack. The outer
 // splash shield and the lower lift pads lie clear of these pockets.
 for (const side of [-1, 1]) {
  const sides = (a, b) => side < 0 ? [-b, -a] : [a, b];
  plasticRegions.push(
   {bounds: [sides(.320, .449), [.315, .419], [1.375, 1.693]]},
   {bounds: [sides(.353, .396), [.422, .460], [1.585, 1.672]]},
   {bounds: [sides(.260, .314), [.272, .303], [1.705, 1.802]]},
   {bounds: [sides(.341, .446), [.546, .622], [1.395, 1.775]]},
  );
 }
 separatePlastic(T, car, plastic, plasticRegions);
 reprofileFrame(T, car);
 split(car.getObjectByName('Front_wheel_well_backing'), b => b.max.x - b.min.x > .10 ? stockLiners[sideOf(b)] : null);
 split(car.getObjectByName('Pajero_Body_garage_paint_Pajero'), b =>
  frontTrim(b) || (b.min.z > 1.90 && b.max.z > 2.35 && b.min.y < .48 && b.max.y < .84) ? bumper : null, 'paintLip');
 split(car.getObjectByName('Pajero_Body_Bright_Metal'), b => fogBody(b) ? fogs : frontTrim(b) ||
  (b.min.z > 2.22 && b.min.y < .44 && b.max.y < .77) ? bumper : null);
 for (const material of ['Lens_Red', 'Glass_Lens', 'Lens_Foglight'])
  split(car.getObjectByName('Pajero_Body_' + material), b => b.min.z > 2.19 && b.min.y > .52 && b.max.y < .65 ? fogs : null);

 split(car.getObjectByName('Pajero_Body_Cabin_Charcoal'), b => {
  if (b.min.z < -.19 || b.max.z > .615 || b.min.y < .54 || b.max.y > 1.50 ||
      (b.min.x < .14 && b.max.x > -.14)) return null;
  const side = sideOf(b);
  if (b.min.z < -.05 && b.max.z < .15 && b.max.y > 1.28) return seatBacks[side];
  if (b.min.z > -.04 && b.max.z > .59 && b.max.y < .77) return seats[side];
  return null;
 });
 split(car.getObjectByName('Pajero_Body_Seats_Charcoal'), b => {
  if (b.min.z < -.04 || b.max.z > .61 || b.min.y < .50 || b.max.y > .74 ||
      (b.min.x < .08 && b.max.x > -.08)) return null;
  return seats[sideOf(b)];
 });

 const stamp = new T.MeshStandardMaterial({ color: 0x383c3e, roughness: .8, metalness: .18 });
 const wheelhouses = [-1, 1].map(side => wheelhouse(T, car, side, stamp));
 car.updateWorldMatrix(true, true);
 const stockTyre = detailStockTyres(T,car);
 const base = { stockTyre, bumper, fogs, frontSeats, seatBacks, engineStock, stockLiners, mudFlaps, runningBoards, wheelhouses, paintSplits };
 prepared.set(car, base);
 return base;
}
