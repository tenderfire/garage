import {LINER_OFFSET, fenderEdge} from './base.js';
import {roundedTransfer} from '../workshop-transfer.js';
import {transferTyre} from '../wheel-motion.js';
import createTyreStation, {makeWheel, wheelParts} from './tyre.js?v=57';
import createStrut from './strut.js';

const AXLES = ['front', 'rear'];
const ROAD = 'pajero-road';
const MUD = 'pajero-mt';
const STOCK = 'original';
const RIM_KEY = {front: 'rimFront', rear: 'rimRear'};
const LINER_KEY = {1: 'linerL', '-1': 'linerR'};
const TIGHTEN = [0, 3, 1, 4, 2, 5];
const TEST_TRAVEL = {original: .024, 'pajero-road': .030, 'pajero-mt': .023};
const TEST_STEER = Math.PI / 12;
const TABLE_TOP = .220;
const ROLLER = {radius:.046, height:.096, spacing:.21};
const TRAY_TOP = .108;
const seatHeight = radius => ROLLER.height + Math.sqrt((radius+ROLLER.radius)**2-ROLLER.spacing**2);

// Keep the factory cast wheel, including its material assignments. Only the
// small cap and nuts become independent parts on the temporary service copy.
function splitMesh(T, mesh, classify, prefix, owned=false) {
 const source = mesh.geometry;
 const positions = source.getAttribute('position');
 const index = source.index;
 const groups = new Map();
 const center = new T.Vector3(), vertex = new T.Vector3();
 for (let i = 0; i < (index?.count ?? positions.count); i += 3) {
  const face = index ? [index.getX(i), index.getX(i+1), index.getX(i+2)] : [i,i+1,i+2];
  center.set(0,0,0);
  for (const j of face) center.add(vertex.fromBufferAttribute(positions, j));
  const key = classify(center.multiplyScalar(1/3));
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(...face);
 }
 const pieces = new Map();
 for (const [key, faces] of groups) {
  const part = new T.Mesh(source.clone(), mesh.material.clone());
  part.geometry.setIndex(faces);
  const bounds = new T.Box3();
  for (const j of faces) bounds.expandByPoint(vertex.fromBufferAttribute(positions, j));
  part.geometry.boundingBox = bounds;
  part.geometry.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
  part.name = `${prefix} ${key}`;
  part.castShadow = mesh.castShadow;
  part.receiveShadow = mesh.receiveShadow;
  part.position.copy(mesh.position);
  part.quaternion.copy(mesh.quaternion);
  part.scale.copy(mesh.scale);
  mesh.parent.add(part);
  pieces.set(key, part);
 }
 mesh.removeFromParent();
 if(owned) source.dispose();
 mesh.material.dispose();
 return pieces;
}

function stockWheel(T, source, side) {
 const copy = source.clone(true);
 copy.position.set(0,0,0);
 copy.quaternion.identity();
 copy.visible = true;
 const pieces = {};
 copy.traverse(mesh => {
  if (!mesh.isMesh) return;
  mesh.material = Array.isArray(mesh.material) ? mesh.material.map(m => m.clone()) : mesh.material.clone();
  if (/_Tire_Rubber$/.test(mesh.name)) pieces.tyre = mesh;
  if (/_high_polish$/.test(mesh.name)) pieces.polish = mesh;
  if (/_graphite_recess$/.test(mesh.name)) pieces.graphite = mesh;
  if (/_machined_face$/.test(mesh.name)) pieces.face = mesh;
 });
 const cap = new T.Group();
 cap.name = 'Штатный колпачок';
 const angle = p => (Math.round(Math.atan2(p.y, p.z) / (Math.PI/3)) + 6) % 6;
 let nuts = [];
 if (pieces.polish) {
  const parts = splitMesh(T, pieces.polish, p => Math.hypot(p.y,p.z)<.085 ? angle(p) : 'rim', 'Wheel polish');
  nuts = [...parts].filter(([key]) => Number.isInteger(key)).sort(([a],[b]) => a-b).map(([,nut]) => nut);
 }
 if (pieces.graphite && pieces.face) {
  const graphite = splitMesh(T, pieces.graphite, p => side*p.x>.100 && Math.hypot(p.y,p.z)<.045 ? 'cap' : 'rim', 'Wheel graphite');
  const face = splitMesh(T, pieces.face, p => side*p.x>.109 && Math.hypot(p.y,p.z)<.031 ? 'cap' : 'rim', 'Wheel face');
  for (const part of [graphite.get('cap'), face.get('cap')]) if (part) cap.add(part);
 }
 copy.add(cap);
 return {wheel: copy, cap, nuts, tyre: pieces.tyre};
}

function meshPoint(T, object) {
 object.updateWorldMatrix(true, true);
 return new T.Box3().setFromObject(object).getCenter(new T.Vector3());
}

function wheelProfile(T, wheel, object) {
 // Sample the revolved tyre outline across its actual shoulders. Intersect
 // triangles with each axial slice so low-poly stock shoulders are included.
 const samples = new Float32Array(181);
 const start = -.225, step = .0025;
 wheel.updateWorldMatrix(true, true);
 const local = wheel.matrixWorld.clone().invert();
 const v = new T.Vector3();
 const points = [new T.Vector3(),new T.Vector3(),new T.Vector3()];
 object.traverse(mesh => {
  if (!mesh.isMesh) return;
  const a = mesh.geometry.getAttribute('position'), ix = mesh.geometry.index;
  for (let i=0;i<(ix?.count ?? a.count);i+=3) {
   for (let j=0;j<3;j++) points[j].fromBufferAttribute(a,ix ? ix.getX(i+j) : i+j).applyMatrix4(mesh.matrixWorld).applyMatrix4(local);
   for (let j=0;j<3;j++) {
    const p = points[j], q = points[(j+1)%3];
    const first = Math.max(0, Math.ceil((Math.min(p.x,q.x)-start)/step-1e-5));
    const last = Math.min(samples.length-1, Math.floor((Math.max(p.x,q.x)-start)/step+1e-5));
    for (let k=first;k<=last;k++) {
     const x = start+k*step;
     v.lerpVectors(p,q,Math.abs(q.x-p.x)<1e-8 ? 0 : (x-p.x)/(q.x-p.x));
     samples[k] = Math.max(samples[k],Math.hypot(v.y,v.z));
    }
   }
  }
 });
 return {radius: Math.max(...samples), at(x) {
  const i = (x-start)/step, a = Math.floor(i), f = i-a;
  if (a<0 || a>=samples.length-1) return 0;
  return samples[a]*(1-f)+samples[a+1]*f;
 }};
}

// The result is a point on real body geometry. Sampling in car coordinates
// keeps it stable as the lift moves; no contact is inferred from screen space.
function obstacles(T, car, center, meshes, moving=false) {
 car.updateWorldMatrix(true, true);
 const inverse = car.matrixWorld.clone().invert();
 const box = new T.Box3(center.clone().add(new T.Vector3(-.33,-.46,-.53)), center.clone().add(new T.Vector3(.33,.56,.53)));
 const entries = [];
 const v = [new T.Vector3(),new T.Vector3(),new T.Vector3()];
 const triangleBox = new T.Box3();
 for (const object of meshes) object.traverseVisible(mesh => {
  if (!mesh.isMesh) return;
  const transform = inverse.clone().multiply(mesh.matrixWorld);
  const a = mesh.geometry.getAttribute('position'), ix = mesh.geometry.index;
  const sample = [];
  const toPart=moving ? transform.clone().invert() : null;
  for (let i=0;i<(ix?.count ?? a.count);i+=3) {
   for (let j=0;j<3;j++) v[j].fromBufferAttribute(a,ix ? ix.getX(i+j) : i+j).applyMatrix4(transform);
   if (!box.intersectsBox(triangleBox.setFromPoints(v))) continue;
   const n = Math.min(20, Math.ceil(Math.max(v[0].distanceTo(v[1]),v[0].distanceTo(v[2]),v[1].distanceTo(v[2]))/.022));
   if (!n) continue;
   for (let a=0;a<=n;a++) for (let b=0;b<=n-a;b++) {
    const p = v[0].clone().multiplyScalar(1-(a+b)/n).addScaledVector(v[1],a/n).addScaledVector(v[2],b/n);
    if (box.containsPoint(p)) sample.push(toPart ? p.applyMatrix4(toPart) : p);
   }
  }
  if (sample.length) entries.push({mesh, sample, moving, car});
 });
 return entries;
}

