import {conflicts} from '../field-gear.js';

const extras = ['steelbumper', 'winch', 'recovery'];
const drumRadius = .0657625;
const controlSway = Math.PI / 10;
// The atlas length datum fits the brackets. Move the fitted assembly 95 mm
// forward to clear the adapted Pajero's untrimmed painted wings and wheelhouses.
const shellZ = 2.343;
const stockDockZ = 2.248;
const stockPadOffset = .099;
const shellY = .460;
const cartDeck = .260;
const cartShellY = .323;
const wheelRadius = .048;

export default function makeBumper(ctx) {
 const {T, car, root, base, state} = ctx;
 const vec = (x, y, z) => new T.Vector3(x, y, z);
 const steelOrigin = vec(0, shellY, shellZ);
 const stockWinch = vec(0, .373, 2.525);
 const stockRecovery = vec(0, .208, 2.238);
 const stockHome = base.bumper.position.clone();
 const shellCartStart = vec(0, 0, shellZ + .63);
 // Leave the full width of both bumper shells clear as the carts pass.
 const stockParkingSpot = vec(-2.10, 0, stockDockZ + .77);
 async function frameCart(side) {
  await ctx.focus(car.localToWorld(vec(side*1.03,.46,stockDockZ+.58)),[.12,.42,1],4.52);
 }
 const frontView = vec(-.12, .50, shellZ + .21);
 const cast = new T.Raycaster();
 const material = (color, metalness = .4) => new T.MeshStandardMaterial({color, metalness, roughness: .46});
 let kit, parts, pieces;
 let workshop, cart, spareCart, clips, plugs, rigWork, blocked = [];
 let stockSupport, stockLugBraces;
 let queue = [], screen = 'overview', selected;
 let payout = 0, lightOn = false;
 let stockPadY;

 function group(parent, name) {
  const item = new T.Group();
  item.name = name;
  parent.add(item);
  return item;
 }

 function mesh(parent, name, geometry, color, position, metalness) {
  const item = new T.Mesh(geometry, material(color, metalness));
  item.name = name;
  item.position.copy(position);
  item.castShadow = item.receiveShadow = true;
  parent.add(item);
  return item;
 }

 function beam(parent, name, size, position, color = 0x343d43) {
  return mesh(parent, name, new T.BoxGeometry(...size), color, vec(...position));
 }

 function bar(parent, name, size, from, to) {
  const a = vec(...from), b = vec(...to), axis = b.clone().sub(a);
  const piece = beam(parent, name, [size[0], size[1], axis.length()], a.clone().lerp(b, .5).toArray());
  piece.quaternion.setFromUnitVectors(vec(0, 0, 1), axis.normalize());
  return piece;
 }

 function lensMaterials(item) {
  const materials = new Set();
  item?.traverse(o => {
   if (!o.isMesh) return;
   for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
    if (m.emissive && /^(glass|paper|lens_foglight)$/i.test(m.name)) materials.add(m);
   }
  });
  return [...materials];
 }

 function setLights(on) {
  if (lightOn === on) return;
  lightOn = on;
  const steel = selected ? selected.has('steelbumper') : has('steelbumper');
  const lenses = steel ? lensMaterials(pieces.shell) : lensMaterials(base.fogs);
  lenses.forEach(m => {
   if (on) {
    m.userData.pajeroFog = {color: m.emissive.clone(), intensity: m.emissiveIntensity};
    m.emissive.set(0xffedc1);
    m.emissiveIntensity = 3.2;
   } else if (m.userData.pajeroFog) {
    m.emissive.copy(m.userData.pajeroFog.color);
    m.emissiveIntensity = m.userData.pajeroFog.intensity;
    delete m.userData.pajeroFog;
   }
  });
  ctx.lights(on);
 }

 function buildKit() {
  kit = ctx.model('B00');
  car.add(kit);
  parts = Object.fromEntries(kit.children.map(o => [o.name, o]));
  function collect(name, ids) {
   const container = group(kit, name);
   container.add(...ids.map(id => parts[id]));
   return container;
  }
  pieces = {
   shell: collect('Pajero steel shell and fog lamps', ['B01', 'B02', 'B03']),
   support: collect('Pajero chassis mounts', ['B05']),
   tray: collect('Pajero winch tray', ['B04']),
   winch: collect('Pajero winch assembly', ['B07', 'B08', 'B09', 'B10', 'B11', 'B12', 'B13']),
   bolts: collect('Pajero winch fasteners', ['B06']),
   guide: collect('Pajero fairlead', ['B14']),
   lugs: collect('Pajero recovery mounts', ['B15', 'B18']),
   shackles: collect('Pajero swiveling shackles', ['B16', 'B19']),
   pins: collect('Pajero recovery pins', ['B17', 'B20']),
   hook: collect('Pajero cable hook joint', ['B21', 'B22']),
   adaptor: group(kit, 'Pajero stand-alone fairlead bracket')
  };
  // The hole is left open between the ends. These brackets support the guide
  // when the steel shell is omitted by an older or independently chosen recipe.
  const frame = group(kit, 'Pajero forward chassis receivers');
  stockSupport = group(pieces.support, 'Pajero stand-alone cradle arms');
  stockLugBraces = group(pieces.lugs, 'Pajero stand-alone recovery ties');
  for (const side of [-1, 1]) {
   const x = side * .413;
   bar(frame, 'Frame extension', [.085, .055], [side * .300, .523, 1.674], [x, .523, 2.176]);
   beam(frame, 'Receiver face', [.106, .118, .027], [x, .523, 2.187]);
   bar(stockSupport, 'Underslung winch arm', [.069, .041], [x, -.13, -.467], [x, -.13, -.134]);
   bar(stockSupport, 'Stand-alone winch upright', [.069, .043], [x, -.14, -.148], [x, .075, -.140]);
   bar(frame, 'Lower cradle seat', [.070, .045], [x, .508, 2.037], [x, .244, 2.071]);
   bar(stockLugBraces, 'Lower tow point tie', [.045, .031], [x, .035, -.171], [side * .365, .028, -.108]);
   beam(pieces.adaptor, 'Fairlead side plate', [.075, .096, .095], [side * .127, .043, .131]);
   beam(pieces.adaptor, 'Winch-to-frame saddle', [.090, .040, .180], [side * .316, -.024, -.03]);
   beam(pieces.support, 'Tray mounting flange', [.103, .052, .130], [side * .361, -.004, -.095]);
  }
  const crimp = parts.B21.children.find(o => o.material?.name === '#2A63A4');
  crimp.visible = false; // Runtime branch replaces the authored static branch. Retain the loop and ferrule.
  parts.B22.add(parts.B23);
  parts.B23.position.sub(parts.B22.position);
  pieces.cable = mesh(kit, 'Pajero continuous winch cable', new T.BufferGeometry(), 0x2a63a4, vec(0, 0, 0), .12);
  pieces.stopper = mesh(kit, 'Pajero fairlead cable stop', new T.TorusGeometry(.016, .004, 8, 24),
   0x252a2c, vec(0, 0, 0), .1);
  makeIndividualBolts();
 }

 function makeIndividualBolts() {
  const original = parts.B06;
  const bolts = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
   const bolt = group(pieces.bolts, 'B06 winch bolt');
   bolt.userData.center = vec(x * .127, 0, z * .05715);
   original.traverse(o => {
    if (!o.isMesh) return;
    const source = o.geometry;
    const index = source.index;
    const p = source.attributes.position;
    const indices = [];
    for (let i = 0; i < index.count; i += 3) {
     const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
     if (x * (p.getX(a) + p.getX(b) + p.getX(c)) > 0 &&
         z * (p.getZ(a) + p.getZ(b) + p.getZ(c)) > 0) indices.push(a, b, c);
    }
    const geometry = new T.BufferGeometry();
    for (const [key, attribute] of Object.entries(source.attributes)) geometry.setAttribute(key, attribute);
    geometry.setIndex(indices);
    const bounds = new T.Box3();
    const point = vec();
    for (const i of indices) bounds.expandByPoint(point.fromBufferAttribute(p, i));
    geometry.boundingBox = bounds;
    geometry.boundingSphere = bounds.getBoundingSphere(new T.Sphere());
    const fragment = new T.Mesh(geometry, o.material);
    fragment.position.copy(original.position);
    fragment.castShadow = fragment.receiveShadow = true;
    bolt.add(fragment);
   });
   bolts.push(bolt);
  }
  original.visible = false;
  parts.fasteners = bolts;
 }

 function line(a, b, amount) {
  return a.clone().lerp(b, amount);
 }

 function cable(amount, threaded = 1, sway = 0) {
  const origin = pieces.winch.position;
  const takeoff = vec(0, .090 - drumRadius, 0);
  const fairlead = vec(0, .043, .1954);
  const crimp = vec(0, -.005 - .106 * amount, .237 + .91 * amount);
  const pivot = vec(0, -.067, .237);
  const external = [fairlead];
  // Hold the guide section straight. Only the free span droops under gravity.
  for (let i = 1; i <= 16; i++) {
   const t = i / 16;
   const point = line(fairlead, crimp, t);
   point.y -= .063 * amount * 4 * t * (1 - t);
   external.push(point);
  }
  const points = [takeoff, vec(0, .0245, .020), vec(0, .033, .096),
   vec(0, .043, .145), vec(0, .043, .170), ...external];
  let length = 0;
  for (let i = 1; i < external.length; i++) length += external[i - 1].distanceTo(external[i]);
  const extension = length - fairlead.distanceTo(vec(0, -.005, .237));
  parts.B07.rotation.x = -(extension - .20 * (1 - threaded)) / drumRadius;
  pieces.hook.position.copy(origin).add(crimp.clone().sub(vec(0, -.005, .237)));
  parts.B22.position.copy(pivot);
  parts.B22.rotation.x = sway;
  payout = amount;
  pieces.cable.visible = threaded > 0;
  pieces.stopper.visible = threaded === 1 && pieces.hook.visible;
  if (!threaded) return;
  if (pieces.stopper.visible) {
   // The stop is seated against the outer lip on rewind. It stays on
   // the cable at the same distance from the hook when the rope pays out.
   let beforeEnd = .056;
   for (let i = external.length - 1; i > 0; i--) {
    const end = external[i], start = external[i - 1], span = end.distanceTo(start);
    if (beforeEnd <= span) {
     pieces.stopper.position.copy(line(end, start, beforeEnd / span)).add(origin);
     pieces.stopper.quaternion.setFromUnitVectors(vec(0, 0, 1), end.clone().sub(start).normalize());
     break;
    }
    beforeEnd -= span;
   }
  }
  // Build a tube with a single ordered centreline including both lips of
  // the guide. The clipped length also drives the staged threading action.
  let routeLength = 0;
  for (let i = 1; i < points.length; i++) routeLength += points[i - 1].distanceTo(points[i]);
  const path = new T.CurvePath();
  let remainder = routeLength * threaded;
  for (let i = 1; i < points.length && remainder > 1e-6; i++) {
   const a = points[i - 1], b = points[i], length = a.distanceTo(b);
   path.add(new T.LineCurve3(a.clone().add(origin), line(a, b, Math.min(1, remainder / length)).add(origin)));
   remainder -= length;
  }
  const geometry = new T.TubeGeometry(path, 48, .0047625, 8, false);
  pieces.cable.geometry.dispose();
  pieces.cable.geometry = geometry;
 }

 function has(id) { return state.extra.includes(id); }

 function sync() {
  if (!kit && extras.some(has) && ctx.ready('B00')) buildKit();
  base.bumper.position.copy(stockHome);
  base.bumper.visible = !has('steelbumper');
  if (!kit) return;
  const steel = has('steelbumper'), powered = has('winch'), recovery = has('recovery');
  for (const key of ['shell', 'support', 'tray', 'winch', 'bolts', 'guide', 'lugs', 'shackles', 'pins', 'hook', 'adaptor']) {
   const part = pieces[key];
   part.position.copy(steel ? steelOrigin : stockWinch);
   part.visible = powered;
  }
  pieces.shell.visible = steel;
  pieces.support.visible = steel || powered;
  pieces.tray.visible = steel || powered;
  pieces.adaptor.visible = powered && !steel;
  stockSupport.visible = !steel;
  stockLugBraces.visible = !steel;
  for (const key of ['lugs', 'shackles', 'pins']) {
   pieces[key].visible = recovery;
   if (!steel) pieces[key].position.copy(stockRecovery);
  }
  parts.fasteners.forEach(o => { o.position.set(0, 0, 0); o.visible = true; });
  for (const id of ['B11', 'B16', 'B19', 'B23']) parts[id].rotation.set(0, 0, 0);
  for (const id of ['B17', 'B20']) parts[id].position.x = Math.sign(parts[id].position.x) * .365;
  cable(0, Number(powered));
 }

 function carPoint(object) {
  return car.worldToLocal(new T.Box3().setFromObject(object).getCenter(vec()));
 }

 function stockContact() {
  car.updateWorldMatrix(true, true);
  // Find the contact at both pad stations on the factory shell. Pad travel
  // absorbs different ride heights without lifting the dolly off the floor.
  const surfaces = [];
  base.bumper.traverse(o => {
   if (o.isMesh && !o.name.includes('Fog')) surfaces.push(o);
  });
  return [-1, 1].map(side => {
   let contact;
   for (const x of [-.04, -.02, 0, .02, .04]) for (let i = 0; i <= 12; i++) {
    const z = stockDockZ + stockPadOffset - .094 + i * .188 / 12;
    const low = car.localToWorld(vec(side * .407 + x, .1, z));
    cast.set(low, car.localToWorld(vec(side * .407 + x, 1, z)).sub(low).normalize());
    cast.far = .65;
    const hit = cast.intersectObjects(surfaces, false)[0];
    if (hit && (!contact || hit.distance < contact.distance)) contact = hit;
   }
   return contact ? car.worldToLocal(contact.point.clone()).y : .39;
  });
 }

 function makeCart(name) {
  const model = ctx.model('N00');
  model.name = name;
  workshop.add(model);
  const find = id => model.getObjectByName(id);
  const forks = ['N04', 'N06', 'N08', 'N10'].map((id, i) => {
   const fork = find(id), wheel = find(['N05', 'N07', 'N09', 'N11'][i]);
   wheel.position.sub(fork.position);
   fork.add(wheel);
   return {fork, wheel};
  });
  const pads = [find('N02'), find('N03')].map(pad => ({
   pad,
   riser: beam(model, 'Telescoping bumper support', [.052, 1, .10], [pad.position.x, .22, pad.position.z])
  }));
  const tool = group(model, 'Pajero service ratchet');
  tool.position.copy(find('N12').position);
  for (const id of ['N12', 'N13']) {
   const part = find(id);
   part.position.sub(tool.position);
   tool.add(part);
  }
  const toolHome = tool.position.clone();
  function extend(values) {
   pads.forEach(({pad, riser}, i) => {
    const height = values[i];
    pad.position.y = height - .020;
    riser.visible = height > cartDeck + .001;
    riser.scale.y = Math.max(.001, height - .213);
    riser.position.y = .1965 + riser.scale.y / 2;
   });
  }
  extend([cartDeck, cartDeck]);
  return {model, forks, pads, tool, toolHome, extend};
 }

 async function roll(dolly, end, carrying) {
  const start = dolly.model.position.clone(), delta = end.clone().sub(start);
  const distance = delta.length();
  if (distance < .001) return;
  const heading = Math.atan2(delta.x, delta.z);
  const angles = dolly.forks.map(({fork, wheel}) => ({fork: fork.rotation.y, wheel: wheel.rotation.x}));
  if (carrying) carrying(dolly.model.position);
  await ctx.anim(620, p => {
   dolly.model.position.copy(start).lerp(end, p);
   dolly.forks.forEach(({fork, wheel}, i) => {
    const steer = T.MathUtils.euclideanModulo(heading - angles[i].fork + Math.PI, 2 * Math.PI) - Math.PI;
    fork.rotation.y = angles[i].fork + steer * Math.min(1, p * 5);
    wheel.rotation.x = angles[i].wheel + distance * p / wheelRadius;
   });
   if (carrying) carrying(dolly.model.position);
  });
  ctx.sound('click');
 }

 function add(id, label, icon, target, run, other = {}) {
  const step = {id, label, icon, target, run: async () => {
   const current = queue[0];
   await run();
   if (queue[0] === current) queue.shift();
  }, ...other};
  queue.push([step]);
  return step;
 }

 function move(object, to, milliseconds = 520) {
  const start = object.position.clone();
  return ctx.anim(milliseconds, p => object.position.copy(start).lerp(to, p));
 }

 function shift(id, label, key, origin, takeOff = false, offset = vec(0, .064, .44)) {
  const object = pieces[key];
  const start = origin.clone().add(offset);
  add(id, label, object, () => object, async () => {
   await move(object, takeOff ? start : origin);
   object.visible = !takeOff;
   ctx.sound('click');
  }, {prepare: takeOff ? undefined : () => {
   object.position.copy(start);
   object.visible = true;
   if (key === 'support') stockSupport.visible = origin === stockWinch;
   if (key === 'lugs') stockLugBraces.visible = origin === stockRecovery;
  }});
 }

 function setupWork() {
  workshop = group(root, 'Pajero bumper service equipment');
  cart = makeCart('Pajero N00 front bumper dolly');
  cart.model.position.copy(shellCartStart);
  for (const {pad, riser} of cart.pads) {
   pad.position.z += stockPadOffset;
   riser.position.z += stockPadOffset;
  }
  rigWork = group(car, 'Pajero removable clips and connectors');
  clips = [];
  plugs = [];
  for (const side of [-1, 1]) {
   for (const [x, y, z] of [[.412, .640, 2.354], [.866, .606, 2.189]]) {
    const fastener = mesh(rigWork, 'Stock bumper clip', new T.CylinderGeometry(.019, .019, .027, 12), 0x434a4d, vec(side * x, y, z));
    fastener.rotation.x = Math.PI / 2;
    fastener.visible = false;
    clips.push(fastener);
   }
   const connector = group(rigWork, 'Stock fog lamp connector');
   connector.position.set(.695 * side, .58, 2.142);
   const socket = beam(connector, 'Harness socket', [.032, .027, .031], [0, 0, -.017], 0x343538);
   const plug = beam(connector, 'Fog lamp plug', [.033, .028, .035], [0, 0, .012], 0xb77b36);
   const lead = mesh(rigWork, 'Fog lamp cable', new T.CylinderGeometry(.004, .004, 1, 8), 0x272525, vec());
   connector.visible = lead.visible = false;
   plugs.push({connector, socket, plug, lead});
  }
 }

 function setParking(object, position, originY) {
  const point = car.worldToLocal(root.localToWorld(vec(position.x, originY, position.z)));
  object.position.copy(point);
 }

 function stockParking(position, rise) {
  const offset = vec(position.x, rise, position.z - stockDockZ);
  base.bumper.position.copy(stockHome).add(offset);
 }

 function stockClips(remove) {
  const positions = clips.map(c => c.position.clone());
  const done = new Set();
  const turn = async clip => {
   if (done.has(clip)) return;
   const index = clips.indexOf(clip);
   const from = positions[index].clone(), out = from.clone().add(vec(0, .035, .066));
   clip.visible = true;
   await ctx.anim(190, p => {
    clip.position.copy(remove ? from : out).lerp(remove ? out : from, p);
    clip.rotation.y = Math.PI * p;
   });
   clip.visible = !remove;
   done.add(clip);
   ctx.sound('click');
  };
  add(remove ? 'stock-clips-off' : 'stock-clips-on',
   remove ? 'Снять фиксаторы' : 'Закрепить штатный бампер', clips[0],
   () => clips.filter(c => !done.has(c)), async () => {
    for (const clip of clips) await turn(clip);
   }, {individual: async clip => {
    await turn(clip);
    if (done.size === clips.length) queue.shift();
   }});
 }

 function plugPose(unplug) {
  for (const {connector, plug, lead} of plugs) {
   connector.visible = lead.visible = true;
   plug.position.z = .012 + .089 * unplug;
   const plugEnd = plug.position.clone().add(connector.position).add(vec(0, 0, .017));
   const fixedEnd = connector.position.clone().add(vec(0, -.010, .163));
   lead.position.copy(plugEnd).lerp(fixedEnd, .5);
   lead.scale.y = plugEnd.distanceTo(fixedEnd);
   lead.quaternion.setFromUnitVectors(vec(0, 1, 0), fixedEnd.sub(plugEnd).normalize());
  }
 }

 // The original fog lamps share a mesh. Its midpoint lies behind the grille.
 function fogPoint(_, box) {
  return box.getCenter(vec()).setX(box.max.x - .10).setZ(box.max.z - .02);
 }

 function useStockCart(remove) {
  const seat = vec(0, 0, stockDockZ);
  const parked = stockParkingSpot;
  const contact = stockPadY;
  const loadedPads = contact.map(y => y + ctx.ride() - .02);
  add('approach-stock', 'Подкатить тележку', cart.model, () => cart.model, async () => {
   if (remove) {
    await roll(cart, seat);
    await ctx.anim(230, p => cart.extend(contact.map(y => T.MathUtils.lerp(cartDeck, y + ctx.ride(), p))));
    clips.forEach(c => { c.visible = true; });
   } else {
    cart.extend(loadedPads);
    await frameCart(-1);
    await roll(cart, vec(0, 0, parked.z), pos => stockParking(pos, -.02));
    await focusFront();
   }
  });
  if (remove) {
   stockClips(true);
   add('stock-unplug', 'Отсоединить разъёмы ПТФ', base.fogs, () => [...plugs.map(o => o.connector), base.fogs], async () => {
    await ctx.anim(320, p => {
     const released = seat.clone().add(vec(0, 0, .088 * p));
     stockParking(released, .025 * p);
     cart.model.position.copy(released);
     cart.forks.forEach(({wheel}) => { wheel.rotation.x = .088 * p / wheelRadius; });
     cart.extend(contact.map(y => y + ctx.ride() + .025 * p));
     plugPose(p);
    });
    ctx.sound('click');
   }, {mark:base.fogs,markPoint:fogPoint});
   add('stock-off', 'Снять штатный бампер', base.bumper, () => base.bumper, async () => {
    const forward = vec(0, 0, parked.z);
    const start = seat.clone().add(vec(0, 0, .088));
    plugs.forEach(({connector, lead}) => { connector.visible = lead.visible = false; });
    await ctx.anim(510, p => {
     stockParking(line(start, forward, p), T.MathUtils.lerp(.025, -.020, p));
     cart.model.position.copy(line(start, forward, p));
     cart.forks.forEach(({wheel}) => { wheel.rotation.x = (cart.model.position.z - seat.z) / wheelRadius; });
     cart.extend(contact.map(y => y + ctx.ride() + T.MathUtils.lerp(.025, -.020, p)));
    });
    await frameCart(-1);
    await roll(cart, parked, pos => stockParking(pos, -.02));
    await focusFront();
    ctx.sound('done');
   });
  } else {
   add('stock-on', 'Поставить штатный бампер', base.bumper, () => base.bumper, async () => {
    const starts = cart.model.position.clone();
    const forward = seat.clone().add(vec(0, 0, .088));
    await ctx.anim(590, p => {
     const point = line(starts, forward, p);
     const rise = T.MathUtils.lerp(-.02, .025, p);
     stockParking(point, rise);
     cart.model.position.copy(point);
     cart.extend(contact.map(y => y + ctx.ride() + rise));
     cart.forks.forEach(({wheel}) => { wheel.rotation.x = (forward.z - starts.z) * p / wheelRadius; });
    });
    plugPose(1);
   });
   add('stock-plug', 'Подключить ПТФ', base.fogs, () => [...plugs.map(o => o.connector), base.fogs], async () => {
    await ctx.anim(320, p => {
     const delivered = seat.clone().add(vec(0, 0, .088 * (1 - p)));
     stockParking(delivered, .025 * (1 - p));
     cart.model.position.copy(delivered);
     cart.extend(contact.map(y => y + ctx.ride() + .025 * (1 - p)));
     plugPose(1 - p);
    });
    plugs.forEach(({connector, lead}) => { connector.visible = lead.visible = false; });
    clips.forEach(c => { c.visible = true; });
    ctx.sound('click');
   }, {mark:base.fogs,markPoint:fogPoint});
   stockClips(false);
  }
 }

 function steelCart() {
  if (!spareCart) {
   spareCart = makeCart('Pajero steel bumper dolly');
   spareCart.model.position.copy(shellCartStart).add(vec(.83, 0, .15));
  }
  return spareCart;
 }

 function stageSteel(install) {
  const dolly = steelCart();
  const load = pos => setParking(pieces.shell, pos, cartShellY);
  add(install ? 'steel-on' : 'steel-off', install ? 'Поставить стальную оболочку' : 'Снять стальную оболочку',
   pieces.shell, () => pieces.shell, async () => {
    const forward = vec(0, 0, shellZ + .52);
    const seat = vec(0, 0, shellZ + .045);
    const lifted = shellY + ctx.ride() - (cartShellY - cartDeck);
    const support = height => dolly.extend([height, height]);
    const carry = position => setParking(pieces.shell, position, lifted + (cartShellY - cartDeck));
    if (install) {
     const fromStorage = dolly.model.position.x>1.5;
     if(fromStorage)await frameCart(1);
     await roll(dolly, forward, load);
     if(fromStorage)await focusFront();
     await ctx.anim(330, p => {
      const height = T.MathUtils.lerp(cartDeck, lifted, p);
      support(height);
      setParking(pieces.shell, forward, height + (cartShellY - cartDeck));
     });
     await roll(dolly, seat, carry);
     await move(pieces.shell, steelOrigin, 250);
     await ctx.anim(190, p => support(T.MathUtils.lerp(lifted, cartDeck, p)));
     await roll(dolly, shellCartStart.clone().add(vec(.8, 0, .28)));
    } else {
     await roll(dolly, forward);
     await roll(dolly, seat);
     await ctx.anim(230, p => support(T.MathUtils.lerp(cartDeck, lifted, p)));
     const released = steelOrigin.clone().add(vec(0, 0, seat.z - shellZ));
     await move(pieces.shell, released, 250);
     await roll(dolly, forward, carry);
     await ctx.anim(330, p => {
      const height = T.MathUtils.lerp(lifted, cartDeck, p);
      support(height);
      setParking(pieces.shell, forward, height + (cartShellY - cartDeck));
     });
     await frameCart(1);
     await roll(dolly, shellCartStart.clone().add(vec(2.10, 0, .26)), load);
     await focusFront();
    }
    ctx.sound('done');
   }, {prepare: install ? () => {
    load(dolly.model.position);
    pieces.shell.visible = true;
   } : undefined});
 }

 function boltSteps(install, origin) {
  const bolts = parts.fasteners;
  const done = new Set();
  const order = [0, 3, 1, 2];
  const turn = async bolt => {
   if (done.has(bolt)) return;
   const dolly = spareCart || cart;
   const tool = dolly.tool;
   const center = bolt.userData.center.clone().add(origin).add(vec(0, -.079, 0));
   const world = car.localToWorld(center);
   const destination = dolly.model.worldToLocal(world);
   await move(tool, destination.clone().add(vec(0, bolt.position.y, 0)), 240);
   bolt.visible = true;
   await ctx.anim(170, p => {
    bolt.position.y = -.055 * (install ? 1 - p : p);
    tool.position.y = destination.y + bolt.position.y;
    tool.rotation.y = Math.sin(p * Math.PI * 3) * .42;
   });
   tool.rotation.set(0, 0, 0);
   await move(tool, dolly.toolHome, 240);
   bolt.visible = install;
   done.add(bolt);
   ctx.sound('click');
  };
  add(install ? 'winch-bolts-on' : 'winch-bolts-off', install ? 'Затянуть четыре болта' : 'Вывернуть четыре болта',
   () => (spareCart || cart).tool, () => [...bolts.filter(o => !done.has(o)), pieces.winch], async () => {
    for (const i of order) await turn(bolts[i]);
   }, {prepare: () => {
    pieces.bolts.position.copy(origin);
    pieces.bolts.visible = true;
    bolts.forEach(bolt => { bolt.visible = true; bolt.position.y = install ? -.055 : 0; });
   }, source: () => (spareCart || cart).tool, mark: () => bolts.filter(bolt=>!done.has(bolt)), individual: async hit => {
    if (bolts.includes(hit)) {
     await turn(hit);
     if (done.size === 4) queue.shift();
    } else {
     for (const i of order) await turn(bolts[i]);
     queue.shift();
    }
   }});
 }

 function winchCore(install, origin) {
  if (install) {
   shift('winch-on', 'Поставить лебёдку', 'winch', origin, false, vec(0, .15, .41));
   boltSteps(true, origin);
  } else {
   boltSteps(false, origin);
   shift('winch-off', 'Снять лебёдку', 'winch', origin, true, vec(0, .15, .41));
  }
 }

 function fairlead(install, origin, steel) {
  if (install) {
   if (!steel) shift('fairlead-bracket-on', 'Установить опору клюза', 'adaptor', origin);
   shift('fairlead-on', 'Закрепить клюз', 'guide', origin);
   add('cable-thread', 'Продеть трос через клюз', parts.B07, () => pieces.guide, async () => {
    await ctx.anim(610, p => cable(0, Math.max(.002, p)));
    ctx.sound('click');
   });
   add('hook-on', 'Защёлкнуть крюк', parts.B22, () => pieces.guide, async () => {
    pieces.hook.visible = true;
    cable(0, 1);
    parts.B22.position.copy(vec(0, -.067, .237));
    await ctx.anim(420, p => {
     parts.B22.position.y = -.067 - .078 * (1 - p);
     parts.B23.rotation.y = .57 * (1 - p);
    });
    ctx.sound('click');
   });
  } else {
   add('hook-off', 'Отстегнуть крюк', parts.B22, () => parts.B22, async () => {
    if (payout) await windTo(0);
    await ctx.anim(290, p => {
     parts.B23.rotation.y = .57 * p;
     parts.B22.position.y = -.067 - .078 * p;
    });
    pieces.hook.visible = false;
    pieces.stopper.visible = false;
    ctx.sound('click');
   });
   add('cable-unthread', 'Вытянуть трос из клюза', parts.B07, () => pieces.guide, () =>
    ctx.anim(550, p => cable(0, 1 - p)));
   shift('fairlead-off', 'Снять клюз', 'guide', origin, true);
   if (!steel) shift('fairlead-bracket-off', 'Снять опору клюза', 'adaptor', origin, true);
  }
 }

 function recoverySteps(install, origin) {
  const pin = pieces.pins;
  function setPins(p) {
   for (const id of ['B17', 'B20']) {
    const item = parts[id];
    const side = id === 'B17' ? -1 : 1;
    item.position.x = side * (.365 + .11 * p);
   }
  }
  const fitPins = async () => {
   pin.position.copy(origin);
   pin.visible = true;
   await ctx.anim(320, p => setPins(install ? 1 - p : p));
   pin.visible = install;
   ctx.sound('click');
  };
  if (install) {
   shift('lugs-on', 'Поставить проушины', 'lugs', origin);
   shift('shackles-on', 'Навесить скобы', 'shackles', origin, false, vec(0, -.14, .10));
   add('pins-on', 'Вставить пальцы скоб', parts.B17, () => pieces.shackles, fitPins);
  } else {
   add('pins-off', 'Вынуть пальцы скоб', parts.B17, () => pin, fitPins);
   shift('shackles-off', 'Снять скобы', 'shackles', origin, true, vec(0, -.11, .13));
   shift('lugs-off', 'Снять проушины', 'lugs', origin, true);
  }
 }

 function focusFront() {
  return ctx.focus(car.localToWorld(frontView.clone()), [.28, .34, 1], 3.64);
 }

 function checkLight(finish = false) {
  return async () => {
   await focusFront();
   const before = lightOn;
   if (!before) setLights(true);
   await ctx.anim(620, () => {});
   setLights(before);
   ctx.sound('done');
   if (finish) {
    finishWork();
    if(screen==='winch') await focusWinch();
   }
  };
 }

 function wheelClearance(wheel) {
  const shell = pieces.shell;
  if (!wheel || !shell.visible) return true;
  const bounds = new T.Box3().setFromObject(wheel);
  const corners = [];
  for (const x of [bounds.min.x, bounds.max.x])
   for (const y of [bounds.min.y, bounds.max.y])
    for (const z of [bounds.min.z, bounds.max.z]) corners.push(car.worldToLocal(vec(x, y, z)));
  const local = new T.Box3().setFromPoints(corners);
  const direction = car.localToWorld(vec(0, 0, -1)).sub(car.localToWorld(vec(0, 0, 0))).normalize();
  for (let i = 1; i < 10; i++) for (let j = 1; j < 11; j++) {
   const x = T.MathUtils.lerp(local.min.x, local.max.x, i / 10);
   const y = T.MathUtils.lerp(local.min.y, local.max.y, j / 11);
   cast.set(car.localToWorld(vec(x, y, 3.25)), direction);
   cast.far = 2;
   const body = cast.intersectObject(shell, true);
   if (!body.length) continue;
   const tire = cast.intersectObject(wheel, true)[0];
   if (tire && tire.distance < body[body.length - 1].distance - .001) return false;
  }
  return true;
 }

 function checkEdges() {
  const wheels = [...(ctx.wheelGroups?.front || [])]
   .sort((a, b) => carPoint(a).x - carPoint(b).x);
  queue.push(wheels.map((wheel, i) => ({
   id: i ? 'left-edge' : 'right-edge',
   label: i ? 'Проверить левый край' : 'Проверить правый край',
   icon: wheel,
   target: () => wheel,
   mark: () => selected.has('steelbumper') ? pieces.shell : base.bumper,
   markPoint: () => car.localToWorld(vec(i ? .81 : -.81,.50,2.28)),
   run: async () => {
    const side = i ? 1 : -1;
    const target = carPoint(wheel).lerp(vec(side*.85,.50,2.23),.50);
    await ctx.focus(car.localToWorld(target), [side,.24,.08], 1.65);
    if (!wheelClearance(wheel)) {
     ctx.hit(wheel);
     return;
    }
    ctx.hit(wheel);
    await ctx.anim(460, () => {});
    ctx.sound('click');
    queue[0] = queue[0].filter(step => step.target() !== wheel);
    if (!queue[0].length) queue.shift();
   }
  })));
  if (!wheels.length) queue.pop();
 }

 function hideConflicts(goals) {
  const replaced = state.extra.filter(id => [...goals].some(goal => id !== goal && conflicts(id, goal)));
  if (ctx.suppressExtra) {
   for (const id of replaced) {
    ctx.suppressExtra(id, true);
    blocked.push(() => ctx.suppressExtra(id, false));
   }
  } else {
   for (const child of [...car.children, ...root.children]) {
    if (child.visible && replaced.includes(child.userData.extra)) {
     blocked.push(() => { child.visible = true; });
     child.visible = false;
    }
   }
  }
 }

 function finishWork() {
  const add = extras.filter(id => selected.has(id) && !has(id));
  const remove = state.extra.filter(id =>
   extras.includes(id) ? !selected.has(id) : add.some(goal => conflicts(goal, id)));
  ctx.commit({add, remove});
  clearWork();
  sync();
  screen = has('winch') ? 'winch' : 'overview';
  ctx.draw();
 }

 function chooseOptional(id, label, icon, then, skip) {
  queue.push([
   {id, label, icon, target: () => icon, run: () => { queue.shift(); then(); }},
   {id: 'continue-' + id, label: skip, icon: pieces.shell, target: () => pieces.shell, run: () => {
    queue.shift();
    finishSteelSetup(id);
   }}
  ]);
 }

 function finishSteelSetup(previous) {
  if (previous === 'fit-winch' && !selected.has('recovery')) {
   chooseOptional('fit-recovery', 'Добавить проушины', parts.B16, () => {
    selected.add('recovery');
    recoverySteps(true, steelOrigin);
    checkAssembly();
   }, 'Продолжить без проушин');
  } else checkAssembly();
 }

 function checkAssembly() {
  checkEdges();
  add('test-lights', 'Проверить свет', () => selected.has('steelbumper') ? parts.B02 : base.fogs,
   () => selected.has('steelbumper') ? pieces.shell : base.fogs, checkLight(true),
   selected.has('steelbumper') ? {mark:parts.B02} : {markPoint:fogPoint});
 }

 function begin(item) {
  screen = 'work';
  selected = new Set(extras.filter(has));
  const install = !selected.has(item);
  if (install) selected.add(item);
  else selected.delete(item);
  hideConflicts(selected);
  setupWork();
  if(item!=='steelbumper')cart.model.position.copy(stockParkingSpot);
  stockPadY = stockContact();
  const steel = has('steelbumper'), powered = has('winch'), recovery = has('recovery');
  if (item === 'steelbumper') {
   if (recovery) recoverySteps(false, steel ? steelOrigin : stockRecovery);
   if (powered) fairlead(false, steel ? steelOrigin : stockWinch, steel);
   if (steel) {
    stageSteel(false);
    if (powered) winchCore(false, steelOrigin);
    shift('tray-off', 'Снять площадку', 'tray', steelOrigin, true);
    shift('mounts-off', 'Снять опоры', 'support', steelOrigin, true);
    cart.model.position.copy(stockParkingSpot);
    base.bumper.visible = true;
    stockParking(cart.model.position, -.02);
    useStockCart(false);
    if (powered) {
     shift('mounts-on', 'Поставить кронштейны', 'support', stockWinch);
     shift('tray-on', 'Поставить площадку', 'tray', stockWinch);
     winchCore(true, stockWinch);
     fairlead(true, stockWinch, false);
    }
    if (recovery) recoverySteps(true, stockRecovery);
    checkAssembly();
   } else {
    if (powered) {
     winchCore(false, stockWinch);
     shift('tray-off', 'Снять площадку', 'tray', stockWinch, true);
     shift('mounts-off', 'Снять кронштейны', 'support', stockWinch, true);
    }
    useStockCart(true);
    shift('mounts-on', 'Установить опоры', 'support', steelOrigin);
    shift('tray-on', 'Установить площадку', 'tray', steelOrigin);
    const continueSteel = withWinch => {
     if (withWinch) winchCore(true, steelOrigin);
     stageSteel(true);
     if (withWinch) fairlead(true, steelOrigin, true);
     if (recovery) {
      recoverySteps(true, steelOrigin);
      checkAssembly();
     } else finishSteelSetup('fit-winch');
    };
    if (powered) continueSteel(true);
    else queue.push([
     {id: 'fit-winch', label: 'Добавить лебёдку', icon: parts.B07, target: () => pieces.tray,
      run: () => { queue.shift(); selected.add('winch'); continueSteel(true); }},
     {id: 'continue-steel', label: 'Поставить оболочку без лебёдки', icon: pieces.shell, target: null,
      run: () => { queue.shift(); continueSteel(false); }}
    ]);
   }
  } else if (item === 'winch') {
   const origin = steel ? steelOrigin : stockWinch;
   if (!install) fairlead(false, origin, steel);
   if (steel) {
    // Drop the rigging before sliding the shell over the opened mounting ears.
    if (recovery) recoverySteps(false, steelOrigin);
    stageSteel(false);
   } else if (install) {
    shift('mounts-on', 'Поставить кронштейны', 'support', origin);
    shift('tray-on', 'Установить площадку', 'tray', origin);
   }
   winchCore(install, origin);
   if (steel) {
    stageSteel(true);
    if (recovery) recoverySteps(true, steelOrigin);
   } else if (!install) {
    shift('tray-off', 'Снять площадку', 'tray', origin, true);
    shift('mounts-off', 'Снять кронштейны', 'support', origin, true);
   }
   if (install) fairlead(true, origin, steel);
   checkAssembly();
  } else {
   recoverySteps(install, steel ? steelOrigin : stockRecovery);
   add('finish-recovery', install ? 'Покачать обе скобы' : 'Убрать такелаж', parts.B16,
    install ? () => pieces.shackles : null, async () => {
     if (install) {
      const sway = p => { for (const id of ['B16', 'B19']) parts[id].rotation.x = controlSway * Math.sin(2 * Math.PI * p) * (1 - p); };
      await ctx.anim(540, sway);
     }
     ctx.sound('done');
     finishWork();
    });
  }
 }

 function inTree(node, ancestor, mustBeVisible = false) {
  for (let o = node; o; o = o.parent) {
   if (mustBeVisible && !o.visible) return false;
   if (o === ancestor) return !!ancestor;
  }
  return false;
 }

 function contains(object) {
  const node = object?.object || object;
  return !!node && (inTree(node, base.bumper, true) || inTree(node, kit, true));
 }

 function clearWork() {
  setLights(false);
  for (const restore of blocked) restore();
  blocked = [];
  if (workshop) ctx.dispose(workshop);
  if (rigWork) ctx.dispose(rigWork);
  workshop = rigWork = cart = spareCart = null;
  queue = [];
  selected = null;
 }

 async function windTo(to) {
  const from = payout;
  if (Math.abs(to - from) < .001) return;
  await ctx.anim(680, p => cable(T.MathUtils.lerp(from, to, p), 1, .16 * Math.sin(p * Math.PI * 2) * (1 - p)));
  ctx.sound('click');
 }

 function menuAction(id, label, target, run, options = {}) {
  return {id, label, icon: target, target, run, ...options};
 }

 function focusWinch() {
  const at=pieces.winch.position.clone().add(vec(0,0,.49));
  return ctx.focus(car.localToWorld(at), [.8,.53,1], 1.80);
 }

 function winchMenu() {
  let dragStart = null;
  const rewind = payout > .003;
  return [
   menuAction(rewind ? 'winch-rewind' : 'winch-payout', rewind ? 'Смотать трос' : 'Вытянуть крюк', parts.B22, async () => {
    if (dragStart !== null) {
     dragStart = null;
     cable(payout, 1);
     ctx.sound('click');
     return;
    }
    await windTo(rewind ? 0 : 1);
   }, {
    drag: fraction => {
     if (dragStart === null) dragStart = payout;
     cable(T.MathUtils.lerp(dragStart, rewind ? 0 : 1, fraction), 1, .1 * Math.sin(fraction * Math.PI));
     ctx.draw();
    },
    cancelDrag: () => {
     if (dragStart !== null) cable(dragStart, 1);
     dragStart = null;
     ctx.draw();
    }
   }),
   menuAction('winch-clutch', 'Рычаг размотки', parts.B11, async () => {
    const released = parts.B11.rotation.y > .05;
    await ctx.anim(190, p => { parts.B11.rotation.y = (released ? 1 - p : p) * .64; });
    ctx.sound('click');
   }, {selected: parts.B11.rotation.y > .05}),
   menuAction('remove-winch', 'Снять лебёдку', pieces.winch, async () => {await focusFront();begin('winch');}, {installed: true}),
   menuAction('front-overview', 'Передний обвес', pieces.shell.visible ? parts.B01 : base.bumper, () => { screen = 'overview'; return focusFront(); },{mark:false})
  ];
 }

 function recoveryMenu() {
  const sway = async (...shackles) => {
   await ctx.anim(585, p => shackles.forEach(part => {
    part.rotation.x = controlSway * Math.sin(2 * Math.PI * p) * (1 - p);
   }));
   ctx.sound('click');
  };
  return [
   menuAction('swing-shackles', 'Покачать скобы', parts.B16, () => sway(parts.B16, parts.B19), {
    target: [parts.B16, parts.B19],
    individual: hit => sway(hit)
   }),
   menuAction('remove-recovery', 'Снять проушины', parts.B15, () => begin('recovery'), {installed: true}),
   menuAction('front-overview', 'Передний обвес', pieces.shell.visible ? parts.B01 : base.bumper, () => { screen = 'overview'; return focusFront(); },{mark:false})
  ];
 }

 function actions() {
  if (!kit) return [];
  if (screen === 'work') return (queue[0] || []).map(step => {
   if (step.prepare) {
    step.prepare();
    delete step.prepare;
   }
   const resolve = value => typeof value === 'function' ? value() : value;
   return {...step, icon: resolve(step.icon), target: resolve(step.target), source: resolve(step.source), mark: resolve(step.mark)};
  });
  if (screen === 'winch') return winchMenu();
  if (screen === 'recovery') return recoveryMenu();
  return [
   menuAction('steelbumper', has('steelbumper') ? 'Вернуть штатный бампер' : 'Поставить стальной бампер',
    base.bumper.visible ? base.bumper : parts.B01, () => begin('steelbumper'),
    {icon: parts.B01, installed: has('steelbumper')}),
   menuAction('winch', has('winch') ? 'Проверить лебёдку' : 'Поставить лебёдку',
    has('winch') ? parts.B22 : pieces.tray, () => { if (has('winch')) {screen = 'winch';return focusWinch();} begin('winch'); },
    {icon: parts.B07, installed: has('winch')}),
   menuAction('recovery', has('recovery') ? 'Покачать скобы' : 'Поставить проушины',
    has('recovery') ? pieces.shackles : pieces.lugs, () => {
     if (has('recovery')) screen = 'recovery';
     else begin('recovery');
    }, {icon: parts.B16, installed: has('recovery'),mark:[parts.B16,parts.B19]}),
   menuAction('fog-test', 'Проверить свет', base.bumper.visible ? base.fogs : parts.B02, checkLight(), base.bumper.visible ? {markPoint:fogPoint} : {})
  ];
 }

 async function enter({item} = {}) {
  if (!kit) buildKit();
  screen = 'overview';
  sync();
  if (item === 'winch' && has('winch')) screen = 'winch';
  else if (extras.includes(item)) begin(item);
  if(screen==='winch') await focusWinch();
  else await focusFront();
 }

 function exit() {
  clearWork();
  screen = 'overview';
  sync();
 }

 return {enter, exit, actions, sync, contains};
}