function firstContact(T, entries, profile, center, orientation) {
 const inverse = orientation.clone().invert();
 const local = new T.Vector3(), point = new T.Vector3();
 let best = null;
 for (const entry of entries) {
  const {mesh,sample,moving}=entry;
  if(moving) mesh.updateWorldMatrix(true,false);
  const transform=moving ? entry.car.matrixWorld.clone().invert().multiply(mesh.matrixWorld) : null;
  for (const vertex of sample) {
   point.copy(vertex);
   if (transform) point.applyMatrix4(transform);
   local.copy(point).sub(center).applyQuaternion(inverse);
   const radial = Math.hypot(local.y,local.z);
   if (radial<.265) continue;
   const overlap = profile.at(local.x)-radial;
   if (overlap>.0001 && (!best || overlap>best.overlap)) best={mesh,point:point.clone(),overlap};
  }
 }
 return best;
}

export default function createWheelWorkshop(ctx) {
 const {T, car, root, wheelMeta, wheelGroups, state} = ctx;
 const strut = createStrut(ctx);
 const axisX = new T.Vector3(1,0,0), axisY = new T.Vector3(0,1,0), axisZ = new T.Vector3(0,0,1);
 const vec = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
 const q = () => new T.Quaternion();
 const box = o => new T.Box3().setFromObject(o);
 const tyreBottom = w => new T.Box3().setFromObject(w.tyre||w.wheel,true).min.y;
 const sideName = side => side>0 ? 'слева' : 'справа';
 const axleName = axle => axle==='front' ? 'Переднее' : 'Заднее';
 const built = type => type===MUD || type===ROAD;
 const stashed = new Map();
 const props = new Set();
 const liners = new Map();
 let phase = 'lift', selection = null, job = null, station = null, frame = null, wrench = null, clipTool = null;
 let preferred = null, preferredSide=1, detail=false, proposal = null, other = null, test = null, rejected = null, liftHeight = 0;
 let linerChanges = {};

 function put(object, parent=root) { props.add(object); parent.add(object); return object; }
 function free(object) { if (object && props.delete(object)) ctx.dispose(object); }
 function rootPoint(world) { return root.worldToLocal(world.clone()); }
 function rootRotation(world) { return root.getWorldQuaternion(q()).invert().multiply(world); }
 function rootOfCarPoint(point) { return rootPoint(car.localToWorld(point.clone())); }
 function wheelFor({axle,index}) { return wheelGroups[axle][index]; }
 function metaFor({axle,index}) { return wheelMeta[axle][index]; }
 function selectionFor(axle,side) {
  const index = wheelMeta[axle].findIndex(m=>Math.sign(m.pos.x)===side);
  return index>=0 ? {axle,side,index} : null;
 }
 function currentType({axle}) { return state.wheels[axle] || STOCK; }
 function currentRim({axle}) { return state.service[RIM_KEY[axle]] || (currentType({axle})===MUD ? 'mt' : 'road'); }
 // Atlas components have an already mirrored parent on the negative-X side.
 function outwardAlongLocalX(w) { return built(w.type) ? 1 : w.s.side; }
 function hide(object) { if (!stashed.has(object)) stashed.set(object,object.visible); object.visible=false; }
 function reveal() { for (const [object,visible] of stashed) object.visible=visible; stashed.clear(); }
 function home(s) { return rootPoint(wheelFor(s).getWorldPosition(vec())); }
 function location(s,type,patch={}) {
  const pos = metaFor(s).pos.clone();
  pos.y = ctx.axleY(s.axle,type,patch);
  return pos;
 }
 function trimState(side) { return Object.hasOwn(linerChanges,LINER_KEY[side]) ? linerChanges[LINER_KEY[side]] : state.service[LINER_KEY[side]]; }
 function currentPose(object) { return {position:object.position.clone(),quaternion:object.quaternion.clone()}; }
 function restorePose(object,pose) { object.position.copy(pose.position); object.quaternion.copy(pose.quaternion); }
 function toWorld(object,world) { object.position.copy(rootPoint(world)); }
 function material(color,metalness=.1) { return new T.MeshStandardMaterial({color,roughness:.43,metalness}); }
 function mesh(group,geometry,mat,x=0,y=0,z=0) {
  const item=new T.Mesh(geometry,mat); item.position.set(x,y,z); item.castShadow=true; item.receiveShadow=true; group.add(item); return item;
 }
 function beam(group,size,mat,x,y,z) { return mesh(group,new T.BoxGeometry(...size),mat,x,y,z); }
 function pin(group,radius,length,mat,x,y,z,sides=16) {
  const item=mesh(group,new T.CylinderGeometry(radius,radius,length,sides),mat,x,y,z);
  item.rotation.z=-Math.PI/2;
  return item;
 }

 function fitLiner(part) {
  // Fit the supplied liner to the adapted arch. Move the thin shell and clip
  // seats together around the axle; the tread and its mounting stay fixed.
  part.updateWorldMatrix(true,true);
  frame.updateWorldMatrix(true,false);
  const inverse=frame.matrixWorld.clone().invert();
  part.traverse(mesh=>{
   if (!mesh.isMesh) return;
   const transform=inverse.clone().multiply(mesh.matrixWorld), back=transform.clone().invert();
   const geometry=mesh.geometry.clone(), position=geometry.getAttribute('position');
   const v=vec();
   for(let i=0;i<position.count;i++) {
    v.fromBufferAttribute(position,i).applyMatrix4(transform);
    const r=Math.hypot(v.y,v.z);
    if(r>.20) {
     // Shape the liner, flap and fasteners in the same cross-section.
     // Tuck the flange into the fixed return, especially at the nose.
     const theta=Math.atan2(v.y,v.z);
     const edge=fenderEdge(theta<-.5 ? theta+2*Math.PI : theta);
     const x=Math.abs(v.x);
     v.x-=Math.sign(v.x)*Math.max(0,.929-edge.x)*T.MathUtils.smoothstep(x,.73,.878);
     const flange=T.MathUtils.smoothstep(x,.896,.905);
     const factor=1+(LINER_OFFSET-.022*flange)*Math.min(1,(r-.20)/.13)/r;
     v.y*=factor; v.z*=factor;
    }
    v.applyMatrix4(back);position.setXYZ(i,v.x,v.y,v.z);
   }
   geometry.computeVertexNormals(); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
   mesh.geometry=geometry;
  });
 }
 function initializeLiners() {
  if (frame) return;
  frame = ctx.model('F00');
  car.add(frame);
  const m = wheelMeta.front[0].pos;
  frame.position.set(0,m.y,m.z);
  for (const side of [1,-1]) {
   const first=side>0 ? 1 : 5;
   const part=i=>frame.getObjectByName(`F0${first+i}`);
   const liner=part(0), flap=part(1);
   fitLiner(liner);
   fitLiner(flap);

   const clips=[part(2),part(3)].map((group,groupIndex)=>{
    fitLiner(group);
    const pivot=group.position.clone();
    const split=[];
    const meshes=[];
    group.traverse(mesh=>{if(mesh.isMesh) meshes.push(mesh);});
    for (const mesh of meshes) {
     const splitParts=splitMesh(T,mesh,p=>{
      const a=Math.atan2(p.y+pivot.y,Math.abs(p.z+pivot.z));
      // F00 places the three rivets at .14, .59 and 1.16 radians.
      // Keep every triangle of a head and its pin in the same part.
      return a<.365 ? 0 : a<.875 ? 1 : 2;
     },`Клипса ${groupIndex+1}`,true);
     for (const [i,child] of splitParts) {
      if (!split[i]) { split[i]=new T.Group(); group.add(split[i]); }
      split[i].attach(child);
     }
    }
    return split.filter(Boolean);
   });
   const parts=[liner,flap,...clips.flat()];
   liners.set(side,{liner,flap,clips,parts,poses:parts.map(currentPose)});
  }
 }
 function restoreLiner(side) {
  const {parts,poses} = liners.get(side), visible = trimState(side)!=='removed';
  parts.forEach((part,i)=>{restorePose(part,poses[i]);part.visible=visible;});
 }
 function sync() {
  initializeLiners();
  for (const part of [...(ctx.base.stockLiners || []), ...(ctx.base.mudFlaps || [])]) if (part) part.visible=false;
  for (const side of [1,-1]) restoreLiner(side);
  strut.sync();
 }

 function makeStand(s) {
  const stand=new T.Group();
  stand.name='Подставка для снятого колеса';
  const steel=material(0x293740,.7), bars=material(0xe5ab36,.3), dark=material(0x252a32);
  beam(stand,[.43,.04,.57],steel,0,.020,0);
  for (const z of [-ROLLER.spacing,ROLLER.spacing]) {
   pin(stand,ROLLER.radius,.33,dark,0,ROLLER.height,z,48).name='Tyre roller';
   pin(stand,.012,.39,steel,0,ROLLER.height,z);
   for (const x of [-.19,.19]) beam(stand,[.038,.10,.09],bars,x,.09,z);
  }
  for (const x of [-.19,.19]) beam(stand,[.045,.04,.33],bars,x,.06,0);
  // The whole tool tray sits outside the bearings. The socket and grip
  // have different radii, so the handle rests on a shallow rubber pad.
  beam(stand,[.27,.028,.56],steel,s.side*.345,TRAY_TOP-.014,0).name='Hardware tray';
  beam(stand,[.016,.018,.56],bars,s.side*.472,TRAY_TOP+.009,0);
  beam(stand,[.066,.0095,.078],dark,s.side*.304,TRAY_TOP+.00475,-.186);
  for (const z of [-.14,.14]) beam(stand,[.244,.034,.045],steel,s.side*.324,.063,z);
  const center=home(s);
  stand.position.set(s.side*(Math.abs(center.x)+.82),0,center.z+(s.axle==='front' ? -.88 : .88));
  return put(stand);
 }
 function makeWrench(s,stand) {
  const tool=new T.Group(); tool.name='Трещотка с головкой';
  const steel=material(0xa0adb8,.83), grip=material(0xf39c27,.13);
  pin(tool,.025,.062,steel,.037,0,0,12);
  pin(tool,.032,.033,steel,.082,0,0,16);
  beam(tool,[.025,.18,.029],steel,.082,-.087,0);
  beam(tool,[.039,.137,.045],grip,.082,-.182,0);
  tool.scale.x=s.side;
  tool.position.copy(stand.position).add(vec(s.side*.222,TRAY_TOP+.032,-.005));
  tool.quaternion.setFromAxisAngle(axisX,Math.PI*.5);
  return put(tool);
 }
 function serviceCopy(s, type, rim, source=wheelFor(s)) {
  if (type===STOCK || !built(type)) return stockWheel(T,source,s.side);
  const wheel = makeWheel(ctx,type,rim,s.side);
  return {wheel,...wheelParts(wheel)};
 }
 function setupJob(s) {
  const source=wheelFor(s), type=currentType(s), rim=currentRim(s);
  const copy=serviceCopy(s,type,rim);
  put(copy.wheel);
  copy.wheel.position.copy(home(s));
  copy.wheel.quaternion.copy(rootRotation(source.getWorldQuaternion(q())));
  const installedPose=currentPose(copy.wheel);
  hide(source);
  return {...copy,s,type,rim,installedPose,stand:makeStand(s),removed:new Set(),hardware:new Map()};
 }
 function focusWheel(s,setup=null) {
  const target=wheelFor(s).getWorldPosition(vec());
  if(setup) target.lerp(setup.stand.getWorldPosition(vec()),.40);
  // Include both ends of a tyre transfer without placing the machine in
  // front of the rack or the spring compressor.
  if(setup===job && station && phase==='arch' && !proposal)return focusTransfer(s);
  const narrow=ctx.camera?.aspect<.85;
  // The cradle rolls closer to the camera than the stand as it withdraws.
  if(setup && !narrow) target.y-=.20;
  return ctx.focus(target,[s.side,.31,s.axle==='front' ? .28 : -.22],setup ? (narrow ? 2.65 : 2.50) : 1.65,{side:s.side});
 }
 function focusTransfer(s) {
  const centre=job.stand.getWorldPosition(vec()).lerp(station.mountPosition(),.5);
  centre.y+=.36;
  const front=s.axle==='front';
  return ctx.focus(centre,[s.side,.43,front ? .20 : -.20],ctx.camera?.aspect<1.38 ? (front ? 4.12 : 3.40) : 2.86);
 }
 function focusArch(s) {
  const centre=wheelFor(s).getWorldPosition(vec()).add(vec(0,.15,0));
  return ctx.focus(centre,[s.side,.06,.12],1.38);
 }
 function focusRack(s) {
  const centre=wheelFor(s).getWorldPosition(vec()).lerp(partsRack(s).getWorldPosition(vec()),.38);
  return ctx.focus(centre,[s.side,.27,-.18],ctx.camera?.aspect<1.10 ? 2.92 : 2.24);
 }
 function focusPick(side=preferredSide) {
  const front=selectionFor('front',side), rear=selectionFor('rear',side);
  const center=wheelFor(front).getWorldPosition(vec()).lerp(wheelFor(rear).getWorldPosition(vec()),.48);
  // Orbit about the body centreline, so either side remains in frame
  // after a half turn, even on a tablet close to square.
  center.x=car.getWorldPosition(vec()).x;
  center.y+=.36;
  return ctx.focus(center,[side,.20,.12],4.58,{free:true});
 }
 async function lift() {
  await ctx.raise();
  liftHeight=ctx.lift();
  if (liftHeight<=0) return;
  phase='pick';
  if (preferred) await select(preferred);
  else await focusPick();
 }
 async function select(s) {
  selection=s;
  preferredSide=s.side;
  detail=false;
  job=setupJob(s);
  free(wrench);
  wrench=makeWrench(s,job.stand);
  phase='fasteners';
  await focusWheel(s,job);
 }

 async function move(object,points,finalQuaternion,ms=560) {
  const path=roundedTransfer(points,.12), old=object.quaternion.clone();
  await ctx.anim(ms,p=>{
   object.position.copy(path.at(p));
   if (finalQuaternion) object.quaternion.copy(old).slerp(finalQuaternion,p);
  });
 }
 function storeCopy(part) {
  const group=put(new T.Group());
  toWorld(group,meshPoint(T,part));
  const copy=part.clone(true);
  copy.traverse(mesh=>{
   if(!mesh.isMesh) return;
   mesh.geometry=mesh.geometry.clone();
   mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>m.clone()):mesh.material.clone();
  });
  root.add(copy);
  toWorld(copy,part.getWorldPosition(vec()));
  copy.quaternion.copy(rootRotation(part.getWorldQuaternion(q())));
  copy.scale.copy(part.getWorldScale(vec()));
  copy.visible=true;
  group.attach(copy);
  return group;
 }
 function hardwareSpot(w,key,item) {
  const cap=key==='cap';
  const thickness=box(item).getSize(vec()).x;
  return w.stand.position.clone().add(vec(w.s.side*(cap ? .342 : .26+(key%3)*.082),TRAY_TOP+thickness/2,cap ? .21 : .064+Math.floor(key/3)*.06));
 }
 async function holdNut(w,part,tighten=false) {
  const boxCenter=meshPoint(T,part), point=rootPoint(boxCenter);
  const rest=currentPose(wrench), side=w.s.side;
  const original=currentPose(part);
  const axis=axisX.clone().applyQuaternion(w.wheel.quaternion).multiplyScalar(side);
  const outward=point.clone().addScaledVector(axis,.115);
  const key=w.nuts.indexOf(part);
  const hardware=w.hardware.get(key);
  if(tighten && hardware){free(hardware);w.hardware.delete(key);}
  await move(wrench,[rest.position,outward,point],w.wheel.quaternion,245);
  const direction=vec(outwardAlongLocalX(w)*.063,0,0);
  if (tighten) { part.visible=true; part.position.add(direction); }
  await ctx.anim(185,p=>{
   wrench.quaternion.copy(w.wheel.quaternion).multiply(q().setFromAxisAngle(axisX,(tighten ? -side : side)*p*.72));
   wrench.position.copy(point).addScaledVector(axis,.063*(tighten ? 1-p : p));
   part.position.copy(original.position).addScaledVector(direction,tighten ? 1-p : p);
  });
  const stored=!tighten ? storeCopy(part) : null;
  part.visible=tighten;
  restorePose(part,original);
  ctx.sound('click');
  const parking=move(wrench,[wrench.position.clone(),outward,rest.position],rest.quaternion,240);
  if(stored) {
   w.hardware.set(key,stored);
   const tray=hardwareSpot(w,key,stored);
   await Promise.all([parking,move(stored,[stored.position.clone(),tray.clone().add(vec(0,.15,0)),tray],q().setFromAxisAngle(axisZ,Math.PI*.5),240)]);
  } else await parking;
 }
 async function releaseCap(w) {
  if (!w.cap?.visible || !w.cap.children.length && box(w.cap).isEmpty()) return;
  const start=w.cap.position.clone();
  await ctx.anim(240,p=>{w.cap.position.copy(start).addScaledVector(axisX,outwardAlongLocalX(w)*.13*p);});
  const item=storeCopy(w.cap), tray=hardwareSpot(w,'cap',item);
  w.hardware.set('cap',item);
  w.cap.visible=false;
  w.cap.position.copy(start);
  await move(item,[item.position.clone(),tray.clone().add(vec(0,.18,0)),tray],q().setFromAxisAngle(axisZ,Math.PI*.5),245);
  ctx.sound('click');
 }
 async function undo(w,part=null) {
  await releaseCap(w);
  for (const i of TIGHTEN) {
   const nut=w.nuts[i];
   if (nut && (!part || nut===part) && !w.removed.has(nut)) {
    await holdNut(w,nut);
    w.removed.add(nut);
   }
  }
  if (w===job && w.removed.size===w.nuts.length) phase='withdraw';
 }
 async function fasten(w) {
  for (const i of TIGHTEN) if (w.nuts[i]) await holdNut(w,w.nuts[i],true);
  if (w.cap) {
   free(w.hardware.get('cap')); w.hardware.delete('cap');
   const rest=w.cap.position.clone(); w.cap.visible=true;
   await ctx.anim(210,p=>{w.cap.position.copy(rest).addScaledVector(axisX,outwardAlongLocalX(w)*.13*(1-p));});
  }
 }
 async function withdraw(w) {
  const s=w.s, park=w.stand.position;
  // Release the dolly in the clear aisle. Lift over the near roller, then
  // lower vertically between the two rollers instead of rolling through one.
  const hub=w.installedPose.position;
  const parkingZ=hub.z+Math.sign(park.z-hub.z)*.24;
  await transferTyre({wheel:w.wheel,hub,side:s.side,parkingZ,outer:Math.abs(park.x)-.50,anim:ctx.anim});
  const start=w.wheel.position.clone(), end=vec(park.x,seatHeight(start.y),park.z);
  const above=start.y+.205;
  await move(w.wheel,[start,start.clone().setY(above),end.clone().setY(above),end],null,520);
  if(w===job) {
   phase='arch';
   ensureStation(s);
   await focusWheel(s,w);
  }
  ctx.sound('done');
 }

 function partsRack(s) {
  const item=liners.get(s.side);
  if(item.rack) return item.rack;
  const rack=new T.Group();
  rack.name='Стеллаж подкрылка и клипс';
  const steel=material(0x435564,.7), bars=material(0xe4ac39,.28), mat=material(0x343b40);
  for(const z of [-.47,.47]) {
   beam(rack,[.62,.075,.075],steel,0,.0375,z);
   for(const x of [-.27,.27]) beam(rack,[.052,.134,.053],steel,x,.091,z);
  }
  for(const x of [-.26,.26]) beam(rack,[.045,.049,1.00],steel,x,.094,0);
  beam(rack,[.56,.038,.99],mat,0,.141,0);
  beam(rack,[.62,.027,.039],bars,0,.160,-.493);
  beam(rack,[.62,.027,.039],bars,0,.160,.493);
  // The cradle supports both cut ends, which have different lengths.
  for(const z of [-.30,.30]) {
   beam(rack,[.028,.19,.046],steel,-s.side*.25,.255,z);
   beam(rack,[.16,.037,.048],bars,-s.side*.16,.335,z);
  }
  beam(rack,[.26,.021,.22],steel,s.side*.154,.1705,.332);
  for(const z of [.222,.442]) beam(rack,[.26,.03,.019],bars,s.side*.154,.184,z);
  for(const x of [.024,.284]) beam(rack,[.02,.03,.22],bars,s.side*x,.184,.332);
  const h=home(s);
  rack.position.set(h.x+s.side*.93,0,h.z+.93);
  item.rack=put(rack);
  return rack;
 }
 function hatchTool(s,stand=job.stand) {
  if (!clipTool) clipTool=put(ctx.model('J00'));
  clipTool.visible=true;
  clipTool.position.copy(stand.position).add(vec(s.side*.398,TRAY_TOP+.005,-.04));
  clipTool.quaternion.identity();
  return clipTool;
 }
 async function pullClips(s,parts,stand) {
  await focusRack(s);
  const tool=hatchTool(s,stand), rest=currentPose(tool);
  const above=rest.position.clone().setY(1.05);
  let first=true;
  for (const clip of parts) {
   if (!clip.visible) continue;
   const point=rootPoint(meshPoint(T,clip));
   const radial=point.clone().sub(home(s)).setX(0).normalize();
   point.addScaledVector(radial,-.009);
   const inward=point.clone().addScaledVector(radial,-.078);
   const outward=inward.clone().add(vec(s.side*.20,0,0));
   const original=currentPose(clip);
   const aligned=q().setFromAxisAngle(axisX,Math.atan2(-radial.z,-radial.y)).multiply(q().setFromAxisAngle(axisY,-s.side*Math.PI*.5));
   await move(tool,[tool.position.clone(),...(first?[above]:[]),outward,inward,point],aligned,first?400:255);
   first=false;
   await ctx.anim(180,p=>{
    tool.quaternion.copy(aligned).multiply(q().setFromAxisAngle(axisX,p*.5));
    tool.position.copy(point).addScaledVector(radial,-.035*p);
    clip.position.copy(original.position).addScaledVector(radial,-.035*p);
   });
   const shelf=partsRack(s), stored=storeCopy(clip);
   const item=liners.get(s.side);
   (item.shelf ??= []).push(stored);
   const index=item.clips.flat().indexOf(clip);
   const tray=shelf.position.clone().add(vec(s.side*(.08+(index%3)*.07),.193,.271+Math.floor(index/3)*.096));
   clip.visible=false;
   restorePose(clip,original);
   await Promise.all([
    move(tool,[tool.position.clone(),inward,outward],aligned,180),
    move(stored,[stored.position.clone(),outward,tray.clone().add(vec(0,.14,0)),tray],q().setFromUnitVectors(radial,axisY),260)
   ]);
   ctx.sound('click');
  }
  await move(tool,[tool.position.clone(),above,rest.position],rest.quaternion,380);
  if(s===selection) await focusArch(s);
 }
 async function shelfPart(s,part,returning=false) {
  const copy=put(part.clone(true));
  copy.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();});
  const location=rootPoint(part.getWorldPosition(vec())), rotation=rootRotation(part.getWorldQuaternion(q()));
  const outward=location.clone().add(vec(s.side*.60,0,0));
  const rack=partsRack(s);
  const isLiner=part===liners.get(s.side).liner;
  const parkedRotation=rotation.clone();
  if(isLiner)parkedRotation.multiply(q().setFromAxisAngle(axisX,-.05));
  const parking=rack.position.clone().add(vec(s.side*(isLiner ? -.076 : .16),.25,isLiner ? 0 : -.27));
  copy.position.copy(parking);
  copy.quaternion.copy(parkedRotation);
  parking.y+=.16-new T.Box3().setFromObject(copy,true).min.y;
  if (!returning) { copy.position.copy(location); copy.quaternion.copy(rotation); part.visible=false; }
  else { copy.position.copy(parking); copy.quaternion.copy(parkedRotation); }
  copy.visible=true;
  const overRack=parking.clone().setY(outward.y);
  await move(copy,returning ? [parking,overRack,outward,location] : [location,outward,overRack,parking],returning ? rotation : parkedRotation,620);
  if (returning) { part.visible=true; free(copy); }
  return copy;
 }
 async function moulding(s,returning=false,stand=null) {
  await focusRack(s);
  const item=liners.get(s.side);
  const key=LINER_KEY[s.side];
  if (returning) {
   for (const object of item.shelf || []) free(object);
   item.shelf=[];
   await shelfPart(s,item.liner,true);
   await shelfPart(s,item.flap,true);
   linerChanges[key]=null;
   restoreLiner(s.side);
   free(item.rack); item.rack=null;
  } else {
   if (stand) {
    await pullClips(s,item.clips.flat(),stand);
    (item.shelf ??= []).push(await shelfPart(s,item.flap));
   }
   (item.shelf ??= []).push(await shelfPart(s,item.liner));
   linerChanges[key]='removed';
   if(proposal?.marker) proposal.marker.visible=false;
  }
  if(s===selection && !detail) await focusWheel(s,job);
  else if(s===selection && returning) await focusArch(s);
  else if(s===selection && detail && !proposal) { ensureStation(s); await focusTransfer(s); }
  ctx.sound('done');
 }
 async function removeFlap(s) {
  await focusRack(s);
  const item=liners.get(s.side);
  (item.shelf ??= []).push(await shelfPart(s,item.flap));
  await focusArch(s);
 }

 function ensureStation(s) {
  if(station) return station;
  station=createTyreStation(ctx);
  const center=home(s);
  station.model.position.set(s.side*(Math.abs(center.x)+2.18),0,center.z+(s.axle==='front' ? 2.32 : -1.14));
  station.model.rotation.y=s.side<0 ? Math.PI : 0;
  station.model.updateMatrixWorld(true);
  return station;
 }
 // Keep the wheel upright until it clears the cradle. Enter the machine
 // from its open side, clear of the vertical column and the swing arm.
 async function carryWheel(wheel,park,s,returning) {
  const end=rootPoint(station.mountPosition());
  const side=rootPoint(station.model.localToWorld(vec(-.83,1.15,.20)));
  const overStand=park.clone().setY(1.15);
  const overTable=end.clone().add(vec(0,.15,0));
  const path=roundedTransfer([park,overStand,side,overTable,end],.09);
  const flat=rootRotation(station.mountQuaternion(s.side));
  const upright=returning?job.installedPose.quaternion:wheel.quaternion.clone();
  await ctx.anim(1040,p=>{
   const t=returning?1-p:p;
   wheel.position.copy(path.at(t));
   wheel.quaternion.slerpQuaternions(upright,flat,T.MathUtils.smoothstep(t,path.stops[1],path.stops[2]));
  });
 }
 function replaceParked(w,type,rim) {
  const next=serviceCopy(w.s,type,rim,metaFor(w.s).original);
  put(next.wheel);restorePose(next.wheel,currentPose(w.wheel));
  free(w.wheel);
  Object.assign(w,next,{type,rim});
  w.wheel.position.y=seatHeight(wheelProfileFor(w).radius);
 }
 async function moveToStation() {
  detail=false;
  const s=selection;
  if (!built(job.type)) replaceParked(job,ROAD,'road');
  if (job.cap) job.cap.visible=false;
  for (const nut of job.nuts) nut.visible=false;
  ensureStation(s);
  if (clipTool) clipTool.visible=false;
  wrench.visible=false;
  phase='station';
  const target=station.model.localToWorld(vec(.025,.88,.03));
  const camera=s.side>0 ? [.36,.58,.82] : [-.36,.58,-.82];
  await focusTransfer(s);
  await carryWheel(job.wheel,job.wheel.position.clone(),s,false);
  await ctx.focus(target,camera,1.97);
  station.mount(job.wheel,{type:job.type,rim:job.rim,side:s.side,onRelease:async ({type,rim,wheel})=>{
   props.add(wheel);
   Object.assign(job,{wheel,...wheelParts(wheel),type,rim});
   const at=job.stand.position.clone(), end=vec(at.x,seatHeight(wheelProfileFor(job).radius),at.z);
   await focusTransfer(s);
   await carryWheel(wheel,end,s,true);
   station.dispose(); station=null;
   await focusWheel(s,job);
   await requestFit(type,rim);
  }});
  props.delete(job.wheel);
 }
 function wheelProfileFor(w) {
  return wheelProfile(T,w.wheel,w.tyre||w.wheel);
 }
 function bodyMeshes(s) {
  const body=[];
  car.traverseVisible(o=>{
   if (o.isMesh && /^Pajero_(Body_|Wheelhouse_|RunningBoard_)|^Service_(Underbody|Front_Frame)/.test(o.name)) body.push(o);
  });
  if (s.axle==='front') for (const object of liners.get(s.side).parts) if(object.visible) body.push(object);
  return body;
 }
 function plannedService() { return {...linerChanges,...strut.pending()}; }
 function linerContact(s,w) {
  const center=location(s,w.type,plannedService()), profile=wheelProfileFor(w);
  const entries=obstacles(T,car,center,liners.get(s.side).parts);
  const offset=center.y-location(s,currentType(s)).y;
  let hit=null;
  for (const steer of [0,.087,-.087,TEST_STEER,-TEST_STEER]) {
   const c=strut.pose(s,{bump:offset+(TEST_TRAVEL[w.type] ?? .023),steer});
   hit=firstContact(T,entries,profile,c,fitRotation(s,steer));
   if(hit) break;
  }
  strut.pose(s,{});
  return hit;
 }
 function markContact(contact) {
  if (!contact) return;
  if (contact.point && !test?.marker && !proposal?.marker) {
   const marker=put(new T.Mesh(new T.SphereGeometry(.021,14,10),new T.MeshBasicMaterial({color:0xffa226})),car);
   marker.name='Место касания';
   if(test) test.marker=marker;
   else if(proposal) proposal.marker=marker;
  }
  const marker=test?.marker || proposal?.marker;
  if (marker && contact.point) { marker.position.copy(contact.point); marker.visible=true; }
  ctx.hit(contact.mesh);
 }
 async function requestFit(type,rim) {
  const s=selection;
  if (job.type!==type || job.rim!==rim) replaceParked(job,type,rim);
  if (job.cap) job.cap.visible=false;
  for (const nut of job.nuts) nut.visible=false;
  proposal={type,rim};
  if (clipTool) clipTool.visible=false;
  wrench.visible=true;
  phase='arch';
  if (s.axle==='front' && type===MUD && trimState(s.side)!=='removed') {
   const item=liners.get(s.side).liner;
   await focusArch(s);
   markContact(linerContact(s,job) || {mesh:item});
  }
  ctx.draw();
 }
 function needsLiners() { return selection.axle==='front' && proposal?.type===MUD; }
 function canMount() { return proposal && (!needsLiners() || [1,-1].every(s=>trimState(s)==='removed')); }
 async function mount(w) {
  const s=w.s, center=location(s,w.type,plannedService());
  const destination=rootOfCarPoint(center);
  const take=w.wheel.position.clone();
  const edge=destination.clone().add(vec(s.side*.72,0,0));
  const rise=take.clone().add(vec(0,.19,0));
  const approach=edge.clone(); approach.y=Math.max(edge.y,rise.y);
  await move(w.wheel,[take,rise,approach,edge,destination],w.installedPose.quaternion,890);
  ctx.sound('click');
 }
 async function fitSelected() {
  if (!canMount()) return;
  free(proposal.marker); proposal.marker=null;
  if(station){station.dispose();station=null;await focusWheel(selection,job);}
  await mount(job);
  phase='tighten';
 }
 async function finishSelected() {
  await fasten(job);
  phase='pair';
 }
 async function prepareOther(action) {
  const s=selectionFor(selection.axle,-selection.side);
  const w=setupJob(s);
  free(wrench); wrench=makeWrench(s,w.stand);
  await focusWheel(s,w);
  await undo(w);
  await withdraw(w);
  if (action==='remove-liner') await moulding(s,false,w.stand);
  if (action==='restore-liner') await moulding(s,true);
  if (action==='fit') replaceParked(w,proposal.type,proposal.rim);
  if(w.cap) w.cap.visible=false;
  for(const nut of w.nuts) nut.visible=false;
  if(action!=='fit') await focusWheel(s,w);
  await mount(w);
  await fasten(w);
  free(w.stand);
  if (action==='fit') other=w;
  else {
   free(w.wheel);
   const original=wheelFor(s);
   original.visible=stashed.get(original) ?? true;
   stashed.delete(original);
   free(wrench); wrench=makeWrench(selection,job.stand);
   if (clipTool) clipTool.visible=false;
   await focusWheel(selection,job);
  }
 }

 function makeStandTest(s) {
  const model=put(ctx.model('D00'));
  const part=n=>model.getObjectByName(`D0${n}`);
  const plate=part(2), platePose=currentPose(plate);
  const links=[3,4,5,6].map(n=>({link:part(n),upper:n>=5,pose:currentPose(part(n))}));
  const cylinder=part(7), piston=part(8);
  const cylinderPose=currentPose(cylinder), pistonPose=currentPose(piston);
  const lever=new T.Group();
  model.add(lever); lever.name='Рычаг хода подвески';
  lever.position.set(s.side*.275,.083,-.18);
  const steel=material(0x465b68,.68), grip=material(0xffbf3a);
  beam(lever,[.024,.33,.024],steel,0,.15,0);
  mesh(lever,new T.SphereGeometry(.034,16,10),grip,0,.33,0);
  const steering=new T.Group();
  model.add(steering); steering.name='Руль проверки';
  steering.position.set(s.side*.46,.34,.23);
  steering.rotation.x=-Math.PI*.20;
  const handle=mesh(steering,new T.TorusGeometry(.088,.012,10,36),steel);
  beam(steering,[.16,.021,.023],grip,0,0,0);
  beam(steering,[.022,.075,.025],steel,0,-.04,0);
  const foot=beam(model,[.068,.31,.066],steel,s.side*.46,.155,.23);
  foot.visible=steering.visible=s.axle==='front';
  function pose(rise,steer) {
   plate.position.copy(platePose.position).addScaledVector(axisY,rise);
   const angle=Math.asin((.107+rise)/.408)-Math.asin(.107/.408);
   for (const {link,upper,pose} of links) {
    link.position.copy(pose.position).addScaledVector(axisY,upper ? rise : 0);
    link.quaternion.copy(pose.quaternion).multiply(q().setFromAxisAngle(axisX,upper ? -angle : angle));
   }
   const pivot=vec(0,.053,.075), end=vec(0,.151+rise,-.154);
   const rest=vec(0,.151,-.154).sub(pivot).normalize(), now=end.clone().sub(pivot).normalize();
   const incline=q().setFromUnitVectors(rest,now);
   cylinder.quaternion.copy(incline).multiply(cylinderPose.quaternion);
   piston.position.copy(pistonPose.position).addScaledVector(axisY,rise);
   piston.quaternion.copy(incline).multiply(pistonPose.quaternion);
   lever.rotation.x=-.8*rise/.091;
   handle.parent.rotation.z=steer*2.7;
  }
  return {model,plate,lever,steering,pose};
 }
 function trialData(w) {
  const center=location(w.s,w.type,plannedService());
  const entries=obstacles(T,car,center,bodyMeshes(w.s));
  if(w.s.axle==='front') {
   const suspension=car.getObjectByName(w.s.side>0 ? 'W20-L' : 'W20-R');
   if(suspension) {
    const moving=['W27','W28','W29','W30','H14'].map(name=>suspension.getObjectByName(name)).filter(Boolean);
    entries.push(...obstacles(T,car,center,moving,true));
   }
  }
  return {w,center,profile:wheelProfileFor(w),entries};
 }
 function fitRotation(s,angle=0) { return strut.quaternion(s) || q().setFromAxisAngle(axisY,angle); }
 function setTrial(data,bump,steer) {
  const {w}=data, s=w.s;
  const rest=location(s,currentType(s));
  const centre=strut.pose(s,{bump:bump+data.center.y-rest.y,steer});
  const attitude=fitRotation(s,steer);
  w.wheel.position.copy(rootOfCarPoint(centre));
  w.wheel.quaternion.copy(rootRotation(car.getWorldQuaternion(q()).multiply(attitude))).multiply(w.installedPose.quaternion);
  return {centre,attitude};
 }
 function testPose(bump,steer,check=true) {
  let contact=null;
  for (const data of test.data) {
   const {centre,attitude}=setTrial(data,bump,steer);
   if (check && !contact) {
    contact=firstContact(T,data.entries,data.profile,centre,attitude);
    if(contact) contact.side=data.w.s.side;
   }
  }
  const actual=tyreBottom(job);
  const surface=rootPoint(vec(0,actual,0)).y;
  test.rig.pose(Math.max(0,surface-test.rig.model.position.y-TABLE_TOP),steer);
  if(test.marker) test.marker.visible=!!contact;
  return contact;
 }
 async function moveLiftWithWheels(height) {
  for (const {w} of test.data) car.attach(w.wheel);
  await ctx.adjustLift(height);
  for (const {w} of test.data) root.attach(w.wheel);
 }
 async function beginTest() {
  const s=selection, rig=makeStandTest(s);
  test={rig,data:[trialData(job),trialData(other)],bump:0,steer:0,travel:false,steering:s.axle==='rear'};
  free(wrench); wrench=null;
  free(job.stand); job.stand=null;
  await parkRacks();
  const center=job.wheel.position.clone();
  const at=rootPoint(vec(0,0,0));
  const clear=vec(center.x+s.side*.74,at.y,center.z);
  rig.model.position.copy(clear);
  if(ctx.adjustLift) {
   const bottom=tyreBottom(job);
   await moveLiftWithWheels(Math.max(.12,ctx.lift()+TABLE_TOP+.014-bottom));
  } else {
   rig.model.position.y=rootPoint(vec(0,tyreBottom(job)-TABLE_TOP-.012,0)).y;
  }
  testPose(0,0,false);
  rig.pose(0,0);
  const end=rig.model.position.clone(); end.x=job.wheel.position.x;
  const target=wheelFor(s).getWorldPosition(vec()).add(vec(0,-.20,0));
  await ctx.focus(target,[s.side,.18,s.axle==='front' ? .49 : -.49],1.70,{side:s.side});
  await move(rig.model,[rig.model.position.clone(),end],null,620);
  const gap=rootPoint(vec(0,tyreBottom(job),0)).y-rig.model.position.y-TABLE_TOP;
  await ctx.anim(290,p=>rig.pose(Math.max(0,gap)*p,0));
  phase='test';
 }
 async function runTest(steering) {
  const max=TEST_TRAVEL[job.type] ?? .023;
  testPose(test.bump,test.steer,false);
  let contact=null;
  const steps=steering ? [TEST_STEER,-TEST_STEER,0] : [max];
  for (const next of steps) {
   const startBump=test.bump,startSteer=test.steer;
   const endBump=steering ? max : next, endSteer=steering ? next : 0;
   await ctx.anim(steering ? 440 : 690,p=>{
    if(contact) return;
    const bump=startBump+(endBump-startBump)*p, steer=startSteer+(endSteer-startSteer)*p;
    contact=testPose(bump,steer);
    if(contact) { testPose(test.bump,test.steer,false); markContact(contact); return; }
    test.bump=bump; test.steer=steer;
   });
   if(contact) break;
  }
  if(!contact && (steering || selection.axle==='rear')) {
   const angles=selection.axle==='front' ? [-TEST_STEER,-TEST_STEER*2/3,-TEST_STEER/3,0,TEST_STEER/3,TEST_STEER*2/3,TEST_STEER] : [0];
   const levels=Math.ceil(max/.005);
   for(let i=0;i<=levels && !contact;i++) for(const steer of angles) {
    const bump=i/levels*max;
    contact=testPose(bump,steer);
    if(contact) {
     test.bump=Math.max(0,bump-.0025); test.steer=steer;
     testPose(test.bump,test.steer,false); markContact(contact);
     break;
    }
   }
   if(!contact) testPose(test.bump,test.steer,false);
  }
  if(contact) {
   rejected=contact;
   ctx.sound('click');
   if(contact.side!==selection.side) await ctx.focus(car.localToWorld(contact.point.clone()),[contact.side,.27,.24],1.58,{side:contact.side});
  }
  else {
   test.travel ||= !steering;
   test.steering ||= steering;
   rejected=null;
   ctx.sound('done');
  }
 }
 async function parkTest() {
  const startBump=test.bump,startSteer=test.steer,rig=test.rig;
  await ctx.anim(430,p=>testPose(startBump*(1-p),startSteer*(1-p),false));
  const at=rig.model.position.clone(), away=at.clone().add(vec(selection.side*.76,0,0));
  const gap=rootPoint(vec(0,tyreBottom(job),0)).y-at.y-TABLE_TOP;
  await ctx.anim(232,p=>rig.pose(Math.max(0,gap)*(1-p),0));
  await move(rig.model,[at,away],null,490);
  if(ctx.adjustLift) await moveLiftWithWheels(liftHeight);
  free(rig.model); free(test.marker);
  for (const {w} of test.data) strut.pose(w.s,{});
  test=null;
 }
 async function rework() {
  await parkTest();
  job.stand=makeStand(selection);
  await focusWheel(selection,job);
  rejected=null;
  free(other.wheel); other=null;
  const otherSource=wheelFor(selectionFor(selection.axle,-selection.side));
  otherSource.visible=stashed.get(otherSource) ?? true;
  stashed.delete(otherSource);
  wrench=makeWrench(selection,job.stand);
  job.removed.clear();
  job.installedPose.position.copy(job.wheel.position);
  await undo(job);
  await withdraw(job);
  proposal=null;
 }
 async function accept() {
  if(rejected || !test.travel || !test.steering) return;
  await parkTest();
  const axle=selection.axle, {type,rim}=proposal;
  const service={...plannedService(),[RIM_KEY[axle]]:built(type) ? rim : null};
  // Reveal the old groups before replacement so original restores its own visibility.
  reveal();
  ctx.commit({wheels:{[axle]:type},service});
  strut.accept();
  clearStage();
  sync();
  phase='pick';
  preferred=null;
  await focusPick();
  ctx.sound('done');
 }
 function clearStage() {
  if (station) { station.dispose(); station=null; }
  for (const object of props) ctx.dispose(object);
  props.clear();
  for(const item of liners.values()){item.shelf=[];item.rack=null;}
  reveal();
  linerChanges={};
  selection=job=wrench=clipTool=proposal=other=test=rejected=null;
 }
 async function finish() {
  await ctx.lower();
  ctx.close();
 }
 async function enter(option={}) {
  sync();
  phase='lift';
  preferredSide=option.side===-1 ? -1 : 1;
  preferred=option.axle ? selectionFor(option.axle,preferredSide) : null;
  if (ctx.lift()>0) {
   liftHeight=ctx.lift(); phase='pick';
   if(preferred) await select(preferred); else await focusPick();
  } else {
   if(preferred) await focusWheel(preferred); else await focusPick();
   if(option.raise) await lift();
  }
 }
 function exit() { strut.exit(); clearStage(); phase='lift'; preferred=null; }
 function rideChanged() { strut.rideChanged(); }

 const action=(id,label,icon,target,run,options={})=>({id,label,icon,target,run,...options});
 function axleAction(axle) {
  const sides=[-1,1].map(s=>selectionFor(axle,s)).filter(Boolean);
  const targets=sides.map(wheelFor);
  const sideFor=hit=>sides[targets.indexOf(hit)] || sides[0];
  return action(`wheel-${axle}`,`${axleName(axle)} колесо`,targets[0],targets,()=>select(sides.find(s=>s.side===(Math.sign(ctx.camera?.position.x)||preferredSide))||sides[0]),{individual:hit=>select(sideFor(hit))});
 }
 function machine(s) { return ensureStation(s).model; }
 async function parkRacks() {
  // Leave the path to the damper press and the jack clear on each side.
  const parts=[];
  for(const item of liners.values()) if(item.rack && !item.rack.userData.parked){
   item.rack.userData.parked=true;
   parts.push(item.rack,...item.shelf);
  }
  if(!parts.length)return;
  const starts=parts.map(part=>part.position.z);
  await ctx.anim(620,p=>parts.forEach((part,i)=>{part.position.z=starts[i]+1.15*p;}));
 }
 function strutActions() {
  return strut.actions(selection).map(action=>{
   if(action.id!=='strut-access' && action.id!=='strut-fasten')return action;
   return {...action,run:async()=>{
    if(action.id==='strut-access') await parkRacks();
    await action.run();
    if(action.id==='strut-fasten') await focusWheel(selection,job);
   }};
  });
 }
 function archActions() {
  if(strut.busy()) return strutActions();
  const s=selection, list=[];
  if(s.axle==='front') {
   const item=liners.get(s.side), detached=trimState(s.side)==='removed';
   const clips=item.clips.map(parts=>parts.filter(object=>object.visible));
   if (!detached && !proposal && !detail) {
    list.push(action('liner-access','Снять подкрылок',item.liner,item.liner,async()=>{
     detail=true;
     await focusArch(s);
    },{mark:item.liner,side:s.side,arch:true}));
   }
   if (!detached && (needsLiners() || detail)) {
    for (const i of (s.side>0 ? [0,1] : [1,0])) if (clips[i].length) {
     const tool=hatchTool(s);
     list.push(action(`clips-${i}`,i ? 'Отщёлкнуть задние клипсы' : 'Отщёлкнуть передние клипсы',tool,clips[i],()=>pullClips(s,clips[i]),{source:tool,individual:hit=>pullClips(s,[hit]),
      mark:clips[i],side:s.side,frontHalf:i===0}));
    }
    if(!clips.flat().length) {
     const part=item.flap.visible ? item.flap : item.liner;
     list.push(action(item.flap.visible ? 'flap' : 'liner',item.flap.visible ? 'Снять брызговик' : 'Снять подкрылок',part,[part,partsRack(s)],item.flap.visible ? ()=>removeFlap(s) : ()=>moulding(s),{source:part,mark:part,side:s.side,arch:part===item.liner}));
    }
   }
   if (detached && detail && !proposal) {
    // The rack holds the removed parts. Guide the player to the changer.
    list.push(action('tyre-station','На станок за грязевыми шинами M/T',machine(s),machine(s).getObjectByName('T05'),moveToStation,{source:job.wheel}));
   }
   if (detached && !needsLiners() && !detail) list.push(action('restore-liner','Вернуть подкрылок',item.liner,item.rack || strut.hub(s),()=>moulding(s,true)));
   if (detached && needsLiners() && trimState(-s.side)!=='removed') list.push(action('both-liners','Снять подкрылок с другой стороны',item.liner,wheelFor(selectionFor(s.axle,-s.side)),()=>prepareOther('remove-liner')));
   if (!needsLiners() && proposal && trimState(-s.side)==='removed' && !detached) list.push(action('both-liners','Вернуть подкрылок с другой стороны',item.liner,wheelFor(selectionFor(s.axle,-s.side)),()=>prepareOther('restore-liner')));
  }
  if (detail && !proposal) {
   list.push(action('leave-arch','Вернуться к колесу',job.wheel,job.wheel,async()=>{detail=false;await focusWheel(s,job);},{mark:false}));
   return list;
  }
  if (canMount()) list.push(action('mount-wheel','Поставить колесо на ступицу',job.wheel,strut.hub(s),fitSelected,{source:job.wheel}));
  else if (!proposal) list.push(action('tyre-station','Перенести колесо на станок',machine(s),machine(s).getObjectByName('T05'),moveToStation,{source:job.wheel}));
  if(!proposal || needsLiners()) {
   const stock=metaFor(s).original;
   list.push(action('return-stock',currentType(s)===STOCK ? 'Вернуть штатное колесо' : 'Поставить штатное колесо',stock,strut.hub(s),()=>requestFit(STOCK,null),{mark:proposal?false:strut.hub(s)}));
  }
  if (!proposal && list.length<4) list.push(...strutActions().slice(0,4-list.length));
  if (proposal && !canMount() && list.length<4) list.push(action('tyre-station','Сменить шину на станке',machine(s),machine(s).getObjectByName('T05'),moveToStation,{source:job.wheel,mark:false}));
  return list.slice(0,4);
 }
 function actions() {
  if(phase==='lift') return [action('raise','Поднять машину','⬆️',car,lift),...(ctx.legacyWheels ? [action('legacy-wheels','Другие колёса','🛞',null,ctx.legacyWheels,{mark:false})] : [])];
  if(phase==='pick') return [...AXLES.map(axleAction),action('lower','Опустить машину','⬇️',null,finish,{mark:false})];
  if(phase==='fasteners') {
   const nuts=TIGHTEN.map(i=>job.nuts[i]).filter(nut=>nut?.visible);
   return [action('wheel-nuts','Отвернуть гайки',wrench,nuts.length ? nuts : job.wheel,()=>undo(job),{source:wrench,individual:hit=>undo(job,hit)})];
  }
  if(phase==='withdraw') return [action('withdraw-wheel','Снять колесо на подставку',job.wheel,job.stand,()=>withdraw(job),{source:job.wheel,mark:job.wheel})];
  if(phase==='arch') return archActions();
  if(phase==='station') return station?.actions() || [];
  if(phase==='tighten') return [action('tighten-wheel','Затянуть гайки крест-накрест',wrench,job.nuts.length ? job.nuts : job.wheel,finishSelected,{source:wrench,mark:job.wheel})];
  if(phase==='pair') return [action('fit-pair',`Поставить второе колесо ${sideName(-selection.side)}`,job.wheel,wheelFor(selectionFor(selection.axle,-selection.side)),async()=>{await prepareOther('fit');await beginTest();})];
  if(phase==='test') {
   const {rig}=test;
   if(rejected) return [action('rework','Убрать колесо и подобрать комплект',job.wheel,rig.plate,rework)];
   const dragTest=(steering)=>({
    drag:(f,dx)=>{
     const max=TEST_TRAVEL[job.type] ?? .023;
     const hit=testPose(steering ? max : max*f,steering ? TEST_STEER*f*Math.sign(dx || 1) : 0);
     if(hit) { testPose(test.bump,test.steer,false); markContact(hit); }
     ctx.draw();
    },
    cancelDrag:()=>testPose(test.bump,test.steer,false),
   });
   const list=[action('test-travel','Проверить ход подвески',rig.lever,rig.lever,()=>runTest(false),{...dragTest(false),selected:test.travel,mark:!test.travel?rig.lever:false})];
   if(selection.axle==='front' && test.travel) list.push(action('test-steer','Повернуть руль',rig.steering,rig.steering,()=>runTest(true),{...dragTest(true),selected:test.steering,mark:!test.steering?rig.steering:false}));
   if(test.travel && test.steering) list.push(action('accept-axle','Убрать стенд и оставить колёса',rig.model,rig.plate,accept));
   return list;
  }
  return [];
 }
 function title() {
  if (phase==='station') return 'Шиномонтаж';
  if (phase==='test') return 'Проверка хода';
  if (strut.busy()) return 'Подвеска';
  if(phase==='arch' && (detail || needsLiners())) {
   const item=liners.get(selection.side);
   const count=item.clips.flat().filter(o=>o.visible).length;
   if(count) return 'Сними клипсы · '+count;
   if(item.flap.visible) return 'Сними брызговик';
   if(item.liner.visible) return 'Сними подкрылок';
   if(detail) return 'Есть место для шин M/T';
   if(!canMount()) return 'Сними второй подкрылок';
   return 'Ставь колесо M/T';
  }
  return 'Колёса';
 }
 return {sync,enter,actions,exit,rideChanged,title};
}
